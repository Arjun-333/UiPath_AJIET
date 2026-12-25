import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText, Upload, X, Sparkles, CheckCircle2, Palette, Music2,
  ArrowRight, ArrowLeft, Loader2, Play, Eye, AlertCircle, Download, Bell,
} from 'lucide-react';

interface MediaOption {
  id: string;
  label: string;
}

interface VibePreset {
  id: string;
  label: string;
  tagline: string;
  description: string;
  is_light: boolean;
  music_mood: string;
  music_label: string;
  swatches: string[];
  preview_url: string;
}

interface ProgressState {
  project_id: string;
  percent: number;
  stage: string;
  message: string;
  status: 'idle' | 'running' | 'completed' | 'failed' | 'awaiting_approval';
  master_16x9?: string;
  download_url?: string;
  download_filename?: string;
  size_mb?: number;
  vibe_label?: string;
  queue_position?: number;
  max_parallel?: number;
  error?: string;
}

interface Props {
  onClose: () => void;
  onCreated: (projectId: string) => void;
}

const DEFAULT_WPM = 145;

const FALLBACK_VIBES: VibePreset[] = [
  {
    id: 'obsidian_tech',
    label: 'Obsidian Tech',
    tagline: 'Sleek dark slate · crisp cyan · restrained amber accent',
    description: 'Balanced developer-tutorial aesthetic with dark non-orange header and subtle tech synth bed.',
    is_light: false,
    music_mood: 'tech_pulse',
    music_label: 'Subtle Tech Pulse',
    swatches: ['#070b13', '#111827', '#38bdf8', '#fa4616'],
    preview_url: '/assets/vibes/obsidian_tech.jpg',
  },
  {
    id: 'clean_studio',
    label: 'Clean Light Studio',
    tagline: 'Bright editorial white · slate ink · cobalt highlights',
    description: 'Airy daytime documentation feel paired with a calm acoustic chord bed.',
    is_light: true,
    music_mood: 'calm_acoustic',
    music_label: 'Calm Acoustic',
    swatches: ['#f8fafc', '#e2e8f0', '#0284c7', '#0f172a'],
    preview_url: '/assets/vibes/clean_studio.jpg',
  },
  {
    id: 'emerald_enterprise',
    label: 'Emerald Enterprise',
    tagline: 'Deep forest-slate · crisp emerald · champagne gold',
    description: 'Executive enterprise look ideal for ROI, Process Mining, and architecture briefings.',
    is_light: false,
    music_mood: 'corporate_warm',
    music_label: 'Corporate Warm',
    swatches: ['#061310', '#0f2922', '#10b981', '#eab308'],
    preview_url: '/assets/vibes/emerald_enterprise.jpg',
  },
  {
    id: 'midnight_indigo',
    label: 'Midnight Indigo AI',
    tagline: 'Deep indigo · electric violet · frosted ice cyan',
    description: 'Modern AI & RAG explainer mood with atmospheric neural synth harmonies.',
    is_light: false,
    music_mood: 'neural_ambient',
    music_label: 'Neural Ambient',
    swatches: ['#0b0e1e', '#171c3a', '#818cf8', '#67e8f9'],
    preview_url: '/assets/vibes/midnight_indigo.jpg',
  },
  {
    id: 'warm_editorial',
    label: 'Warm Editorial Sand',
    tagline: 'Soft parchment linen · espresso ink · terracotta & teal',
    description: 'Friendly storytelling aesthetic that stands out from typical dark-mode tech videos.',
    is_light: true,
    music_mood: 'editorial_soft',
    music_label: 'Soft Editorial',
    swatches: ['#faf5ee', '#efe6d8', '#c2410c', '#0f766e'],
    preview_url: '/assets/vibes/warm_editorial.jpg',
  },
  {
    id: 'cyber_teal_lab',
    label: 'Cyber Teal Lab',
    tagline: 'Deep ocean teal · luminous aqua · crisp coral pops',
    description: 'Energetic hands-on lab vibe for automation builds, APIs, and beginner tutorials.',
    is_light: false,
    music_mood: 'upbeat_synth',
    music_label: 'Upbeat Synth',
    swatches: ['#041418', '#0b2a31', '#14b8a6', '#fb7185'],
    preview_url: '/assets/vibes/cyber_teal_lab.jpg',
  },
];

const PIPELINE_STAGES = [
  { key: 'queued', label: 'Initialize project & word-count plan', minPct: 3 },
  { key: 'storyboard', label: 'Build scenes & visual beat plan', minPct: 7 },
  { key: 'tts', label: 'Synthesize voice narration & timings', minPct: 12 },
  { key: 'render', label: 'Render 1080p animated scenes', minPct: 42 },
  { key: 'mix', label: 'Mix vibe music bed & burn subtitles', minPct: 84 },
  { key: 'manifest', label: 'Save production manifest & metadata', minPct: 95 },
  { key: 'completed', label: 'Final video ready for review', minPct: 100 },
];

export const DraftScriptModal: React.FC<Props> = ({ onClose, onCreated }) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [mode, setMode] = useState<'paste' | 'upload'>('paste');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [draftText, setDraftText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [voice, setVoice] = useState('en-IN-NeerjaExpressiveNeural');
  const [selectedVibe, setSelectedVibe] = useState('obsidian_tech');
  const [previewModalVibe, setPreviewModalVibe] = useState<VibePreset | null>(null);
  const [targetMinutes, setTargetMinutes] = useState(5.0);
  const [attachOttoBumpers, setAttachOttoBumpers] = useState(true);
  const [autoDownload, setAutoDownload] = useState(true);
  const [runResearch, setRunResearch] = useState(true);
  const [downloadTriggered, setDownloadTriggered] = useState(false);
  const downloadedPidRef = useRef<string | null>(null);
  const [voices, setVoices] = useState<MediaOption[]>([]);
  const [vibes, setVibes] = useState<VibePreset[]>(FALLBACK_VIBES);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressState>({
    project_id: '',
    percent: 0,
    stage: 'idle',
    message: 'Preparing...',
    status: 'idle',
  });
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    fetch('/api/media/voices')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.voices) setVoices(data.voices);
      })
      .catch(() => {});

    fetch('/api/media/vibes')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.vibes) && data.vibes.length > 0) setVibes(data.vibes);
      })
      .catch(() => {});

    return () => {
      if (pollRef.current !== null) window.clearInterval(pollRef.current);
    };
  }, []);

  const targetWords = Math.round(Math.max(0.5, targetMinutes) * DEFAULT_WPM);
  const minTargetWords = Math.max(40, Math.round(targetWords * 0.9));
  const maxTargetWords = Math.round(targetWords * 1.1);
  const wordCount = draftText.trim() ? draftText.trim().split(/\s+/).length : 0;
  const estMinutes = wordCount > 0 ? Math.max(0.2, Math.round((wordCount / DEFAULT_WPM) * 10) / 10) : 0;
  const headingMatches = (draftText.match(/^\s*(?:#{1,3}\s+|(?:scene|section|chapter)\s*\d*\s*[:.\-–—]\s*)/gim) || []).length;

  const activeVibe = useMemo(
    () => vibes.find((v) => v.id === selectedVibe) || vibes[0],
    [vibes, selectedVibe],
  );

  const validateStep1 = () => {
    setError(null);
    if (!title.trim()) {
      setError('Please enter a video title.');
      return false;
    }
    if (mode === 'paste' && !draftText.trim()) {
      setError('Please paste your draft script narration.');
      return false;
    }
    if (mode === 'upload' && !file) {
      setError('Please choose a .txt, .md, or .json script file.');
      return false;
    }
    return true;
  };

  const createProject = async (): Promise<string> => {
    let res: Response;
    if (mode === 'upload' && file) {
      const form = new FormData();
      form.append('title', title.trim());
      form.append('topic', topic.trim());
      form.append('target_duration_minutes', String(targetMinutes));
      form.append('voice', voice);
      form.append('visual_style', selectedVibe);
      form.append('body_only', String(!attachOttoBumpers));
      form.append('run_research', String(runResearch));
      form.append('file', file);
      res = await fetch('/api/projects/from-draft/upload', { method: 'POST', body: form });
    } else {
      res = await fetch('/api/projects/from-draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          topic: topic.trim(),
          draft_text: draftText,
          target_duration_minutes: targetMinutes,
          voice,
          visual_style: selectedVibe,
          body_only: !attachOttoBumpers,
          run_research: runResearch,
        }),
      });
    }
    const body = await res.json();
    if (!res.ok) throw new Error(body.detail || 'Failed to create project from draft script.');
    window.dispatchEvent(new CustomEvent('autonomia_refresh_data'));
    return body.project_id;
  };

  const triggerBrowserDownload = (url: string, filename: string) => {
    try {
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || 'autonomia_video.mp4';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setDownloadTriggered(true);
    } catch {
      // mobile browsers may require a manual tap on the Download button
    }
  };

  const notifyReady = (pid: string, p: ProgressState) => {
    const dlUrl = p.download_url || `/api/projects/${pid}/download`;
    const fname = p.download_filename || `${pid}.mp4`;
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      try {
        new Notification('AUTONOMIA — Video Ready!', {
          body: `${fname}${p.size_mb ? ` (${p.size_mb} MB)` : ''} is ready to download.`,
        });
      } catch {
        // ignore notification errors on unsupported mobile contexts
      }
    }
    if (autoDownload && downloadedPidRef.current !== pid) {
      downloadedPidRef.current = pid;
      triggerBrowserDownload(dlUrl, fname);
    }
  };

  const startPolling = (pid: string) => {
    if (pollRef.current !== null) window.clearInterval(pollRef.current);
    const poll = async () => {
      try {
        const r = await fetch(`/api/projects/${pid}/progress`);
        if (!r.ok) return;
        const p: ProgressState = await r.json();
        setProgress(p);
        if (p.status === 'completed' || p.status === 'failed') {
          if (pollRef.current !== null) {
            window.clearInterval(pollRef.current);
            pollRef.current = null;
          }
          setBusy(false);
          if (p.status === 'completed') notifyReady(pid, p);
          window.dispatchEvent(new CustomEvent('autonomia_refresh_data'));
        }
      } catch {
        // retry on next tick
      }
    };
    poll();
    pollRef.current = window.setInterval(poll, 1500);
  };

  const handleGenerateNow = async (useAutoVibe = false) => {
    if (useAutoVibe && !validateStep1()) return;
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {});
    }
    setError(null);
    setDownloadTriggered(false);
    setBusy(true);
    setStep(3);
    setProgress({
      project_id: '',
      percent: 1,
      stage: 'queued',
      message: useAutoVibe
        ? 'Saving script, picking a balanced Light/Dark vibe & starting server render...'
        : 'Saving script, running research & preparing vibe assets...',
      status: 'running',
    });
    try {
      const pid = await createProject();
      setCreatedProjectId(pid);
      setProgress({
        project_id: pid,
        percent: 4,
        stage: 'queued',
        message: useAutoVibe
          ? `Launching auto-vibe render with ${voice} (max 2 parallel jobs on server)...`
          : `Launching render with "${activeVibe.label}" vibe & ${voice}...`,
        status: 'running',
      });
      const rr = await fetch(`/api/projects/${pid}/start-render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visual_style: useAutoVibe ? '' : selectedVibe,
          auto_vibe: useAutoVibe,
          voice,
          body_only: !attachOttoBumpers,
          attach_otto_bumpers: attachOttoBumpers,
          render_reel: false,
        }),
      });
      const rBody = await rr.json();
      if (!rr.ok) throw new Error(rBody.detail || 'Could not start render.');
      startPolling(pid);
    } catch (err: any) {
      setError(err?.message || 'Generation failed.');
      setProgress((prev) => ({ ...prev, status: 'failed', message: err?.message || 'Generation failed.' }));
      setBusy(false);
    }
  };

  const handleReviewFirst = async () => {
    setError(null);
    setBusy(true);
    try {
      const pid = await createProject();
      onCreated(pid);
    } catch (err: any) {
      setError(err?.message || 'Could not create project.');
      setBusy(false);
    }
  };

  const pct = Math.max(0, Math.min(100, Math.round(progress.percent)));

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header + 3-Step Indicator */}
        <div className="px-6 py-4 bg-black border-b border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#fa4616]" />
              <div>
                <h2 className="text-base font-bold text-white">Create Video From Draft Script</h2>
                <p className="text-[11px] text-slate-400">
                  Set length &amp; script → pick a visual vibe with real previews → track generation from 0% to 100%.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 text-[11px] font-bold">
            {[
              { n: 1, label: '1. Title, Draft & Length' },
              { n: 2, label: '2. Choose Visual Vibe' },
              { n: 3, label: '3. Generating (0–100%)' },
            ].map((s) => (
              <div
                key={s.n}
                className={`px-3 py-1.5 rounded-lg border text-center transition-colors ${
                  step === s.n
                    ? 'bg-sky-500/15 border-sky-400 text-sky-200'
                    : step > s.n
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-900 border-slate-800 text-slate-500'
                }`}
              >
                {s.label}
              </div>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-slate-200">
          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-950/50 border border-red-500/40 rounded-lg text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* STEP 1: DETAILS, LENGTH & DRAFT */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="font-bold text-slate-300">Video Title *</span>
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. UiPath Variables & Data Types Explained"
                    className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="font-bold text-slate-300">Topic / Research Keywords (optional)</span>
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Defaults to video title"
                    className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-sky-400"
                  />
                </label>
              </div>

              {/* Length -> Target Word Count Calculator */}
              <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <span className="font-bold text-white">Target Video Length</span>
                  <span className="font-mono text-sky-300 font-bold text-xs">
                    {targetMinutes.toFixed(1)} min ≈ {targetWords} spoken words ({minTargetWords}–{maxTargetWords}w)
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={20}
                  step={0.5}
                  value={targetMinutes}
                  onChange={(e) => setTargetMinutes(parseFloat(e.target.value))}
                  className="w-full accent-sky-400"
                />
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>1 min (Short ~145w)</span>
                  <span>
                    Actual script pacing scales at {DEFAULT_WPM} words/min
                    {mode === 'paste' && wordCount > 0 ? ` · Your draft: ${wordCount}w (~${estMinutes} min)` : ''}
                  </span>
                  <span>20 min (~2,900w)</span>
                </div>
              </div>

              {/* Mode Toggle */}
              <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800 w-fit">
                <button
                  type="button"
                  onClick={() => setMode('paste')}
                  className={`px-3 py-1.5 rounded font-bold text-xs ${mode === 'paste' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  Paste Draft Text
                </button>
                <button
                  type="button"
                  onClick={() => setMode('upload')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-bold text-xs ${mode === 'upload' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload .md / .txt / .json</span>
                </button>
              </div>

              {mode === 'paste' ? (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Use <code className="text-sky-300">## Scene Title</code> headings or blank-line paragraphs (or JSON).</span>
                    <span>
                      {wordCount}w / {targetWords}w target{headingMatches > 0 ? ` · ${headingMatches} sections` : ''}
                    </span>
                  </div>
                  <textarea
                    value={draftText}
                    onChange={(e) => setDraftText(e.target.value)}
                    rows={8}
                    placeholder={`## Scene 1 — Introduction\nWelcome back! In this tutorial we will build a clean automation...\n\n## Scene 2 — Core Concepts\nLet's break down how variables store data during execution...`}
                    className="w-full bg-black border border-slate-700 rounded-xl p-3 text-white font-mono text-[12px] leading-relaxed focus:outline-none focus:border-sky-400"
                  />
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-2 p-7 border-2 border-dashed border-slate-700 hover:border-sky-400 rounded-xl bg-black/50 cursor-pointer transition-colors">
                  <Upload className="w-6 h-6 text-sky-400" />
                  <span className="font-bold text-white">
                    {file ? file.name : 'Click to select a .md, .txt, or .json draft script'}
                  </span>
                  <span className="text-[11px] text-slate-400">UTF-8 encoded, max 2 MB</span>
                  <input
                    type="file"
                    accept=".txt,.md,.json"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                  />
                </label>
              )}

              {/* Voice + Toggles */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                <label className="space-y-1">
                  <span className="font-bold text-slate-300">Narration Voice</span>
                  <select
                    value={voice}
                    onChange={(e) => setVoice(e.target.value)}
                    className="w-full bg-black border border-slate-700 rounded-lg px-2.5 pr-8 py-2 text-white truncate"
                  >
                    {voices.length ? (
                      voices.map((v) => (
                        <option key={v.id} value={v.id}>{v.label}</option>
                      ))
                    ) : (
                      <>
                        <option value="en-US-AndrewMultilingualNeural">Andrew Multilingual (Warm &amp; Natural)</option>
                        <option value="en-IN-NeerjaExpressiveNeural">Neerja Expressive (IN Female)</option>
                      </>
                    )}
                  </select>
                </label>
                <div className="flex flex-col gap-2 p-2.5 bg-slate-900/70 border border-slate-800 rounded-lg">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={attachOttoBumpers} onChange={(e) => setAttachOttoBumpers(e.target.checked)} className="accent-sky-400" />
                    <span className="text-slate-200 font-semibold">Attach 10s Otto intro &amp; outro bumpers</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={autoDownload} onChange={(e) => setAutoDownload(e.target.checked)} className="accent-emerald-400" />
                    <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                      <Bell className="w-3 h-3 text-emerald-400" />
                      Auto-download MP4 &amp; notify when ready
                    </span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={runResearch} onChange={(e) => setRunResearch(e.target.checked)} className="accent-sky-400" />
                    <span className="text-slate-200 font-semibold">Verify claims with official documentation</span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: VIBE PICKER WITH REAL VISUAL PREVIEWS */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <Palette className="w-4 h-4 text-sky-400" />
                  <h3 className="text-sm font-bold text-white">Pick the Visual &amp; Audio Vibe for Your Video</h3>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  All previews are rendered live from our actual Chrome engine
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {vibes.map((v) => {
                  const active = v.id === selectedVibe;
                  return (
                    <div
                      key={v.id}
                      onClick={() => setSelectedVibe(v.id)}
                      className={`group rounded-xl overflow-hidden border-2 cursor-pointer transition-all bg-slate-900/70 ${
                        active
                          ? 'border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                          : 'border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="relative aspect-video bg-black overflow-hidden">
                        <img
                          src={v.preview_url}
                          alt={`${v.label} visual preview`}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                        />
                        {active && (
                          <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-sky-500 text-black text-[10px] font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Selected
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPreviewModalVibe(v);
                          }}
                          className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-black text-white opacity-80 group-hover:opacity-100"
                          title="Inspect full-size preview"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-white text-xs">{v.label}</span>
                          <div className="flex items-center gap-1">
                            {v.swatches.map((hex, i) => (
                              <span
                                key={i}
                                className="w-3 h-3 rounded-full border border-white/20"
                                style={{ backgroundColor: hex }}
                              />
                            ))}
                          </div>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-snug">{v.description}</p>
                        <div className="flex items-center gap-1.5 text-[10px] font-mono text-sky-300 pt-0.5">
                          <Music2 className="w-3 h-3" />
                          <span>Music Mood: {v.music_label}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STEP 3: LIVE 0% -> 100% GENERATION PROGRESS */}
          {step === 3 && (
            <div className="py-4 space-y-6">
              <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
                <div className="flex items-end justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
                      {progress.status === 'running' && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {progress.status === 'completed' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                      <span>
                        {progress.status === 'completed'
                          ? 'Generation Complete'
                          : progress.status === 'failed'
                          ? 'Generation Failed'
                          : `Generating · ${activeVibe.label} Vibe`}
                      </span>
                    </div>
                    <p className="text-sm text-slate-200 font-semibold">{progress.message}</p>
                  </div>
                  <div className="text-4xl font-black font-mono text-white tabular-nums">{pct}%</div>
                </div>

                {/* Progress Bar */}
                <div className="w-full h-4 rounded-full bg-black border border-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 rounded-full ${
                      progress.status === 'failed'
                        ? 'bg-red-500'
                        : progress.status === 'completed'
                        ? 'bg-gradient-to-r from-emerald-500 to-teal-400'
                        : 'bg-gradient-to-r from-sky-500 via-indigo-400 to-[#fa4616]'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Stage Checklist */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-2">
                  {PIPELINE_STAGES.map((st) => {
                    const done = progress.status === 'completed' || pct >= st.minPct + (st.key === 'completed' ? 0 : 6);
                    const active = !done && progress.stage === st.key && progress.status === 'running';
                    return (
                      <div
                        key={st.key}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-[11px] font-semibold ${
                          done
                            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                            : active
                            ? 'bg-sky-500/15 border-sky-400/60 text-sky-200'
                            : 'bg-black/40 border-slate-800 text-slate-500'
                        }`}
                      >
                        {done ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : active ? (
                          <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
                        ) : (
                          <span className="w-3.5 h-3.5 rounded-full border border-slate-700 shrink-0" />
                        )}
                        <span>{st.label}</span>
                      </div>
                    );
                  })}
                </div>

                {progress.status === 'completed' && createdProjectId && (
                  <div className="pt-3 flex items-center justify-between flex-wrap gap-3 border-t border-slate-800">
                    <div className="space-y-0.5">
                      <span className="text-emerald-300 font-semibold block">
                        Your video ({progress.vibe_label || activeVibe.label} vibe{progress.size_mb ? ` · ${progress.size_mb} MB` : ''}) is ready!
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {downloadTriggered
                          ? 'Auto-download triggered — use the button below if your browser paused it.'
                          : 'Tap Download MP4 to save the full 1080p video to your device.'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={progress.download_url || `/api/projects/${createdProjectId}/download`}
                        download={progress.download_filename || `${createdProjectId}.mp4`}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#fa4616] hover:bg-orange-500 text-white font-bold text-xs"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download MP4</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onCreated(createdProjectId)}
                        className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Open Project</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3 bg-black border-t border-slate-800 flex items-center justify-between gap-3">
          <div className="text-[11px] text-slate-400">
            {step === 1 && <span>Preserves your narration verbatim · target {targetWords}w for {targetMinutes.toFixed(1)} min.</span>}
            {step === 2 && <span>Selected vibe: <strong className="text-white">{activeVibe.label}</strong> ({activeVibe.music_label})</span>}
            {step === 3 && createdProjectId && <span className="font-mono">Project: {createdProjectId}</span>}
          </div>

          <div className="flex items-center gap-2">
            {step === 1 && (
              <>
                <button type="button" onClick={onClose} className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs">
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep1()) setStep(2);
                  }}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold"
                >
                  <span>Pick Vibe</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateNow(true)}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-[#fa4616] hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>One-Click Auto-Generate</span>
                </button>
              </>
            )}

            {step === 2 && (
              <>
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  disabled={busy}
                  className="flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <button
                  type="button"
                  onClick={handleReviewFirst}
                  disabled={busy}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold"
                >
                  Review Storyboard First
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateNow(false)}
                  disabled={busy}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-[#fa4616] hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Start Generating Video</span>
                </button>
              </>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs"
              >
                {progress.status === 'running' ? 'Run in Background' : 'Close'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Full-Size Vibe Preview Lightbox */}
      {previewModalVibe && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-6"
          onClick={() => setPreviewModalVibe(null)}
        >
          <div
            className="max-w-5xl w-full bg-slate-950 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-3 bg-black border-b border-slate-800">
              <div>
                <h4 className="text-sm font-bold text-white">{previewModalVibe.label} — Full Preview</h4>
                <p className="text-[11px] text-slate-400">{previewModalVibe.tagline} · Music: {previewModalVibe.music_label}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewModalVibe(null)}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <img src={previewModalVibe.preview_url} alt={previewModalVibe.label} className="w-full h-auto" />
          </div>
        </div>
      )}
    </div>
  );
};
