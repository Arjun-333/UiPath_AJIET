"""
Subtitle Generator for Project Autonomia.
Generates compliant SRT and styled ASS (SubStation Alpha) subtitle files.
Prefers actual TTS word-boundary timestamps (`scene["word_timings"]`) when
available, falling back cleanly to balanced proportional sentence chunks.
"""

from pathlib import Path
import textwrap
from typing import Any, Dict, List


class SubtitleGenerator:
    @staticmethod
    def format_timestamp_srt(seconds: float) -> str:
        seconds = max(0.0, float(seconds))
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        millis = int(round((seconds - int(seconds)) * 1000))
        if millis >= 1000:
            secs += 1
            millis = 0
        if secs >= 60:
            minutes += 1
            secs = 0
        return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"

    @staticmethod
    def format_timestamp_ass(seconds: float) -> str:
        seconds = max(0.0, float(seconds))
        hours = int(seconds // 3600)
        minutes = int((seconds % 3600) // 60)
        secs = int(seconds % 60)
        centis = int(round((seconds - int(seconds)) * 100))
        if centis >= 100:
            secs += 1
            centis = 0
        if secs >= 60:
            minutes += 1
            secs = 0
        return f"{hours:d}:{minutes:02d}:{secs:02d}.{centis:02d}"

    @staticmethod
    def _wrap_cue_chunks(text: str, max_line_chars: int = 46, max_lines_per_cue: int = 2) -> List[str]:
        """Wraps narration into balanced 2-line subtitle cues under safe margin width."""
        cleaned = " ".join((text or "").split())
        if not cleaned:
            return []
        wrapped_lines = textwrap.wrap(cleaned, width=max_line_chars, break_long_words=True, break_on_hyphens=True)
        return [
            "\n".join(wrapped_lines[i:i + max_lines_per_cue])
            for i in range(0, len(wrapped_lines), max_lines_per_cue)
        ]

    @staticmethod
    def _group_word_timings(
        word_timings: List[Dict[str, Any]],
        max_words: int = 10,
        max_line_chars: int = 46,
    ) -> List[List[Dict[str, Any]]]:
        """Groups word-boundary entries into readable subtitle phrases."""
        groups: List[List[Dict[str, Any]]] = []
        current: List[Dict[str, Any]] = []
        cur_chars = 0
        for wt in word_timings:
            w = str(wt.get("text") or "").strip()
            if not w:
                continue
            projected = cur_chars + (1 if current else 0) + len(w)
            if current and (len(current) >= max_words or projected > max_line_chars * 2 - 4):
                groups.append(current)
                current = []
                cur_chars = 0
            current.append(wt)
            cur_chars += (1 if len(current) > 1 else 0) + len(w)
            if w.endswith((".", "?", "!")) and len(current) >= 4:
                groups.append(current)
                current = []
                cur_chars = 0
        if current:
            groups.append(current)
        return groups

    @classmethod
    def generate_srt(cls, scenes: List[Dict[str, Any]], output_path: str | Path) -> Path:
        out_p = Path(output_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)

        current_time = 0.0
        cue_index = 1
        lines: List[str] = []
        prev_end = 0.0

        for scene in scenes:
            duration = float(scene.get("duration", 5.0))
            word_timings = scene.get("word_timings") or []

            if word_timings:
                groups = cls._group_word_timings(word_timings, max_words=10, max_line_chars=46)
                for grp in groups:
                    raw_start = current_time + float(grp[0].get("offset_sec", 0.0))
                    last = grp[-1]
                    raw_end = current_time + float(last.get("offset_sec", 0.0)) + float(last.get("duration_sec", 0.25))
                    cue_start = max(prev_end, raw_start)
                    cue_end = min(current_time + duration, max(cue_start + 0.35, raw_end))
                    cue_text = " ".join(str(w.get("text", "")).strip() for w in grp)
                    wrapped = "\n".join(textwrap.wrap(cue_text, width=46, break_long_words=True)[:2])
                    lines.append(
                        f"{cue_index}\n{cls.format_timestamp_srt(cue_start)} --> {cls.format_timestamp_srt(cue_end)}\n{wrapped}\n\n"
                    )
                    cue_index += 1
                    prev_end = cue_end
                current_time += duration
                continue

            text = scene.get("narration", scene.get("title", ""))
            cues = cls._wrap_cue_chunks(text)
            if not cues:
                current_time += duration
                continue

            total_chars = max(1, sum(len(c) for c in cues))
            cue_start = max(prev_end, current_time)
            for c_idx, cue_text in enumerate(cues):
                if c_idx == len(cues) - 1:
                    cue_end = current_time + duration
                else:
                    cue_dur = duration * (len(cue_text) / total_chars)
                    cue_end = min(current_time + duration, cue_start + max(0.4, cue_dur))
                lines.append(
                    f"{cue_index}\n{cls.format_timestamp_srt(cue_start)} --> {cls.format_timestamp_srt(cue_end)}\n{cue_text}\n\n"
                )
                cue_index += 1
                cue_start = cue_end
                prev_end = cue_end

            current_time += duration

        out_p.write_text("".join(lines), encoding="utf-8")
        return out_p

    @classmethod
    def generate_srt_from_scenes(cls, scenes: List[Dict[str, Any]], output_path: str | Path) -> Path:
        return cls.generate_srt(scenes, output_path)

    @classmethod
    def generate_ass(
        cls,
        scenes: List[Dict[str, Any]],
        output_path: str | Path,
        width: int = 1920,
        height: int = 1080,
        chunk_words: int = 4,
        margin_v: int = 68,
        font_size: int = 42,
    ) -> Path:
        r"""
        Generates a styled SubStation Alpha (.ass) subtitle file with dynamic chunks
        and karaoke-style active-word color highlighting (\kf).
        Uses real TTS word_timings when available.
        """
        out_p = Path(output_path)
        out_p.parent.mkdir(parents=True, exist_ok=True)

        header = (
            "[Script Info]\n"
            "ScriptType: v4.00+\n"
            f"PlayResX: {width}\n"
            f"PlayResY: {height}\n"
            "WrapStyle: 2\n"
            "ScaledBorderAndShadow: yes\n\n"
            "[V4+ Styles]\n"
            "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, "
            "Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, "
            "Alignment, MarginL, MarginR, MarginV, Encoding\n"
            f"Style: Default,Ubuntu,{font_size},&H00FFFFFF,&H0000A5FF,&H00140F0A,&H96080C14,"
            f"-1,0,0,0,100,100,0,0,1,3,1.5,2,60,60,{margin_v},1\n\n"
            "[Events]\n"
            "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text\n"
        )

        events: List[str] = []
        current_time = 0.0
        prev_end = 0.0

        for scene in scenes:
            duration = float(scene.get("duration", 5.0))
            word_timings = scene.get("word_timings") or []

            if word_timings:
                for i in range(0, len(word_timings), chunk_words):
                    chunk = word_timings[i:i + chunk_words]
                    c_start = max(prev_end, current_time + float(chunk[0].get("offset_sec", 0.0)))
                    last = chunk[-1]
                    raw_end = current_time + float(last.get("offset_sec", 0.0)) + float(last.get("duration_sec", 0.25))
                    c_end = min(current_time + duration, max(c_start + 0.2, raw_end))
                    parts = []
                    for w in chunk:
                        word_str = str(w.get("text", "")).replace("{", "").replace("}", "")
                        k_cs = max(6, int(round(float(w.get("duration_sec", 0.2)) * 100)))
                        parts.append(f"{{\\kf{k_cs}}}{word_str}")
                    events.append(
                        f"Dialogue: 0,{cls.format_timestamp_ass(c_start)},{cls.format_timestamp_ass(c_end)},"
                        f"Default,,0,0,0,,{' '.join(parts)}\n"
                    )
                    prev_end = c_end
                current_time += duration
                continue

            spoken_dur = max(1.0, duration - 0.35)
            narration = (scene.get("narration") or scene.get("title") or "").strip()
            words = narration.split()

            if words:
                chunks = [words[i:i + chunk_words] for i in range(0, len(words), chunk_words)]
                t_per_chunk = spoken_dur / len(chunks)
                for c_idx, chunk in enumerate(chunks):
                    c_start = max(prev_end, current_time + c_idx * t_per_chunk)
                    c_end = current_time + min(spoken_dur, (c_idx + 1) * t_per_chunk)
                    k_cs = max(8, int(round((t_per_chunk / len(chunk)) * 100)))
                    karaoke_parts = [f"{{\\kf{k_cs}}}{w.replace('{', '').replace('}', '')}" for w in chunk]
                    events.append(
                        f"Dialogue: 0,{cls.format_timestamp_ass(c_start)},{cls.format_timestamp_ass(c_end)},"
                        f"Default,,0,0,0,,{' '.join(karaoke_parts)}\n"
                    )
                    prev_end = c_end

            current_time += duration

        out_p.write_text(header + "".join(events), encoding="utf-8")
        return out_p
