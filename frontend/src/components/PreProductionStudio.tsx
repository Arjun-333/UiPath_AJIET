import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileText,
  BookOpen,
  ShieldAlert,
  Layout,
  Upload,
  Mic,
  Palette,
  Play,
} from 'lucide-react';

interface Props {
  projectId: string;
  onClose: () => void;
}

interface MediaOption {
  id: string;
  label: string;
  description?: string;
  locale?: string;
}

export const PreProductionStudio: React.FC<Props> = ({ projectId, onClose }) => {
  const [plan, setPlan] = useState<any | null>(null);
  const [manifestQa, setManifestQa] = useState<any | null>(null);
  const [ocrStatus, setOcrStatus] = useState<{ available: boolean; reason?: string | null } | null>(null);
  const [imageProviders, setImageProviders] = useState<any[]>([]);
  const [sceneAssets, setSceneAssets] = useState<Record<string, any>>({});
  const [voices, setVoices] = useState<MediaOption[]>([]);
  const [styles, setStyles] = useState<MediaOption[]>([]);
  const [uipathStatus, setUipathStatus] = useState<{ available: boolean; reason?: string | null } | null>(null);
  const [tab, setTab] = useState<'research' | 'script' | 'facts' | 'storyboard' | 'qa'>('research');
  const [feedback, setFeedback] = useState('');
  const [annDraft, setAnnDraft] = useState<Record<string, { label: string; x: string; y: string; w: string; h: string }>>({});
  const [showReplaceDraft, setShowReplaceDraft] = useState(false);
  const [draftReplaceText, setDraftReplaceText] = useState('');
  const [voice, setVoice] = useState('en-US-ChristopherNeural');
  const [visualStyle, setVisualStyle] = useState('educational_documentary');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [planRes, optRes, capRes, manRes, assetsRes] = await Promise.all([
        fetch(`/api/projects/${projectId}/plan`),
        fetch('/api/media/voices'),
        fetch('/api/media/capabilities'),
        fetch(`/api/projects/${projectId}/manifest`),
        fetch(`/api/projects/${projectId}/assets`),
      ]);
      if (planRes.ok) {
        const p = await planRes.json();
        setPlan(p);
        setVoice(p.voice || 'en-US-ChristopherNeural');
        setVisualStyle(p.visual_style || 'educational_documentary');
      } else {
        setError('Production plan not generated yet for this project.');
      }
      if (optRes.ok) {
        const o = await optRes.json();
        setVoices(o.voices || []);
        setStyles(o.visual_styles || []);
        setUipathStatus(o.uipath_studio || null);
      }
      if (capRes.ok) {
        const c = await capRes.json();
        setOcrStatus(c.ocr || null);
        setImageProviders(c.image_providers || []);
      }
      if (manRes.ok) {
        const m = await manRes.json();
        setManifestQa(m.last_inspection || null);
      }
      if (assetsRes.ok) {
        const a = await assetsRes.json();
        setSceneAssets(a.assets || {});
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load pre-production plan.');
    }
  };

  useEffect(() => {
    loadAll();
  }, [projectId]);

  const handleSaveSettings = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/preproduction/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voice, visual_style: visualStyle }),
      });
      if (!res.ok) throw new Error((await res.json()).detail || 'Failed to save settings');
      setPlan(await res.json());
      setNotice('Voice and visual style updated.');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleStageAction = async (
    stage: 'research' | 'script' | 'storyboard',
    action: 'approve' | 'request_changes' | 'regenerate' | 'reject'
  ) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/preproduction/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stage, action, feedback }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Action failed');
      setPlan(body);
      setFeedback('');
      setNotice(`Stage '${stage}' updated: ${action}.`);
      window.dispatchEvent(new CustomEvent('autonomia_refresh_data'));
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadDemo = async (sceneId: string, file: File) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      form.append('scene_id', sceneId);
      form.append('description', `Genuine screen recording for ${sceneId}`);
      form.append('file', file);
      const res = await fetch(`/api/projects/${projectId}/demo/upload`, { method: 'POST', body: form });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Upload failed');
      setNotice(`Uploaded recording for ${sceneId} (${body.recording?.duration_seconds}s).`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadScreenshot = async (sceneId: string, file: File) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const form = new FormData();
      form.append('label', file.name);
      form.append('file', file);
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/screenshots`, { method: 'POST', body: form });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Screenshot upload failed');
      setNotice(`Uploaded screenshot ${body.screenshot?.screenshot_id} (OCR: ${body.screenshot?.ocr_status}).`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAnnotation = async (sceneId: string, shot: any, approve: boolean) => {
    const draft = annDraft[shot.screenshot_id] || { label: '', x: '0.1', y: '0.15', w: '0.3', h: '0.15' };
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const existing = Array.isArray(shot.annotations) ? shot.annotations : [];
      const trimmedLabel = (draft.label || '').trim();
      const alreadyExists = trimmedLabel && existing.some(
        (a: any) =>
          String(a.visible_label || '').trim().toLowerCase() === trimmedLabel.toLowerCase() &&
          Math.abs(Number(a.x) - (parseFloat(draft.x) || 0.1)) < 0.01 &&
          Math.abs(Number(a.y) - (parseFloat(draft.y) || 0.15)) < 0.01
      );
      const shouldAppend = Boolean(trimmedLabel) && (!approve || !alreadyExists);
      const anns = shouldAppend
        ? [
            ...existing,
            {
              visible_label: trimmedLabel,
              callout_text: trimmedLabel,
              x: parseFloat(draft.x) || 0.1,
              y: parseFloat(draft.y) || 0.15,
              w: parseFloat(draft.w) || 0.3,
              h: parseFloat(draft.h) || 0.15,
              source: 'human',
              confidence: 1.0,
              verified_by_human: approve,
            },
          ]
        : existing;
      if (!approve && !trimmedLabel) {
        setError('Enter a callout label before clicking Add Box.');
        setBusy(false);
        return;
      }
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/screenshots/${shot.screenshot_id}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ annotations: anns, approve_human_verification: approve }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Annotation save failed');
      setAnnDraft({ ...annDraft, [shot.screenshot_id]: { ...draft, label: '' } });
      setNotice(approve ? `Screenshot ${shot.screenshot_id} verified by human.` : `Annotation saved for ${shot.screenshot_id}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteAnnotation = async (sceneId: string, shot: any, removeIdx: number) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const remaining = (shot.annotations || []).filter((_: any, i: number) => i !== removeIdx);
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/screenshots/${shot.screenshot_id}/annotations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ annotations: remaining, approve_human_verification: Boolean(shot.verified_by_human) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to remove annotation');
      setNotice(`Removed annotation from ${shot.screenshot_id}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResume = async () => {
    setBusy(true);
    try {
      await fetch(`/api/projects/${projectId}/resume`, { method: 'POST' });
      setNotice('Pipeline resumed from last incomplete step.');
      window.dispatchEvent(new CustomEvent('autonomia_refresh_data'));
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateSceneAsset = async (sceneId: string, forceRegenerate: boolean) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/assets/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force_regenerate: forceRegenerate, allow_reuse: !forceRegenerate }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Image generation failed');
      if (body.asset?.status === 'failed') {
        setError(`Asset generation failed for ${sceneId}: ${body.asset.error || 'provider error'}`);
      } else {
        setNotice(`Scene ${sceneId} asset ${body.asset?.status} (${body.asset?.provider} / ${body.asset?.model}).`);
      }
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Image generation error');
    } finally {
      setBusy(false);
    }
  };

  const handleApproveSceneAsset = async (sceneId: string, action: 'approve' | 'reject') => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/scenes/${sceneId}/assets/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to update asset approval');
      setNotice(`Scene ${sceneId} visual asset marked ${body.status}.`);
      await loadAll();
    } catch (err: any) {
      setError(err.message || 'Asset approval error');
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceDraftScript = async (rawText?: string) => {
    const content = (rawText ?? draftReplaceText).trim();
    if (!content) {
      setError('Paste or upload a draft script before replacing.');
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/script/replace-draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: plan?.title || '', draft_text: content }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to replace draft script');
      setPlan(body);
      setDraftReplaceText('');
      setShowReplaceDraft(false);
      setNotice(`Script replaced (${body.script?.total_word_count || 0}w, ${body.storyboard?.total_scenes || 0} sections, ${body.storyboard?.total_visual_beats || 0} visual beats).`);
    } catch (err: any) {
      setError(err.message || 'Could not replace script.');
    } finally {
      setBusy(false);
    }
  };

  const handleProposeImproveDraft = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/script/improve-draft`, { method: 'POST' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to analyze draft');
      setPlan(body);
      setNotice(
        body.pending_revision?.llm_used
          ? 'Proposed LLM revision ready below — original narration preserved until you approve.'
          : 'Editorial readability audit ready below — original narration preserved untouched.'
      );
    } catch (err: any) {
      setError(err.message || 'Improve Draft failed');
    } finally {
      setBusy(false);
    }
  };

  const handleRevisionDecision = async (action: 'accept' | 'discard') => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/projects/${projectId}/script/accept-revision`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.detail || 'Failed to apply revision decision');
      setPlan(body);
      setNotice(action === 'accept' ? 'Revision accepted and storyboard rebuilt.' : 'Proposed revision discarded; original draft kept.');
    } catch (err: any) {
      setError(err.message || 'Revision decision failed');
    } finally {
      setBusy(false);
    }
  };

  const approvals = plan?.approvals || {};
  const research = plan?.research || {};
  const script = plan?.script || {};
  const facts = plan?.factual_verification || {};
  const storyboard = plan?.storyboard || {};

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-5xl max-h-[88vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-black border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white">Pre-Production Studio &amp; Approval Gate</h2>
            <p className="text-xs text-slate-400 font-mono">Project: {projectId}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResume}
              disabled={busy}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#fa4616] hover:bg-orange-500 text-white rounded-lg text-xs font-bold"
            >
              <Play className="w-3.5 h-3.5" /> Resume Pipeline
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 rounded-lg text-xs"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Voice & Visual Style Controls */}
        <div className="px-6 py-3 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center gap-3 text-xs">
          <label className="flex items-center gap-2 text-slate-300">
            <Mic className="w-3.5 h-3.5 text-[#fa4616]" />
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="bg-black border border-slate-700 rounded-lg px-2 py-1 text-white"
            >
              {voices.map((v) => (
                <option key={v.id} value={v.id}>{v.label}</option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-slate-300">
            <Palette className="w-3.5 h-3.5 text-[#fa4616]" />
            <select
              value={visualStyle}
              onChange={(e) => setVisualStyle(e.target.value)}
              className="bg-black border border-slate-700 rounded-lg px-2 py-1 text-white"
            >
              {styles.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={busy}
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-semibold"
          >
            Save Settings
          </button>
          {uipathStatus && !uipathStatus.available && (
            <span className="text-[11px] text-amber-300 ml-auto">
              UiPath Studio Desktop not detected — upload genuine recordings in Storyboard tab.
            </span>
          )}
        </div>

        {/* Stage Tabs */}
        <div className="px-6 pt-3 flex items-center gap-1.5 overflow-x-auto border-b border-slate-800 bg-slate-950">
          {[
            { id: 'research', label: 'Research', icon: BookOpen, status: approvals.research },
            { id: 'script', label: 'Script', icon: FileText, status: approvals.script },
            { id: 'facts', label: 'Factual Check', icon: ShieldAlert, status: facts.status },
            { id: 'storyboard', label: 'Storyboard & Demos', icon: Layout, status: approvals.storyboard },
            { id: 'qa', label: '5-Gate QA', icon: CheckCircle2, status: manifestQa?.creative_score != null ? `${manifestQa.creative_score}/100` : undefined },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => { setTab(item.id as any); setNotice(null); setError(null); }}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap shrink-0 rounded-t-lg border-b-2 transition-colors ${
                  active ? 'border-[#fa4616] text-white bg-slate-900' : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{item.label}</span>
                {item.status && (
                  <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
                    {item.status}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs text-slate-200">
          {error && <div className="p-3 bg-red-950/50 border border-red-500/40 rounded-lg text-red-300">{error}</div>}
          {notice && <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-lg text-emerald-300">{notice}</div>}

          {tab === 'research' && (
            <div className="space-y-3">
              <div className="text-slate-400">
                Status: <strong className="text-white">{research.retrieval_status || 'pending'}</strong> | Verified:{' '}
                <strong className={research.verified ? 'text-emerald-400' : 'text-amber-400'}>
                  {String(Boolean(research.verified))}
                </strong>
              </div>
              <div className="space-y-2">
                <h4 className="font-bold text-white">Retrieved Sources ({(research.sources || []).length})</h4>
                {(research.sources || []).map((s: any) => (
                  <div key={s.source_id} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                    <span className="font-mono text-[#fa4616] mr-2">[{s.source_id}]</span>
                    <a href={s.url} target="_blank" rel="noreferrer" className="text-sky-400 hover:underline font-semibold">
                      {s.title}
                    </a>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                <h4 className="font-bold text-white">Verified Facts ({(research.verified_facts || []).length})</h4>
                {(research.verified_facts || []).map((f: any, i: number) => (
                  <div key={i} className="p-2 bg-slate-900/60 border border-slate-800 rounded">
                    [{f.source_id}] {f.fact}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'script' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-400">
                <div>
                  Source: <strong className="text-white">{script.script_source || 'pending'}</strong> | Words:{' '}
                  <strong className="text-white">{script.total_word_count || 0}</strong> | Est. Duration:{' '}
                  <strong className="text-white">{Math.round((script.estimated_duration_seconds || 0) / 60 * 10) / 10} min</strong>
                  {storyboard.total_visual_beats ? (
                    <> | Visual Beats: <strong className="text-sky-300">{storyboard.total_visual_beats}</strong></>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleProposeImproveDraft}
                    className="px-2.5 py-1 bg-sky-900 hover:bg-sky-800 border border-sky-700 rounded-lg text-white font-semibold"
                  >
                    Improve My Draft
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowReplaceDraft((v) => !v)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-white font-semibold"
                  >
                    {showReplaceDraft ? 'Close Draft Editor' : 'Replace From Draft'}
                  </button>
                  <label className="flex items-center gap-1 px-2.5 py-1 bg-[#fa4616]/90 hover:bg-[#fa4616] rounded-lg text-white font-semibold cursor-pointer">
                    <Upload className="w-3 h-3" />
                    <span>Upload .md/.txt/.json</span>
                    <input
                      type="file"
                      accept=".txt,.md,.json"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const txt = await f.text();
                          await handleReplaceDraftScript(txt);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              {plan?.pending_revision && (
                <div className="p-3 bg-sky-950/30 border border-sky-500/40 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sky-200 font-bold">
                      Pending Revision ({plan.pending_revision.mode}) — Original narration untouched
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRevisionDecision('accept')}
                        className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-600 rounded text-white font-bold"
                      >
                        Accept Revision
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => handleRevisionDecision('discard')}
                        className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-slate-200 font-semibold"
                      >
                        Discard
                      </button>
                    </div>
                  </div>
                  {(plan.pending_revision.notes || []).length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-[11px] text-slate-200">
                      {plan.pending_revision.notes.map((n: string, i: number) => <li key={i}>{n}</li>)}
                    </ul>
                  )}
                </div>
              )}
              {showReplaceDraft && (
                <div className="p-3 bg-black/60 border border-[#fa4616]/40 rounded-lg space-y-2">
                  <textarea
                    rows={7}
                    value={draftReplaceText}
                    onChange={(e) => setDraftReplaceText(e.target.value)}
                    placeholder="Paste Markdown headings (## Section), plain paragraphs, or structured JSON script..."
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-white font-mono text-[11px]"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleReplaceDraftScript()}
                      className="px-3 py-1 bg-[#fa4616] hover:bg-orange-500 text-white rounded-lg font-bold"
                    >
                      Apply Draft &amp; Rebuild Storyboard
                    </button>
                  </div>
                </div>
              )}
              {(script.scenes || []).map((sc: any) => (
                <div key={sc.scene_id} className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                  <div className="flex justify-between font-bold text-white">
                    <span>{sc.scene_id}: {sc.title}</span>
                    <span className="font-mono text-slate-400">{sc.word_count || 0}w • {sc.estimated_duration}s</span>
                  </div>
                  <p className="text-slate-300 leading-relaxed">{sc.narration}</p>
                  <div className="text-[10px] text-slate-500 font-mono">
                    Sources: {(sc.source_ids || []).join(', ') || 'none'} • Visual: {sc.visual_type}
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'facts' && (
            <div className="space-y-3">
              <div>
                Status: <strong className="text-white">{facts.status || 'pending'}</strong> | Critical Errors:{' '}
                <strong className={facts.critical_error_count > 0 ? 'text-red-400' : 'text-emerald-400'}>
                  {facts.critical_error_count || 0}
                </strong>
              </div>
              {(facts.unsupported_claims || []).length > 0 && (
                <div className="space-y-1">
                  <h4 className="font-bold text-amber-300">Unsupported Claims</h4>
                  {facts.unsupported_claims.map((u: any, i: number) => (
                    <div key={i} className="p-2 bg-amber-950/30 border border-amber-500/30 rounded">
                      [{u.scene_id}] {u.claim} — {u.reason}
                    </div>
                  ))}
                </div>
              )}
              {(facts.corrections_required || []).length > 0 && (
                <div className="space-y-1">
                  <h4 className="font-bold text-red-300">Corrections Required</h4>
                  {facts.corrections_required.map((c: any, i: number) => (
                    <div key={i} className="p-2 bg-red-950/30 border border-red-500/30 rounded">
                      [{c.severity}] {c.scene_id}: {c.issue} — {c.suggestion}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === 'storyboard' && (
            <div className="space-y-3">
              {storyboard.hybrid_rhythm && (
                <div className="p-2.5 bg-slate-900/90 border border-slate-700 rounded-lg flex flex-wrap gap-3 text-[11px] font-mono">
                  <span className={storyboard.hybrid_rhythm.has_cinematic_bookend ? 'text-emerald-400' : 'text-amber-300'}>
                    Cinematic bookend: {String(Boolean(storyboard.hybrid_rhythm.has_cinematic_bookend))}
                  </span>
                  <span className="text-sky-300">
                    Diagrams ({storyboard.hybrid_rhythm.diagram_grammar_count || 0}): {(storyboard.hybrid_rhythm.distinct_diagram_grammars || []).join(', ') || 'none'}
                  </span>
                  <span className="text-slate-300">
                    Rationales OK: {String(Boolean(storyboard.hybrid_rhythm.all_scenes_have_rationale))}
                  </span>
                </div>
              )}
              {ocrStatus && !ocrStatus.available && (
                <div className="p-2 bg-amber-950/30 border border-amber-500/30 rounded text-[11px] text-amber-200">
                  OCR auto-detection unavailable on host — upload genuine screenshots and add human-verified bounding boxes below.
                </div>
              )}
              {imageProviders.length > 0 && (
                <div className="p-2 bg-slate-900/70 border border-slate-800 rounded-lg flex flex-wrap items-center gap-2 text-[10px] font-mono">
                  <span className="text-slate-400 font-bold uppercase">Image Providers:</span>
                  {imageProviders.map((p: any) => (
                    <span
                      key={p.provider_id}
                      title={p.status_note}
                      className={`px-2 py-0.5 rounded border ${
                        p.configured ? 'border-emerald-500/40 text-emerald-300 bg-emerald-950/30' : 'border-slate-700 text-slate-500'
                      }`}
                    >
                      {p.provider_id}: {p.configured ? 'ready' : 'no key'}
                    </span>
                  ))}
                </div>
              )}
              {(storyboard.scenes || []).map((sc: any) => {
                const asset = sceneAssets[sc.scene_id] || sc.visual_asset || null;
                const strat = sc.visual_strategy || asset?.visual_strategy || (sc.demo_required ? 'GENUINE_SOFTWARE_RECORDING' : 'PROGRAMMATIC_DIAGRAM');
                const showAssetPanel = strat === 'AI_GENERATED_IMAGE' || strat === 'REUSABLE_ASSET' || Boolean(asset);
                return (
                <div key={sc.scene_id} className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-white">{sc.scene_id}: {sc.title}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`font-mono text-[10px] px-2 py-0.5 rounded border font-bold ${
                        strat === 'AI_GENERATED_IMAGE'
                          ? 'bg-orange-950/50 border-orange-500/40 text-orange-300'
                          : strat === 'REUSABLE_ASSET'
                          ? 'bg-sky-950/50 border-sky-500/40 text-sky-300'
                          : strat === 'GENUINE_SCREENSHOT' || strat === 'GENUINE_SOFTWARE_RECORDING'
                          ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}>
                        {strat}
                      </span>
                      <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                        {sc.reference_grammar || sc.visual_type} • {sc.renderer_adapter} • {sc.provenance_tier || sc.illustration_label}
                      </span>
                    </div>
                  </div>
                  {sc.creative_rationale && (
                    <p className="text-[11px] text-sky-300/90"><strong>Rationale:</strong> {sc.creative_rationale}</p>
                  )}
                  <p className="text-slate-400">{sc.visual_description}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-slate-400 font-mono">
                    <span>Treatment: {sc.visual_treatment || sc.visual_type}</span>
                    <span>• Camera: {sc.camera_motion}</span>
                    <span>• Transition: {sc.transition_in || sc.transition}</span>
                  </div>
                  {showAssetPanel && (
                    <div className="p-2.5 bg-black/50 border border-slate-700 rounded-lg space-y-2 text-[11px]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">Visual Asset</span>
                          <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                            asset?.status === 'generated' || asset?.status === 'reused'
                              ? 'bg-emerald-950/60 text-emerald-300'
                              : asset?.status === 'failed'
                              ? 'bg-red-950/60 text-red-300'
                              : 'bg-amber-950/60 text-amber-300'
                          }`}>
                            {asset?.status || 'pending'}
                          </span>
                          {asset?.approval_status && (
                            <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded ${
                              asset.approval_status === 'approved'
                                ? 'bg-emerald-900/50 text-emerald-300'
                                : asset.approval_status === 'rejected'
                                ? 'bg-red-900/50 text-red-300'
                                : 'bg-slate-800 text-slate-300'
                            }`}>
                              {asset.approval_status}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGenerateSceneAsset(sc.scene_id, false)}
                            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-white font-semibold"
                          >
                            {asset?.status === 'failed' ? 'Retry' : 'Auto Resolve'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleGenerateSceneAsset(sc.scene_id, true)}
                            className="px-2 py-1 bg-[#fa4616]/90 hover:bg-[#fa4616] rounded text-white font-semibold"
                          >
                            Regenerate
                          </button>
                          {asset?.file_path && (
                            <>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApproveSceneAsset(sc.scene_id, 'approve')}
                                className="px-2 py-1 bg-emerald-700 hover:bg-emerald-600 rounded text-white font-semibold"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleApproveSceneAsset(sc.scene_id, 'reject')}
                                className="px-2 py-1 bg-red-800 hover:bg-red-700 rounded text-white font-semibold"
                              >
                                Reject
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-3 items-start">
                        {asset?.media_url && (
                          <img
                            src={asset.media_url}
                            alt={`${sc.scene_id} preview`}
                            className="w-48 aspect-video object-cover rounded border border-slate-700 shrink-0"
                          />
                        )}
                        <div className="space-y-1 text-[10px] font-mono text-slate-400 flex-1 min-w-0">
                          {asset ? (
                            <>
                              <div>Provider: <span className="text-slate-200">{asset.provider}</span> | Model: <span className="text-slate-200">{asset.model}</span> | Mode: <span className="text-slate-200">{asset.source_mode}</span></div>
                              {asset.width && <div>Resolution: <span className="text-slate-200">{asset.width}x{asset.height}</span> | SHA-256: <span className="text-slate-200">{String(asset.sha256 || '').slice(0, 12)}</span></div>}
                              {asset.reused_from && (
                                <div className="text-sky-300">
                                  Reused from {asset.reused_from.scope} ({asset.reused_from.asset_id}) • score={asset.reuse_score}
                                </div>
                              )}
                              {asset.error && (
                                <div className="text-red-300 bg-red-950/40 border border-red-500/30 rounded px-2 py-1">
                                  Error: {asset.error}
                                </div>
                              )}
                              {asset.prompt && (
                                <div className="text-slate-500 line-clamp-2" title={asset.prompt}>Prompt: {asset.prompt}</div>
                              )}
                            </>
                          ) : (
                            <div>No generated asset yet. Prompt ready: <span className="text-slate-300">{String(sc.image_prompt || '').slice(0, 160)}</span></div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                  {sc.demo_required && (
                    <div className="space-y-2 p-2.5 bg-black/50 border border-slate-700 rounded">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className={sc.demo_status === 'user_supplied' || sc.demo_status === 'screenshot_walkthrough_verified' ? 'text-emerald-400' : 'text-amber-300'}>
                          Demo status: {sc.demo_status}
                        </span>
                        <div className="flex gap-2">
                          <label className="flex items-center gap-1 px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>Recording</span>
                            <input
                              type="file"
                              accept=".mp4,.webm,.mov,.mkv"
                              className="hidden"
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUploadDemo(sc.scene_id, f); }}
                            />
                          </label>
                          <label className="flex items-center gap-1 px-2.5 py-1 bg-sky-900 hover:bg-sky-800 rounded cursor-pointer">
                            <Upload className="w-3 h-3" />
                            <span>Screenshot</span>
                            <input
                              type="file"
                              accept=".png,.jpg,.jpeg"
                              className="hidden"
                              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUploadScreenshot(sc.scene_id, f); }}
                            />
                          </label>
                        </div>
                      </div>
                      {(sc.screenshots || []).map((shot: any) => {
                        const d = annDraft[shot.screenshot_id] || { label: '', x: '0.1', y: '0.15', w: '0.3', h: '0.15' };
                        return (
                          <div key={shot.screenshot_id} className="p-2 bg-slate-950 border border-slate-800 rounded space-y-1.5 text-[11px]">
                            <div className="flex justify-between">
                              <span className="font-mono text-white">{shot.filename} ({shot.width}x{shot.height})</span>
                              <span className={shot.verified_by_human ? 'text-emerald-400' : 'text-amber-300'}>
                                {shot.verified_by_human ? 'VERIFIED' : `PENDING REVIEW • OCR: ${shot.ocr_status}`}
                              </span>
                            </div>
                            {(shot.annotations || []).length > 0 && (
                              <div className="space-y-1 pt-1">
                                {(shot.annotations || []).map((ann: any, ai: number) => (
                                  <div key={ann.annotation_id || ai} className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-900 border border-slate-800">
                                    <span className="text-slate-200 truncate">
                                      <strong className="text-[#fa4616]">#{ai + 1}</strong> {ann.visible_label}{' '}
                                      <span className="font-mono text-[10px] text-slate-400">
                                        [{ann.x}, {ann.y}, {ann.w}, {ann.h}] • {ann.source}
                                      </span>
                                    </span>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleDeleteAnnotation(sc.scene_id, shot, ai)}
                                      className="text-[10px] text-red-400 hover:text-red-300 shrink-0"
                                    >
                                      Remove
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                            <div className="flex flex-wrap gap-1.5">
                              <input placeholder="Callout label" value={d.label} onChange={(e) => setAnnDraft({ ...annDraft, [shot.screenshot_id]: { ...d, label: e.target.value } })} className="flex-1 min-w-[120px] bg-black border border-slate-700 rounded px-2 py-1 text-white" />
                              {(['x', 'y', 'w', 'h'] as const).map((k) => (
                                <input key={k} placeholder={k} value={d[k]} onChange={(e) => setAnnDraft({ ...annDraft, [shot.screenshot_id]: { ...d, [k]: e.target.value } })} className="w-14 bg-black border border-slate-700 rounded px-1.5 py-1 text-white font-mono" />
                              ))}
                              <button type="button" disabled={busy} onClick={() => handleSaveAnnotation(sc.scene_id, shot, false)} className="px-2 py-1 bg-slate-800 hover:bg-slate-700 rounded text-white">Add Box</button>
                              <button type="button" disabled={busy} onClick={() => handleSaveAnnotation(sc.scene_id, shot, true)} className="px-2 py-1 bg-emerald-700 hover:bg-emerald-600 rounded text-white font-bold">Verify</button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          )}

          {tab === 'qa' && (
            <div className="space-y-3">
              {!manifestQa ? (
                <div className="p-3 bg-slate-900 border border-slate-800 rounded text-slate-400">
                  No QA inspection report yet. Render the video first to populate all 5 independent mandatory gates.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                    {Object.entries(manifestQa.gates || {}).map(([g, state]: [string, any]) => (
                      <div key={g} className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                        <div className="text-[10px] uppercase text-slate-400 font-mono">{g.replace(/_/g, ' ')}</div>
                        <div className={`font-bold ${state === 'passed' || state === 'approved' ? 'text-emerald-400' : state === 'failed' ? 'text-red-400' : 'text-amber-300'}`}>{String(state)}</div>
                      </div>
                    ))}
                  </div>
                  {manifestQa.creative_qa && (
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-2">
                      <div className="flex justify-between font-bold text-white">
                        <span>Official 100-Point Creative Rubric</span>
                        <span className="text-[#fa4616]">{manifestQa.creative_qa.total_score} / 100 ({manifestQa.creative_qa.band})</span>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-[11px]">
                        {Object.entries(manifestQa.creative_qa.categories || {}).map(([k, v]: [string, any]) => (
                          <div key={k} className="p-2 bg-black/50 rounded border border-slate-800 flex justify-between">
                            <span className="text-slate-400 capitalize">{k.replace(/_/g, ' ')}</span>
                            <span className="font-mono font-bold text-white">{String(v)}</span>
                          </div>
                        ))}
                      </div>
                      {(manifestQa.creative_qa.flags || []).length > 0 && (
                        <div className="text-amber-300 space-y-1">
                          {manifestQa.creative_qa.flags.map((f: string, i: number) => <div key={i}>• {f}</div>)}
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        {/* Approval Footer */}
        {tab !== 'facts' && tab !== 'qa' && (
          <div className="px-6 py-3 bg-black border-t border-slate-800 flex flex-wrap items-center gap-2">
            <input
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={`Optional feedback for ${tab} revision...`}
              className="flex-1 min-w-[200px] bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStageAction(tab, 'approve')}
              className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStageAction(tab, 'request_changes')}
              className="px-3 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-bold"
            >
              Request Changes
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStageAction(tab, 'regenerate')}
              className="flex items-center gap-1 px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => handleStageAction(tab, 'reject')}
              className="flex items-center gap-1 px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-bold"
            >
              <XCircle className="w-3.5 h-3.5" /> Reject
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
