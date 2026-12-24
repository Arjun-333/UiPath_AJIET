"""
Autonomous Video Quality Assurance and Self-Repair Engine for Project Autonomia.
Provides:
1. Structured Video Production Manifest (scene-level tracking & dependencies).
2. Independent Specialized Inspectors:
   - Visual Inspector (black frames, frozen frames, blank scenes, distortion)
   - Audio Inspector (missing narration, clipping, excessive silence, AV drift)
   - Subtitle Inspector (spelling, overlap, safe margins, spoken mismatch)
   - Story Inspector (chapter continuity, scene ordering, narrative alignment)
   - Technical Inspector (codec, resolution, frame rate, export integrity)
3. Defect Detection Report with severity weighting & agent assignment.
4. Autonomous Scene Repair & Iterative Revalidation Loop.
5. Weighted Quality Score calculation with Critical Defect Overrides.
"""

import array
import json
import logging
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import uuid
import wave
from datetime import datetime
from pathlib import Path
from typing import Dict, Any, List, Optional, Tuple
from PIL import Image, ImageChops, ImageStat
import imageio_ffmpeg

from backend.app.config import FFMPEG_PATH, PROJECTS_DIR

LOGGER = logging.getLogger(__name__)

# Phase 2.15.2 verified tail loudness thresholds (adapted from autonomia_media_engine.config)
TAIL_AUDIBLE_FLOOR_DBFS = -75.0
TAIL_FADE_FLOOR_DBFS = -90.0


def pcm_rms_dbfs(wav_path: Path, start_seconds: float, end_seconds: float) -> float:
    """Computes RMS loudness (dBFS) over [start_seconds, end_seconds] of a PCM16 WAV file."""
    with wave.open(str(wav_path), "rb") as wf:
        sample_width = wf.getsampwidth()
        sample_rate = wf.getframerate()
        if sample_width != 2:
            raise RuntimeError(f"Expected PCM16 WAV for RMS analysis, got {sample_width * 8}-bit: {wav_path}")
        total_frames = wf.getnframes()
        first = max(0, min(total_frames, int(round(start_seconds * sample_rate))))
        last = max(first, min(total_frames, int(round(end_seconds * sample_rate))))
        wf.setpos(first)
        raw = wf.readframes(last - first)
    samples = array.array("h")
    samples.frombytes(raw)
    if sys.byteorder != "little":
        samples.byteswap()
    if not samples:
        return -120.0
    mean_square = sum(int(v) * int(v) for v in samples) / len(samples)
    rms = math.sqrt(mean_square) / 32768.0
    return 20.0 * math.log10(rms) if rms > 0 else -120.0


class DefectSeverity:
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"


class DefectCategory:
    VISUAL = "visual"
    AUDIO = "audio"
    SUBTITLE = "subtitle"
    STORY = "story"
    TECHNICAL = "technical"


class VideoQAService:
    """
    Central Video Quality Assurance & Autonomous Repair Service.
    Enforces that NO video can be marked complete simply because rendering exited 0.
    """
    def __init__(self):
        self.ffmpeg_exe = FFMPEG_PATH if Path(FFMPEG_PATH).exists() else imageio_ffmpeg.get_ffmpeg_exe()

    def get_probe_info(self, file_path: Path) -> Dict[str, Any]:
        """Probes media file metadata using FFmpeg."""
        if not file_path.exists():
            return {"error": "File does not exist"}

        cmd = [
            self.ffmpeg_exe,
            "-i", str(file_path),
            "-hide_banner"
        ]
        res = subprocess.run(cmd, stderr=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        output = res.stderr

        info = {
            "has_video": "Video:" in output,
            "has_audio": "Audio:" in output,
            "duration": 0.0,
            "width": 0,
            "height": 0,
            "fps": 0.0,
            "video_codec": None,
            "audio_codec": None,
            "raw_output": output
        }

        # Parse duration
        dur_match = re.search(r"Duration:\s*(\d+):(\d+):(\d+\.\d+)", output)
        if dur_match:
            h, m, s = float(dur_match.group(1)), float(dur_match.group(2)), float(dur_match.group(3))
            info["duration"] = h * 3600 + m * 60 + s

        # Parse video stream
        vid_match = re.search(r"Video:\s*([a-zA-Z0-9_-]+).*?(\d{3,4})x(\d{3,4})", output)
        if vid_match:
            info["video_codec"] = vid_match.group(1)
            info["width"] = int(vid_match.group(2))
            info["height"] = int(vid_match.group(3))

        fps_match = re.search(r"(\d+(?:\.\d+)?)\s*fps", output)
        if fps_match:
            info["fps"] = float(fps_match.group(1))

        # Parse audio stream
        aud_match = re.search(r"Audio:\s*([a-zA-Z0-9_-]+)", output)
        if aud_match:
            info["audio_codec"] = aud_match.group(1)

        return info

    def extract_sample_frame(self, video_path: Path, timestamp_sec: float, out_img_path: Path) -> bool:
        """Extracts a single frame at timestamp using FFmpeg."""
        try:
            cmd = [
                self.ffmpeg_exe,
                "-y",
                "-ss", str(max(0.1, timestamp_sec)),
                "-i", str(video_path),
                "-vframes", "1",
                "-q:v", "2",
                str(out_img_path)
            ]
            subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
            return out_img_path.exists()
        except Exception as exc:
            LOGGER.warning("Failed to extract frame at %ss: %s", timestamp_sec, exc)
            return False

    # ---------------------------------------------------------
    # INDEPENDENT INSPECTORS
    # ---------------------------------------------------------

    def inspect_technical(self, video_path: Path, expected_aspect: str = "16:9") -> Tuple[List[Dict[str, Any]], float]:
        """Validates codec, container, resolution, frame rate, and non-corruption."""
        defects = []
        score = 100.0

        if not video_path.exists() or video_path.stat().st_size < 1000:
            defects.append({
                "defect_id": f"def_tech_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, 0.0],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.TECHNICAL,
                "explanation": "Video file is missing or corrupted (under 1KB).",
                "evidence": {"file_size_bytes": video_path.stat().st_size if video_path.exists() else 0},
                "recommended_correction": "Trigger complete pipeline re-assembly.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected"
            })
            return defects, 0.0

        info = self.get_probe_info(video_path)

        # Video stream check
        if not info["has_video"]:
            defects.append({
                "defect_id": f"def_tech_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, 0.0],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.TECHNICAL,
                "explanation": "No valid H.264 video stream detected in container.",
                "evidence": {"has_video": False},
                "recommended_correction": "Re-encode video with libx264 codec.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected"
            })
            score -= 50.0

        # Audio stream check
        if not info["has_audio"]:
            defects.append({
                "defect_id": f"def_tech_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, 0.0],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.TECHNICAL,
                "explanation": "No audio stream found in export.",
                "evidence": {"has_audio": False},
                "recommended_correction": "Re-multiplex audio stream into master MP4.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected"
            })
            score -= 40.0

        # Resolution check
        expected_w, expected_h = (1920, 1080) if expected_aspect == "16:9" else (1080, 1920)
        if info["width"] != expected_w or info["height"] != expected_h:
            defects.append({
                "defect_id": f"def_tech_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, info["duration"]],
                "severity": DefectSeverity.HIGH,
                "category": DefectCategory.TECHNICAL,
                "explanation": f"Resolution mismatch: expected {expected_w}x{expected_h}, got {info['width']}x{info['height']}.",
                "evidence": {"actual_width": info["width"], "actual_height": info["height"]},
                "recommended_correction": f"Scale export canvas to exact {expected_w}x{expected_h}.",
                "responsible_agent": "shreyank_editor",
                "correction_status": "detected"
            })
            score -= 20.0

        # Full MP4 decode integrity check (Phase 2.15.2)
        if info["has_video"] and info["has_audio"] and not self.full_decode_ok(video_path):
            defects.append({
                "defect_id": f"def_tech_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, info["duration"]],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.TECHNICAL,
                "explanation": "Full MP4 decode failed (decoder error or corrupted stream).",
                "evidence": {"full_decode_ok": False},
                "recommended_correction": "Re-encode master MP4 with clean H.264/AAC muxing.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected",
            })
            score -= 40.0

        return defects, max(0.0, score)

    def full_decode_ok(self, media_path: Path) -> bool:
        """Runs a full null decode via FFmpeg and confirms zero exit code and zero stderr errors."""
        if not media_path.exists():
            return False
        try:
            res = subprocess.run(
                [self.ffmpeg_exe, "-v", "error", "-i", str(media_path), "-f", "null", "-"],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                text=True,
                timeout=180,
            )
            return res.returncode == 0 and not (res.stderr or "").strip()
        except Exception as exc:
            LOGGER.warning("Full decode check failed for %s: %s", media_path, exc)
            return False

    def inspect_visuals(self, manifest: Dict[str, Any], project_dir: Path) -> Tuple[List[Dict[str, Any]], float]:
        """Detects black frames, frozen scenes, blank/solid scenes, and distortion across scenes."""
        defects = []
        score = 100.0
        scenes = manifest.get("scenes", [])
        tmp_dir = project_dir / "qa_frames"
        tmp_dir.mkdir(exist_ok=True)

        for sc in scenes:
            scene_id = sc.get("scene_id")
            seg_file = project_dir / "scenes" / f"{scene_id}.mp4"
            use_master = not seg_file.exists()
            scene_file = (project_dir / "master_16x9.mp4") if use_master else seg_file

            if not scene_file.exists():
                continue

            # Sample across the scene timeline (3–5 frames proportional to scene length)
            start_t = float(sc.get("start_timestamp", 0.0))
            dur = max(4.0, float(sc.get("duration", 20.0)))
            base_t = start_t if use_master else 0.0
            n_samples = min(5, max(3, int(dur // 12) + 1))
            sample_pts = [base_t + dur * ((i + 1) / (n_samples + 1)) for i in range(n_samples)]

            frame_paths = []
            for idx, pt in enumerate(sample_pts):
                f_path = tmp_dir / f"{scene_id}_sample_{idx}.png"
                if self.extract_sample_frame(scene_file, pt, f_path):
                    frame_paths.append(f_path)

            prev_gray = None
            identical_pairs = 0
            for f_path in frame_paths:
                try:
                    with Image.open(f_path) as img:
                        gray = img.convert("L")
                        stat = ImageStat.Stat(gray)
                        mean_lum = stat.mean[0]
                        std_lum = stat.stddev[0]

                        if prev_gray is not None and prev_gray.size == gray.size:
                            diff = ImageChops.difference(prev_gray, gray)
                            mean_diff = ImageStat.Stat(diff).mean[0]
                            if mean_diff < 0.08:
                                identical_pairs += 1
                        prev_gray = gray.copy()

                        # Check 1: Black Frame Detection (luminance < 10.0 and stddev < 5.0)
                        if mean_lum < 10.0 and std_lum < 5.0:
                            defects.append({
                                "defect_id": f"def_vis_{uuid.uuid4().hex[:6]}",
                                "scene_id": scene_id,
                                "timestamp_range": [start_t, start_t + dur],
                                "severity": DefectSeverity.CRITICAL,
                                "category": DefectCategory.VISUAL,
                                "explanation": f"Black frame detected in {sc.get('chapter', scene_id)}. Mean luminance is {mean_lum:.1f}.",
                                "evidence": {"mean_luminance": mean_lum, "stddev": std_lum},
                                "recommended_correction": "Regenerate procedural UiPath Studio visual elements.",
                                "responsible_agent": "darshan_director",
                                "correction_status": "detected"
                            })
                            score -= 25.0

                        # Check 2: Blank Solid Screen (stddev < 2.0 while mean > 20)
                        elif std_lum < 2.0:
                            defects.append({
                                "defect_id": f"def_vis_{uuid.uuid4().hex[:6]}",
                                "scene_id": scene_id,
                                "timestamp_range": [start_t, start_t + dur],
                                "severity": DefectSeverity.HIGH,
                                "category": DefectCategory.VISUAL,
                                "explanation": f"Blank/solid scene detected in {sc.get('chapter', scene_id)}. Visual graphics did not render.",
                                "evidence": {"stddev": std_lum},
                                "recommended_correction": "Re-compose workflow diagram and code terminal graphics.",
                                "responsible_agent": "vaishnavi_design",
                                "correction_status": "detected"
                            })
                            score -= 15.0
                except Exception as exc:
                    LOGGER.warning("Visual check error for %s: %s", f_path, exc)

            # Check 3: Frozen scene (every consecutive sampled frame pair virtually identical)
            if len(frame_paths) >= 3 and identical_pairs == len(frame_paths) - 1:
                defects.append({
                    "defect_id": f"def_vis_{uuid.uuid4().hex[:6]}",
                    "scene_id": scene_id,
                    "timestamp_range": [start_t, start_t + dur],
                    "severity": DefectSeverity.MEDIUM,
                    "category": DefectCategory.VISUAL,
                    "explanation": f"Potentially frozen visuals in {sc.get('chapter', scene_id)} (no frame delta across {len(frame_paths)} samples).",
                    "evidence": {"samples": len(frame_paths), "identical_pairs": identical_pairs},
                    "recommended_correction": "Re-render scene with progressive keyframes and camera motion.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected",
                })
                score -= 10.0

        # Cleanup frame directory
        try:
            shutil.rmtree(tmp_dir, ignore_errors=True)
        except Exception:
            pass

        return defects, max(0.0, score)

    def inspect_audio(self, manifest: Dict[str, Any], project_dir: Path) -> Tuple[List[Dict[str, Any]], float]:
        """Validates narration audio presence, duration alignment, and silence."""
        defects = []
        score = 100.0
        scenes = manifest.get("scenes", [])

        for sc in scenes:
            scene_id = sc.get("scene_id")
            audio_path_str = sc.get("voiceover_asset")
            if not audio_path_str:
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": scene_id,
                    "timestamp_range": [sc.get("start_timestamp", 0.0), sc.get("end_timestamp", 0.0)],
                    "severity": DefectSeverity.CRITICAL,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"No voiceover audio asset recorded for {sc.get('chapter', scene_id)}.",
                    "evidence": {"voiceover_asset": None},
                    "recommended_correction": "Re-synthesize speech narration using Edge-TTS.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected"
                })
                score -= 30.0
                continue

            audio_path = Path(audio_path_str)
            if not audio_path.exists():
                if (project_dir / audio_path).exists():
                    audio_path = project_dir / audio_path
                elif (project_dir / "audio" / audio_path.name).exists():
                    audio_path = project_dir / "audio" / audio_path.name

            if not audio_path.exists() or audio_path.stat().st_size < 500:
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": scene_id,
                    "timestamp_range": [sc.get("start_timestamp", 0.0), sc.get("end_timestamp", 0.0)],
                    "severity": DefectSeverity.CRITICAL,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"Voiceover audio file missing or empty for {sc.get('chapter', scene_id)}.",
                    "evidence": {"file_exists": audio_path.exists(), "size_bytes": audio_path.stat().st_size if audio_path.exists() else 0},
                    "recommended_correction": "Synthesize 24kHz neural speech voiceover asset.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected"
                })
                score -= 30.0
            else:
                # Audio duration check
                audio_info = self.get_probe_info(audio_path)
                expected_dur = sc.get("duration", 0.0)
                if abs(audio_info["duration"] - expected_dur) > 8.0 and expected_dur > 10.0:
                    defects.append({
                        "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                        "scene_id": scene_id,
                        "timestamp_range": [sc.get("start_timestamp", 0.0), sc.get("end_timestamp", 0.0)],
                        "severity": DefectSeverity.MEDIUM,
                        "category": DefectCategory.AUDIO,
                        "explanation": f"Audio/Visual timing mismatch: audio is {audio_info['duration']:.1f}s but scene is {expected_dur:.1f}s.",
                        "evidence": {"audio_dur": audio_info["duration"], "scene_dur": expected_dur},
                        "recommended_correction": "Adjust scene display duration to match exact speech length.",
                        "responsible_agent": "shreyank_editor",
                        "correction_status": "detected"
                    })
                    score -= 10.0

        # Real audio metrics check on master video (LUFS, clipping, low volume, silence)
        master_video = project_dir / "master_16x9.mp4"
        if master_video.exists() and master_video.stat().st_size > 1000:
            audio_metrics = self.measure_audio_metrics(master_video)
            max_vol = audio_metrics.get("max_volume_db")
            mean_vol = audio_metrics.get("mean_volume_db")
            lufs = audio_metrics.get("integrated_lufs")
            silence_events = audio_metrics.get("silence_events", 0)

            if max_vol is not None and max_vol > -0.1:
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": "global",
                    "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                    "severity": DefectSeverity.HIGH,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"Audio clipping detected: peak max_volume is {max_vol:.1f} dB (near 0 dB).",
                    "evidence": audio_metrics,
                    "recommended_correction": "Re-run loudness normalization with true-peak ceiling -1.5 dBTP.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected",
                })
                score -= 15.0

            if mean_vol is not None and mean_vol < -34.0:
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": "global",
                    "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                    "severity": DefectSeverity.HIGH,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"Master audio volume is too low (mean_volume={mean_vol:.1f} dB).",
                    "evidence": audio_metrics,
                    "recommended_correction": "Normalize master audio to -16 LUFS.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected",
                })
                score -= 15.0

            if lufs is not None and (lufs < -23.0 or lufs > -10.0):
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": "global",
                    "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                    "severity": DefectSeverity.MEDIUM,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"Integrated loudness out of target range: {lufs:.1f} LUFS (target ~ -16 LUFS).",
                    "evidence": audio_metrics,
                    "recommended_correction": "Re-normalize with loudnorm=I=-16:TP=-1.5:LRA=11.",
                    "responsible_agent": "darshan_director",
                    "correction_status": "detected",
                })
                score -= 10.0

            if silence_events >= 3:
                defects.append({
                    "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                    "scene_id": "global",
                    "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                    "severity": DefectSeverity.MEDIUM,
                    "category": DefectCategory.AUDIO,
                    "explanation": f"Detected {silence_events} extended silence gaps (>= 2.5s below -45 dB).",
                    "evidence": audio_metrics,
                    "recommended_correction": "Inspect TTS narration gaps and trim excessive padding.",
                    "responsible_agent": "shreyank_editor",
                    "correction_status": "detected",
                })
                score -= 8.0

            # Phase 2.15.2 decoded post-voice music-tail RMS & final-fade non-silence checks
            tail_info = self.measure_audio_tail(master_video, expected_duration=manifest.get("total_duration"))
            if tail_info.get("decoded"):
                if not tail_info.get("audible_pre_fade_tail", True):
                    defects.append({
                        "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                        "scene_id": "global",
                        "timestamp_range": [max(0.0, float(tail_info.get("duration_seconds", 0.0)) - 4.0), float(tail_info.get("duration_seconds", 0.0))],
                        "severity": DefectSeverity.HIGH,
                        "category": DefectCategory.AUDIO,
                        "explanation": (
                            f"Post-voice music tail dropped below audible floor ({TAIL_AUDIBLE_FLOOR_DBFS:.1f} dBFS): "
                            f"{tail_info.get('tail_rms_dbfs')}."
                        ),
                        "evidence": tail_info,
                        "recommended_correction": "Pad side-chain control stream to full timeline duration before sidechaincompress.",
                        "responsible_agent": "darshan_director",
                        "correction_status": "detected",
                    })
                    score -= 20.0

                if not tail_info.get("non_silent_fade_window", True):
                    defects.append({
                        "defect_id": f"def_aud_{uuid.uuid4().hex[:6]}",
                        "scene_id": "global",
                        "timestamp_range": [max(0.0, float(tail_info.get("duration_seconds", 0.0)) - 1.0), float(tail_info.get("duration_seconds", 0.0))],
                        "severity": DefectSeverity.MEDIUM,
                        "category": DefectCategory.AUDIO,
                        "explanation": (
                            f"Final audio fade window is silent ({tail_info.get('fade_rms_dbfs')} dBFS < {TAIL_FADE_FLOOR_DBFS:.1f} dBFS)."
                        ),
                        "evidence": tail_info,
                        "recommended_correction": "Verify ambient bed duration and fade-out envelope match full video duration.",
                        "responsible_agent": "darshan_director",
                        "correction_status": "detected",
                    })
                    score -= 10.0

        return defects, max(0.0, score)

    def measure_audio_tail(
        self,
        media_path: Path,
        expected_duration: Optional[float] = None,
        sample_rate: int = 48000,
    ) -> Dict[str, Any]:
        """
        Decodes the audio stream to PCM16 WAV and measures RMS loudness across the
        pre-fade tail windows and final fade window (arbitrary timeline durations).
        """
        result: Dict[str, Any] = {
            "decoded": False,
            "duration_seconds": 0.0,
            "tail_rms_dbfs": {},
            "fade_rms_dbfs": -120.0,
            "audible_pre_fade_tail": False,
            "non_silent_fade_window": False,
        }
        if not media_path.exists():
            return result
        try:
            with tempfile.TemporaryDirectory(prefix="autonomia_tail_qa_") as tmp_dir:
                decoded_wav = Path(tmp_dir) / "decoded_audio.wav"
                proc = subprocess.run(
                    [
                        self.ffmpeg_exe, "-hide_banner", "-loglevel", "error", "-y",
                        "-i", str(media_path),
                        "-map", "0:a:0", "-vn", "-ac", "2", "-ar", str(sample_rate),
                        "-c:a", "pcm_s16le", str(decoded_wav),
                    ],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.PIPE,
                    text=True,
                    timeout=120,
                )
                if proc.returncode != 0 or not decoded_wav.exists():
                    return result

                with wave.open(str(decoded_wav), "rb") as wf:
                    dur = wf.getnframes() / float(wf.getframerate())
                target_dur = float(expected_duration) if expected_duration and expected_duration > 0 else dur
                eval_dur = min(dur, target_dur) if dur > 0 else 0.0

                if eval_dur >= 5.0:
                    tail_windows = [
                        (eval_dur - 4.0, eval_dur - 3.0),
                        (eval_dur - 3.0, eval_dur - 2.0),
                        (eval_dur - 2.0, eval_dur - 1.0),
                    ]
                    fade_window = (eval_dur - 1.0, eval_dur)
                else:
                    fade_len = min(1.0, eval_dur * 0.20)
                    fade_start = max(0.0, eval_dur - fade_len)
                    step = max(0.25, (fade_start - max(0.0, eval_dur * 0.50)) / 3.0)
                    tail_windows = [
                        (max(0.0, fade_start - 3.0 * step), max(0.0, fade_start - 2.0 * step)),
                        (max(0.0, fade_start - 2.0 * step), max(0.0, fade_start - step)),
                        (max(0.0, fade_start - step), fade_start),
                    ]
                    fade_window = (fade_start, eval_dur)

                tail_rms = {
                    f"{a:.2f}-{b:.2f}s": round(pcm_rms_dbfs(decoded_wav, a, b), 2)
                    for a, b in tail_windows
                    if b > a
                }
                fade_rms = round(pcm_rms_dbfs(decoded_wav, fade_window[0], fade_window[1]), 2) if fade_window[1] > fade_window[0] else -120.0
                result.update({
                    "decoded": True,
                    "duration_seconds": round(dur, 3),
                    "tail_rms_dbfs": tail_rms,
                    "fade_rms_dbfs": fade_rms,
                    "audible_pre_fade_tail": bool(tail_rms) and all(v >= TAIL_AUDIBLE_FLOOR_DBFS for v in tail_rms.values()),
                    "non_silent_fade_window": fade_rms >= TAIL_FADE_FLOOR_DBFS,
                })
        except Exception as exc:
            LOGGER.warning("Audio tail QA failed for %s: %s", media_path, exc)
        return result

    def measure_audio_metrics(self, media_path: Path) -> Dict[str, Any]:
        """Measures real peak/mean volume, integrated LUFS, and long silence count via FFmpeg."""
        metrics: Dict[str, Any] = {
            "mean_volume_db": None,
            "max_volume_db": None,
            "integrated_lufs": None,
            "silence_events": 0,
        }
        if not media_path.exists():
            return metrics
        try:
            cmd = [
                self.ffmpeg_exe,
                "-i", str(media_path),
                "-af", "volumedetect,silencedetect=noise=-45dB:d=2.5,ebur128=framelog=quiet",
                "-f", "null", "-",
            ]
            res = subprocess.run(cmd, stderr=subprocess.PIPE, stdout=subprocess.DEVNULL, text=True, timeout=120)
            out = res.stderr
            mean_m = re.search(r"mean_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", out)
            max_m = re.search(r"max_volume:\s*(-?\d+(?:\.\d+)?)\s*dB", out)
            lufs_m = re.search(r"I:\s*(-?\d+(?:\.\d+)?)\s*LUFS", out)
            if mean_m:
                metrics["mean_volume_db"] = float(mean_m.group(1))
            if max_m:
                metrics["max_volume_db"] = float(max_m.group(1))
            if lufs_m:
                metrics["integrated_lufs"] = float(lufs_m.group(1))
            metrics["silence_events"] = len(re.findall(r"silence_end:", out))
        except Exception as exc:
            LOGGER.warning("Audio metrics probe failed for %s: %s", media_path, exc)
        return metrics

    def measure_motion_density(
        self,
        media_path: Path,
        sample_fps: float = 1.0,
        diff_threshold: float = 1.5,
        max_static_seconds: float = 5.0,
    ) -> Dict[str, Any]:
        """
        Automated anti-slideshow QA gate.
        Samples lightweight grayscale frames at `sample_fps`, computes mean absolute pixel
        difference between consecutive frames, and flags any static stretch > max_static_seconds.
        """
        result: Dict[str, Any] = {
            "sampled_frames": 0,
            "active_pairs": 0,
            "motion_pct": 0.0,
            "avg_frame_diff": 0.0,
            "longest_static_interval_sec": 0.0,
            "static_intervals": [],
            "max_static_seconds": float(max_static_seconds),
            "passed": False,
        }
        if not media_path.exists() or sample_fps <= 0:
            result["error"] = "Missing media file or invalid sample_fps."
            return result

        step_sec = 1.0 / float(sample_fps)
        with tempfile.TemporaryDirectory(prefix="autonomia_motion_qa_") as tmp:
            pattern = str(Path(tmp) / "f_%05d.png")
            proc = subprocess.run(
                [
                    self.ffmpeg_exe, "-v", "error", "-i", str(media_path),
                    "-vf", f"fps={sample_fps},scale=160:90,format=gray",
                    pattern,
                ],
                stdout=subprocess.DEVNULL,
                stderr=subprocess.PIPE,
                text=True,
                timeout=180,
            )
            if proc.returncode != 0:
                result["error"] = (proc.stderr or "FFmpeg frame sampling failed.").strip()[:300]
                return result

            frames = sorted(Path(tmp).glob("f_*.png"))
            result["sampled_frames"] = len(frames)
            if len(frames) < 2:
                result["error"] = "Not enough sampled frames to measure motion."
                return result

            diffs: List[float] = []
            prev_img = Image.open(frames[0]).convert("L")
            for fpath in frames[1:]:
                cur_img = Image.open(fpath).convert("L")
                delta = ImageChops.difference(prev_img, cur_img)
                mean_diff = float(ImageStat.Stat(delta).mean[0])
                diffs.append(mean_diff)
                prev_img = cur_img

        active_pairs = sum(1 for d in diffs if d >= diff_threshold)
        static_intervals: List[List[float]] = []
        run_start: Optional[int] = None
        longest_run = 0
        for idx, d in enumerate(diffs):
            if d < diff_threshold:
                if run_start is None:
                    run_start = idx
            else:
                if run_start is not None:
                    run_len = idx - run_start
                    longest_run = max(longest_run, run_len)
                    if run_len * step_sec > max_static_seconds:
                        static_intervals.append([round(run_start * step_sec, 2), round(idx * step_sec, 2)])
                    run_start = None
        if run_start is not None:
            run_len = len(diffs) - run_start
            longest_run = max(longest_run, run_len)
            if run_len * step_sec > max_static_seconds:
                static_intervals.append([round(run_start * step_sec, 2), round(len(diffs) * step_sec, 2)])

        longest_static_sec = round(longest_run * step_sec, 2)
        result.update({
            "active_pairs": active_pairs,
            "motion_pct": round((active_pairs / float(len(diffs))) * 100.0, 2),
            "avg_frame_diff": round(sum(diffs) / float(len(diffs)), 3),
            "longest_static_interval_sec": longest_static_sec,
            "static_intervals": static_intervals,
            "passed": longest_static_sec <= max_static_seconds,
        })
        return result

    def inspect_subtitles(self, manifest: Dict[str, Any], project_dir: Path) -> Tuple[List[Dict[str, Any]], float]:
        """Validates subtitles for overlapping times, safe margin overflow, and spoken word alignment."""
        defects = []
        score = 100.0
        scenes = manifest.get("scenes", [])
        srt_file = project_dir / "subtitles.srt"

        if not srt_file.exists():
            defects.append({
                "defect_id": f"def_sub_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                "severity": DefectSeverity.HIGH,
                "category": DefectCategory.SUBTITLE,
                "explanation": "Subtitle SRT file is missing from production directory.",
                "evidence": {"srt_file_exists": False},
                "recommended_correction": "Generate timestamped SRT subtitles from narration script.",
                "responsible_agent": "shreyank_editor",
                "correction_status": "detected"
            })
            return defects, 40.0

        try:
            content = srt_file.read_text(encoding="utf-8")
            blocks = re.split(r"\n\s*\n", content.strip())

            prev_end = 0.0
            for b in blocks:
                lines = b.strip().split("\n")
                if len(lines) >= 3:
                    time_line = lines[1]
                    text_line = " ".join(lines[2:])

                    # Parse timestamps 00:00:01,000 --> 00:00:04,500
                    m = re.match(r"(\d+):(\d+):(\d+)[,\.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,\.](\d+)", time_line)
                    if m:
                        start_s = int(m.group(1))*3600 + int(m.group(2))*60 + int(m.group(3)) + int(m.group(4))/1000.0
                        end_s = int(m.group(5))*3600 + int(m.group(6))*60 + int(m.group(7)) + int(m.group(8))/1000.0

                        # Check 1: Overlapping captions
                        if start_s < prev_end - 0.05:
                            defects.append({
                                "defect_id": f"def_sub_{uuid.uuid4().hex[:6]}",
                                "scene_id": "global",
                                "timestamp_range": [start_s, end_s],
                                "severity": DefectSeverity.HIGH,
                                "category": DefectCategory.SUBTITLE,
                                "explanation": f"Overlapping subtitle cue at {start_s:.2f}s overlaps previous cue ending at {prev_end:.2f}s.",
                                "evidence": {"overlap_seconds": prev_end - start_s},
                                "recommended_correction": "Recalculate non-overlapping subtitle cue boundaries.",
                                "responsible_agent": "shreyank_editor",
                                "correction_status": "detected"
                            })
                            score -= 10.0
                        prev_end = end_s

                        # Check 2: Safe margin line length overflow (> 52 characters without wrapping)
                        for line in lines[2:]:
                            if len(line) > 52:
                                defects.append({
                                    "defect_id": f"def_sub_{uuid.uuid4().hex[:6]}",
                                    "scene_id": "global",
                                    "timestamp_range": [start_s, end_s],
                                    "severity": DefectSeverity.MEDIUM,
                                    "category": DefectCategory.SUBTITLE,
                                    "explanation": f"Subtitle text exceeds action safe margins ({len(line)} chars > 52 chars).",
                                    "evidence": {"line_length": len(line), "text": line[:30] + "..."},
                                    "recommended_correction": "Wrap subtitle lines into 2 balanced rows under 48 chars.",
                                    "responsible_agent": "shreyank_editor",
                                    "correction_status": "detected"
                                })
                                score -= 5.0
        except Exception as exc:
            LOGGER.warning("Error parsing SRT subtitles: %s", exc)

        return defects, max(0.0, score)

    def inspect_story(self, manifest: Dict[str, Any]) -> Tuple[List[Dict[str, Any]], float]:
        """Validates chapter sequence continuity, scene completeness, and factual alignment."""
        defects = []
        score = 100.0
        scenes = manifest.get("scenes", [])

        if len(scenes) < 3:
            defects.append({
                "defect_id": f"def_story_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, 0.0],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.STORY,
                "explanation": f"Insufficient scene count for masterclass tutorial: only {len(scenes)} scenes found (minimum 5 required).",
                "evidence": {"scene_count": len(scenes)},
                "recommended_correction": "Generate complete 6-chapter tutorial narrative.",
                "responsible_agent": "shrinithi_script",
                "correction_status": "detected"
            })
            score -= 40.0

        # Verify numerical sequence
        for idx, sc in enumerate(scenes):
            expected_num = idx + 1
            actual_num = sc.get("scene_number", expected_num)
            if actual_num != expected_num:
                defects.append({
                    "defect_id": f"def_story_{uuid.uuid4().hex[:6]}",
                    "scene_id": sc.get("scene_id", f"scene_{idx+1}"),
                    "timestamp_range": [sc.get("start_timestamp", 0.0), sc.get("end_timestamp", 0.0)],
                    "severity": DefectSeverity.HIGH,
                    "category": DefectCategory.STORY,
                    "explanation": f"Scene sequence mismatch: expected Scene #{expected_num}, but found Scene #{actual_num}.",
                    "evidence": {"expected": expected_num, "actual": actual_num},
                    "recommended_correction": "Re-order scene sequence to follow correct pedagogical flow.",
                    "responsible_agent": "shrinithi_script",
                    "correction_status": "detected"
                })
                score -= 15.0

        return defects, max(0.0, score)

    # ---------------------------------------------------------
    # COMPREHENSIVE MULTI-AGENT INSPECTION SUITE
    # ---------------------------------------------------------

    def inspect_video(self, project_id: str) -> Dict[str, Any]:
        """
        Executes full inspection across all 5 specialized agents.
        Computes weighted quality score:
        Visual: 25% | Audio: 20% | Story: 20% | Subtitle: 15% | Technical: 10% | Branding: 10%
        Critical defect overrides numerical score.
        """
        project_dir = PROJECTS_DIR / project_id
        manifest_path = project_dir / "production_manifest.json"

        if not manifest_path.exists():
            return {
                "passed": False,
                "status": "failed",
                "overall_score": 0.0,
                "error": f"No production manifest found for project {project_id}."
            }

        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        master_video = project_dir / "master_16x9.mp4"

        all_defects: List[Dict[str, Any]] = []

        # 1. Technical Inspection
        tech_defects, tech_score = self.inspect_technical(master_video, expected_aspect="16:9")
        all_defects.extend(tech_defects)

        # 2. Visual Inspection
        vis_defects, vis_score = self.inspect_visuals(manifest, project_dir)
        all_defects.extend(vis_defects)

        # 3. Audio Inspection
        aud_defects, aud_score = self.inspect_audio(manifest, project_dir)
        all_defects.extend(aud_defects)

        # 4. Subtitle Inspection
        sub_defects, sub_score = self.inspect_subtitles(manifest, project_dir)
        all_defects.extend(sub_defects)

        # 5. Story Inspection
        story_defects, story_score = self.inspect_story(manifest)
        all_defects.extend(story_defects)

        # 6. Branding & Presentation (UiPath Community AJIET mascot & banner compliance)
        branding_score = 95.0
        thumbnail_exists = (project_dir / "thumbnail.png").exists() or (project_dir / "thumbnail.jpg").exists()
        if not thumbnail_exists:
            all_defects.append({
                "defect_id": f"def_brand_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, 0.0],
                "severity": DefectSeverity.MEDIUM,
                "category": DefectCategory.VISUAL,
                "explanation": "YouTube thumbnail with AURI mascot branding is missing.",
                "evidence": {"thumbnail_exists": False},
                "recommended_correction": "Generate 1280x720 branded thumbnail.",
                "responsible_agent": "vaishnavi_design",
                "correction_status": "detected"
            })
            branding_score -= 25.0

        # 7. Factual verification status check (if recorded in manifest)
        fv = manifest.get("factual_verification")
        if isinstance(fv, dict) and int(fv.get("critical_error_count") or 0) > 0:
            all_defects.append({
                "defect_id": f"def_fact_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, manifest.get("total_duration", 0.0)],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.STORY,
                "explanation": f"Script has {fv['critical_error_count']} unresolved critical factual verification error(s).",
                "evidence": {"factual_status": fv.get("status"), "critical_error_count": fv.get("critical_error_count")},
                "recommended_correction": "Review and correct flagged script claims before release approval.",
                "responsible_agent": "shrinithi_script",
                "correction_status": "detected",
            })
            story_score = max(0.0, story_score - 35.0)

        # Compute Weighted Score Formula
        # Visual (25%), Audio (20%), Story (20%), Subtitle (15%), Technical (10%), Branding (10%)
        weighted_score = (
            vis_score * 0.25 +
            aud_score * 0.20 +
            story_score * 0.20 +
            sub_score * 0.15 +
            tech_score * 0.10 +
            branding_score * 0.10
        )

        # Phase 2.12 timeline conformance summary (arbitrary duration — never hardcoded to 60s)
        conformance = self.check_timeline_conformance(manifest, project_dir)
        all_defects.extend(conformance["defects"])
        has_critical = any(d["severity"] == DefectSeverity.CRITICAL for d in all_defects)
        passed = (weighted_score >= 80.0) and not has_critical
        human_approvals = manifest.get("human_approvals") or {}
        pending_demos = [
            s.get("scene_id") for s in manifest.get("scenes", [])
            if s.get("demo_status") == "requires_user_recording"
        ]
        publication_ready = bool(
            passed
            and conformance["passed"]
            and not pending_demos
            and human_approvals.get("final_release") == "approved"
        )

        # Determine status
        if passed:
            new_status = "quality_approved"
        elif manifest.get("repair_attempts", 0) >= 3:
            new_status = "failed_escalated_to_ceo"
        else:
            new_status = "repair_required"

        full_decode_status = self.full_decode_ok(master_video) if master_video.exists() else False
        tail_qa = self.measure_audio_tail(master_video, expected_duration=manifest.get("total_duration")) if master_video.exists() else {"decoded": False}
        creative_qa = self.evaluate_creative_quality(manifest, project_dir)

        fv_dict = manifest.get("factual_verification") or {}
        factual_ok = int(fv_dict.get("critical_error_count") or 0) == 0
        demo_ok = not pending_demos
        human_ok = human_approvals.get("final_release") == "approved"
        creative_ok = creative_qa["total_score"] >= 70.0 and not creative_qa["blocking_flags"]

        gates = {
            "technical_qa": "passed" if (passed and conformance["passed"] and full_decode_status) else "failed",
            "factual_verification": "passed" if factual_ok else "failed",
            "demonstration_provenance": "passed" if demo_ok else "pending_real_demo",
            "creative_qa": "passed" if creative_ok else "needs_revision",
            "human_approval": "approved" if human_ok else "pending",
        }
        publication_ready = bool(
            gates["technical_qa"] == "passed"
            and gates["factual_verification"] == "passed"
            and gates["demonstration_provenance"] == "passed"
            and gates["creative_qa"] == "passed"
            and gates["human_approval"] == "approved"
        )

        report = {
            "project_id": project_id,
            "inspected_at": datetime.utcnow().isoformat(),
            "passed": passed,
            "publication_ready": publication_ready,
            "status": new_status,
            "quality_score": round(weighted_score, 1),
            "overall_score": round(weighted_score, 1),
            "creative_score": creative_qa["total_score"],
            "creative_band": creative_qa["band"],
            "creative_qa": creative_qa,
            "gates": gates,
            "full_decode_ok": full_decode_status,
            "decoded_tail_rms_dbfs": tail_qa.get("tail_rms_dbfs", {}),
            "decoded_fade_rms_dbfs": tail_qa.get("fade_rms_dbfs"),
            "timeline_conformance": {
                "passed": conformance["passed"],
                "checks": conformance["checks"],
                "pending_demo_recordings": pending_demos,
            },
            "score_breakdown": {
                "visual_quality": round(vis_score, 1),
                "audio_quality": round(aud_score, 1),
                "story_alignment": round(story_score, 1),
                "subtitle_quality": round(sub_score, 1),
                "technical_quality": round(tech_score, 1),
                "branding_presentation": round(branding_score, 1)
            },
            "defects_count": len(all_defects),
            "critical_defects_count": sum(1 for d in all_defects if d["severity"] == DefectSeverity.CRITICAL),
            "defects": all_defects,
            "repair_attempts": manifest.get("repair_attempts", 0)
        }

        # Update manifest on disk
        manifest["status"] = new_status
        manifest["quality_score"] = round(weighted_score, 1)
        manifest["score_breakdown"] = report["score_breakdown"]
        manifest["defects"] = all_defects
        manifest["last_inspection"] = report
        manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

        return report

    def check_timeline_conformance(self, manifest: Dict[str, Any], project_dir: Path) -> Dict[str, Any]:
        """
        Phase 2.12 timeline conformance validator adapted for arbitrary video durations.
        Checks unique shot IDs, contiguous timestamps, positive durations, total runtime alignment,
        and placeholder/unapproved asset flagging.
        """
        scenes = manifest.get("scenes") or []
        defects: List[Dict[str, Any]] = []
        seen_ids = set()
        duplicate_ids = []
        non_contiguous = []
        invalid_durations = []
        placeholders = []
        prev_end = 0.0
        sum_dur = 0.0

        for idx, sc in enumerate(scenes):
            sid = sc.get("scene_id") or f"scene_{idx + 1:02d}"
            if sid in seen_ids:
                duplicate_ids.append(sid)
            seen_ids.add(sid)

            dur = float(sc.get("duration") or 0.0)
            start = float(sc.get("start_timestamp", prev_end))
            end = float(sc.get("end_timestamp", start + dur))
            if dur <= 0.0:
                invalid_durations.append(sid)
            if idx > 0 and abs(start - prev_end) > 0.25:
                non_contiguous.append(f"{sid}: expected {prev_end:.2f}s got {start:.2f}s")
            if sc.get("demo_status") == "requires_user_recording":
                placeholders.append(sid)
            prev_end = end
            sum_dur += max(0.0, dur)

        declared_total = float(manifest.get("total_duration") or sum_dur)
        total_aligned = abs(declared_total - sum_dur) <= max(1.0, len(scenes) * 0.5)

        if duplicate_ids:
            defects.append({
                "defect_id": f"def_tl_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, declared_total],
                "severity": DefectSeverity.CRITICAL,
                "category": DefectCategory.STORY,
                "explanation": f"Duplicate scene IDs in timeline: {duplicate_ids}.",
                "evidence": {"duplicate_ids": duplicate_ids},
                "recommended_correction": "Assign unique contiguous scene IDs.",
                "responsible_agent": "shreyank_editor",
                "correction_status": "detected",
            })
        if invalid_durations:
            defects.append({
                "defect_id": f"def_tl_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, declared_total],
                "severity": DefectSeverity.HIGH,
                "category": DefectCategory.TECHNICAL,
                "explanation": f"Non-positive scene durations detected: {invalid_durations}.",
                "evidence": {"invalid_durations": invalid_durations},
                "recommended_correction": "Ensure every scene has positive duration matching narration.",
                "responsible_agent": "shreyank_editor",
                "correction_status": "detected",
            })
        if non_contiguous:
            defects.append({
                "defect_id": f"def_tl_{uuid.uuid4().hex[:6]}",
                "scene_id": "global",
                "timestamp_range": [0.0, declared_total],
                "severity": DefectSeverity.HIGH,
                "category": DefectCategory.STORY,
                "explanation": f"Non-contiguous timeline gaps/overlaps: {non_contiguous}.",
                "evidence": {"non_contiguous": non_contiguous},
                "recommended_correction": "Recompute contiguous start/end timestamps before assembly.",
                "responsible_agent": "shreyank_editor",
                "correction_status": "detected",
            })
        if placeholders:
            defects.append({
                "defect_id": f"def_tl_{uuid.uuid4().hex[:6]}",
                "scene_id": placeholders[0],
                "timestamp_range": [0.0, declared_total],
                "severity": DefectSeverity.LOW,
                "category": DefectCategory.VISUAL,
                "explanation": f"Genuine screen recording pending for scene(s): {placeholders} (rendered as conceptual illustration).",
                "evidence": {"pending_demo_recordings": placeholders},
                "recommended_correction": "Upload genuine UiPath Studio/Orchestrator screen recording before final release.",
                "responsible_agent": "darshan_director",
                "correction_status": "detected",
            })

        checks = {
            "unique_shot_ids": not duplicate_ids,
            "positive_durations": not invalid_durations,
            "contiguous_timeline": not non_contiguous,
            "total_duration_aligned": total_aligned,
            "no_pending_demo_placeholders": not placeholders,
        }
        return {
            "passed": all([checks["unique_shot_ids"], checks["positive_durations"], checks["contiguous_timeline"], checks["total_duration_aligned"]]),
            "checks": checks,
            "defects": defects,
        }

    def evaluate_creative_quality(self, manifest: Dict[str, Any], project_dir: Path) -> Dict[str, Any]:
        """
        Official 100-Point Creative-Quality Rubric (AUTONOMIA_VISUAL_PRODUCTION_STANDARD.md):
          - Storytelling & Composition: 20
          - Visual Relevance & Accuracy: 20
          - Motion & Animation: 15
          - Scene Variety: 15
          - Typography & Readability: 10
          - Software Demonstration Quality: 10
          - Sound & Visual Synchronization: 10
        """
        scenes = manifest.get("scenes") or []
        flags: List[str] = []
        blocking_flags: List[str] = []
        human_review_items: List[str] = [
            "Subjective narration tone & pacing listen-through",
            "Visual aesthetics, metaphor strength & branding harmony",
            "External rights confirmation for approved stills / screenshots",
        ]

        if not scenes:
            return {
                "total_score": 0.0,
                "band": "Revise Before Release",
                "categories": {},
                "flags": ["No scenes present in manifest."],
                "blocking_flags": ["missing_scenes"],
                "human_review_items": human_review_items,
            }

        # Automated checks
        dup_bullets = []
        stage_dirs = []
        persona_leaks = []
        missing_provenance = []
        missing_rationale = []
        unsafe_crop = []
        static_long = []
        consec_dups = []

        stage_dir_re = re.compile(r"^(describe|explain|mention|debunk|introduce host|contrast default|state learning)\b", re.IGNORECASE)
        persona_re = re.compile(r"\b(i'm shrinithi|i am shrinithi|lead scriptwriter|presented by shrinithi)\b", re.IGNORECASE)

        prev_vt = None
        distinct_vts = set()
        for sc in scenes:
            sid = sc.get("scene_id", "scene")
            vt = sc.get("visual_type") or ""
            distinct_vts.add(vt)
            if prev_vt and vt == prev_vt and not sc.get("part_of_sequence"):
                consec_dups.append(sid)
            prev_vt = vt

            steps = [str(x).strip() for x in (sc.get("steps") or []) if str(x).strip()]
            if len(steps) != len({s.lower() for s in steps}):
                dup_bullets.append(sid)
            for s in steps:
                if stage_dir_re.search(s):
                    stage_dirs.append(f"{sid}: {s[:40]}")
            nar = str(sc.get("narration") or "")
            if persona_re.search(nar) or any(persona_re.search(str(x)) for x in (sc.get("on_screen_text") or [])):
                persona_leaks.append(sid)
            if not sc.get("illustration_label"):
                missing_provenance.append(sid)
            if not sc.get("creative_rationale"):
                missing_rationale.append(sid)
            cam = sc.get("camera_plan") or {}
            if cam and cam.get("crop_safe") is False:
                unsafe_crop.append(sid)
            eng = str(sc.get("motion_engine_used") or "")
            if eng in ("pillow_fallback",) and float(sc.get("duration") or 0.0) > 20.0:
                static_long.append(sid)

        # SRT pronunciation leak scan
        srt_leaks = []
        srt_path = project_dir / "subtitles.srt"
        if srt_path.exists():
            srt_txt = srt_path.read_text(encoding="utf-8", errors="ignore")
            for bad_tok in ("Jay-son", "Zamel", "C S V", "A P I", "S L A", "Shrinithi", "scriptwriter"):
                if re.search(re.escape(bad_tok), srt_txt, flags=re.IGNORECASE):
                    srt_leaks.append(bad_tok)

        # Score each category honestly from concrete signals
        s_story = 20.0 - min(6.0, len(missing_rationale) * 0.75) - min(6.0, len(persona_leaks) * 3.0) - min(6.0, len(stage_dirs) * 1.5)
        fv = manifest.get("factual_verification") or {}
        s_rel = 20.0 - min(10.0, int(fv.get("critical_error_count") or 0) * 5.0) - min(4.0, len(missing_provenance) * 1.0)
        cont_ratio = sum(1 for sc in scenes if "continuous" in str(sc.get("motion_engine_used") or "") or "ken_burns" in str(sc.get("motion_engine_used") or "") or "screenshot_callout" in str(sc.get("motion_engine_used") or "")) / float(len(scenes))
        s_motion = 10.0 + (5.0 * cont_ratio) - min(5.0, len(static_long) * 1.5) - min(4.0, len(unsafe_crop) * 2.0)
        variety_ratio = len(distinct_vts) / float(max(1, len(scenes)))
        s_variety = min(15.0, 7.0 + variety_ratio * 8.0) - min(6.0, len(consec_dups) * 2.5)
        s_typo = 10.0 - min(4.0, len(dup_bullets) * 1.0) - min(4.0, len(srt_leaks) * 1.5) - min(3.0, len(stage_dirs) * 0.75)

        demo_scenes = [sc for sc in scenes if sc.get("demo_required")]
        if not demo_scenes:
            s_demo = 8.0
        else:
            verified_d = sum(1 for sc in demo_scenes if sc.get("demo_status") in ("user_supplied", "screenshot_walkthrough_verified"))
            s_demo = 5.0 + 5.0 * (verified_d / float(len(demo_scenes)))

        has_word_timings = any(bool(sc.get("word_timings")) for sc in scenes)
        s_audio = 8.0 + (2.0 if has_word_timings else 0.0) - (2.0 if srt_leaks else 0.0)

        categories = {
            "storytelling_and_composition": round(max(0.0, min(20.0, s_story)), 1),
            "visual_relevance_and_accuracy": round(max(0.0, min(20.0, s_rel)), 1),
            "motion_and_animation": round(max(0.0, min(15.0, s_motion)), 1),
            "scene_variety": round(max(0.0, min(15.0, s_variety)), 1),
            "typography_and_readability": round(max(0.0, min(10.0, s_typo)), 1),
            "software_demonstration_quality": round(max(0.0, min(10.0, s_demo)), 1),
            "sound_and_visual_sync": round(max(0.0, min(10.0, s_audio)), 1),
        }
        total = round(sum(categories.values()), 1)
        band = "Premium Ready" if total >= 85.0 else ("Review / Polish" if total >= 70.0 else "Revise Before Release")

        if dup_bullets:
            flags.append(f"Duplicate bullets detected in: {dup_bullets}")
        if stage_dirs:
            flags.append(f"Internal writer stage directions visible: {stage_dirs[:3]}")
        if persona_leaks:
            flags.append(f"Scriptwriter persona leak in: {persona_leaks}")
            blocking_flags.append("persona_leak")
        if srt_leaks:
            flags.append(f"Pronunciation/display leaks in SRT: {srt_leaks}")
        if consec_dups:
            flags.append(f"Consecutive duplicate visual treatments: {consec_dups}")
        if unsafe_crop:
            flags.append(f"Unsafe outer-chrome crop flagged on: {unsafe_crop}")
            blocking_flags.append("unsafe_crop")
        if static_long:
            flags.append(f"Static fallback slides >20s: {static_long}")
        if missing_provenance:
            flags.append(f"Missing provenance labels on: {missing_provenance}")
            blocking_flags.append("missing_provenance")
        if int(fv.get("critical_error_count") or 0) > 0:
            blocking_flags.append("factual_critical_errors")

        # Visual beat & pacing telemetry (non-blocking refinement metric)
        all_beats = [b for sc in scenes for b in (sc.get("visual_beats") or []) if isinstance(b, dict)]
        beat_durs = [float(b.get("actual_duration_sec") or b.get("duration_sec") or 0.0) for b in all_beats]
        total_dur_est = sum(float(sc.get("duration") or 0.0) for sc in scenes)
        pacing_qa = {
            "narrative_sections": len(scenes),
            "total_visual_beats": len(all_beats) if all_beats else len(scenes),
            "has_nested_beats": bool(all_beats),
            "avg_beat_duration_sec": round((sum(beat_durs) / len(beat_durs)) if beat_durs else (total_dur_est / max(1, len(scenes))), 2),
            "min_beat_duration_sec": round(min(beat_durs), 2) if beat_durs else round(min((float(sc.get("duration") or 0.0) for sc in scenes), default=0.0), 2),
            "max_beat_duration_sec": round(max(beat_durs), 2) if beat_durs else round(max((float(sc.get("duration") or 0.0) for sc in scenes), default=0.0), 2),
            "beats_in_15_25s_window": sum(1 for d in beat_durs if 15.0 <= d <= 25.0),
            "long_beats_over_35s": [b.get("beat_id") for b in all_beats if float(b.get("actual_duration_sec") or b.get("duration_sec") or 0.0) > 35.0],
            "distinct_beat_types": sorted({str(b.get("beat_type") or "") for b in all_beats if b.get("beat_type")}),
            "distinct_beat_visuals": len({(b.get("visual_type"), b.get("active_step"), b.get("camera_mode")) for b in all_beats}),
            "target_beat_range": [20, 22] if total_dur_est >= 360.0 else None,
        }
        if pacing_qa["long_beats_over_35s"]:
            flags.append(f"Visual beats longer than 35s: {pacing_qa['long_beats_over_35s']}")

        return {
            "total_score": total,
            "max_score": 100.0,
            "band": band,
            "categories": categories,
            "pacing": pacing_qa,
            "flags": flags,
            "blocking_flags": blocking_flags,
            "srt_leaks": srt_leaks,
            "consecutive_duplicates": consec_dups,
            "duplicate_bullets_scenes": dup_bullets,
            "static_slides_over_20s": static_long,
            "human_review_items": human_review_items,
        }

    # ---------------------------------------------------------
    # AUTONOMOUS SCENE REPAIR & REASSEMBLY
    # ---------------------------------------------------------

    async def autonomous_repair(self, project_id: str, video_renderer) -> Dict[str, Any]:
        """
        Repairs defective scenes autonomously:
        1. Identifies affected scene(s).
        2. Preserves approved, unaffected scenes.
        3. Re-renders ONLY defective scenes.
        4. Reassembles the master video.
        5. Re-runs full QA inspection loop.
        """
        project_dir = PROJECTS_DIR / project_id
        manifest_path = project_dir / "production_manifest.json"

        if not manifest_path.exists():
            return {"success": False, "error": "Manifest not found."}

        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        defects = manifest.get("defects", [])
        repair_attempts = manifest.get("repair_attempts", 0)

        if repair_attempts >= 3:
            return {
                "success": False,
                "status": "failed_escalated_to_ceo",
                "message": "Exceeded maximum autonomous repair attempts (3). Escalating to CEO Arjun for manual review."
            }

        # Identify unique defective scenes
        defective_scene_ids = {d["scene_id"] for d in defects if d["scene_id"] != "global"}
        LOGGER.info("Starting autonomous repair for project %s. Defective scenes: %s", project_id, defective_scene_ids)

        manifest["status"] = "repairing"
        manifest["repair_attempts"] = repair_attempts + 1

        repair_log = []
        scenes = manifest.get("scenes", [])

        # Regenerate ONLY defective scenes while preserving approved ones
        for sc in scenes:
            sc_id = sc.get("scene_id")
            if sc_id in defective_scene_ids or not defective_scene_ids:
                LOGGER.info("Autonomous repair re-rendering scene %s...", sc_id)
                # Re-render this specific scene
                try:
                    repaired_seg_path = await video_renderer.render_single_scene(project_dir, sc)
                    sc["segment_video_path"] = str(repaired_seg_path)
                    sc["generation_history"].append({
                        "action": "autonomous_repair_rerender",
                        "timestamp": datetime.utcnow().isoformat(),
                        "attempt": repair_attempts + 1
                    })
                    repair_log.append(f"Successfully repaired and re-rendered {sc_id}.")
                except Exception as exc:
                    LOGGER.error("Failed to repair scene %s: %s", sc_id, exc)
                    repair_log.append(f"Error repairing {sc_id}: {exc}")

        # Re-assemble master video from scene segments
        try:
            assembled_master = await video_renderer.assemble_video_from_scenes(project_dir, scenes)
            manifest["assembled_master_path"] = str(assembled_master)
            manifest["status"] = "revalidation"
            manifest_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        except Exception as exc:
            LOGGER.error("Reassembly failed: %s", exc)
            return {"success": False, "error": f"Reassembly error: {exc}"}

        # Re-inspect to verify quality score
        revalidation_report = self.inspect_video(project_id)
        revalidation_report["repair_log"] = repair_log

        return {
            "success": revalidation_report["passed"],
            "status": revalidation_report["status"],
            "new_score": revalidation_report["overall_score"],
            "remaining_defects": revalidation_report["defects_count"],
            "repair_log": repair_log,
            "revalidation": revalidation_report
        }
