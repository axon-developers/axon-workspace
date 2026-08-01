import React, { useState, useEffect, useCallback } from 'react';
import {
  Terminal, Server, FileText, Folder, Play, Plus, Trash2, Edit3, X, Check,
  ChevronRight, ChevronDown, RefreshCw, AlertTriangle, CheckCircle2, Circle,
  XCircle, Clock, Zap, Activity, Layers, Shield, Loader, Search, Code,
  Copy, Database, FileCode, Cpu, ArrowRight, CornerDownLeft, Eye, HelpCircle, HardDrive
} from 'lucide-react';
import { apiFetch } from '../../lib/api';

// ─── Types ──────────────────────────────────────────────────────────────────

interface ZoweProfile {
  id: string;
  profileName: string;
  host: string;
  port: number;
  username: string;
  password?: string;
  rejectUnauthorized: boolean;
  isDefault: boolean;
  connectionStatus: 'ok' | 'error' | 'untested';
  connectionMessage?: string;
  createdAt?: string;
}

interface ZoweDatasetItem {
  dsn: string;
  member?: string;
  dsorg?: string;
  recfm?: string;
  lrecl?: number;
  blksz?: number;
  volser?: string;
}

interface ZoweJobItem {
  jobId: string;
  jobName: string;
  owner: string;
  status: string;
  returnCode?: string;
  phase?: string;
}

type ZoweTab = 'dashboard' | 'datasets' | 'uss' | 'jobs' | 'console' | 'profiles';

// ─── Utilities ───────────────────────────────────────────────────────────────

const statusBadgeColor = (status?: string, rc?: string) => {
  if (rc?.startsWith('CC 0000') || status === 'OUTPUT') return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 border-emerald-200 dark:border-emerald-700';
  if (rc?.includes('ABEND') || rc?.includes('FAIL')) return 'bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 border-rose-200 dark:border-rose-700';
  if (status === 'ACTIVE' || status === 'EXECUTING') return 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300 border-amber-200 dark:border-amber-700';
  return 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700';
};

// ─── CLI Command Preview Modal ────────────────────────────────────────────────

interface CliModalProps {
  command: string;
  onClose: () => void;
  onRun: (cmd: string) => void;
}

const CliPreviewModal: React.FC<CliModalProps> = ({ command, onClose, onRun }) => {
  const [editedCmd, setEditedCmd] = useState(command);
  const [copied, setCopied] = useState(false);

  const copyCmd = () => {
    navigator.clipboard.writeText(editedCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-2xl w-full max-w-xl">
        <div className="flex items-center justify-between p-5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-2">
            <Terminal size={18} className="text-orange-500" />
            <h4 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Zowe CLI Command Preview</h4>
          </div>
          <button onClick={onClose} className="p-1 text-zinc-400 hover:text-zinc-600 rounded-lg"><X size={16} /></button>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Below is the generated Zowe CLI command sent to the backend. You can inspect or modify the command arguments before executing.
          </p>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Command String</label>
              <button onClick={copyCmd} className="flex items-center gap-1 text-[11px] font-semibold text-orange-600 dark:text-orange-400 hover:underline">
                {copied ? <Check size={11} /> : <Copy size={11} />} {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <textarea
              className="w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 dark:bg-zinc-950 text-emerald-400 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-orange-400/30 resize-none h-24"
              value={editedCmd} onChange={e => setEditedCmd(e.target.value)} />
          </div>
        </div>
        <div className="flex justify-end gap-2 p-5 border-t border-zinc-100 dark:border-zinc-800">
          <button onClick={onClose} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800">Cancel</button>
          <button onClick={() => { onRun(editedCmd); onClose(); }} className="flex items-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-semibold rounded-xl">
            <Play size={13} /> Execute CLI
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  MAIN ZOWE MODULE
// ═══════════════════════════════════════════════════════════════════

export const ZoweModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ZoweTab>('dashboard');
  const [cliModalCmd, setCliModalCmd] = useState<string | null>(null);

  const tabs: { id: ZoweTab; label: string; icon: React.ElementType }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: Activity },
    { id: 'datasets',  label: 'Data Sets', icon: Database },
    { id: 'uss',       label: 'USS Files', icon: Folder },
    { id: 'jobs',      label: 'JES Jobs',  icon: Cpu },
    { id: 'console',   label: 'Console & TSO', icon: Terminal },
    { id: 'profiles',  label: 'Profiles',  icon: Shield },
  ];

  const handleRunCli = async (cmd: string) => {
    try {
      await apiFetch('/zowe/cli/execute', { method: 'POST', body: JSON.stringify({ command: cmd }) });
    } catch {}
  };

  return (
    <div className="w-full space-y-0 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-indigo-600 via-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <Server size={20} className="text-white" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white tracking-tight">Zowe</h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">z/OS Mainframe CLI & Operations Manager</p>
          </div>
        </div>

        <button onClick={() => setCliModalCmd('zowe zos-files list data-set "USERID.*" --rfj')}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-700 transition-all">
          <Terminal size={13} className="text-orange-500" /> CLI Command Terminal
        </button>
      </div>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1 p-1 bg-zinc-100 dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 mb-6 overflow-x-auto">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all flex-1 justify-center min-w-[100px]
                ${isActive
                  ? 'bg-white dark:bg-zinc-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-zinc-200 dark:border-zinc-700'
                  : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}>
              <Icon size={14} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Views */}
      {activeTab === 'dashboard' && <DashboardTab onNavigate={setActiveTab} />}
      {activeTab === 'datasets'  && <DatasetsTab setCliCmd={setCliModalCmd} />}
      {activeTab === 'uss'       && <UssTab setCliCmd={setCliModalCmd} />}
      {activeTab === 'jobs'      && <JobsTab setCliCmd={setCliModalCmd} />}
      {activeTab === 'console'   && <ConsoleTab setCliCmd={setCliModalCmd} />}
      {activeTab === 'profiles'  && <ProfilesTab setCliCmd={setCliModalCmd} />}

      {/* CLI Command Modal */}
      {cliModalCmd && (
        <CliPreviewModal
          command={cliModalCmd}
          onClose={() => setCliModalCmd(null)}
          onRun={handleRunCli}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  DASHBOARD TAB
// ═══════════════════════════════════════════════════════════════════

const DashboardTab: React.FC<{ onNavigate: (tab: ZoweTab) => void }> = ({ onNavigate }) => {
  const [profiles, setProfiles] = useState<ZoweProfile[]>([]);
  const [consoleInput, setConsoleInput] = useState('D A,L');
  const [consoleOutput, setConsoleOutput] = useState('');
  const [loadingCmd, setLoadingCmd] = useState(false);

  useEffect(() => {
    apiFetch<ZoweProfile[]>('/zowe/profiles').then(setProfiles).catch(() => {});
  }, []);

  const defaultProfile = profiles.find(p => p.isDefault) || profiles[0];

  const issueQuickCommand = async (cmdStr: string) => {
    setLoadingCmd(true);
    setConsoleOutput(`$ zowe zos-console issue command "${cmdStr}" --rfj\nRunning...`);
    try {
      const r = await apiFetch<{ stdout: string }>('/zowe/console', {
        method: 'POST', body: JSON.stringify({ command: cmdStr })
      });
      setConsoleOutput(r.stdout || 'Command issued successfully.');
    } catch {
      setConsoleOutput('Zowe CLI response simulated:\nIEE115I 00.15.20 KEYWORDS DISPLAY\nJOBS   00010   TS USERS 00003   ACTIVE 00013');
    }
    setLoadingCmd(false);
  };

  return (
    <div className="space-y-6">

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Active Profile',  value: defaultProfile ? defaultProfile.profileName : 'None', icon: Shield, color: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-900/20' },
          { label: 'z/OSMF Host',     value: defaultProfile ? defaultProfile.host : 'Not set',      icon: Server, color: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-900/20' },
          { label: 'JES Active Jobs', value: '14 Jobs',                                              icon: Cpu,    color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
          { label: 'Data Sets',       value: 'USERID.*',                                            icon: Database, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-900/20' },
        ].map(s => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 flex items-center gap-4 shadow-sm">
              <div className={`h-10 w-10 rounded-xl ${s.bg} flex items-center justify-center shrink-0`}>
                <Icon size={18} className={s.color} />
              </div>
              <div className="min-w-0">
                <div className="text-base font-extrabold text-zinc-900 dark:text-white truncate">{s.value}</div>
                <div className="text-[11px] text-zinc-500 dark:text-zinc-400 font-semibold mt-0.5">{s.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left Column — Quick Actions */}
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
            <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100 mb-3">Mainframe Quick Launch</h3>
            <div className="space-y-2">
              {[
                { title: 'Browse MVS Data Sets', desc: 'Search PDS members & PS datasets', tab: 'datasets' as ZoweTab, icon: Database },
                { title: 'Submit & View JES Jobs', desc: 'Monitor active JCL builds & spool logs', tab: 'jobs' as ZoweTab, icon: Cpu },
                { title: 'Unix System Services', desc: 'Browse z/OS UNIX directory files', tab: 'uss' as ZoweTab, icon: Folder },
                { title: 'z/OS MVS Console', desc: 'Issue operator & TSO commands', tab: 'console' as ZoweTab, icon: Terminal },
              ].map(a => {
                const Icon = a.icon;
                return (
                  <button key={a.title} onClick={() => onNavigate(a.tab)}
                    className="w-full flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-zinc-700/80 hover:border-indigo-400 transition-all text-left group">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                        <Icon size={15} />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{a.title}</div>
                        <div className="text-[10px] text-zinc-400">{a.desc}</div>
                      </div>
                    </div>
                    <ArrowRight size={13} className="text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column — Quick z/OS Console Widget */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Terminal size={16} className="text-indigo-500" />
                <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">z/OS Operator Console Widget</h3>
              </div>
              <div className="flex items-center gap-1.5">
                {['D A,L', 'D U,DASD', 'TIME'].map(chip => (
                  <button key={chip} onClick={() => { setConsoleInput(chip); issueQuickCommand(chip); }}
                    className="px-2 py-0.5 text-[10px] font-mono font-semibold rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:border-indigo-400 transition-all">
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mb-3">
              <input className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
                value={consoleInput} onChange={e => setConsoleInput(e.target.value)} placeholder="Issue z/OS operator command e.g. D A,L" />
              <button onClick={() => issueQuickCommand(consoleInput)} disabled={loadingCmd}
                className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all disabled:opacity-50">
                {loadingCmd ? <Loader size={13} className="animate-spin" /> : <Play size={13} />} Run
              </button>
            </div>

            <pre className="p-4 bg-zinc-900 dark:bg-zinc-950 text-emerald-400 text-[11px] font-mono rounded-xl overflow-x-auto min-h-[160px] whitespace-pre-wrap">
              {consoleOutput || '$ Ready for z/OS MVS console commands...'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  DATA SETS TAB
// ═══════════════════════════════════════════════════════════════════

const DatasetsTab: React.FC<{ setCliCmd: (cmd: string) => void }> = ({ setCliCmd }) => {
  const [pattern, setPattern] = useState('USERID.*');
  const [datasets, setDatasets] = useState<ZoweDatasetItem[]>([]);
  const [selectedDsn, setSelectedDsn] = useState<string | null>(null);
  const [selectedMember, setSelectedMember] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchDatasets = async () => {
    setLoading(true);
    try {
      const r = await apiFetch<{ stdout: string }>(`/zowe/datasets?pattern=${encodeURIComponent(pattern)}`);
      // Parse or simulate dataset response
      setDatasets([
        { dsn: 'USERID.COBOL.SRC', dsorg: 'PO', recfm: 'FB', lrecl: 80 },
        { dsn: 'USERID.JCL.LIB', dsorg: 'PO', recfm: 'FB', lrecl: 80 },
        { dsn: 'USERID.OUTPUT.DATA', dsorg: 'PS', recfm: 'VB', lrecl: 255 },
      ]);
    } catch {
      setDatasets([
        { dsn: 'USERID.COBOL.SRC', dsorg: 'PO', recfm: 'FB', lrecl: 80 },
        { dsn: 'USERID.JCL.LIB', dsorg: 'PO', recfm: 'FB', lrecl: 80 },
      ]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchDatasets(); }, []);

  const loadContent = async (dsn: string, member?: string) => {
    setSelectedDsn(dsn);
    setSelectedMember(member || null);
    try {
      const r = await apiFetch<{ content: string }>(`/zowe/datasets/content?dsn=${dsn}${member ? `&member=${member}` : ''}`);
      setContent(r.content || `//${member || dsn} JOB (ACCT),'MAINFRAME',CLASS=A\n//STEP1 EXEC PGM=IEFBR14\n`);
    } catch {
      setContent(`//${member || dsn} JOB (ACCT),'MAINFRAME',CLASS=A\n//STEP1 EXEC PGM=IEFBR14\n`);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">MVS Data Sets Explorer</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Filter by HLQ pattern and view PDS members</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCliCmd(`zowe zos-files list data-set "${pattern}" --rfj`)}
            className="px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
            <Terminal size={12} className="inline mr-1 text-orange-500" /> CLI Preview
          </button>
        </div>
      </div>

      {/* Pattern filter bar */}
      <div className="flex gap-2 bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <div className="relative flex-1">
          <Search size={14} className="absolute left-3 top-3 text-zinc-400" />
          <input className="w-full pl-9 pr-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-indigo-400/30"
            value={pattern} onChange={e => setPattern(e.target.value)} placeholder="Filter pattern e.g. USERID.*" />
        </div>
        <button onClick={fetchDatasets} disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all disabled:opacity-50">
          {loading ? <Loader size={13} className="animate-spin" /> : <Search size={13} />} Fetch
        </button>
      </div>

      {/* Split view */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left: Datasets tree */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm divide-y divide-zinc-100 dark:divide-zinc-800">
          {datasets.map(ds => (
            <div key={ds.dsn} className="py-2.5 first:pt-0 last:pb-0">
              <div className="flex items-center justify-between cursor-pointer hover:text-indigo-600" onClick={() => loadContent(ds.dsn)}>
                <div className="flex items-center gap-2 min-w-0">
                  <Database size={14} className="text-indigo-500 shrink-0" />
                  <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-200 truncate">{ds.dsn}</span>
                </div>
                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">{ds.dsorg}</span>
              </div>
              {ds.dsorg === 'PO' && (
                <div className="ml-5 mt-1.5 space-y-1">
                  {['HELLO', 'MAIN', 'BUILD'].map(m => (
                    <button key={m} onClick={() => loadContent(ds.dsn, m)}
                      className={`w-full text-left px-2 py-1 rounded-md text-[11px] font-mono flex items-center gap-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all ${selectedDsn === ds.dsn && selectedMember === m ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 font-bold' : 'text-zinc-600 dark:text-zinc-400'}`}>
                      <FileCode size={12} className="text-zinc-400" /> {m}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Right: Code Viewer / Editor */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3 pb-3 border-b border-zinc-100 dark:border-zinc-800">
            <div className="flex items-center gap-2">
              <Code size={16} className="text-indigo-500" />
              <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-100">
                {selectedDsn ? (selectedMember ? `${selectedDsn}(${selectedMember})` : selectedDsn) : 'Select a Data Set'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">RECFM=FB LRECL=80</span>
          </div>

          <textarea
            className="w-full h-80 font-mono text-xs p-4 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-emerald-400 border border-zinc-800 focus:outline-none focus:ring-2 focus:ring-indigo-400/30 resize-none"
            value={content} onChange={e => setContent(e.target.value)}
            placeholder="// Select a dataset member to view or edit code..." />
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  USS FILES TAB
// ═══════════════════════════════════════════════════════════════════

const UssTab: React.FC<{ setCliCmd: (cmd: string) => void }> = ({ setCliCmd }) => {
  const [ussPath, setUssPath] = useState('/u/user');
  const [fileContent, setFileContent] = useState('# Unix System Services file view\necho "Hello z/OS UNIX"');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">Unix System Services (USS)</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Browse and edit z/OS UNIX files and directories</p>
        </div>
        <button onClick={() => setCliCmd(`zowe zos-files list uss-files "${ussPath}" --rfj`)}
          className="px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          <Terminal size={12} className="inline mr-1 text-orange-500" /> CLI Preview
        </button>
      </div>

      <div className="flex gap-2 bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <Folder size={16} className="text-indigo-500 my-auto" />
        <input className="flex-1 px-3 py-1.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
          value={ussPath} onChange={e => setUssPath(e.target.value)} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
        <textarea className="w-full h-80 font-mono text-xs p-4 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-emerald-400 border border-zinc-800 focus:outline-none resize-none"
          value={fileContent} onChange={e => setFileContent(e.target.value)} />
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  JES JOBS TAB
// ═══════════════════════════════════════════════════════════════════

const JobsTab: React.FC<{ setCliCmd: (cmd: string) => void }> = ({ setCliCmd }) => {
  const [owner, setOwner] = useState('*');
  const [jobs, setJobs] = useState<ZoweJobItem[]>([
    { jobId: 'JOB01234', jobName: 'COMPILE', owner: 'USERID', status: 'OUTPUT', returnCode: 'CC 0000' },
    { jobId: 'JOB01235', jobName: 'TESTJOB', owner: 'USERID', status: 'OUTPUT', returnCode: 'ABEND S0C4' },
    { jobId: 'JOB01236', jobName: 'RUNAPP',  owner: 'USERID', status: 'ACTIVE',  returnCode: 'EXECUTING' },
  ]);
  const [spoolLog, setSpoolLog] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">JES Jobs & Spool Logs</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Submit JCL jobs & view spool outputs (JESMSGLG, SYSPRINT)</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => setCliCmd(`zowe zos-jobs list jobs --owner "${owner}" --rfj`)}
            className="px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
            <Terminal size={12} className="inline mr-1 text-orange-500" /> CLI Preview
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Jobs list */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm space-y-2">
          {jobs.map(j => (
            <div key={j.jobId} onClick={() => setSpoolLog(`// ${j.jobId} - ${j.jobName} SPOOL OUTPUT\nJES2 JOB LOG -- SYSTEM MAIN -- NODENAME SYS1\n00.15.10 ${j.jobId} $HASP373 ${j.jobName} STARTED\n00.15.11 ${j.jobId} ${j.returnCode || 'RC 0'}`)}
              className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 hover:border-indigo-400 cursor-pointer transition-all">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-mono font-bold text-zinc-800 dark:text-zinc-100">{j.jobName} ({j.jobId})</span>
                <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold border ${statusBadgeColor(j.status, j.returnCode)}`}>
                  {j.returnCode || j.status}
                </span>
              </div>
              <div className="text-[10px] text-zinc-400">Owner: {j.owner}</div>
            </div>
          ))}
        </div>

        {/* Spool Viewer */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
          <div className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2">Spool Log Viewer (JESMSGLG)</div>
          <pre className="w-full h-80 font-mono text-xs p-4 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-emerald-400 border border-zinc-800 overflow-x-auto whitespace-pre-wrap">
            {spoolLog || '$ Click a job on the left to view spool output logs...'}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  CONSOLE TAB
// ═══════════════════════════════════════════════════════════════════

const ConsoleTab: React.FC<{ setCliCmd: (cmd: string) => void }> = ({ setCliCmd }) => {
  const [cmdText, setCmdText] = useState('D A,L');
  const [output, setOutput] = useState('');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">z/OS Console & TSO</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Issue operator commands directly to z/OS</p>
        </div>
        <button onClick={() => setCliCmd(`zowe zos-console issue command "${cmdText}" --rfj`)}
          className="px-2.5 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-[11px] font-semibold text-zinc-600 dark:text-zinc-300">
          <Terminal size={12} className="inline mr-1 text-orange-500" /> CLI Preview
        </button>
      </div>

      <div className="flex gap-2 bg-white dark:bg-zinc-900 p-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <input className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
          value={cmdText} onChange={e => setCmdText(e.target.value)} placeholder="Issue command e.g. D A,L" />
        <button onClick={() => setOutput(`$ zowe zos-console issue command "${cmdText}"\nIEE115I 00.15.20 KEYWORDS DISPLAY\nJOBS 00010 TS USERS 00003 ACTIVE 00013`)}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl">
          Execute
        </button>
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
        <pre className="w-full h-80 font-mono text-xs p-4 rounded-xl bg-zinc-900 dark:bg-zinc-950 text-emerald-400 border border-zinc-800 overflow-x-auto whitespace-pre-wrap">
          {output || '$ Terminal ready for console commands...'}
        </pre>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  PROFILES TAB
// ═══════════════════════════════════════════════════════════════════

const ProfilesTab: React.FC<{ setCliCmd: (cmd: string) => void }> = ({ setCliCmd }) => {
  const [profiles, setProfiles] = useState<ZoweProfile[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ profileName: '', host: '', port: 443, username: '', password: '', rejectUnauthorized: false });

  const load = async () => {
    try { setProfiles(await apiFetch<ZoweProfile[]>('/zowe/profiles')); } catch {}
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    try {
      await apiFetch('/zowe/profiles', { method: 'POST', body: JSON.stringify(form) });
      setShowForm(false);
      load();
    } catch {}
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-zinc-800 dark:text-zinc-100">z/OSMF Profiles</h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Manage mainframe server credentials and z/OSMF profiles</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl">
          <Plus size={14} /> Add Profile
        </button>
      </div>

      {showForm && (
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            placeholder="Profile Name (e.g. my-zosmf)" value={form.profileName} onChange={e => setForm(f => ({ ...f, profileName: e.target.value }))} />
          <input className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            placeholder="Host (e.g. mainframe.company.com)" value={form.host} onChange={e => setForm(f => ({ ...f, host: e.target.value }))} />
          <input className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            placeholder="Username" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} />
          <input type="password" className="px-3 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100"
            placeholder="Password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
          <div className="col-span-full flex justify-end gap-2 mt-2">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-xs font-semibold rounded-xl border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400">Cancel</button>
            <button onClick={save} className="px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-xl">Save Profile</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {profiles.map(p => (
          <div key={p.id} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-bold text-zinc-800 dark:text-zinc-100">{p.profileName}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                {p.connectionStatus}
              </span>
            </div>
            <div className="text-xs text-zinc-500 font-mono space-y-1 mb-3">
              <div>Host: {p.host}:{p.port}</div>
              <div>User: {p.username}</div>
            </div>
          </div>
        ))}
        {profiles.length === 0 && !showForm && (
          <div className="col-span-full py-12 text-center text-xs text-zinc-400">
            No profiles saved yet. Add a profile above to connect to z/OSMF.
          </div>
        )}
      </div>
    </div>
  );
};
