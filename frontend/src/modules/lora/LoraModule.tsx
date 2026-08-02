import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Activity, Terminal, Server, Search, Filter, Play, Pause, RefreshCw,
  Plus, Trash2, Edit3, X, Check, Copy, ChevronRight, ChevronDown, ChevronUp, Clock,
  AlertTriangle, CheckCircle2, Circle, XCircle, Shield, Loader, Layers,
  BarChart2, Bookmark, Sliders, ArrowDown, ArrowUp, Cpu, Database, Eye, Globe,
  Sun, Moon, Save, HelpCircle, Info, Tag, CheckSquare, Square, GitCommit, Network, Zap
} from 'lucide-react';
import { apiFetch } from '../../lib/api';

// ─── Types ──────────────────────────────────────────────────────────────────

interface LoraProfile {
  id: string;
  alias: string;
  username: string;
  password?: string;
  role: string;
  region: string;
  namespace: string;
  provider: string;
  loginStatus: 'connected' | 'disconnected' | 'error';
  loginError?: string;
}

interface LoraPodInfo {
  name: string;
  appLabel: string;
  namespace: string;
  phase: string;
  restartCount: number;
  node: string;
  startedAt: string;
  region: string;
}

interface LoraLogEntry {
  id: string;
  timestamp: string;
  logLevel: 'INFO' | 'WARN' | 'ERROR' | 'DEBUG' | 'FATAL';
  podName: string;
  containerName: string;
  namespace: string;
  region?: string;
  appName?: string;
  traceId?: string;
  logTrackingId?: string;
  message: string;
  rawJson?: string;
  attributes?: Record<string, any>;
}

interface LoraTraceSpan {
  service: string;
  podName: string;
  region: string;
  logLevel: string;
  message: string;
  timestamp: string;
  offsetMs: number;
  logs: LoraLogEntry[];
}

interface LoraTraceView {
  traceId: string;
  totalSpans: number;
  totalDurationMs: number;
  spans: LoraTraceSpan[];
  logs: LoraLogEntry[];
}

interface LoraSavedQuery {
  id: string;
  name: string;
  profileId?: string;
  searchQuery?: string;
  traceIdFilter?: string;
  trackingIdFilter?: string;
  levelFilter?: string;
  regionFilter?: string;
  selectedPods?: string;
  namespaceFilter?: string;
}

interface AlertRule {
  id?: string;
  name: string;
  pattern: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  enabled: boolean;
}

type LoraTab = 'explorer' | 'queries' | 'alerts' | 'profiles';

// ─── Utilities ───────────────────────────────────────────────────────────────

const levelBadgeStyle = (level: string, isConsoleDark: boolean) => {
  const lvl = level.toUpperCase();
  if (isConsoleDark) {
    switch (lvl) {
      case 'ERROR':
      case 'FATAL': return 'bg-rose-500/20 text-rose-400 border-rose-500/40 font-bold';
      case 'WARN':  return 'bg-amber-500/20 text-amber-300 border-amber-500/40 font-bold';
      case 'INFO':  return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 font-bold';
      case 'DEBUG': return 'bg-blue-500/20 text-blue-400 border-blue-500/40 font-bold';
      default:      return 'bg-zinc-800 text-zinc-400 border-zinc-700';
    }
  } else {
    switch (lvl) {
      case 'ERROR':
      case 'FATAL': return 'bg-rose-100 text-rose-800 border-rose-300 font-bold';
      case 'WARN':  return 'bg-amber-100 text-amber-800 border-amber-300 font-bold';
      case 'INFO':  return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
      case 'DEBUG': return 'bg-blue-100 text-blue-800 border-blue-300 font-bold';
      default:      return 'bg-zinc-100 text-zinc-700 border-zinc-300';
    }
  }
};

const fmtTime = (iso: string) => {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch { return iso; }
};

// ─── LOG HISTOGRAM COMPONENT ─────────────────────────────────────────────────

const LogHistogram: React.FC<{
  logs: LoraLogEntry[];
  isDark: boolean;
  onSelectBucketTime: (timeIso: string) => void;
}> = ({ logs, isDark, onSelectBucketTime }) => {
  const BUCKET_SEC = 15;

  const buckets = useMemo(() => {
    if (logs.length === 0) return [];
    const map = new Map<number, { timeKey: number; label: string; iso: string; total: number; info: number; warn: number; error: number }>();

    logs.forEach(l => {
      let ms = Date.now();
      try { ms = new Date(l.timestamp).getTime(); } catch {}
      const key = Math.floor(ms / (BUCKET_SEC * 1000)) * (BUCKET_SEC * 1000);
      if (!map.has(key)) {
        map.set(key, {
          timeKey: key,
          label: new Date(key).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
          iso: new Date(key).toISOString(),
          total: 0, info: 0, warn: 0, error: 0
        });
      }
      const b = map.get(key)!;
      b.total++;
      if (l.logLevel === 'ERROR' || l.logLevel === 'FATAL') b.error++;
      else if (l.logLevel === 'WARN') b.warn++;
      else b.info++;
    });

    return Array.from(map.values()).sort((a, b) => a.timeKey - b.timeKey).slice(-36);
  }, [logs]);

  const maxVal = useMemo(() => Math.max(1, ...buckets.map(b => b.total)), [buckets]);

  if (buckets.length === 0) return null;

  return (
    <div className={`px-3 py-1.5 rounded-xl border mb-1.5 flex items-center gap-2 select-none shrink-0 ${isDark ? 'bg-zinc-900/80 border-zinc-800' : 'bg-white border-zinc-200'}`}>
      <div className="flex items-center gap-1 text-[10px] font-bold text-zinc-400 uppercase w-24 shrink-0">
        <BarChart2 size={13} className="text-teal-500" />
        <span>Log Volume</span>
      </div>

      <div className="flex-1 flex items-end gap-1 h-9 overflow-x-auto pr-1">
        {buckets.map(b => {
          const hPercent = Math.max(10, Math.round((b.total / maxVal) * 100));
          const errPct = Math.round((b.error / b.total) * 100);
          const warnPct = Math.round((b.warn / b.total) * 100);
          const infoPct = 100 - errPct - warnPct;

          return (
            <div key={b.timeKey} onClick={() => onSelectBucketTime(b.iso)}
              className="group relative flex-1 min-w-[8px] max-w-[18px] flex flex-col justify-end rounded-xs overflow-hidden cursor-pointer hover:opacity-80 transition-all"
              style={{ height: `${hPercent}%` }}
              title={`${b.label} — ${b.total} logs (ERROR: ${b.error}, WARN: ${b.warn}, INFO: ${b.info})`}>
              <div style={{ height: `${errPct}%` }} className="bg-rose-500 w-full" />
              <div style={{ height: `${warnPct}%` }} className="bg-amber-400 w-full" />
              <div style={{ height: `${infoPct}%` }} className="bg-emerald-500 w-full" />
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-2 text-[9px] font-bold text-zinc-500 shrink-0 border-l border-zinc-200 dark:border-zinc-800 pl-2">
        <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-full bg-rose-500" /> ERR</span>
        <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-full bg-amber-400" /> WARN</span>
        <span className="flex items-center gap-0.5"><span className="h-2 w-2 rounded-full bg-emerald-500" /> INFO</span>
      </div>
    </div>
  );
};

// ─── CORRELATED TRACE VIEW PANEL (Ultra Compact & Theme Responsive) ──────────

const TraceViewPanel: React.FC<{
  traceId: string;
  isDark: boolean;
  onClose: () => void;
  onSelectPod: (pod: string) => void;
}> = ({ traceId, isDark, onClose, onSelectPod }) => {
  const [traceView, setTraceView] = useState<LoraTraceView | null>(null);
  const [loading, setLoading] = useState(true);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    setLoading(true);
    apiFetch<LoraTraceView>(`/lora/traces/${traceId}`).then(setTraceView).catch(() => {}).finally(() => setLoading(false));
  }, [traceId]);

  return (
    <div className={`rounded-xl border mb-1.5 shadow-sm shrink-0 transition-all font-mono text-xs ${isDark ? 'bg-[#09090b] border-indigo-900/60 text-zinc-100' : 'bg-white border-indigo-200 text-zinc-900'}`}>
      
      {/* Compact Top Bar (Single Row) */}
      <div className="flex items-center justify-between px-3 py-1.5 gap-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <Network size={14} className="text-indigo-500 shrink-0 animate-pulse" />
          <span className="font-bold text-[11px] text-indigo-600 dark:text-indigo-400">Trace: <span className="font-mono underline">{traceId}</span></span>
          
          {loading ? (
            <span className="text-[10px] text-zinc-400 flex items-center gap-1"><Loader size={10} className="animate-spin" /> Loading waterfall...</span>
          ) : traceView ? (
            <span className={`px-2 py-0.5 text-[9px] font-bold rounded-md border ${isDark ? 'bg-indigo-950/80 text-indigo-300 border-indigo-800' : 'bg-indigo-50 text-indigo-700 border-indigo-200'}`}>
              {traceView.totalSpans} Services · {traceView.totalDurationMs}ms
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {traceView && (
            <button onClick={() => setIsExpanded(v => !v)}
              className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold rounded-md border transition-all ${isDark ? 'bg-zinc-800 text-indigo-300 border-zinc-700 hover:bg-zinc-700' : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'}`}>
              {isExpanded ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              <span>{isExpanded ? 'Hide Waterfall' : 'Show Waterfall'}</span>
            </button>
          )}
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-md"><X size={13} /></button>
        </div>
      </div>

      {/* Expandable Waterfall Drawer */}
      {isExpanded && traceView && (
        <div className={`p-2.5 border-t space-y-2 text-xs ${isDark ? 'border-zinc-800 bg-zinc-950/60' : 'border-zinc-200 bg-indigo-50/40'}`}>
          
          {/* Waterfall Bars */}
          <div className="space-y-1">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Microservice Request Waterfall</div>
            {traceView.spans.map((span, idx) => {
              const maxDur = Math.max(1, traceView.totalDurationMs);
              const leftPct = Math.min(80, (span.offsetMs / maxDur) * 100);
              const widthPct = Math.max(15, 100 - leftPct);

              return (
                <div key={idx} className="flex items-center gap-2 text-[10px]">
                  <span className="w-28 font-bold truncate text-indigo-600 dark:text-indigo-300 shrink-0">{span.service}</span>
                  <div className={`flex-1 rounded h-4 relative flex items-center overflow-hidden px-1 ${isDark ? 'bg-zinc-900 border border-zinc-800' : 'bg-zinc-200/80 border border-zinc-300'}`}>
                    <div style={{ marginLeft: `${leftPct}%`, width: `${widthPct}%` }}
                      className={`h-3 rounded flex items-center px-1.5 text-[8px] font-bold text-white shadow-xs transition-all ${span.logLevel === 'ERROR' ? 'bg-rose-600' : span.logLevel === 'WARN' ? 'bg-amber-500' : 'bg-emerald-600'}`}>
                      +{span.offsetMs}ms
                    </div>
                  </div>
                  <button onClick={() => onSelectPod(span.podName)}
                    className={`px-1.5 py-0.5 text-[8px] font-semibold rounded border shrink-0 ${isDark ? 'bg-indigo-950 text-indigo-300 border-indigo-800 hover:bg-indigo-900' : 'bg-indigo-100 text-indigo-800 border-indigo-300 hover:bg-indigo-200'}`}>
                    {span.podName}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Sequential Trace Logs */}
          <div className="max-h-24 overflow-y-auto space-y-0.5 pr-1">
            <div className="text-[9px] font-bold uppercase tracking-wider text-zinc-400">Trace Logs ({traceView.logs.length} Lines)</div>
            {traceView.logs.map(l => (
              <div key={l.id} className={`flex items-start gap-2 py-0.5 px-1.5 rounded border text-[9px] ${isDark ? 'bg-zinc-900/60 border-zinc-800 text-zinc-200' : 'bg-white border-zinc-200 text-zinc-800'}`}>
                <span className="text-zinc-500 shrink-0">{fmtTime(l.timestamp)}</span>
                <span className="font-bold text-indigo-500 shrink-0 w-24 truncate">{l.appName || l.podName}</span>
                <span className={`px-1 py-0.1 rounded text-[8px] font-bold shrink-0 ${levelBadgeStyle(l.logLevel, isDark)}`}>{l.logLevel}</span>
                <span className="truncate flex-1">{l.message}</span>
              </div>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};

// ─── CLI PREVIEW MODAL ───────────────────────────────────────────────────────

const CliPreviewModal: React.FC<{ command: string; onClose: () => void }> = ({ command, onClose }) => {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(command);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-xl">
        <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Terminal size={16} className="text-teal-500" />
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">kubectl CLI Command Preview</h4>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg"><X size={16} /></button>
        </div>
        <div className="p-4 space-y-3">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Exact `kubectl logs` command executed by Lora to stream live pod logs from EKS without Datadog sampling:
          </p>
          <div className="relative">
            <pre className="p-4 bg-zinc-900 text-emerald-400 text-xs font-mono rounded-xl whitespace-pre-wrap">{command}</pre>
            <button onClick={copy} className="absolute right-3 top-3 px-2 py-1 text-[10px] font-semibold bg-zinc-800 text-zinc-200 rounded-lg flex items-center gap-1">
              {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
        <div className="flex justify-end p-4 border-t border-zinc-100 dark:border-zinc-800">
          <button onClick={onClose} className="px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-xl text-zinc-700 dark:text-zinc-300">Close</button>
        </div>
      </div>
    </div>
  );
};

// ─── SAVE QUERY MODAL ────────────────────────────────────────────────────────

const SaveQueryModal: React.FC<{
  initialProfileId: string;
  initialRegion: string;
  initialNamespace: string;
  selectedPods: string[];
  initialSearch: string;
  initialTraceId: string;
  initialTrackingId: string;
  initialLevel: string;
  onClose: () => void;
  onSave: (q: Partial<LoraSavedQuery>) => void;
}> = ({ initialProfileId, initialRegion, initialNamespace, selectedPods, initialSearch, initialTraceId, initialTrackingId, initialLevel, onClose, onSave }) => {
  const [name, setName] = useState('');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Save size={16} className="text-teal-500" />
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Save Log Search Query</h4>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg"><X size={16} /></button>
        </div>
        <div className="p-4 space-y-3 text-xs">
          <p className="text-zinc-500 dark:text-zinc-400">
            Saving this query preserves your <strong>EKS Profile, AWS Region, Namespace, Selected Pods, Trace Filters, and Search text</strong> for 1-click execution.
          </p>
          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Query Name</label>
            <input className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-400/30"
              placeholder="e.g. Payment US-East Debug & Trace Filter" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl space-y-1 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
            <div>Region: <span className="font-bold text-teal-600">{initialRegion}</span> · NS: {initialNamespace}</div>
            <div>Pods: <span className="font-bold">{selectedPods.length > 0 ? selectedPods.join(', ') : 'All Pods'}</span></div>
            {initialSearch && <div>Search: <span className="font-bold text-zinc-800 dark:text-zinc-200">{initialSearch}</span></div>}
            {initialTraceId && <div>dd.trace-id: <span className="font-bold text-indigo-500">{initialTraceId}</span></div>}
            {initialTrackingId && <div>ctx.LogTrackingId: <span className="font-bold text-purple-500">{initialTrackingId}</span></div>}
          </div>
        </div>
        <div className="flex justify-end gap-2 p-4 border-t border-zinc-100 dark:border-zinc-800">
          <button onClick={onClose} className="px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-xl text-zinc-700 dark:text-zinc-300">Cancel</button>
          <button onClick={() => {
            if (name.trim()) {
              onSave({
                name, profileId: initialProfileId, regionFilter: initialRegion, namespaceFilter: initialNamespace,
                selectedPods: selectedPods.join(','), searchQuery: initialSearch, traceIdFilter: initialTraceId, trackingIdFilter: initialTrackingId, levelFilter: initialLevel
              });
              onClose();
            }
          }} className="px-4 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-xl">Save Query</button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  MAIN LORA MODULE
// ═══════════════════════════════════════════════════════════════════

export const LoraModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LoraTab>('explorer');
  const [cliModalCmd, setCliModalCmd] = useState<string | null>(null);

  // Shared state for launching saved queries directly into Log Explorer
  const [activeProfileId, setActiveProfileId] = useState('');
  const [activeRegion, setActiveRegion] = useState('all');
  const [activeNamespace, setActiveNamespace] = useState('prod');
  const [activePods, setActivePods] = useState<string[]>([]);
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [activeTraceIdFilter, setActiveTraceIdFilter] = useState('');
  const [activeTrackingIdFilter, setActiveTrackingIdFilter] = useState('');
  const [activeLevelFilter, setActiveLevelFilter] = useState('ALL');

  const handleLaunchSavedQuery = (q: LoraSavedQuery) => {
    if (q.profileId) setActiveProfileId(q.profileId);
    if (q.regionFilter) setActiveRegion(q.regionFilter);
    if (q.namespaceFilter) setActiveNamespace(q.namespaceFilter);
    if (q.selectedPods) setActivePods(q.selectedPods.split(',').filter(Boolean));
    if (q.searchQuery) setActiveSearchQuery(q.searchQuery);
    if (q.traceIdFilter) setActiveTraceIdFilter(q.traceIdFilter);
    if (q.trackingIdFilter) setActiveTrackingIdFilter(q.trackingIdFilter);
    if (q.levelFilter) setActiveLevelFilter(q.levelFilter);
    setActiveTab('explorer');
  };

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-4 py-2 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-2">
          <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-teal-500 to-cyan-600 flex items-center justify-center shadow-xs">
            <Activity size={15} className="text-white" />
          </div>
          <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white tracking-tight">Lora</h2>
          <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono font-semibold">| EKS Log Analytics</span>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800">
          {[
            { id: 'explorer' as LoraTab, label: 'Log Explorer', icon: Activity },
            { id: 'queries'  as LoraTab, label: 'Saved Queries', icon: Bookmark },
            { id: 'alerts'   as LoraTab, label: 'Alert Rules',  icon: Zap },
            { id: 'profiles' as LoraTab, label: 'EKS Profiles',  icon: Shield },
          ].map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-all ${isActive ? 'bg-white dark:bg-zinc-800 text-teal-600 dark:text-teal-400 shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'}`}>
                <Icon size={13} /> <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
        {activeTab === 'explorer' && (
          <LogExplorerTab
            setCliCmd={setCliModalCmd}
            selectedProfileId={activeProfileId} setSelectedProfileId={setActiveProfileId}
            selectedRegion={activeRegion} setSelectedRegion={setActiveRegion}
            selectedNamespace={activeNamespace} setSelectedNamespace={setActiveNamespace}
            selectedPods={activePods} setSelectedPods={setActivePods}
            searchQuery={activeSearchQuery} setSearchQuery={setActiveSearchQuery}
            traceIdFilter={activeTraceIdFilter} setTraceIdFilter={setActiveTraceIdFilter}
            trackingIdFilter={activeTrackingIdFilter} setTrackingIdFilter={setActiveTrackingIdFilter}
            levelFilter={activeLevelFilter} setLevelFilter={setActiveLevelFilter}
          />
        )}
        {activeTab === 'queries'  && <SavedQueriesTab onLaunchQuery={handleLaunchSavedQuery} />}
        {activeTab === 'alerts'   && <AlertsTab />}
        {activeTab === 'profiles' && <ProfilesTab />}
      </div>

      {cliModalCmd && <CliPreviewModal command={cliModalCmd} onClose={() => setCliModalCmd(null)} />}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  LIVE LOG EXPLORER TAB (Live Pods, Histogram & Trace Waterfall)
// ═══════════════════════════════════════════════════════════════════

interface LogExplorerTabProps {
  setCliCmd: (cmd: string) => void;
  selectedProfileId: string; setSelectedProfileId: (p: string) => void;
  selectedRegion: string; setSelectedRegion: (r: string) => void;
  selectedNamespace: string; setSelectedNamespace: (n: string) => void;
  selectedPods: string[]; setSelectedPods: React.Dispatch<React.SetStateAction<string[]>>;
  searchQuery: string; setSearchQuery: (s: string) => void;
  traceIdFilter: string; setTraceIdFilter: (t: string) => void;
  trackingIdFilter: string; setTrackingIdFilter: (t: string) => void;
  levelFilter: string; setLevelFilter: (l: string) => void;
}

const LogExplorerTab: React.FC<LogExplorerTabProps> = ({
  setCliCmd, selectedProfileId, setSelectedProfileId, selectedRegion, setSelectedRegion,
  selectedNamespace, setSelectedNamespace, selectedPods, setSelectedPods,
  searchQuery, setSearchQuery, traceIdFilter, setTraceIdFilter, trackingIdFilter, setTrackingIdFilter,
  levelFilter, setLevelFilter
}) => {
  const [profiles, setProfiles] = useState<LoraProfile[]>([]);
  const [livePods, setLivePods] = useState<LoraPodInfo[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [consoleTheme, setConsoleTheme] = useState<'dark' | 'light'>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light'
  );

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setConsoleTheme(document.documentElement.classList.contains('dark') ? 'dark' : 'light');
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const [showPodModal, setShowPodModal] = useState(false);
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [podSearch, setPodSearch] = useState('');
  const [logs, setLogs] = useState<LoraLogEntry[]>([]);
  const [selectedLog, setSelectedLog] = useState<LoraLogEntry | null>(null);
  const [viewMode, setViewMode] = useState<'terminal' | 'cards'>('terminal');

  // Historical Log Fetching state
  const [sinceWindow, setSinceWindow] = useState('1h');
  const [tailLimit, setTailLimit] = useState(2000);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const logEndRef = useRef<HTMLDivElement>(null);
  const sseRef = useRef<EventSource | null>(null);

  const handleFetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const podParam = selectedPods.length > 0 ? selectedPods[0] : '';
      const data = await apiFetch<LoraLogEntry[]>(`/lora/logs/history?namespace=${selectedNamespace}&podName=${podParam}&since=${sinceWindow}&tail=${tailLimit}`);
      setLogs(prev => {
        const existingIds = new Set(prev.map(l => l.id));
        const newHist = data.filter(l => !existingIds.has(l.id));
        return [...newHist, ...prev];
      });
    } catch {} finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    apiFetch<LoraProfile[]>('/lora/profiles').then(data => {
      setProfiles(data);
      if (data.length > 0 && !selectedProfileId) setSelectedProfileId(data[0].id);
    }).catch(() => {});
  }, []);

  // Fetch Live Pods from EKS Cluster on namespace change
  const loadLivePods = async () => {
    try {
      const data = await apiFetch<LoraPodInfo[]>(`/lora/pods?namespace=${selectedNamespace}`);
      setLivePods(data);
    } catch {}
  };

  useEffect(() => { loadLivePods(); }, [selectedNamespace]);

  // Group pods by appLabel
  const groupedPods = useMemo(() => {
    const map = new Map<string, LoraPodInfo[]>();
    livePods.forEach(p => {
      const app = p.appLabel || 'other';
      if (!map.has(app)) map.set(app, []);
      map.get(app)!.push(p);
    });
    return Array.from(map.entries());
  }, [livePods]);

  const togglePod = (pod: string) => {
    setSelectedPods(prev => prev.includes(pod) ? prev.filter(p => p !== pod) : [...prev, pod]);
  };

  const toggleAppReplicas = (appPods: LoraPodInfo[]) => {
    const names = appPods.map(p => p.name);
    const allSelected = names.every(n => selectedPods.includes(n));
    if (allSelected) {
      setSelectedPods(prev => prev.filter(n => !names.includes(n)));
    } else {
      setSelectedPods(prev => Array.from(new Set([...prev, ...names])));
    }
  };

  const selectAllClusterPods = () => {
    const allNames = livePods.map(p => p.name);
    setSelectedPods(allNames);
  };

  const deselectAllClusterPods = () => {
    setSelectedPods([]);
    setIsStreaming(false);
  };

  // SSE Stream Connection
  useEffect(() => {
    if (!isStreaming || selectedPods.length === 0) {
      if (sseRef.current) sseRef.current.close();
      return;
    }

    const podParam = selectedPods[0];
    const url = `/api/lora/logs/stream?namespace=${selectedNamespace}&podName=${podParam}&levelFilter=${levelFilter}&regionFilter=${selectedRegion}`;
    const es = new EventSource(url);

    es.addEventListener('log', (e: MessageEvent) => {
      try {
        const entry: LoraLogEntry = JSON.parse(e.data);
        setLogs(prev => [...prev.slice(-800), entry]);
      } catch {}
    });

    sseRef.current = es;
    return () => { es.close(); };
  }, [isStreaming, selectedNamespace, selectedPods, levelFilter, selectedRegion]);

  useEffect(() => {
    if (autoScroll && logEndRef.current) {
      logEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [logs, autoScroll]);

  // Client-side Log Filter
  const filteredLogs = logs.filter(l => {
    if (levelFilter !== 'ALL' && l.logLevel !== levelFilter) return false;
    if (selectedRegion !== 'all' && l.region !== selectedRegion) return false;
    if (selectedPods.length > 0 && !selectedPods.includes(l.podName)) return false;
    if (traceIdFilter && l.traceId !== traceIdFilter && !l.traceId?.toLowerCase().includes(traceIdFilter.toLowerCase())) return false;
    if (trackingIdFilter && l.logTrackingId !== trackingIdFilter && !l.logTrackingId?.toLowerCase().includes(trackingIdFilter.toLowerCase())) return false;
    if (searchQuery && !l.message.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const handleSaveQuery = async (q: Partial<LoraSavedQuery>) => {
    try {
      await apiFetch('/lora/queries', { method: 'POST', body: JSON.stringify(q) });
    } catch {}
  };

  const handleExportLogs = (format: 'json' | 'csv' | 'log') => {
    if (filteredLogs.length === 0) return;
    let content = '';
    let mimeType = 'text/plain';
    let fileExt = format;

    if (format === 'json') {
      content = JSON.stringify(filteredLogs, null, 2);
      mimeType = 'application/json';
    } else if (format === 'csv') {
      mimeType = 'text/csv';
      content = 'Timestamp,Region,Level,Pod,Message\n' +
        filteredLogs.map(l => `"${l.timestamp}","${l.region || ''}","${l.logLevel}","${l.podName || ''}","${(l.message || '').replace(/"/g, '""')}"`).join('\n');
    } else {
      content = filteredLogs.map(l => `[${l.timestamp}] [${l.logLevel}] ${l.message}`).join('\n');
    }

    const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lora-logs-${Date.now()}.${fileExt}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const isDark = consoleTheme === 'dark';

  return (
    <div className="flex-1 min-h-0 flex flex-col p-2 gap-2 overflow-hidden">

      {/* Compact Header Selector Bar */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-2 shadow-xs text-xs space-y-1.5 shrink-0">
        <div className="flex items-center justify-between flex-wrap gap-2">
          
          {/* EKS Profile */}
          <div className="flex items-center gap-1">
            <Shield size={13} className="text-teal-500 shrink-0" />
            <span className="font-bold text-zinc-700 dark:text-zinc-300">Profile:</span>
            <select className="px-2 py-0.5 text-xs font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
              value={selectedProfileId} onChange={e => setSelectedProfileId(e.target.value)}>
              {profiles.map(p => <option key={p.id} value={p.id}>{p.alias}</option>)}
              {profiles.length === 0 && <option value="default">Prod EKS</option>}
            </select>
          </div>

          {/* Region */}
          <div className="flex items-center gap-1">
            <Globe size={13} className="text-teal-500 shrink-0" />
            <span className="font-bold text-zinc-700 dark:text-zinc-300">Region:</span>
            <div className="flex rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950 p-0.5 text-[10px] font-semibold">
              {[{ id: 'all', label: '🌐 Both' }, { id: 'us-east-1', label: 'us-east-1' }, { id: 'us-east-2', label: 'us-east-2' }].map(r => (
                <button key={r.id} onClick={() => setSelectedRegion(r.id)}
                  className={`px-1.5 py-0.5 rounded ${selectedRegion === r.id ? 'bg-teal-500 text-white font-bold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Namespace */}
          <div className="flex items-center gap-1">
            <span className="font-bold text-zinc-700 dark:text-zinc-300">NS:</span>
            <select className="px-1.5 py-0.5 text-xs font-mono font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
              value={selectedNamespace} onChange={e => setSelectedNamespace(e.target.value)}>
              <option value="prod">prod</option>
              <option value="staging">staging</option>
              <option value="default">default</option>
            </select>
          </div>

          {/* Live Pod Selector Trigger */}
          <button onClick={() => setShowPodModal(true)}
            className={`flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-md border transition-all ${selectedPods.length === 0 ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-400 font-bold animate-pulse' : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:border-teal-400'}`}>
            <Cpu size={12} className={selectedPods.length === 0 ? 'text-amber-500' : 'text-teal-500'} />
            <span>{selectedPods.length > 0 ? `${selectedPods.length} Pods Selected 🎯` : `⚠️ Select Pods (${livePods.length} Available)`}</span>
          </button>

          {/* Historical Pod Logs Controls (since & kubectl --tail) */}
          <div className="flex items-center gap-1 border-l border-zinc-200 dark:border-zinc-800 pl-2">
            <Clock size={12} className="text-indigo-500 shrink-0" />
            <select className="px-1.5 py-0.5 text-xs font-mono font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
              value={sinceWindow} onChange={e => setSinceWindow(e.target.value)} title="Select past log time window">
              <option value="5m">Last 5m</option>
              <option value="15m">Last 15m</option>
              <option value="1h">Last 1h</option>
              <option value="4h">Last 4h</option>
              <option value="24h">Last 24h</option>
            </select>
            <button onClick={handleFetchHistory} disabled={loadingHistory}
              className="flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-md bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-xs disabled:opacity-50"
              title="Fetch historical pod logs prior to live stream start">
              {loadingHistory ? <Loader size={11} className="animate-spin" /> : <Clock size={11} />}
              <span>{loadingHistory ? 'Fetching...' : 'Fetch Past Logs'}</span>
            </button>
          </div>

          {/* Controls & Viewing Mode Switcher */}
          <div className="flex items-center gap-1.5 ml-auto flex-wrap">
            {/* Viewing Mode Toggle */}
            <div className="flex items-center gap-0.5 bg-zinc-100 dark:bg-zinc-950 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[10px] font-bold">
              <button
                type="button"
                onClick={() => setViewMode('terminal')}
                className={`px-2 py-0.5 rounded-md transition-all ${viewMode === 'terminal' ? 'bg-teal-500 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
              >
                📟 Terminal
              </button>
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2 py-0.5 rounded-md transition-all ${viewMode === 'cards' ? 'bg-teal-500 text-white shadow-xs' : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'}`}
              >
                🎴 Incident Cards
              </button>
            </div>

            <button onClick={() => setConsoleTheme(t => t === 'dark' ? 'light' : 'dark')}
              className="flex items-center gap-1 px-2 py-0.5 text-xs font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200">
              {isDark ? <Sun size={12} className="text-amber-400" /> : <Moon size={12} className="text-indigo-500" />}
              <span>{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button onClick={() => {
              if (selectedPods.length === 0) {
                setShowPodModal(true);
              } else {
                setIsStreaming(v => !v);
              }
            }}
              className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-md text-white transition-all shadow-xs ${isStreaming ? 'bg-amber-600 hover:bg-amber-700' : 'bg-teal-500 hover:bg-teal-600'}`}>
              {isStreaming ? <Pause size={12} /> : <Play size={12} />}
              <span>{isStreaming ? 'Pause Stream' : '🚀 Start Stream'}</span>
            </button>
            <button onClick={() => {
              setLogs([]);
              setSearchQuery('');
              setTraceIdFilter('');
              setTrackingIdFilter('');
              setSelectedLog(null);
            }} className="px-2 py-0.5 text-xs font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:bg-rose-500 hover:text-white transition-all">
              Clear Logs
            </button>
          </div>
        </div>

        {/* Filter Inputs & Preset Pills Bar */}
        <div className="flex items-center gap-2 pt-1 border-t border-zinc-100 dark:border-zinc-800 flex-wrap">
          {/* Quick Preset Filter Pills */}
          <div className="flex items-center gap-1 text-[10px] font-bold">
            <button
              onClick={() => setLevelFilter(levelFilter === 'ERROR' ? 'ALL' : 'ERROR')}
              className={`px-2 py-0.5 rounded-full border transition-all ${levelFilter === 'ERROR' ? 'bg-rose-500 text-white border-rose-600' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'}`}
            >
              🔥 Errors Only
            </button>
            <button
              onClick={() => setTraceIdFilter(traceIdFilter ? '' : 'trace-')}
              className={`px-2 py-0.5 rounded-full border transition-all ${traceIdFilter ? 'bg-indigo-600 text-white border-indigo-700' : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30'}`}
            >
              ⚡ Traced Requests
            </button>
          </div>

          {/* Content Search */}
          <div className="relative flex-1 min-w-[180px]">
            <Search size={12} className="absolute left-2 top-2 text-zinc-400" />
            <input className="w-full pl-7 pr-2 py-1 text-xs font-mono rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="Search content e.g. Exception..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
          </div>

          {/* Dedicated dd.trace-id Filter */}
          <div className="relative min-w-[140px]">
            <Tag size={11} className="absolute left-2 top-2 text-indigo-500" />
            <input className="w-full pl-6 pr-2 py-1 text-xs font-mono rounded-md border border-indigo-200 dark:border-indigo-800/80 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-200 placeholder-indigo-400/60 focus:outline-none"
              placeholder="dd.trace-id" value={traceIdFilter} onChange={e => setTraceIdFilter(e.target.value)} />
            {traceIdFilter && <button onClick={() => setTraceIdFilter('')} className="absolute right-1.5 top-1.5 text-zinc-400 hover:text-rose-500"><X size={11} /></button>}
          </div>

          {/* Dedicated ctx.LogTrackingId Filter */}
          <div className="relative min-w-[140px]">
            <Tag size={11} className="absolute left-2 top-2 text-purple-500" />
            <input className="w-full pl-6 pr-2 py-1 text-xs font-mono rounded-md border border-purple-200 dark:border-purple-800/80 bg-purple-50/50 dark:bg-purple-950/40 text-purple-900 dark:text-purple-200 placeholder-purple-400/60 focus:outline-none"
              placeholder="ctx.LogTrackingId" value={trackingIdFilter} onChange={e => setTrackingIdFilter(e.target.value)} />
            {trackingIdFilter && <button onClick={() => setTrackingIdFilter('')} className="absolute right-1.5 top-1.5 text-zinc-400 hover:text-rose-500"><X size={11} /></button>}
          </div>

          {/* Save Query */}
          <button onClick={() => setShowSaveModal(true)}
            className="flex items-center gap-1 px-2 py-1 text-xs font-semibold rounded-md bg-teal-500 hover:bg-teal-600 text-white transition-all">
            <Save size={11} /> Save
          </button>

          {/* Level Filter Pills */}
          <div className="flex rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-950 p-0.5 text-[10px] font-semibold">
            {['ALL', 'ERROR', 'WARN', 'INFO', 'DEBUG'].map(lvl => (
              <button key={lvl} onClick={() => setLevelFilter(lvl)}
                className={`px-2 py-0.5 rounded transition-all ${levelFilter === lvl ? 'bg-teal-500 text-white font-bold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                {lvl}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-mono text-zinc-500 font-bold ml-auto">
            {filteredLogs.length} logs
          </div>
        </div>
      </div>

      {/* Feature 3: Log Volume Stacked Histogram */}
      <LogHistogram logs={filteredLogs} isDark={isDark} onSelectBucketTime={(iso) => setSearchQuery(fmtTime(iso))} />

      {/* Feature 2: Correlated Trace Waterfall Panel */}
      {traceIdFilter && (
        <TraceViewPanel traceId={traceIdFilter} isDark={isDark} onClose={() => setTraceIdFilter('')} onSelectPod={pod => setSelectedPods([pod])} />
      )}

      {/* Main Full-Height Log Streams Container */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-2 overflow-hidden">
        
        {/* Left: Log Rows Stream Console */}
        <div className={`rounded-xl border p-2 font-mono text-xs shadow-inner flex flex-col h-full overflow-hidden transition-colors duration-200
          ${isDark ? 'bg-[#09090b] text-zinc-200 border-zinc-800' : 'bg-white text-zinc-800 border-zinc-200'}
          ${selectedLog ? 'lg:col-span-2' : 'lg:col-span-3'}`}>

          <div className={`flex items-center justify-between pb-1 mb-1 border-b text-[10px] font-bold uppercase ${isDark ? 'border-zinc-800 text-zinc-400' : 'border-zinc-200 text-zinc-500'}`}>
            <div className="flex items-center gap-3">
              <span className="w-14">Time</span>
              <span className="w-14">Region</span>
              <span className="w-12">Level</span>
              <span>Primary Message</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <span className="text-zinc-500">Export:</span>
                <button onClick={() => handleExportLogs('json')} className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-[9px]">.JSON</button>
                <button onClick={() => handleExportLogs('csv')} className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-[9px]">.CSV</button>
                <button onClick={() => handleExportLogs('log')} className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 font-mono text-[9px]">.LOG</button>
              </div>
              <label className="flex items-center gap-1 cursor-pointer normal-case">
                <input type="checkbox" checked={autoScroll} onChange={e => setAutoScroll(e.target.checked)} className="rounded accent-teal-500" />
                <span>Autoscroll</span>
              </label>
            </div>
          </div>

          {viewMode === 'cards' ? (
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs font-sans">
              {filteredLogs.map(l => {
                const isErr = l.logLevel === 'ERROR' || l.logLevel === 'FATAL';
                const isWarn = l.logLevel === 'WARN';
                const isInfo = l.logLevel === 'INFO';
                const borderAccent = isErr ? 'border-l-4 border-l-rose-500' : isWarn ? 'border-l-4 border-l-amber-400' : isInfo ? 'border-l-4 border-l-emerald-500' : 'border-l-4 border-l-blue-400';

                return (
                  <div
                    key={l.id}
                    onClick={() => setSelectedLog(l)}
                    className={`p-3 rounded-xl border ${borderAccent} transition-all cursor-pointer ${
                      isDark ? 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700' : 'bg-white border-zinc-200 hover:border-zinc-300'
                    } ${selectedLog?.id === l.id ? 'ring-2 ring-teal-500' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap text-[11px] mb-1.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] border ${levelBadgeStyle(l.logLevel, isDark)}`}>
                          {l.logLevel}
                        </span>
                        <span className="font-mono text-zinc-400">{fmtTime(l.timestamp)}</span>
                        <span className="px-2 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono text-[10px] font-bold">
                          {l.podName}
                        </span>
                        <span className="text-[10px] text-teal-600 dark:text-teal-400 font-bold">{l.region || 'us-east-1'}</span>
                      </div>

                      {l.traceId && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setTraceIdFilter(l.traceId!);
                          }}
                          className="px-2 py-0.5 text-[10px] font-mono rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 font-bold hover:bg-indigo-500/20"
                        >
                          ⚡ Trace: {l.traceId}
                        </button>
                      )}
                    </div>

                    <p className="text-xs font-mono text-zinc-800 dark:text-zinc-200 leading-relaxed break-all">
                      {l.message}
                    </p>
                  </div>
                );
              })}

              {filteredLogs.length === 0 && (
                <div className="py-24 text-center text-xs text-zinc-500">
                  No matching log entries found for current filters.
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto space-y-0.5 pr-1 text-[11px]">
            {filteredLogs.map(l => (
              <div key={l.id} onClick={() => setSelectedLog(l)}
                className={`flex items-start gap-2 py-0.5 px-1.5 rounded cursor-pointer transition-all ${isDark ? 'hover:bg-zinc-900' : 'hover:bg-zinc-100'} ${selectedLog?.id === l.id ? (isDark ? 'bg-zinc-850 border border-teal-500/50' : 'bg-teal-50 border border-teal-300') : ''}`}>
                <span className="text-[10px] text-zinc-500 shrink-0 w-14 pt-0.5">{fmtTime(l.timestamp)}</span>
                <span className="text-[9px] font-bold text-teal-600 dark:text-teal-400 px-1 py-0.2 bg-teal-100 dark:bg-teal-950/60 rounded shrink-0 w-14 text-center border border-teal-300 dark:border-teal-800/50">{l.region || 'us-east-1'}</span>
                <span className={`px-1 py-0.2 rounded text-[9px] shrink-0 w-12 text-center border ${levelBadgeStyle(l.logLevel, isDark)}`}>
                  {l.logLevel}
                </span>

                <div className="flex-1 min-w-0 leading-relaxed flex items-center gap-2 flex-wrap">
                  <span className={`${l.logLevel === 'ERROR' ? (isDark ? 'text-rose-400 font-semibold' : 'text-rose-700 font-semibold') : l.logLevel === 'WARN' ? (isDark ? 'text-amber-300' : 'text-amber-700') : (isDark ? 'text-zinc-200' : 'text-zinc-800')}`}>
                    {l.message}
                  </span>

                  {/* Clickable Trace Badges */}
                  {l.traceId && (
                    <button onClick={(e) => { e.stopPropagation(); setTraceIdFilter(l.traceId!); }}
                      className={`px-1.5 py-0.2 text-[9px] font-mono rounded border transition-all hover:scale-105 ${isDark ? 'bg-indigo-950/80 text-indigo-300 border-indigo-700/50 hover:bg-indigo-900' : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'}`}
                      title="Click to view distributed trace waterfall">
                      Trace: {l.traceId}
                    </button>
                  )}
                  {l.logTrackingId && (
                    <button onClick={(e) => { e.stopPropagation(); setTrackingIdFilter(l.logTrackingId!); }}
                      className={`px-1.5 py-0.2 text-[9px] font-mono rounded border transition-all hover:scale-105 ${isDark ? 'bg-purple-950/80 text-purple-300 border-purple-700/50 hover:bg-purple-900' : 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'}`}
                      title="Click to filter by this ctx.LogTrackingId">
                      Track: {l.logTrackingId}
                    </button>
                  )}
                </div>
              </div>
            ))}

            {filteredLogs.length === 0 && (
              <div className="py-24 text-center text-xs space-y-3 text-zinc-500">
                {selectedPods.length === 0 ? (
                  <>
                    <div className="text-amber-500 font-bold">⚠️ No Pods Selected — Pod selection is required to stream or fetch logs</div>
                    <button onClick={() => setShowPodModal(true)} className="px-4 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-xs shadow-sm transition-all inline-flex items-center gap-1.5">
                      <Cpu size={13} /> Select Pods from Live Cluster
                    </button>
                  </>
                ) : (
                  <>
                    <div>{isStreaming ? 'Streaming live EKS pod logs...' : 'Stream paused. Click "🚀 Start Stream" or "Fetch Past Logs".'}</div>
                    {!isStreaming && (
                      <button onClick={() => setIsStreaming(true)} className="px-4 py-1.5 bg-teal-500 hover:bg-teal-600 text-white font-bold rounded-xl text-xs shadow-sm transition-all inline-flex items-center gap-1.5">
                        <Play size={13} /> Start Live Stream ({selectedPods.length} pods)
                      </button>
                    )}
                  </>
                )}
              </div>
            )}
            <div ref={logEndRef} />
          </div>
        )}
      </div>

        {/* Right: Detailed Log Line Drawer with 1-Click Filter Action Buttons */}
        {selectedLog && (
          <div className={`rounded-xl border p-3 shadow-xl flex flex-col h-full overflow-hidden transition-colors ${isDark ? 'bg-zinc-900 border-zinc-800 text-zinc-100' : 'bg-white border-zinc-200 text-zinc-900'}`}>
            <div className={`flex items-center justify-between mb-2 pb-1.5 border-b ${isDark ? 'border-zinc-800' : 'border-zinc-200'}`}>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-[10px] border ${levelBadgeStyle(selectedLog.logLevel, isDark)}`}>
                  {selectedLog.logLevel}
                </span>
                <span className="text-xs font-bold">Log Details & Actions</span>
              </div>
              <button onClick={() => setSelectedLog(null)} className="p-1 text-zinc-400 hover:text-zinc-600"><X size={15} /></button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1 text-xs font-mono">
              <div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">Log4j Message Content</span>
                <div className={`p-2 rounded-lg border whitespace-pre-wrap leading-relaxed ${isDark ? 'bg-zinc-950 text-emerald-400 border-zinc-800' : 'bg-zinc-50 text-zinc-900 border-zinc-200'}`}>
                  {selectedLog.message}
                </div>
              </div>

              {/* 1-Click Filter Action Cards */}
              <div className="space-y-2">
                {/* dd.trace-id Card */}
                <div className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                  <div>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase block">dd.trace-id</span>
                    <span className="text-indigo-400 font-bold">{selectedLog.traceId || 'N/A'}</span>
                  </div>
                  {selectedLog.traceId && (
                    <button onClick={() => setTraceIdFilter(selectedLog.traceId!)}
                      className="px-2.5 py-1 text-[10px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-md flex items-center gap-1 shadow-xs transition-all">
                      <Filter size={10} /> Filter Trace
                    </button>
                  )}
                </div>

                {/* ctx.LogTrackingId Card */}
                <div className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                  <div>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase block">ctx.LogTrackingId</span>
                    <span className="text-purple-400 font-bold">{selectedLog.logTrackingId || 'N/A'}</span>
                  </div>
                  {selectedLog.logTrackingId && (
                    <button onClick={() => setTrackingIdFilter(selectedLog.logTrackingId!)}
                      className="px-2.5 py-1 text-[10px] font-semibold bg-purple-600 hover:bg-purple-700 text-white rounded-md flex items-center gap-1 shadow-xs transition-all">
                      <Filter size={10} /> Filter Track
                    </button>
                  )}
                </div>

                {/* Pod Filter Card */}
                <div className={`p-2.5 rounded-lg border flex items-center justify-between gap-2 ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] font-bold text-zinc-400 uppercase block">Pod Name</span>
                    <span className="text-teal-400 font-bold truncate block">{selectedLog.podName}</span>
                  </div>
                  <button onClick={() => setSelectedPods([selectedLog.podName])}
                    className="px-2.5 py-1 text-[10px] font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-md flex items-center gap-1 shrink-0 shadow-xs transition-all">
                    <Cpu size={10} /> Filter Pod
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div className={`p-2 rounded-lg border ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase block">Timestamp</span>
                    <span className="text-zinc-400 text-[10px]">{selectedLog.timestamp}</span>
                  </div>
                  <div className={`p-2 rounded-lg border ${isDark ? 'bg-zinc-950 border-zinc-800' : 'bg-zinc-50 border-zinc-200'}`}>
                    <span className="text-[9px] font-bold text-zinc-400 uppercase block">AWS Region</span>
                    <span className="text-teal-500 font-bold">{selectedLog.region || 'us-east-1'}</span>
                  </div>
                </div>
              </div>

              {selectedLog.attributes && (
                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1">Parsed JSON Key-Value Map</span>
                  <pre className={`p-2.5 text-[10px] font-mono rounded-lg overflow-x-auto whitespace-pre-wrap border ${isDark ? 'bg-zinc-950 text-emerald-400 border-zinc-800' : 'bg-zinc-900 text-emerald-400 border-zinc-700'}`}>
                    {JSON.stringify(selectedLog.attributes, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}

      </div>

      {/* Feature 1: Structured Live Pod Selector Modal (Grouped by App Label) */}
      {showPodModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-xl flex flex-col max-h-[80vh]">
            <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Cpu size={16} className="text-teal-500" />
                <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Live EKS Cluster Pods ({livePods.length} Total, {selectedPods.length} Selected)</h4>
              </div>
              <button onClick={() => setShowPodModal(false)} className="p-1 text-zinc-400 hover:text-zinc-600"><X size={16} /></button>
            </div>
            
            <div className="p-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2 flex-wrap">
              <input className="flex-1 min-w-[180px] px-3 py-1.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                placeholder="Search live pods or app names..." value={podSearch} onChange={e => setPodSearch(e.target.value)} />
              
              <button onClick={selectAllClusterPods} className="px-2.5 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-bold rounded-xl shadow-xs transition-all">
                Select All ({livePods.length} Pods)
              </button>
              
              <button onClick={deselectAllClusterPods} className="px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-xl text-zinc-700 dark:text-zinc-300 hover:bg-rose-500 hover:text-white transition-all">
                Deselect All
              </button>
              
              <button onClick={loadLivePods} className="px-2.5 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-xl text-zinc-700 dark:text-zinc-300 flex items-center gap-1">
                <RefreshCw size={12} /> Refresh
              </button>
            </div>

            <div className="p-3 overflow-y-auto space-y-3 font-mono text-xs flex-1">
              {groupedPods.map(([app, appPods]) => {
                const filtered = appPods.filter(p => p.name.toLowerCase().includes(podSearch.toLowerCase()) || app.toLowerCase().includes(podSearch.toLowerCase()));
                if (filtered.length === 0) return null;
                const allSelected = filtered.every(p => selectedPods.includes(p.name));

                return (
                  <div key={app} className="bg-zinc-50 dark:bg-zinc-850/50 rounded-xl border border-zinc-200 dark:border-zinc-800 p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between pb-1 border-b border-zinc-200 dark:border-zinc-800">
                      <div className="flex items-center gap-2 font-bold text-zinc-800 dark:text-zinc-200">
                        <Layers size={13} className="text-teal-500" />
                        <span>{app}</span>
                        <span className="text-[10px] text-zinc-400 font-normal">({filtered.length} replicas)</span>
                      </div>
                      <button onClick={() => toggleAppReplicas(filtered)}
                        className={`px-2 py-0.5 text-[10px] font-bold rounded-lg border transition-all ${allSelected ? 'bg-teal-500 text-white border-teal-600' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700'}`}>
                        {allSelected ? 'Deselect All Replicas' : 'Select All Replicas'}
                      </button>
                    </div>

                    <div className="space-y-1 pl-1">
                      {filtered.map(pod => {
                        const isChecked = selectedPods.includes(pod.name);
                        return (
                          <div key={pod.name} onClick={() => togglePod(pod.name)}
                            className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer transition-all ${isChecked ? 'bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 font-bold border border-teal-300 dark:border-teal-800' : 'hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300'}`}>
                            <div className="flex items-center gap-2 truncate">
                              {isChecked ? <CheckSquare size={13} className="text-teal-500 shrink-0" /> : <Square size={13} className="text-zinc-400 shrink-0" />}
                              <span className="truncate">{pod.name}</span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 text-[10px]">
                              <span className={`px-1.5 py-0.2 rounded font-bold border ${pod.phase === 'Running' ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30' : 'bg-rose-500/20 text-rose-500 border-rose-500/30'}`}>
                                {pod.phase}
                              </span>
                              {pod.restartCount > 0 && (
                                <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded font-bold">
                                  🔄 {pod.restartCount}
                                </span>
                              )}
                              <span className="text-zinc-400 font-mono text-[9px]">{pod.region}</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between p-3 border-t border-zinc-100 dark:border-zinc-800">
              <button onClick={deselectAllClusterPods} className="text-xs text-rose-500 hover:underline font-semibold">Clear Selection</button>
              <button onClick={() => setShowPodModal(false)} className="px-4 py-1.5 bg-teal-500 text-white text-xs font-semibold rounded-xl shadow-xs">Apply Selection ({selectedPods.length} Pods)</button>
            </div>
          </div>
        </div>
      )}

      {/* Save Query Modal */}
      {showSaveModal && (
        <SaveQueryModal
          initialProfileId={selectedProfileId} initialRegion={selectedRegion} initialNamespace={selectedNamespace}
          selectedPods={selectedPods} initialSearch={searchQuery} initialTraceId={traceIdFilter} initialTrackingId={trackingIdFilter}
          initialLevel={levelFilter} onClose={() => setShowSaveModal(false)} onSave={handleSaveQuery}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  SAVED QUERIES TAB
// ═══════════════════════════════════════════════════════════════════

const SavedQueriesTab: React.FC<{ onLaunchQuery: (q: LoraSavedQuery) => void }> = ({ onLaunchQuery }) => {
  const [queries, setQueries] = useState<LoraSavedQuery[]>([]);

  const loadQueries = async () => {
    try { setQueries(await apiFetch<LoraSavedQuery[]>('/lora/queries')); } catch {}
  };

  useEffect(() => { loadQueries(); }, []);

  const handleDelete = async (id: string) => {
    try {
      await apiFetch(`/lora/queries/${id}`, { method: 'DELETE' });
      loadQueries();
    } catch {}
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto">
      <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-2xl p-4 flex items-start gap-3 text-xs">
        <Info size={18} className="text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <h4 className="font-bold text-teal-900 dark:text-teal-200">How Saved Queries Work</h4>
          <p className="text-teal-800 dark:text-teal-300 leading-relaxed">
            Saved queries capture your complete debugging context: <strong>EKS Profile, AWS Region, Namespace, Selected Pods, Log Level, and Trace Filters</strong>. Clicking <strong>Launch Stream 🚀</strong> automatically loads all settings in 1 click!
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {queries.map(q => (
          <div key={q.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{q.name}</span>
                <button onClick={() => handleDelete(q.id)} className="p-1 text-zinc-400 hover:text-rose-500"><Trash2 size={14} /></button>
              </div>
              <div className="text-xs font-mono text-zinc-500 space-y-1">
                <div>Region: <span className="text-teal-600 font-bold">{q.regionFilter || 'all'}</span> · NS: {q.namespaceFilter || 'prod'}</div>
                <div>Pods: <span className="font-bold">{q.selectedPods || 'All Pods'}</span></div>
                {q.searchQuery && <div>Search: {q.searchQuery}</div>}
                {q.traceIdFilter && <div>dd.trace-id: <span className="text-indigo-500 font-bold">{q.traceIdFilter}</span></div>}
              </div>
            </div>
            <button onClick={() => onLaunchQuery(q)} className="w-full flex items-center justify-center gap-1.5 py-2 text-xs font-semibold rounded-xl bg-teal-500 hover:bg-teal-600 text-white transition-all shadow-sm">
              <Play size={13} /> Launch Stream
            </button>
          </div>
        ))}

        {queries.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs text-zinc-400 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            No saved queries yet. Click <strong>"💾 Save"</strong> in the Log Explorer filter bar to save log debugging configurations!
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  ALERT RULES TAB
// ═══════════════════════════════════════════════════════════════════

const AlertsTab: React.FC = () => {
  const [alertRules, setAlertRules] = useState<AlertRule[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newRule, setNewRule] = useState<AlertRule>({ name: '', pattern: '', severity: 'HIGH', enabled: true });

  useEffect(() => {
    fetchAlertRules();
  }, []);

  const fetchAlertRules = async () => {
    try {
      const data = await apiFetch<AlertRule[]>('/lora/alerts/rules');
      setAlertRules(data || []);
    } catch (e) {
      console.error('Failed to fetch alert rules', e);
    }
  };

  const handleSaveRule = async () => {
    if (!newRule.name || !newRule.pattern) return;
    try {
      await apiFetch('/lora/alerts/rules', { method: 'POST', body: JSON.stringify(newRule) });
      setShowAddModal(false);
      setNewRule({ name: '', pattern: '', severity: 'HIGH', enabled: true });
      fetchAlertRules();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await apiFetch(`/lora/alerts/rules/${id}`, { method: 'DELETE' });
      fetchAlertRules();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white flex items-center gap-2">
            <Zap className="text-rose-500" size={16} /> Log Pattern Alert Rules
          </h3>
          <p className="text-xs text-zinc-500">Configure regex match rules to automatically trigger in-app notifications on critical log patterns</p>
        </div>
        <button onClick={() => setShowAddModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all">
          <Plus size={14} /> Add Alert Rule
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {alertRules.map(rule => (
          <div key={rule.id} className="p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-zinc-900 dark:text-white">{rule.name}</span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                rule.severity === 'HIGH' ? 'bg-rose-500/20 text-rose-500 border border-rose-500/30' : 'bg-amber-500/20 text-amber-500 border border-amber-500/30'
              }`}>{rule.severity}</span>
            </div>
            <div className="bg-zinc-950 text-emerald-400 p-2.5 rounded-xl font-mono text-xs border border-zinc-800">
              <code>{rule.pattern}</code>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <span className="text-xs text-zinc-500">{rule.enabled ? '🟢 Active' : '⚪ Disabled'}</span>
              <button onClick={() => rule.id && handleDeleteRule(rule.id)} className="p-1.5 text-zinc-400 hover:text-rose-500 border border-zinc-200 dark:border-zinc-800 rounded-lg">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {alertRules.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs text-zinc-400 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
            No alert rules defined yet. Click <strong>"Add Alert Rule"</strong> to monitor critical log patterns.
          </div>
        )}
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-bold text-sm text-zinc-900 dark:text-white flex items-center gap-2">
              <Zap size={16} className="text-rose-500" /> Create Log Alert Rule
            </h3>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Rule Name</label>
              <input type="text" value={newRule.name} onChange={e => setNewRule(p => ({ ...p, name: e.target.value }))} placeholder="e.g. OOM & Fatal Crash Alert" className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-rose-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Regex Pattern</label>
              <input type="text" value={newRule.pattern} onChange={e => setNewRule(p => ({ ...p, pattern: e.target.value }))} placeholder="e.g. OutOfMemoryError|NullPointerException" className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white font-mono focus:outline-none focus:border-rose-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">Severity</label>
              <select value={newRule.severity} onChange={e => setNewRule(p => ({ ...p, severity: e.target.value as any }))} className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs text-zinc-900 dark:text-white focus:outline-none focus:border-rose-500">
                <option value="HIGH">HIGH (Red)</option>
                <option value="MEDIUM">MEDIUM (Amber)</option>
                <option value="LOW">LOW (Blue)</option>
              </select>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-bold text-zinc-600 dark:text-zinc-400">Cancel</button>
              <button onClick={handleSaveRule} className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 shadow-xs">Save Rule</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  PROFILES TAB
// ═══════════════════════════════════════════════════════════════════

interface ProfileModalProps {
  initialProfile?: LoraProfile | null;
  onClose: () => void;
  onSave: (p: Partial<LoraProfile>) => void;
}

const ProfileModal: React.FC<ProfileModalProps> = ({ initialProfile, onClose, onSave }) => {
  const [alias, setAlias] = useState(initialProfile?.alias || '');
  const [provider, setProvider] = useState(initialProfile?.provider || 'eks');
  const [region, setRegion] = useState(initialProfile?.region || 'us-east-1');
  const [username, setUsername] = useState(initialProfile?.username || '');
  const [password, setPassword] = useState(initialProfile?.password || '');
  const [role, setRole] = useState(initialProfile?.role || '');
  const [namespace, setNamespace] = useState(initialProfile?.namespace || 'prod');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between p-4 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Shield size={16} className="text-teal-500" />
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{initialProfile ? 'Edit EKS Profile' : 'Add New EKS Profile'}</h4>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg"><X size={16} /></button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Profile Alias</label>
            <input className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="e.g. Prod EKS (us-east-1)" value={alias} onChange={e => setAlias(e.target.value)} />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Provider</label>
              <select className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                value={provider} onChange={e => setProvider(e.target.value)}>
                <option value="eks">AWS EKS</option>
                <option value="kconnect">kconnect CLI</option>
                <option value="kubectl">kubectl Context</option>
              </select>
            </div>
            <div>
              <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">AWS Region</label>
              <input className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                placeholder="us-east-1" value={region} onChange={e => setRegion(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Username / SSO Email</label>
            <input className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="user@company.com" value={username} onChange={e => setUsername(e.target.value)} />
          </div>

          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Password / Secret Key</label>
            <input type="password" className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="••••••••••••" value={password} onChange={e => setPassword(e.target.value)} />
          </div>

          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Role ARN (Optional)</label>
            <input className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="arn:aws:iam::123456789:role/EKSAdmin" value={role} onChange={e => setRole(e.target.value)} />
          </div>

          <div>
            <label className="font-bold text-zinc-700 dark:text-zinc-300 block mb-1">Default Namespace</label>
            <input className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
              placeholder="prod" value={namespace} onChange={e => setNamespace(e.target.value)} />
          </div>
        </div>

        <div className="flex justify-end gap-2 p-4 border-t border-zinc-100 dark:border-zinc-800">
          <button onClick={onClose} className="px-4 py-1.5 bg-zinc-100 dark:bg-zinc-800 text-xs font-semibold rounded-xl text-zinc-700 dark:text-zinc-300">Cancel</button>
          <button onClick={() => {
            if (alias.trim()) {
              onSave({ alias, provider, region, username, password, role, namespace });
              onClose();
            }
          }} className="px-4 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-xl">
            {initialProfile ? 'Save Changes' : 'Create Profile'}
          </button>
        </div>
      </div>
    </div>
  );
};

const ProfilesTab: React.FC = () => {
  const [profiles, setProfiles] = useState<LoraProfile[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editingProfile, setEditingProfile] = useState<LoraProfile | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [connectMsg, setConnectMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  const loadProfiles = async () => {
    try { setProfiles(await apiFetch<LoraProfile[]>('/lora/profiles')); } catch {}
  };

  useEffect(() => { loadProfiles(); }, []);

  const handleSaveProfile = async (p: Partial<LoraProfile>) => {
    try {
      if (editingProfile) {
        await apiFetch(`/lora/profiles/${editingProfile.id}`, { method: 'PUT', body: JSON.stringify(p) });
      } else {
        await apiFetch('/lora/profiles', { method: 'POST', body: JSON.stringify(p) });
      }
      loadProfiles();
    } catch {}
  };

  const handleDeleteProfile = async (id: string) => {
    try {
      await apiFetch(`/lora/profiles/${id}`, { method: 'DELETE' });
      loadProfiles();
    } catch {}
  };

  const handleTestConnection = async (id: string) => {
    setConnectingId(id);
    setConnectMsg(null);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(`/lora/profiles/${id}/connect`, { method: 'POST' });
      setConnectMsg({ id, ok: res.ok, text: res.message });
      loadProfiles();
    } catch {
      setConnectMsg({ id, ok: false, text: 'Failed to communicate with cluster connection backend' });
    } finally {
      setConnectingId(null);
    }
  };

  return (
    <div className="p-4 space-y-4 overflow-y-auto">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">EKS Cluster Connection Profiles</h3>
          <p className="text-xs text-zinc-500">Configure kconnect and kubectl credentials to authenticate and stream logs from AWS EKS clusters</p>
        </div>
        <button onClick={() => { setEditingProfile(null); setShowModal(true); }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-teal-500 hover:bg-teal-600 text-white text-xs font-semibold rounded-xl shadow-sm transition-all">
          <Plus size={14} /> Add EKS Profile
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map(p => (
          <div key={p.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-3 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Shield size={16} className="text-teal-500" />
                  <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{p.alias}</span>
                </div>
                <span className={`px-2 py-0.5 text-[9px] font-bold rounded-full border ${p.loginStatus === 'connected' ? 'bg-emerald-500/20 text-emerald-500 border-emerald-500/30' : p.loginStatus === 'error' ? 'bg-rose-500/20 text-rose-500 border-rose-500/30' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 border-zinc-300 dark:border-zinc-700'}`}>
                  {p.loginStatus === 'connected' ? 'Connected 🟢' : p.loginStatus === 'error' ? 'Error 🔴' : 'Disconnected ⚪'}
                </span>
              </div>

              <div className="text-xs font-mono text-zinc-500 space-y-1">
                <div>Region: <span className="text-teal-600 font-bold">{p.region}</span> · Provider: {p.provider}</div>
                <div>User: {p.username || 'N/A'}</div>
                <div>Namespace: <span className="font-bold text-zinc-700 dark:text-zinc-300">{p.namespace || 'default'}</span></div>
                {p.role && <div className="truncate text-[10px] text-zinc-400">Role: {p.role}</div>}
              </div>

              {connectMsg && connectMsg.id === p.id && (
                <div className={`mt-2 p-2 rounded-xl text-[11px] font-mono border ${connectMsg.ok ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-300' : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-300'}`}>
                  {connectMsg.text}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
              <button onClick={() => handleTestConnection(p.id)} disabled={connectingId === p.id}
                className="flex-1 flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-xl bg-teal-500 hover:bg-teal-600 text-white transition-all shadow-xs disabled:opacity-50">
                {connectingId === p.id ? <Loader size={13} className="animate-spin" /> : <RefreshCw size={13} />}
                <span>{connectingId === p.id ? 'Connecting...' : 'Test & Connect'}</span>
              </button>

              <button onClick={() => { setEditingProfile(p); setShowModal(true); }}
                className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <Edit3 size={14} />
              </button>

              <button onClick={() => handleDeleteProfile(p.id)}
                className="p-1.5 text-zinc-400 hover:text-rose-500 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}

        {profiles.length === 0 && (
          <div className="col-span-full py-12 text-center text-xs text-zinc-400 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-2">
            <div>No EKS Profiles configured yet.</div>
            <button onClick={() => { setEditingProfile(null); setShowModal(true); }} className="px-3 py-1.5 bg-teal-500 text-white font-semibold rounded-xl">
              + Add First EKS Profile
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <ProfileModal initialProfile={editingProfile} onClose={() => setShowModal(false)} onSave={handleSaveProfile} />
      )}
    </div>
  );
};
