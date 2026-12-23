import React, { useEffect, useState } from 'react';
import { FileText, Upload, X, Sparkles, CheckCircle2 } from 'lucide-react';

interface MediaOption {
  id: string;
  label: string;
}

interface Props {
  onClose: () => void;
  onCreated: (projectId: string) => void;
}

export const DraftScriptModal: React.FC<Props> = ({ onClose, onCreated }) => {
  const [mode, setMode] = useState<'paste' | 'upload'>('paste');
  const [title, setTitle] = useState('');
  const [topic, setTopic] = useState('');
  const [draftText, setDraftText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [voice, setVoice] = useState('en-US-ChristopherNeural');
  const [visualStyle, setVisualStyle] = useState('educational_documentary');
  const [targetMinutes, setTargetMinutes] = useState('7.5');
  const [bodyOnly, setBodyOnly] = useState(true);
  const [runResearch, setRunResearch] = useState(true);
  const [voices, setVoices] = useState<MediaOption[]>([]);
  const [styles, setStyles] = useState<MediaOption[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/media/voices')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.voices) setVoices(data.voices);
        if (data?.visual_styles) setStyles(data.visual_styles);
      })
      .catch(() => {});
  }, []);

  const wordCount = draftText.trim() ? draftText.trim().split(/\s+/).length : 0;
  const estMinutes = wordCount > 0 ? Math.max(0.2, Math.round((wordCount / 145) * 10) / 10) : 0;
  const headingMatches = (draftText.match(/^\s*(?:#{1,3}\s+|(?:scene|section|chapter)\s*\d*\s*[:.\-–—]\s*)/gim) || []).length;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError('Please enter a video title.');
      return;
    }
    if (mode === 'paste' && !draftText.trim()) {
      setError('Please paste your draft script narration.');
      return;
    }
    if (mode === 'upload' && !file) {
      setError('Please choose a .txt, .md, or .json script file.');
      return;
    }

    setBusy(true);
    try {
      let res: Response;
      if (mode === 'upload' && file) {
        const form = new FormData();
        form.append('title', title.trim());
        form.append('topic', topic.trim());
        form.append('target_duration_minutes', targetMinutes || '7.5');
        form.append('voice', voice);
        form.append('visual_style', visualStyle);
        form.append('body_only', String(bodyOnly));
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
            target_duration_minutes: parseFloat(targetMinutes) || 7.5,
            voice,
            visual_style: visualStyle,
            body_only: bodyOnly,
            run_research: runResearch,
          }),
        });
      }
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to create project from draft script.');
      window.dispatchEvent(new CustomEvent('autonomia_refresh_data'));
      onCreated(body.project_id);
    } catch (err: any) {
      setError(err?.message || 'Could not import draft script.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-black border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <FileText className="w-5 h-5 text-[#fa4616]" />
            <div>
              <h2 className="text-base font-bold text-white">Start From Draft Script</h2>
              <p className="text-[11px] text-slate-400">
                Paste narration or upload <span className="font-mono">.md / .txt / .json</span> — auto-plans sections &amp; visual beats before rendering.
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

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-slate-200">
          {error && (
            <div className="p-3 bg-red-950/50 border border-red-500/40 rounded-lg text-red-300">{error}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-300">Video Title *</span>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Enterprise RAG & Context Grounding Explained"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#fa4616]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-300">Research Topic / Keywords (optional)</span>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Defaults to video title"
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#fa4616]"
              />
            </label>
          </div>

          {/* Mode Toggle */}
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800 w-fit">
            <button
              type="button"
              onClick={() => setMode('paste')}
              className={`px-3 py-1.5 rounded font-bold text-xs ${mode === 'paste' ? 'bg-[#fa4616] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              Paste Draft Text
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded font-bold text-xs ${mode === 'upload' ? 'bg-[#fa4616] text-white' : 'text-slate-400 hover:text-white'}`}
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload .md / .txt / .json</span>
            </button>
          </div>

          {mode === 'paste' ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                <span>Use <code className="text-sky-300">## Section Title</code> headings or blank-line paragraphs (or paste JSON).</span>
                <span>
                  {wordCount}w • ~{estMinutes} min{headingMatches > 0 ? ` • ${headingMatches} sections` : ''}
                </span>
              </div>
              <textarea
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                rows={10}
                placeholder={`## 1. The Grounding Problem\nLarge language models sound confident even when guessing about private company policies...\n\n## 2. Document Collection & Extraction\nStage one collects authoritative PDFs inside Orchestrator storage buckets...`}
                className="w-full bg-black border border-slate-700 rounded-xl p-3 text-white font-mono text-[12px] leading-relaxed focus:outline-none focus:border-[#fa4616]"
              />
            </div>
          ) : (
            <label className="flex flex-col items-center justify-center gap-2 p-8 border-2 border-dashed border-slate-700 hover:border-[#fa4616] rounded-xl bg-black/50 cursor-pointer transition-colors">
              <Upload className="w-6 h-6 text-[#fa4616]" />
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

          {/* Voice / Style / Duration */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="font-bold text-slate-300">Voice</span>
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
                  <option value="en-US-ChristopherNeural">Christopher (US Male)</option>
                )}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-300">Visual Style</span>
              <select
                value={visualStyle}
                onChange={(e) => setVisualStyle(e.target.value)}
                className="w-full bg-black border border-slate-700 rounded-lg px-2.5 py-2 text-white"
              >
                {styles.length ? (
                  styles.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))
                ) : (
                  <option value="educational_documentary">Educational Documentary (Hybrid)</option>
                )}
              </select>
            </label>
            <label className="space-y-1">
              <span className="font-bold text-slate-300">Target Minutes</span>
              <input
                type="number"
                step="0.5"
                min="1"
                max="30"
                value={targetMinutes}
                onChange={(e) => setTargetMinutes(e.target.value)}
                className="w-full bg-black border border-slate-700 rounded-lg px-3 py-2 text-white font-mono"
              />
            </label>
          </div>

          {/* Workflow Toggles */}
          <div className="flex flex-wrap gap-4 p-3 bg-slate-900/70 border border-slate-800 rounded-xl">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={bodyOnly} onChange={(e) => setBodyOnly(e.target.checked)} className="accent-[#fa4616]" />
              <span className="text-slate-200 font-semibold">Body-only YouTube (no forced intro/outro or AUTONOMIA branding)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={runResearch} onChange={(e) => setRunResearch(e.target.checked)} className="accent-[#fa4616]" />
              <span className="text-slate-200 font-semibold">Run documentation research &amp; factual check</span>
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-black border-t border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Preserves your draft verbatim — review or request optional improvements in Pre-Production Studio.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busy}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-[#fa4616] hover:bg-orange-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{busy ? 'Creating Plan...' : 'Create & Open Storyboard'}</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
