import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  GitBranch, Play, Plus, Trash2, Edit3, X, Check,
  ChevronDown, ChevronRight, ChevronUp, RefreshCw,
  AlertTriangle, CheckCircle2, Circle, XCircle, Clock,
  Zap, Activity, Server, Layers, Shield, Loader,
  ArrowDown, ArrowRight, LayoutDashboard, Star, StarOff,
  StopCircle, TrendingUp, CheckCheck, AlertCircle, Info,
  Box, Package, AppWindow, Cpu, Globe, Terminal, Shuffle,
  Settings2, Sliders, ListOrdered
} from 'lucide-react';
import { apiFetch } from '../../lib/api';

// ─── Types ──────────────────────────────────────────────────────────────────

interface JenxConfig {
  id: string;
  displayName: string;
  jenkinsUrl: string;
  username: string;
  apiToken: string;
  createdAt: string;
  lastTestedAt: string;
  connectionStatus: 'ok' | 'error' | 'untested';
  connectionMessage: string;
  jenkinsVersion: string;
}

interface JenxParam {
  key: string;
  defaultValue: string;
  description: string;
  required: boolean;
  type: 'string' | 'number' | 'boolean' | 'choice';
  choices?: string[];
}

interface JenxApp {
  id: string;
  name: string;
  description: string;
  icon?: string;
  color?: string;
  jobIds?: string[];
  createdAt?: string;
  updatedAt?: string;
}

interface JenxJob {
  id: string;
  name: string;
  type: 'build' | 'deploy' | 'destroy' | 'flip';
  jobUrl: string;
  configId: string;
  appId?: string;
  params: JenxParam[];
  description: string;
  createdAt: string;
}

interface JenxSequenceStep {
  id: string;
  jobId: string;
  order: number;
  alias: string;
  paramOverrides: Record<string, string>;
  outputCaptureVar: string;
  outputCaptureRegex: string;
  outputPrefixTemplate: string;
}

interface JenxSequence {
  id: string;
  name: string;
  description: string;
  appId?: string;
  steps: JenxSequenceStep[];
  abortOnFailure: boolean;
  createdAt: string;
  lastRunAt: string;
  lastRunStatus: 'success' | 'failed' | 'running' | 'idle';
  lastRunId: string;
  pinned?: boolean;
}

interface JenxStepResult {
  stepId: string;
  jobId: string;
  jobName: string;
  jobType: string;
  jenkinsBuildNumber: number;
  status: 'pending' | 'running' | 'success' | 'failed' | 'aborted';
  consoleOutput: string;
  capturedVars: Record<string, string>;
  resolvedParams: string;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  errorMessage: string;
}

interface JenxRunResult {
  sequenceRunId: string;
  sequenceId: string;
  sequenceName: string;
  stepResults: JenxStepResult[];
  status: 'running' | 'success' | 'failed' | 'aborted' | 'cancelled';
  startedAt: string;
  completedAt: string;
  totalDurationMs: number;
  totalSteps: number;
  completedSteps: number;
  failedSteps: number;
}

type JenxTab = 'dashboard' | 'apps' | 'jobs' | 'sequences' | 'history' | 'auth';

// ─── Utilities ───────────────────────────────────────────────────────────────

const jobTypeColor = (type: string) => {
  switch (type) {
    case 'build':   return 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 border-blue-200 dark:border-blue-700';
    case 'deploy':  return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700';
    case 'destroy': return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-700';
    case 'flip':    return 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300 border-purple-200 dark:border-purple-700';
    default:        return 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700';
  }
};

const jobTypeIcon = (type: string) => {
  switch (type) {
    case 'build':   return '🔨';
    case 'deploy':  return '🚀';
    case 'destroy': return '💣';
    case 'flip':    return '🔀';
    default:        return '⚙️';
  }
};

const statusBg = (status: string) => {
  switch (status) {
    case 'success':   return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700';
    case 'failed':    return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-700';
    case 'running':   return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-700';
    case 'aborted':
    case 'cancelled': return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700';
    case 'idle':      return 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800/60 dark:text-zinc-500 border-zinc-200 dark:border-zinc-700';
    case 'pending':   return 'bg-zinc-50 text-zinc-400 dark:bg-zinc-800/40 dark:text-zinc-500 border-zinc-100 dark:border-zinc-800';
    default:          return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700';
  }
};

const StatusIcon = ({ status, size = 14 }: { status: string; size?: number }) => {
  switch (status) {
    case 'success': return <CheckCircle2 size={size} className="text-emerald-500 shrink-0" />;
    case 'failed':  return <XCircle size={size} className="text-rose-500 shrink-0" />;
    case 'running': return <Loader size={size} className="text-amber-500 animate-spin shrink-0" />;
    case 'aborted':
    case 'cancelled': return <StopCircle size={size} className="text-zinc-400 shrink-0" />;
    case 'pending': return <Circle size={size} className="text-zinc-300 dark:text-zinc-600 shrink-0" />;
    default:        return <Circle size={size} className="text-zinc-400 shrink-0" />;
  }
};

const fmtDuration = (ms: number) => {
  if (!ms || ms <= 0) return '—';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`;
};

const fmtDateTime = (iso: string) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return iso; }
};

const fmtTime = (iso: string) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch { return iso; }
};

// ─── Notification hook ────────────────────────────────────────────────────────

interface Notification { id: string; message: string; type: 'success' | 'error' | 'info'; }

const useNotifications = () => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const push = useCallback((msg: string, type: Notification['type'] = 'info') => {
    const n: Notification = { id: Date.now().toString(), message: msg, type };
    setNotifications(prev => [n, ...prev.slice(0, 4)]);
    setTimeout(() => setNotifications(prev => prev.filter(x => x.id !== n.id)), 5000);
  }, []);
  return { notifications, push };
};

// ─── Trigger Modal (shared quick trigger) ─────────────────────────────────────

interface TriggerModalProps {
  job: JenxJob;
  onClose: () => void;
  onDone: (msg: string, ok: boolean) => void;
}

const TriggerModal: React.FC<TriggerModalProps> = ({ job, onClose, onDone }) => {
  const [params, setParams] = useState<Record<string, string>>(() => {
    const d: Record<string, string> = {};
    (job.params || []).forEach(p => { d[p.key] = p.defaultValue || ''; });
    return d;
  });
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ preview: string }>(`/jenx/jobs/${job.id}/preview`, {
      method: 'POST', body: JSON.stringify({ params })
    }).then(r => setPreview(r.preview)).catch(() => {});
  }, [job, params]);

  const trigger = async () => {
    setLoading(true);
    try {
      const r = await apiFetch<{ ok: boolean; message: string; queueItemId: number }>(
        `/jenx/jobs/${job.id}/trigger`, { method: 'POST', body: JSON.stringify({ params }) }
      );
      onDone(r.ok ? `${jobTypeIcon(job.type)} ${job.name} queued!` : r.message, r.ok);
      if (r.ok) onClose();
    } catch (e: any) { onDone(e.message, false); }
    setLoading(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-lg">
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${jobTypeColor(job.type)}`}>
              {jobTypeIcon(job.type)} {job.type.toUpperCase()}
            </span>
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{job.name}</h4>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 rounded-lg"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          {job.params && job.params.length > 0 ? (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Quick Trigger Parameters</label>
                <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold">Customize values before run</span>
              </div>
              <div className="space-y-2.5 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-xl border border-zinc-200 dark:border-zinc-700">
                {job.params.map(p => (
                  <div key={p.key} className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-3">
                    <div className="w-32 shrink-0">
                      <span className="text-[11px] font-mono font-semibold text-zinc-700 dark:text-zinc-300 block truncate">{p.key}</span>
                      {p.description && <span className="text-[9px] text-zinc-400 block truncate">{p.description}</span>}
                    </div>
                    <input className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                      value={params[p.key] || ''} onChange={e => setParams(prev => ({ ...prev, [p.key]: e.target.value }))}
                      placeholder={p.defaultValue ? `Default: ${p.defaultValue}` : 'Enter value'} />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-zinc-400 dark:text-zinc-500 italic">No parameters required — will trigger directly.</p>
          )}
          {preview && (
            <div>
              <label className="text-xs font-bold text-zinc-600 dark:text-zinc-400 mb-1.5 block">Request Preview</label>
              <pre className="p-3 bg-zinc-900 dark:bg-zinc-950 text-emerald-400 text-[11px] font-mono rounded-xl whitespace-pre-wrap">{preview}</pre>
            </div>
          )}
          {job.type === 'destroy' && (
            <div className="flex items-center gap-2 p-3 bg-rose-50 dark:bg-rose-900/20 rounded-xl border border-rose-200 dark:border-rose-700">
              <AlertTriangle size={14} className="text-rose-500 shrink-0" />
              <span className="text-xs text-rose-700 dark:text-rose-300 font-semibold">DESTROY job — this action may be irreversible.</span>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-zinc-100 dark:border-zinc-800">
          <button onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">Cancel</button>
          <button onClick={trigger} disabled={loading}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl text-white transition-all disabled:opacity-50 ${job.type === 'destroy' ? 'bg-rose-500 hover:bg-rose-600' : job.type === 'flip' ? 'bg-purple-600 hover:bg-purple-700' : 'bg-orange-500 hover:bg-orange-600'}`}>
            {loading ? <Loader size={13} className="animate-spin" /> : <Play size={13} />}
            {loading ? 'Triggering...' : 'Trigger Now'}
          </button>
        </div>
      </div>
    </div>
  );
};

// ─── Run Card (shared monitor component) ──────────────────────────────────────

interface RunCardProps {
  run: JenxRunResult;
  onCancel?: (runId: string) => void;
}

const RunCard: React.FC<RunCardProps> = ({ run, onCancel }) => {
  const [expanded, setExpanded] = useState(false);
  const [expandedStep, setExpandedStep] = useState<string | null>(null);

  const pct = run.totalSteps ? Math.round((run.completedSteps / run.totalSteps) * 100) : 0;

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm overflow-hidden">
      <div className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <StatusIcon status={run.status} size={16} />
            <div>
              <div className="text-sm font-bold text-zinc-800 dark:text-zinc-100 leading-tight">{run.sequenceName}</div>
              <div className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                {fmtDateTime(run.startedAt)} · {run.completedSteps}/{run.totalSteps} steps
                {run.totalDurationMs > 0 && ` · ${fmtDuration(run.totalDurationMs)}`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBg(run.status)}`}>{run.status}</span>
            {onCancel && run.status === 'running' && (
              <button onClick={() => onCancel(run.sequenceRunId)}
                className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all">
                <StopCircle size={12} />
              </button>
            )}
            <button onClick={() => setExpanded(v => !v)}
              className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all">
              {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </button>
          </div>
        </div>

        <div className="w-full bg-zinc-100 dark:bg-zinc-800 rounded-full h-1.5 overflow-hidden mb-3">
          <div className={`h-full rounded-full transition-all duration-700 ${run.status === 'success' ? 'bg-emerald-500' : run.status === 'failed' ? 'bg-rose-500' : 'bg-amber-500'} ${run.status === 'running' ? 'animate-pulse' : ''}`}
            style={{ width: `${pct}%` }} />
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {(run.stepResults || []).map((sr, i) => (
            <React.Fragment key={sr.stepId || i}>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBg(sr.status)}`}>
                <StatusIcon status={sr.status} size={9} />
                {sr.jobName}
                {sr.jenkinsBuildNumber > 0 && <span className="opacity-60">#{sr.jenkinsBuildNumber}</span>}
              </span>
              {i < (run.stepResults?.length || 0) - 1 && <ArrowRight size={8} className="text-zinc-400 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="border-t border-zinc-100 dark:border-zinc-800">
          {(run.stepResults || []).map((sr, i) => (
            <div key={sr.stepId || i} className="border-b border-zinc-100 dark:border-zinc-800 last:border-0">
              <button className="w-full flex items-center justify-between px-4 py-2.5 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-all"
                onClick={() => setExpandedStep(expandedStep === `${i}` ? null : `${i}`)}>
                <div className="flex items-center gap-2.5">
                  <StatusIcon status={sr.status} size={13} />
                  <div className="text-left">
                    <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100">{sr.jobName}</div>
                    <div className="text-[10px] text-zinc-500 dark:text-zinc-400">
                      {sr.jenkinsBuildNumber > 0 ? `#${sr.jenkinsBuildNumber} · ` : ''}{fmtDuration(sr.durationMs)}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {sr.capturedVars && Object.keys(sr.capturedVars).length > 0 && (
                    <span className="text-[10px] font-mono bg-violet-100 dark:bg-violet-900/30 text-violet-700 dark:text-violet-300 px-1.5 py-0.5 rounded border border-violet-200 dark:border-violet-700">
                      {Object.entries(sr.capturedVars).map(([k, v]) => `${k}=${v}`).join(', ')}
                    </span>
                  )}
                  {expandedStep === `${i}` ? <ChevronDown size={11} className="text-zinc-400" /> : <ChevronRight size={11} className="text-zinc-400" />}
                </div>
              </button>
              {expandedStep === `${i}` && (
                <div className="px-4 pb-3">
                  {sr.errorMessage && (
                    <div className="mb-2 flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-900/20 p-2 rounded-lg border border-rose-200 dark:border-rose-700">
                      <AlertTriangle size={11} /> {sr.errorMessage}
                    </div>
                  )}
                  {sr.consoleOutput && (
                    <pre className="bg-zinc-900 text-emerald-400 text-[10px] font-mono p-3 rounded-xl overflow-x-auto whitespace-pre-wrap max-h-48 overflow-y-auto">{sr.consoleOutput}</pre>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  MAIN MODULE
// ═══════════════════════════════════════════════════════════════════

export const JenxModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<JenxTab>('dashboard');
  const { notifications, push } = useNotifications();

  const tabs: { id: JenxTab; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard',  label: 'Dashboard',  icon: LayoutDashboard },
    { id: 'apps',       label: 'Apps',       icon: Package },
    { id: 'jobs',       label: 'Jobs',        icon: Layers },
    { id: 'sequences',  label: 'Pipelines',   icon: GitBranch },
    { id: 'history',    label: 'History',     icon: Clock },
    { id: 'auth',       label: 'Auth',        icon: Shield },
  ];

  return (
    <div className="w-full space-y-0 min-h-full">
      {/* Module Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 via-amber-500 to-yellow-500 flex items-center justify-center shadow-lg shadow-orange-500/25">
          <GitBranch size={20} className="text-white" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">JenX</h2>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Jenkins Job & Application Orchestrator</p>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 mb-6 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all flex-1 justify-center min-w-[90px]
                ${isActive
                  ? 'bg-white dark:bg-zinc-800 text-orange-600 dark:text-orange-400 shadow-sm border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}>
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'dashboard'  && <DashboardTab push={push} onNavigate={setActiveTab} />}
      {activeTab === 'apps'       && <AppsTab push={push} onNavigate={setActiveTab} />}
      {activeTab === 'jobs'       && <JobsTab push={push} />}
      {activeTab === 'sequences'  && <SequencesTab push={push} />}
      {activeTab === 'history'    && <HistoryTab push={push} />}
      {activeTab === 'auth'       && <AuthTab push={push} />}

      {/* Toast Notifications */}
      <div className="fixed bottom-6 right-6 z-50 space-y-2 pointer-events-none">
        {notifications.map(n => (
          <div key={n.id}
            className={`px-4 py-3 rounded-xl shadow-xl border text-xs font-semibold flex items-center gap-2 animate-in slide-in-from-right duration-300 pointer-events-auto max-w-xs
              ${n.type === 'success' ? 'bg-emerald-50 dark:bg-emerald-900/90 border-emerald-200 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300'
              : n.type === 'error'   ? 'bg-rose-50 dark:bg-rose-900/90 border-rose-200 dark:border-rose-700 text-rose-700 dark:text-rose-300'
              : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300'}`}>
            {n.type === 'success' ? <CheckCircle2 size={14} /> : n.type === 'error' ? <XCircle size={14} /> : <Info size={14} />}
            <span className="truncate">{n.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  DASHBOARD TAB
// ═══════════════════════════════════════════════════════════════════

const DashboardTab: React.FC<{
  push: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: JenxTab) => void;
}> = ({ push, onNavigate }) => {
  const [activeRuns, setActiveRuns] = useState<JenxRunResult[]>([]);
  const [recentHistory, setRecentHistory] = useState<JenxRunResult[]>([]);
  const [sequences, setSequences] = useState<JenxSequence[]>([]);
  const [apps, setApps] = useState<JenxApp[]>([]);
  const [jobs, setJobs] = useState<JenxJob[]>([]);
  const [runningSeq, setRunningSeq] = useState<string | null>(null);
  const [triggerJob, setTriggerJob] = useState<JenxJob | null>(null);
  const [pinnedIds, setPinnedIds] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem('jenx_pinned') || '[]')); } catch { return new Set(); }
  });
  const sseRefs = useRef<Record<string, EventSource>>({});

  const load = useCallback(async () => {
    try {
      const [active, hist, seqs, appList, jobList] = await Promise.all([
        apiFetch<JenxRunResult[]>('/jenx/runs/active').catch(() => []),
        apiFetch<JenxRunResult[]>('/jenx/runs').catch(() => []),
        apiFetch<JenxSequence[]>('/jenx/sequences').catch(() => []),
        apiFetch<JenxApp[]>('/jenx/apps').catch(() => []),
        apiFetch<JenxJob[]>('/jenx/jobs').catch(() => []),
      ]);
      setActiveRuns(active);
      setRecentHistory(hist.slice(0, 5));
      setSequences(seqs);
      setApps(appList);
      setJobs(jobList);
    } catch {}
  }, []);

  const subscribeRun = useCallback((runId: string) => {
    if (sseRefs.current[runId]) return;
    const es = new EventSource(`/api/jenx/runs/${runId}/stream`);
    es.addEventListener('update', (e: MessageEvent) => {
      try {
        const run: JenxRunResult = JSON.parse(e.data);
        setActiveRuns(prev => {
          const idx = prev.findIndex(r => r.sequenceRunId === run.sequenceRunId);
          if (idx >= 0) { const u = [...prev]; u[idx] = run; return u; }
          return [...prev, run];
        });
        if (['success', 'failed', 'aborted', 'cancelled'].includes(run.status)) {
          push(`${run.status === 'success' ? '✅' : '❌'} "${run.sequenceName}" ${run.status}`,
               run.status === 'success' ? 'success' : 'error');
          es.close(); delete sseRefs.current[runId];
          setTimeout(() => { setActiveRuns(prev => prev.filter(r => r.sequenceRunId !== runId)); load(); }, 3000);
        }
      } catch {}
    });
    sseRefs.current[runId] = es;
  }, [push, load]);

  useEffect(() => {
    load();
    const interval = setInterval(load, 10000);
    return () => { clearInterval(interval); Object.values(sseRefs.current).forEach(es => es.close()); };
  }, [load]);

  useEffect(() => {
    activeRuns.filter(r => r.status === 'running').forEach(r => subscribeRun(r.sequenceRunId));
  }, [activeRuns, subscribeRun]);

  const cancelRun = async (runId: string) => {
    try {
      await apiFetch(`/jenx/runs/${runId}`, { method: 'DELETE' });
      push('Run cancelled', 'info'); load();
    } catch { push('Cancel failed', 'error'); }
  };

  const runSequence = async (id: string, name: string) => {
    setRunningSeq(id);
    try {
      await apiFetch<JenxRunResult>(`/jenx/sequences/${id}/run`, { method: 'POST', body: '{}' });
      push(`▶ "${name}" started`, 'success'); load();
    } catch { push('Failed to start pipeline', 'error'); }
    setRunningSeq(null);
  };

  const togglePin = (id: string) => {
    setPinnedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      localStorage.setItem('jenx_pinned', JSON.stringify([...next]));
      return next;
    });
  };

  const getJob = (id: string) => jobs.find(j => j.id === id);

  const successRuns = recentHistory.filter(r => r.status === 'success').length;

  const pinnedSeqs = sequences.filter(s => pinnedIds.has(s.id));
  const unpinnedSeqs = sequences.filter(s => !pinnedIds.has(s.id));
  const displaySeqs = [...pinnedSeqs, ...unpinnedSeqs];

  return (
    <div className="space-y-6">

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Applications',   value: apps.length,            icon: Package,     color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-900/20' },
          { label: 'Active Runs',    value: activeRuns.length,      icon: Activity,    color: 'text-amber-600 dark:text-amber-400',   bg: 'bg-amber-50 dark:bg-amber-900/20' },
          { label: 'Pipelines',      value: sequences.length,       icon: GitBranch,   color: 'text-blue-600 dark:text-blue-400',     bg: 'bg-blue-50 dark:bg-blue-900/20' },
          { label: 'Recent Success', value: successRuns,            icon: CheckCheck,  color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
        ].map(stat => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 flex items-center gap-4 shadow-sm">
              <div className={`h-10 w-10 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
                <Icon size={18} className={stat.color} />
              </div>
              <div>
                <div className="text-2xl font-extrabold text-zinc-900 dark:text-white leading-none">{stat.value}</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mt-0.5">{stat.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Apps Quick Launchpad Section */}
      {apps.length > 0 && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Package size={16} className="text-orange-500" />
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Application Quick Actions</h3>
            </div>
            <button onClick={() => onNavigate('apps')} className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
              All Apps →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {apps.slice(0, 3).map(app => {
              const appJobs = jobs.filter(j => j.appId === app.id);
              const appPipelines = sequences.filter(s => s.appId === app.id);
              return (
                <div key={app.id} className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl border border-zinc-200 dark:border-zinc-700/80 p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-zinc-800 dark:text-zinc-100">{app.name}</span>
                    <span className="text-[10px] font-semibold text-zinc-400">{appJobs.length} jobs · {appPipelines.length} pipelines</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {appJobs.slice(0, 4).map(j => (
                      <button key={j.id} onClick={() => setTriggerJob(j)}
                        className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all hover:scale-105 ${jobTypeColor(j.type)}`}>
                        <span>{jobTypeIcon(j.type)}</span>
                        <span className="truncate max-w-[80px]">{j.name}</span>
                      </button>
                    ))}
                    {appPipelines.slice(0, 2).map(p => (
                      <button key={p.id} onClick={() => runSequence(p.id, p.name)}
                        className="flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300 border border-orange-200 dark:border-orange-700 hover:scale-105 transition-all">
                        <span>🔗</span>
                        <span className="truncate max-w-[90px]">{p.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6">

        {/* LEFT — Launch Pipelines */}
        <div className="lg:col-span-1 2xl:col-span-1 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Quick Launch Pipelines</h3>
            <button onClick={() => onNavigate('sequences')} className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
              Manage →
            </button>
          </div>

          {displaySeqs.length === 0 ? (
            <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-6 text-center">
              <GitBranch size={20} className="text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
              <p className="text-xs text-zinc-400 dark:text-zinc-500">No pipelines yet</p>
              <button onClick={() => onNavigate('sequences')} className="mt-2 text-[11px] font-semibold text-orange-500 hover:underline">Create one →</button>
            </div>
          ) : (
            <div className="space-y-2">
              {displaySeqs.slice(0, 5).map(seq => {
                const isPinned = pinnedIds.has(seq.id);
                return (
                  <div key={seq.id}
                    className={`bg-white dark:bg-zinc-900 rounded-2xl border ${isPinned ? 'border-orange-200 dark:border-orange-800' : 'border-zinc-200 dark:border-zinc-800'} p-4 shadow-sm hover:shadow-md transition-shadow`}>
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          {isPinned && <span className="text-orange-400 text-[10px]">📌</span>}
                          <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100 truncate">{seq.name}</span>
                        </div>
                        <div className="flex items-center gap-1 flex-wrap">
                          {(seq.steps || []).sort((a, b) => a.order - b.order).slice(0, 3).map((step, i) => {
                            const j = getJob(step.jobId);
                            return (
                              <React.Fragment key={step.id || i}>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${j ? jobTypeColor(j.type) : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'}`}>
                                  {j ? `${jobTypeIcon(j.type)} ${j.name}` : '?'}
                                </span>
                                {i < Math.min((seq.steps?.length || 0), 3) - 1 && <ArrowRight size={8} className="text-zinc-400 shrink-0" />}
                              </React.Fragment>
                            );
                          })}
                        </div>
                      </div>
                      <button onClick={() => togglePin(seq.id)} className="ml-2 p-1 text-zinc-300 dark:text-zinc-600 hover:text-orange-400 transition-colors shrink-0">
                        {isPinned ? <Star size={13} className="text-orange-400 fill-orange-400" /> : <Star size={13} />}
                      </button>
                    </div>

                    <button onClick={() => runSequence(seq.id, seq.name)} disabled={runningSeq === seq.id}
                      className="w-full mt-3 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-all disabled:opacity-60">
                      {runningSeq === seq.id ? <Loader size={12} className="animate-spin" /> : <Play size={12} />}
                      {runningSeq === seq.id ? 'Starting...' : 'Run Pipeline'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT — Monitor + Recent History */}
        <div className="lg:col-span-2 2xl:col-span-3 space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Live Monitor</h3>
                {activeRuns.length > 0 && (
                  <span className="h-5 w-5 rounded-full bg-amber-500 text-white text-[10px] font-bold flex items-center justify-center animate-pulse">
                    {activeRuns.length}
                  </span>
                )}
              </div>
              <button onClick={load} className="flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">
                <RefreshCw size={11} /> Refresh
              </button>
            </div>

            {activeRuns.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
                <Activity size={24} className="text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                <p className="text-xs text-zinc-400 dark:text-zinc-500">No active runs — trigger a job or pipeline to see live progress here</p>
              </div>
            ) : (
              <div className="space-y-3">
                {activeRuns.map(run => (
                  <RunCard key={run.sequenceRunId} run={run} onCancel={cancelRun} />
                ))}
              </div>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Recent Runs</h3>
              <button onClick={() => onNavigate('history')} className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                Full History →
              </button>
            </div>

            {recentHistory.length === 0 ? (
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 p-8 text-center">
                <Clock size={24} className="text-zinc-300 dark:text-zinc-600 mx-auto mb-2" />
                <p className="text-xs text-zinc-400 dark:text-zinc-500">No completed runs yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentHistory.map(run => (
                  <RunCard key={run.sequenceRunId} run={run} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {triggerJob && (
        <TriggerModal
          job={triggerJob}
          onClose={() => setTriggerJob(null)}
          onDone={(msg, ok) => push(msg, ok ? 'success' : 'error')}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  APPS TAB — Applications Layer (Jobs + Pipelines)
// ═══════════════════════════════════════════════════════════════════

const AppsTab: React.FC<{
  push: (msg: string, type?: 'success' | 'error' | 'info') => void;
  onNavigate: (tab: JenxTab) => void;
}> = ({ push, onNavigate }) => {
  const [apps, setApps] = useState<JenxApp[]>([]);
  const [jobs, setJobs] = useState<JenxJob[]>([]);
  const [sequences, setSequences] = useState<JenxSequence[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingApp, setEditingApp] = useState<JenxApp | null>(null);
  const [triggerJob, setTriggerJob] = useState<JenxJob | null>(null);
  const [form, setForm] = useState({ name: '', description: '', icon: 'Package', color: 'orange' });

  const load = async () => {
    try {
      const [appList, jobList, seqList] = await Promise.all([
        apiFetch<JenxApp[]>('/jenx/apps'),
        apiFetch<JenxJob[]>('/jenx/jobs'),
        apiFetch<JenxSequence[]>('/jenx/sequences')
      ]);
      setApps(appList);
      setJobs(jobList);
      setSequences(seqList);
    } catch { push('Failed to load apps', 'error'); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name) { push('App name is required', 'error'); return; }
    try {
      if (editingApp) {
        await apiFetch(`/jenx/apps/${editingApp.id}`, { method: 'PUT', body: JSON.stringify(form) });
        push('App updated', 'success');
      } else {
        await apiFetch('/jenx/apps', { method: 'POST', body: JSON.stringify(form) });
        push('App created', 'success');
      }
      setShowForm(false);
      setEditingApp(null);
      setForm({ name: '', description: '', icon: 'Package', color: 'orange' });
      load();
    } catch { push('Failed to save App', 'error'); }
  };

  const deleteApp = async (id: string) => {
    try {
      await apiFetch(`/jenx/apps/${id}`, { method: 'DELETE' });
      push('App deleted', 'info');
      load();
    } catch { push('Failed to delete App', 'error'); }
  };

  const runSequence = async (id: string, name: string) => {
    try {
      await apiFetch<JenxRunResult>(`/jenx/sequences/${id}/run`, { method: 'POST', body: '{}' });
      push(`▶ "${name}" started — check Dashboard`, 'success');
    } catch { push('Failed to start pipeline', 'error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Applications</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Top-level Application layer containing Jobs and Pipelines</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingApp(null); setForm({ name: '', description: '', icon: 'Package', color: 'orange' }); }}
          className="flex items-center gap-2 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-orange-500/20">
          <Plus size={14} /> New Application
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-4">{editingApp ? 'Edit Application' : 'New Application'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">App Name *</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Payment Gateway API" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Description</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Microservice handling stripe & paypal transactions" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">Cancel</button>
            <button onClick={save} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl">{editingApp ? 'Update' : 'Save'}</button>
          </div>
        </div>
      )}

      {/* App Cards */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {apps.map(app => {
          const appJobs = jobs.filter(j => j.appId === app.id);
          const appPipelines = sequences.filter(s => s.appId === app.id);

          const builds = appJobs.filter(j => j.type === 'build');
          const deploys = appJobs.filter(j => j.type === 'deploy');
          const destroys = appJobs.filter(j => j.type === 'destroy');
          const flips = appJobs.filter(j => j.type === 'flip');

          return (
            <div key={app.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-4 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 flex items-center justify-center">
                    <Package size={20} />
                  </div>
                  <div>
                    <h4 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">{app.name}</h4>
                    {app.description && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{app.description}</p>}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => { setEditingApp(app); setForm({ name: app.name, description: app.description || '', icon: app.icon || 'Package', color: app.color || 'orange' }); setShowForm(true); }}
                    className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                    <Edit3 size={13} />
                  </button>
                  <button onClick={() => deleteApp(app.id)} className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              {/* Categorized Jobs */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Jobs ({appJobs.length})</span>
                  <button onClick={() => onNavigate('jobs')} className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                    + Add Job to App
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Build */}
                  <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-2.5 border border-zinc-200/80 dark:border-zinc-700/60">
                    <div className="text-[10px] font-extrabold text-blue-700 dark:text-blue-400 mb-1.5">🔨 BUILD ({builds.length})</div>
                    <div className="space-y-1">
                      {builds.map(j => (
                        <button key={j.id} onClick={() => setTriggerJob(j)}
                          className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-orange-400 transition-all text-zinc-800 dark:text-zinc-200 group">
                          <span className="truncate">{j.name}</span>
                          <Play size={10} className="text-orange-500 shrink-0 ml-1" />
                        </button>
                      ))}
                      {builds.length === 0 && <div className="text-[10px] text-zinc-400 italic">No build jobs</div>}
                    </div>
                  </div>

                  {/* Deploy */}
                  <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-2.5 border border-zinc-200/80 dark:border-zinc-700/60">
                    <div className="text-[10px] font-extrabold text-emerald-700 dark:text-emerald-400 mb-1.5">🚀 DEPLOY ({deploys.length})</div>
                    <div className="space-y-1">
                      {deploys.map(j => (
                        <button key={j.id} onClick={() => setTriggerJob(j)}
                          className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-orange-400 transition-all text-zinc-800 dark:text-zinc-200 group">
                          <span className="truncate">{j.name}</span>
                          <Play size={10} className="text-orange-500 shrink-0 ml-1" />
                        </button>
                      ))}
                      {deploys.length === 0 && <div className="text-[10px] text-zinc-400 italic">No deploy jobs</div>}
                    </div>
                  </div>

                  {/* Flip */}
                  <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-2.5 border border-zinc-200/80 dark:border-zinc-700/60">
                    <div className="text-[10px] font-extrabold text-purple-700 dark:text-purple-400 mb-1.5">🔀 FLIP ({flips.length})</div>
                    <div className="space-y-1">
                      {flips.map(j => (
                        <button key={j.id} onClick={() => setTriggerJob(j)}
                          className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-orange-400 transition-all text-zinc-800 dark:text-zinc-200 group">
                          <span className="truncate">{j.name}</span>
                          <Play size={10} className="text-purple-500 shrink-0 ml-1" />
                        </button>
                      ))}
                      {flips.length === 0 && <div className="text-[10px] text-zinc-400 italic">No flip jobs</div>}
                    </div>
                  </div>

                  {/* Destroy */}
                  <div className="bg-zinc-50 dark:bg-zinc-800/40 rounded-xl p-2.5 border border-zinc-200/80 dark:border-zinc-700/60">
                    <div className="text-[10px] font-extrabold text-rose-700 dark:text-rose-400 mb-1.5">💣 DESTROY ({destroys.length})</div>
                    <div className="space-y-1">
                      {destroys.map(j => (
                        <button key={j.id} onClick={() => setTriggerJob(j)}
                          className="w-full flex items-center justify-between px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 hover:border-rose-400 transition-all text-zinc-800 dark:text-zinc-200 group">
                          <span className="truncate">{j.name}</span>
                          <Play size={10} className="text-rose-500 shrink-0 ml-1" />
                        </button>
                      ))}
                      {destroys.length === 0 && <div className="text-[10px] text-zinc-400 italic">No destroy jobs</div>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Pipelines belonging to this App */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Pipelines ({appPipelines.length})</span>
                  <button onClick={() => onNavigate('sequences')} className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                    + Add Pipeline to App
                  </button>
                </div>
                <div className="space-y-1.5">
                  {appPipelines.map(seq => (
                    <div key={seq.id} className="flex items-center justify-between p-2.5 rounded-xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-200/60 dark:border-orange-800/50">
                      <div className="flex items-center gap-2 min-w-0">
                        <GitBranch size={13} className="text-orange-500 shrink-0" />
                        <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 truncate">{seq.name}</span>
                        <span className="text-[10px] text-zinc-400">({seq.steps?.length || 0} steps)</span>
                      </div>
                      <button onClick={() => runSequence(seq.id, seq.name)}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-orange-500 hover:bg-orange-600 text-white transition-all shrink-0">
                        <Play size={10} /> Run
                      </button>
                    </div>
                  ))}
                  {appPipelines.length === 0 && (
                    <div className="text-[10px] text-zinc-400 italic py-1 text-center bg-zinc-50 dark:bg-zinc-800/30 rounded-lg">
                      No pipelines created for this App yet
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {apps.length === 0 && !showForm && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
            <div className="h-16 w-16 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-4">
              <Package size={26} className="text-orange-400" />
            </div>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-1">No Applications defined</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Create an Application to organize your build, deploy, flip & destroy jobs and pipelines</p>
          </div>
        )}
      </div>

      {triggerJob && (
        <TriggerModal job={triggerJob} onClose={() => setTriggerJob(null)}
          onDone={(msg, ok) => push(msg, ok ? 'success' : 'error')} />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  JOBS TAB
// ═══════════════════════════════════════════════════════════════════

const JobsTab: React.FC<{ push: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ push }) => {
  const [jobs, setJobs] = useState<JenxJob[]>([]);
  const [apps, setApps] = useState<JenxApp[]>([]);
  const [configs, setConfigs] = useState<JenxConfig[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [triggerJob, setTriggerJob] = useState<JenxJob | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [form, setForm] = useState({
    name: '', type: 'build' as JenxJob['type'], jobUrl: '', configId: '', appId: '', description: '',
    params: [] as JenxParam[]
  });

  const load = async () => {
    try {
      const [j, a, c] = await Promise.all([
        apiFetch<JenxJob[]>('/jenx/jobs'),
        apiFetch<JenxApp[]>('/jenx/apps').catch(() => []),
        apiFetch<JenxConfig[]>('/jenx/configs')
      ]);
      setJobs(j); setApps(a); setConfigs(c);
    } catch { push('Failed to load jobs', 'error'); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name || !form.jobUrl) { push('Name and Job URL are required', 'error'); return; }
    try {
      if (editingId) {
        await apiFetch(`/jenx/jobs/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        push('Job updated', 'success');
      } else {
        await apiFetch('/jenx/jobs', { method: 'POST', body: JSON.stringify(form) });
        push('Job saved', 'success');
      }
      setShowForm(false); setEditingId(null);
      setForm({ name: '', type: 'build', jobUrl: '', configId: '', appId: '', description: '', params: [] });
      load();
    } catch { push('Failed to save', 'error'); }
  };

  const deleteJob = async (id: string) => {
    try { await apiFetch(`/jenx/jobs/${id}`, { method: 'DELETE' }); push('Job deleted', 'info'); load(); }
    catch { push('Delete failed', 'error'); }
  };

  const addParam = () => setForm(f => ({
    ...f, params: [...f.params, { key: '', defaultValue: '', description: '', required: false, type: 'string' }]
  }));

  const filtered = filterType === 'all' ? jobs : jobs.filter(j => j.type === filterType);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Job Library</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{jobs.length} job{jobs.length !== 1 ? 's' : ''} defined</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200 dark:border-zinc-700 overflow-hidden text-[11px] font-semibold">
            {(['all', 'build', 'deploy', 'flip', 'destroy'] as const).map(t => (
              <button key={t} onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 transition-all ${filterType === t ? 'bg-orange-500 text-white' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}>
                {t === 'all' ? 'All' : jobTypeIcon(t) + ' ' + t.charAt(0).toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
          <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ name: '', type: 'build', jobUrl: '', configId: configs[0]?.id || '', appId: '', description: '', params: [] }); }}
            className="flex items-center gap-2 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-orange-500/20">
            <Plus size={14} /> Add Job
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-4">{editingId ? 'Edit Job' : 'Add Job'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Job Name *</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Build Frontend" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Type *</label>
              <select className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as JenxJob['type'] }))}>
                <option value="build">🔨 Build</option>
                <option value="deploy">🚀 Deploy</option>
                <option value="flip">🔀 Flip</option>
                <option value="destroy">💣 Destroy</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Job URL *</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="https://jenkins.example.com/job/name" value={form.jobUrl} onChange={e => setForm(f => ({ ...f, jobUrl: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Application (Layer)</label>
              <select className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                value={form.appId} onChange={e => setForm(f => ({ ...f, appId: e.target.value }))}>
                <option value="">Standalone (No App)</option>
                {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Jenkins Server</label>
              <select className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                value={form.configId} onChange={e => setForm(f => ({ ...f, configId: e.target.value }))}>
                <option value="">Select server...</option>
                {configs.map(c => <option key={c.id} value={c.id}>{c.displayName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Description</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Optional description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>

          <div className="mb-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Parameters</label>
              <button onClick={addParam} className="flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                <Plus size={11} /> Add Param
              </button>
            </div>
            {form.params.length === 0 && <p className="text-xs text-zinc-400 italic">No params — job triggers without parameters.</p>}
            {form.params.map((p, idx) => (
              <div key={idx} className="flex gap-2 mb-2 items-center">
                <input className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono"
                  placeholder="KEY" value={p.key} onChange={e => { const ps = [...form.params]; ps[idx] = { ...ps[idx], key: e.target.value }; setForm(f => ({ ...f, params: ps })); }} />
                <input className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
                  placeholder="Default value" value={p.defaultValue} onChange={e => { const ps = [...form.params]; ps[idx] = { ...ps[idx], defaultValue: e.target.value }; setForm(f => ({ ...f, params: ps })); }} />
                <input className="flex-1 px-2 py-1.5 text-xs rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400"
                  placeholder="Description" value={p.description} onChange={e => { const ps = [...form.params]; ps[idx] = { ...ps[idx], description: e.target.value }; setForm(f => ({ ...f, params: ps })); }} />
                <button onClick={() => setForm(f => ({ ...f, params: f.params.filter((_, i) => i !== idx) }))} className="p-1.5 text-rose-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20">
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">Cancel</button>
            <button onClick={save} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl">{editingId ? 'Update' : 'Save'}</button>
          </div>
        </div>
      )}

      {/* Job Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
        {filtered.map(job => {
          const app = apps.find(a => a.id === job.appId);
          return (
            <div key={job.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col">
              <div className="flex-1">
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${jobTypeColor(job.type)}`}>
                    {jobTypeIcon(job.type)} {job.type.toUpperCase()}
                  </span>
                  {app && (
                    <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md truncate max-w-[100px]">
                      📦 {app.name}
                    </span>
                  )}
                </div>
                <div className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-1">{job.name}</div>
                {job.description && <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mb-2 line-clamp-2">{job.description}</div>}
                <div className="text-[10px] text-zinc-400 dark:text-zinc-500 font-mono truncate mb-3">{job.jobUrl}</div>
                {job.params && job.params.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-3">
                    {job.params.slice(0, 3).map(p => (
                      <span key={p.key} className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded text-[10px] font-mono">{p.key}</span>
                    ))}
                    {job.params.length > 3 && <span className="text-[10px] text-zinc-400">+{job.params.length - 3}</span>}
                  </div>
                )}
              </div>
              <div className="flex gap-2 mt-auto">
                <button onClick={() => setTriggerJob(job)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold rounded-xl bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-400 border border-orange-200 dark:border-orange-800 hover:bg-orange-100 dark:hover:bg-orange-900/40 transition-all">
                  <Play size={11} /> Trigger
                </button>
                <button onClick={() => { setEditingId(job.id); setForm({ name: job.name, type: job.type, jobUrl: job.jobUrl, configId: job.configId, appId: job.appId || '', description: job.description, params: job.params || [] }); setShowForm(true); }}
                  className="p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all">
                  <Edit3 size={13} />
                </button>
                <button onClick={() => deleteJob(job.id)}
                  className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
            <div className="h-14 w-14 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-3">
              <Layers size={22} className="text-orange-400" />
            </div>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-1">No jobs yet</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Add your first Jenkins job to get started</p>
          </div>
        )}
      </div>

      {triggerJob && (
        <TriggerModal job={triggerJob} onClose={() => setTriggerJob(null)}
          onDone={(msg, ok) => push(msg, ok ? 'success' : 'error')} />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  SEQUENCES TAB (Ultra-Clean Pipeline Builder)
// ═══════════════════════════════════════════════════════════════════

const SequencesTab: React.FC<{ push: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ push }) => {
  const [sequences, setSequences] = useState<JenxSequence[]>([]);
  const [jobs, setJobs] = useState<JenxJob[]>([]);
  const [apps, setApps] = useState<JenxApp[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingSeq, setEditingSeq] = useState<JenxSequence | null>(null);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [showCustomParamsStep, setShowCustomParamsStep] = useState<Record<number, boolean>>({});
  const [showAdvancedStep, setShowAdvancedStep] = useState<Record<number, boolean>>({});
  const [form, setForm] = useState({ name: '', description: '', appId: '', abortOnFailure: true, steps: [] as JenxSequenceStep[] });

  const load = async () => {
    try {
      const [s, j, a] = await Promise.all([
        apiFetch<JenxSequence[]>('/jenx/sequences'),
        apiFetch<JenxJob[]>('/jenx/jobs'),
        apiFetch<JenxApp[]>('/jenx/apps').catch(() => [])
      ]);
      setSequences(s); setJobs(j); setApps(a);
    } catch { push('Failed to load pipelines', 'error'); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name) { push('Pipeline name is required', 'error'); return; }
    const payload = { ...form, steps: form.steps.map((s, i) => ({ ...s, order: i })) };
    try {
      if (editingSeq) {
        await apiFetch(`/jenx/sequences/${editingSeq.id}`, { method: 'PUT', body: JSON.stringify(payload) });
        push('Pipeline updated', 'success');
      } else {
        await apiFetch('/jenx/sequences', { method: 'POST', body: JSON.stringify(payload) });
        push('Pipeline created', 'success');
      }
      setShowForm(false); setEditingSeq(null);
      setForm({ name: '', description: '', appId: '', abortOnFailure: true, steps: [] });
      load();
    } catch { push('Save failed', 'error'); }
  };

  const deleteSeq = async (id: string) => {
    try { await apiFetch(`/jenx/sequences/${id}`, { method: 'DELETE' }); push('Deleted', 'info'); load(); }
    catch { push('Delete failed', 'error'); }
  };

  const runSequence = async (id: string, name: string) => {
    setRunningId(id);
    try {
      await apiFetch<JenxRunResult>(`/jenx/sequences/${id}/run`, { method: 'POST', body: '{}' });
      push(`▶ "${name}" started — check Dashboard`, 'success'); load();
    } catch { push('Start failed', 'error'); }
    setRunningId(null);
  };

  const addStep = () => {
    const defaultJob = form.appId ? jobs.find(j => j.appId === form.appId) || jobs[0] : jobs[0];
    const autoAlias = defaultJob ? defaultJob.name.toLowerCase().replace(/[^a-z0-9]/g, '') : `step${form.steps.length + 1}`;
    setForm(f => ({
      ...f, steps: [...f.steps, { id: '', jobId: defaultJob?.id || '', order: f.steps.length, alias: autoAlias, paramOverrides: {}, outputCaptureVar: '', outputCaptureRegex: '', outputPrefixTemplate: '' }]
    }));
  };

  const moveStep = (idx: number, dir: 'up' | 'down') => {
    const s = [...form.steps]; const swap = dir === 'up' ? idx - 1 : idx + 1;
    if (swap < 0 || swap >= s.length) return;
    [s[idx], s[swap]] = [s[swap], s[idx]];
    setForm(f => ({ ...f, steps: s }));
  };

  const getJob = (id: string) => jobs.find(j => j.id === id);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Pipelines</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Chain pre-defined jobs into an automated execution sequence</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingSeq(null); setForm({ name: '', description: '', appId: '', abortOnFailure: true, steps: [] }); }}
          className="flex items-center gap-2 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-orange-500/20">
          <Plus size={14} /> New Pipeline
        </button>
      </div>

      {/* Clean Pipeline Builder Form */}
      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-4">{editingSeq ? 'Edit Pipeline' : 'New Pipeline'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Pipeline Name *</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Build -> Deploy -> Flip Pipeline" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Application (Layer)</label>
              <select className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                value={form.appId} onChange={e => setForm(f => ({ ...f, appId: e.target.value }))}>
                <option value="">Standalone (No App)</option>
                {apps.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">Description</label>
              <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder="Optional description" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
            </div>
          </div>

          <label className="flex items-center gap-2 mb-5 cursor-pointer w-fit">
            <input type="checkbox" checked={form.abortOnFailure} onChange={e => setForm(f => ({ ...f, abortOnFailure: e.target.checked }))} className="w-4 h-4 rounded accent-orange-500" />
            <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">Abort remaining steps on any failure</span>
          </label>

          {/* Simple Job Sequence Picker */}
          <div className="mb-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ListOrdered size={16} className="text-orange-500" />
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Choose Job Sequence ({form.steps.length} steps)</span>
              </div>
              <button onClick={addStep} disabled={jobs.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 border border-orange-200 dark:border-orange-700 hover:bg-orange-100 transition-all disabled:opacity-40">
                <Plus size={12} /> Add Job Step
              </button>
            </div>

            {jobs.length === 0 && (
              <div className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-xl border border-amber-200 dark:border-amber-800 text-xs text-amber-700 dark:text-amber-400">
                ⚠️ Define jobs in the Jobs tab first before adding them to a pipeline.
              </div>
            )}

            {form.steps.map((step, idx) => {
              const job = getJob(step.jobId);
              const isCustParams = showCustomParamsStep[idx] || false;
              const isAdv = showAdvancedStep[idx] || false;
              const availableJobs = form.appId ? jobs.filter(j => j.appId === form.appId || !j.appId) : jobs;

              return (
                <div key={idx} className="mb-3">
                  <div className="bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 rounded-xl p-4 shadow-2xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1">
                        <span className="h-6 w-6 rounded-full bg-orange-500 text-white text-xs font-extrabold flex items-center justify-center shrink-0">{idx + 1}</span>
                        <div className="flex-1">
                          <label className="text-[10px] font-semibold text-zinc-400 block mb-1">Pick Pre-Defined Job</label>
                          <select className="w-full max-w-md px-3 py-1.5 text-xs font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                            value={step.jobId} onChange={e => {
                              const selectedJ = jobs.find(x => x.id === e.target.value);
                              const autoAlias = selectedJ ? selectedJ.name.toLowerCase().replace(/[^a-z0-9]/g, '') : `step${idx + 1}`;
                              const s = [...form.steps]; s[idx] = { ...s[idx], jobId: e.target.value, alias: autoAlias };
                              setForm(f => ({ ...f, steps: s }));
                            }}>
                            {availableJobs.map(j => (
                              <option key={j.id} value={j.id}>{jobTypeIcon(j.type)} {j.name} ({j.type.toUpperCase()})</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1">
                        <button onClick={() => moveStep(idx, 'up')} disabled={idx === 0} className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 disabled:opacity-20"><ChevronUp size={14} /></button>
                        <button onClick={() => moveStep(idx, 'down')} disabled={idx === form.steps.length - 1} className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 disabled:opacity-20"><ChevronDown size={14} /></button>
                        <button onClick={() => setForm(f => ({ ...f, steps: f.steps.filter((_, i) => i !== idx) }))} className="p-1.5 text-rose-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20"><X size={14} /></button>
                      </div>
                    </div>

                    {/* Simple Job Summary Banner */}
                    {job && (
                      <div className="mt-2 text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-between gap-2 flex-wrap bg-white/70 dark:bg-zinc-800/80 px-3 py-1.5 rounded-lg border border-zinc-200/60 dark:border-zinc-700/60">
                        <div className="flex items-center gap-2">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${jobTypeColor(job.type)}`}>{jobTypeIcon(job.type)} {job.type}</span>
                          <span className="font-mono text-[10px] text-zinc-400 truncate max-w-[200px]">{job.jobUrl}</span>
                          {job.params && job.params.length > 0 && <span className="text-[10px] font-semibold text-orange-600 dark:text-orange-400">({job.params.length} default params ready)</span>}
                        </div>
                        <div className="flex items-center gap-3">
                          {job.params && job.params.length > 0 && (
                            <button type="button" onClick={() => setShowCustomParamsStep(prev => ({ ...prev, [idx]: !prev[idx] }))}
                              className="text-[10px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                              {isCustParams ? 'Close Param Mapping' : '⚙️ Override / Map Params'}
                            </button>
                          )}
                          <button type="button" onClick={() => setShowAdvancedStep(prev => ({ ...prev, [idx]: !prev[idx] }))}
                            className="text-[10px] font-semibold text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                            {isAdv ? 'Hide Var Capture' : '⚡ Capture Var Output'}
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Parameter Override mapping (only shown if user clicks override) */}
                    {isCustParams && job && job.params && job.params.length > 0 && (
                      <div className="mt-2.5 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700">
                        <div className="text-[10px] font-bold text-zinc-700 dark:text-zinc-300 mb-2 flex items-center justify-between">
                          <span>Map Parameter Values (use {'{{alias.varName}}'} to pass outputs from previous steps)</span>
                          <span className="font-mono text-zinc-400">Step Alias: {step.alias}</span>
                        </div>
                        <div className="space-y-1.5">
                          {job.params.map(p => (
                            <div key={p.key} className="flex items-center gap-2">
                              <span className="text-[10px] font-mono font-semibold text-zinc-600 dark:text-zinc-300 w-28 shrink-0 truncate">{p.key}</span>
                              <input className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono text-zinc-800 dark:text-zinc-100"
                                placeholder={p.defaultValue ? `Default: ${p.defaultValue}` : "e.g. {{buildStep.buildNumber}}"}
                                value={step.paramOverrides?.[p.key] || ''}
                                onChange={e => { const s = [...form.steps]; s[idx] = { ...s[idx], paramOverrides: { ...(s[idx].paramOverrides || {}), [p.key]: e.target.value } }; setForm(f => ({ ...f, steps: s })); }} />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Advanced Variable Output Capture */}
                    {isAdv && (
                      <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-2 p-3 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700">
                        <div>
                          <label className="text-[9px] font-semibold text-zinc-500 block mb-1">Variable Name</label>
                          <input className="w-full px-2 py-1 text-[10px] rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono"
                            placeholder="buildNumber"
                            value={step.outputCaptureVar || ''}
                            onChange={e => { const s = [...form.steps]; s[idx] = { ...s[idx], outputCaptureVar: e.target.value }; setForm(f => ({ ...f, steps: s })); }} />
                        </div>
                        <div>
                          <label className="text-[9px] font-semibold text-zinc-500 block mb-1">Console Output Regex</label>
                          <input className="w-full px-2 py-1 text-[10px] rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono"
                            placeholder="Build #(\\d+)"
                            value={step.outputCaptureRegex || ''}
                            onChange={e => { const s = [...form.steps]; s[idx] = { ...s[idx], outputCaptureRegex: e.target.value }; setForm(f => ({ ...f, steps: s })); }} />
                        </div>
                        <div>
                          <label className="text-[9px] font-semibold text-zinc-500 block mb-1">Prefix Template</label>
                          <input className="w-full px-2 py-1 text-[10px] rounded border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 font-mono"
                            placeholder="1.0.0.{{value}}"
                            value={step.outputPrefixTemplate || ''}
                            onChange={e => { const s = [...form.steps]; s[idx] = { ...s[idx], outputPrefixTemplate: e.target.value }; setForm(f => ({ ...f, steps: s })); }} />
                        </div>
                      </div>
                    )}
                  </div>
                  {idx < form.steps.length - 1 && (
                    <div className="flex justify-center py-1"><ArrowDown size={13} className="text-zinc-400 dark:text-zinc-600" /></div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">Cancel</button>
            <button onClick={save} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl">{editingSeq ? 'Update' : 'Save'}</button>
          </div>
        </div>
      )}

      {/* Sequence Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {sequences.map(seq => {
          const app = apps.find(a => a.id === seq.appId);
          return (
            <div key={seq.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{seq.name}</span>
                    {app && <span className="text-[10px] font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">📦 {app.name}</span>}
                  </div>
                  {seq.description && <div className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">{seq.description}</div>}
                </div>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${statusBg(seq.lastRunStatus || 'idle')}`}>
                  {seq.lastRunStatus || 'idle'}
                </span>
              </div>

              <div className="flex items-center gap-1 mb-4 flex-wrap">
                {(seq.steps || []).sort((a, b) => a.order - b.order).map((step, i) => {
                  const j = jobs.find(x => x.id === step.jobId);
                  return (
                    <React.Fragment key={step.id || i}>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${j ? jobTypeColor(j.type) : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500 border-zinc-200 dark:border-zinc-700'}`}>
                        {j ? `${jobTypeIcon(j.type)} ${j.name}` : 'Unknown'}
                      </span>
                      {i < (seq.steps?.length || 0) - 1 && <ArrowRight size={9} className="text-zinc-400 shrink-0" />}
                    </React.Fragment>
                  );
                })}
                {(!seq.steps || seq.steps.length === 0) && <span className="text-xs text-zinc-400">No steps</span>}
              </div>

              <div className="text-[10px] text-zinc-400 dark:text-zinc-500 mb-3 flex items-center gap-3 flex-wrap">
                <span>{seq.steps?.length || 0} step{(seq.steps?.length || 0) !== 1 ? 's' : ''}</span>
                {seq.abortOnFailure && <span className="text-amber-600 dark:text-amber-400">⚡ Abort on fail</span>}
                {seq.lastRunAt && <span>Last: {fmtDateTime(seq.lastRunAt)}</span>}
              </div>

              <div className="flex gap-2">
                <button onClick={() => runSequence(seq.id, seq.name)} disabled={runningId === seq.id}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold rounded-xl bg-orange-500 hover:bg-orange-600 text-white transition-all disabled:opacity-60">
                  {runningId === seq.id ? <Loader size={11} className="animate-spin" /> : <Play size={11} />}
                  {runningId === seq.id ? 'Starting...' : 'Run'}
                </button>
                <button onClick={() => { setEditingSeq(seq); setForm({ name: seq.name, description: seq.description || '', appId: seq.appId || '', abortOnFailure: seq.abortOnFailure, steps: (seq.steps || []).sort((a, b) => a.order - b.order) }); setShowForm(true); }}
                  className="p-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all">
                  <Edit3 size={13} />
                </button>
                <button onClick={() => deleteSeq(seq.id)}
                  className="p-1.5 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-all">
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
        {sequences.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center py-16 text-center">
            <div className="h-14 w-14 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-3">
              <GitBranch size={22} className="text-orange-400" />
            </div>
            <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-1">No pipelines yet</h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Chain jobs together to automate your workflows</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  HISTORY TAB
// ═══════════════════════════════════════════════════════════════════

const HistoryTab: React.FC<{ push: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ push }) => {
  const [history, setHistory] = useState<JenxRunResult[]>([]);

  const load = async () => {
    try { setHistory(await apiFetch<JenxRunResult[]>('/jenx/runs')); }
    catch { push('Failed to load history', 'error'); }
  };

  useEffect(() => { load(); }, []);

  const clearHistory = async () => {
    try { await apiFetch('/jenx/runs/history', { method: 'DELETE' }); push('History cleared', 'info'); load(); }
    catch { push('Clear failed', 'error'); }
  };

  const successCount = history.filter(r => r.status === 'success').length;
  const failedCount = history.filter(r => r.status === 'failed').length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Run History</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            {history.length} run{history.length !== 1 ? 's' : ''} · {successCount} succeeded · {failedCount} failed
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">
            <RefreshCw size={13} />
          </button>
          {history.length > 0 && (
            <button onClick={clearHistory} className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20">
              <Trash2 size={13} /> Clear
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-14 w-14 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center mb-3">
            <Clock size={22} className="text-orange-400" />
          </div>
          <h3 className="text-sm font-bold text-zinc-700 dark:text-zinc-300 mb-1">No history yet</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Completed pipeline runs will appear here</p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map(run => <RunCard key={run.sequenceRunId} run={run} />)}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  AUTH TAB
// ═══════════════════════════════════════════════════════════════════

const AuthTab: React.FC<{ push: (msg: string, type?: 'success' | 'error' | 'info') => void }> = ({ push }) => {
  const [configs, setConfigs] = useState<JenxConfig[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [form, setForm] = useState({ displayName: '', jenkinsUrl: '', username: '', apiToken: '' });

  const load = async () => {
    try { setConfigs(await apiFetch<JenxConfig[]>('/jenx/configs')); }
    catch { push('Failed to load', 'error'); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.displayName || !form.jenkinsUrl || !form.username) { push('Fill all required fields', 'error'); return; }
    try {
      if (editingId) { await apiFetch(`/jenx/configs/${editingId}`, { method: 'PUT', body: JSON.stringify(form) }); push('Updated', 'success'); }
      else { await apiFetch('/jenx/configs', { method: 'POST', body: JSON.stringify(form) }); push('Saved', 'success'); }
      setShowForm(false); setEditingId(null); setForm({ displayName: '', jenkinsUrl: '', username: '', apiToken: '' }); load();
    } catch { push('Save failed', 'error'); }
  };

  const test = async (id: string) => {
    setTesting(id);
    try {
      const r = await apiFetch<{ ok: boolean; message: string; version: string; durationMs: number }>(`/jenx/configs/${id}/test`, { method: 'POST', body: '{}' });
      push(r.ok ? `✅ Connected — Jenkins ${r.version} (${r.durationMs}ms)` : `❌ ${r.message}`, r.ok ? 'success' : 'error');
      load();
    } catch { push('Test failed', 'error'); }
    setTesting(null);
  };

  const del = async (id: string) => {
    try { await apiFetch(`/jenx/configs/${id}`, { method: 'DELETE' }); push('Deleted', 'info'); load(); }
    catch { push('Delete failed', 'error'); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Jenkins Auth</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">One-time setup — configure your Jenkins servers</p>
        </div>
        <button onClick={() => { setShowForm(true); setEditingId(null); setForm({ displayName: '', jenkinsUrl: '', username: '', apiToken: '' }); }}
          className="flex items-center gap-2 px-3 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-orange-500/20">
          <Plus size={14} /> Add Server
        </button>
      </div>

      {configs.length === 0 && !showForm && (
        <div className="flex items-start gap-3 p-4 bg-orange-50 dark:bg-orange-900/20 rounded-2xl border border-orange-200 dark:border-orange-800">
          <Shield size={16} className="text-orange-500 shrink-0 mt-0.5" />
          <div className="text-xs text-orange-700 dark:text-orange-300">
            <div className="font-bold mb-0.5">Getting Started</div>
            Add a Jenkins server with your URL, username and API token. This is a one-time step — your credentials are stored securely on the server and never exposed to the browser.
          </div>
        </div>
      )}

      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-4">{editingId ? 'Edit Server' : 'Add Jenkins Server'}</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: 'Display Name *', placeholder: 'Production Jenkins', field: 'displayName' },
              { label: 'Jenkins URL *', placeholder: 'https://jenkins.example.com', field: 'jenkinsUrl' },
              { label: 'Username *', placeholder: 'jenkins-user', field: 'username' },
            ].map(f => (
              <div key={f.field}>
                <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">{f.label}</label>
                <input className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                  placeholder={f.placeholder} value={(form as any)[f.field]}
                  onChange={e => setForm(prev => ({ ...prev, [f.field]: e.target.value }))} />
              </div>
            ))}
            <div>
              <label className="block text-xs font-semibold text-zinc-600 dark:text-zinc-400 mb-1">API Token *</label>
              <input type="password" className="w-full px-3 py-2 text-sm rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-orange-400/30"
                placeholder={editingId ? 'Leave blank to keep existing' : 'API Token'}
                value={form.apiToken} onChange={e => setForm(f => ({ ...f, apiToken: e.target.value }))} />
            </div>
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">Cancel</button>
            <button onClick={save} className="px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl">{editingId ? 'Update' : 'Save'}</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {configs.map(c => (
          <div key={c.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-lg bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center shrink-0">
                  <Server size={14} className="text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <div className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{c.displayName}</div>
                  <div className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono truncate max-w-[140px]">{c.jenkinsUrl}</div>
                </div>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border
                ${c.connectionStatus === 'ok' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-700'
                : c.connectionStatus === 'error' ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-900/30 dark:text-rose-300 dark:border-rose-700'
                : 'bg-zinc-100 text-zinc-500 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700'}`}>
                {c.connectionStatus === 'ok' ? '● Connected' : c.connectionStatus === 'error' ? '● Error' : '○ Untested'}
              </span>
            </div>
            <div className="text-[11px] text-zinc-500 dark:text-zinc-400 space-y-0.5 mb-4">
              <div>User: <span className="font-semibold text-zinc-700 dark:text-zinc-300">{c.username}</span></div>
              {c.jenkinsVersion && <div>Version: <span className="font-semibold">{c.jenkinsVersion}</span></div>}
              {c.connectionMessage && c.connectionStatus !== 'ok' && <div className="text-rose-500 text-[10px]">{c.connectionMessage}</div>}
            </div>
            <div className="flex gap-2">
              <button onClick={() => test(c.id)} disabled={testing === c.id}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-[11px] font-semibold rounded-lg border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 transition-all disabled:opacity-50">
                {testing === c.id ? <Loader size={11} className="animate-spin" /> : <Zap size={11} />}
                Test
              </button>
              <button onClick={() => { setEditingId(c.id); setForm({ displayName: c.displayName, jenkinsUrl: c.jenkinsUrl, username: c.username, apiToken: '' }); setShowForm(true); }}
                className="p-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800">
                <Edit3 size={13} />
              </button>
              <button onClick={() => del(c.id)} className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-900/20">
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
        {configs.length === 0 && !showForm && (
          <div className="col-span-full flex flex-col items-center justify-center py-12 text-center">
            <Server size={28} className="text-zinc-300 dark:text-zinc-600 mb-3" />
            <p className="text-sm font-bold text-zinc-600 dark:text-zinc-400">No servers configured</p>
            <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-1">Add your Jenkins server above to get started</p>
          </div>
        )}
      </div>
    </div>
  );
};
