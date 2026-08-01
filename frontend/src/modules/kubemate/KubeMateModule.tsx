import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Server, GitBranch, Terminal, BookOpen, LayoutDashboard,
  Plus, Trash2, Play, Copy, Save, ChevronDown, ChevronRight,
  RefreshCw, Shield, Network, HardDrive, Lock, Box,
  AlertTriangle, CheckCircle2, Circle, XCircle, Clock,
  ArrowRight, Eye, EyeOff, Layers, Cpu, Globe, Search,
  Download, Upload, Star, Zap, Activity, Database, RotateCcw,
  ExternalLink, Filter, X, Edit3, Check, Info, Grid, List,
  FileText, Code
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { KubeSafetyGuardModal } from './KubeSafetyGuardModal';

interface KubeProfile {
  id: string;
  alias: string;
  username: string;
  role: string;
  region: string;
  namespace: string;
  provider: string;
  contextName: string;
  clusterName: string;
  serverUrl: string;
  lastConnected: string;
  isActive: boolean;
  loginStatus: 'connected' | 'disconnected' | 'error' | 'connecting';
  loginError?: string;
  executionMode?: 'READ_ONLY' | 'READ_WRITE_CONFIRMED';
}

interface KubeSavedCommand {
  id: string;
  name: string;
  command: string;
  category: string;
  description: string;
  namespace: string;
  lastRun: string;
  lastOutput: string;
  lastExitCode: number;
  isFavorite: boolean;
}

interface ExecResult {
  exitCode: number;
  stdout: string;
  stderr: string;
  output: string;
  durationMs: number;
  timedOut: boolean;
  isDestructive: boolean;
  allowed: boolean;
}

interface CommandHistoryEntry {
  command: string;
  output: string;
  exitCode: number;
  durationMs: number;
  timestamp: string;
}

type KubeMateTab = 'overview' | 'contexts' | 'explorer' | 'terminal' | 'runbook';

type ResourceGroup = {
  label: string;
  icon: React.ElementType;
  types: { name: string; cmd: string; singular: string }[];
};

interface ParsedResource {
  name: string;
  status: string;
  ready?: string;
  restarts?: string;
  age?: string;
  ip?: string;
  node?: string;
  type?: string;
  rawLine: string;
  extraCols: Record<string, string>;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const RESOURCE_GROUPS: ResourceGroup[] = [
  {
    label: 'Workloads',
    icon: Box,
    types: [
      { name: 'Pods', cmd: 'kubectl get pods', singular: 'pod' },
      { name: 'Deployments', cmd: 'kubectl get deployments', singular: 'deployment' },
      { name: 'StatefulSets', cmd: 'kubectl get statefulsets', singular: 'statefulset' },
      { name: 'DaemonSets', cmd: 'kubectl get daemonsets', singular: 'daemonset' },
      { name: 'ReplicaSets', cmd: 'kubectl get replicasets', singular: 'replicaset' },
      { name: 'Jobs', cmd: 'kubectl get jobs', singular: 'job' },
      { name: 'CronJobs', cmd: 'kubectl get cronjobs', singular: 'cronjob' },
    ],
  },
  {
    label: 'Networking',
    icon: Network,
    types: [
      { name: 'Services', cmd: 'kubectl get services', singular: 'service' },
      { name: 'Ingresses', cmd: 'kubectl get ingresses', singular: 'ingress' },
      { name: 'NetworkPolicies', cmd: 'kubectl get networkpolicies', singular: 'networkpolicy' },
      { name: 'EndpointSlices', cmd: 'kubectl get endpointslices', singular: 'endpointslice' },
    ],
  },
  {
    label: 'Config & Storage',
    icon: Database,
    types: [
      { name: 'ConfigMaps', cmd: 'kubectl get configmaps', singular: 'configmap' },
      { name: 'Secrets', cmd: 'kubectl get secrets', singular: 'secret' },
      { name: 'PersistentVolumes', cmd: 'kubectl get pv', singular: 'pv' },
      { name: 'PersistentVolumeClaims', cmd: 'kubectl get pvc', singular: 'pvc' },
      { name: 'StorageClasses', cmd: 'kubectl get storageclasses', singular: 'storageclass' },
    ],
  },
  {
    label: 'RBAC',
    icon: Shield,
    types: [
      { name: 'ServiceAccounts', cmd: 'kubectl get serviceaccounts', singular: 'serviceaccount' },
      { name: 'Roles', cmd: 'kubectl get roles', singular: 'role' },
      { name: 'RoleBindings', cmd: 'kubectl get rolebindings', singular: 'rolebinding' },
      { name: 'ClusterRoles', cmd: 'kubectl get clusterroles', singular: 'clusterrole' },
      { name: 'ClusterRoleBindings', cmd: 'kubectl get clusterrolebindings', singular: 'clusterrolebinding' },
    ],
  },
  {
    label: 'Cluster',
    icon: Cpu,
    types: [
      { name: 'Nodes', cmd: 'kubectl get nodes', singular: 'node' },
      { name: 'Namespaces', cmd: 'kubectl get namespaces', singular: 'namespace' },
      { name: 'ResourceQuotas', cmd: 'kubectl get resourcequotas', singular: 'resourcequota' },
      { name: 'LimitRanges', cmd: 'kubectl get limitranges', singular: 'limitrange' },
      { name: 'Events', cmd: 'kubectl get events --sort-by=.lastTimestamp', singular: 'event' },
    ],
  },
];

const CMD_TEMPLATES: { label: string; category: string; command: string }[] = [
  { label: 'List all pods', category: 'inspect', command: 'kubectl get pods -o wide' },
  { label: 'All namespaces pods', category: 'inspect', command: 'kubectl get pods --all-namespaces' },
  { label: 'Pod logs', category: 'debug', command: 'kubectl logs <pod-name> -n <namespace>' },
  { label: 'Follow pod logs', category: 'debug', command: 'kubectl logs -f <pod-name> -n <namespace>' },
  { label: 'Describe pod', category: 'debug', command: 'kubectl describe pod <pod-name> -n <namespace>' },
  { label: 'Exec into pod', category: 'debug', command: 'kubectl exec -it <pod-name> -n <namespace> -- /bin/sh' },
  { label: 'Get events', category: 'debug', command: 'kubectl get events --sort-by=.lastTimestamp -n <namespace>' },
  { label: 'Top nodes', category: 'inspect', command: 'kubectl top nodes' },
  { label: 'Top pods', category: 'inspect', command: 'kubectl top pods -n <namespace>' },
  { label: 'Rollout status', category: 'ops', command: 'kubectl rollout status deployment/<name> -n <namespace>' },
  { label: 'Rollout restart', category: 'ops', command: 'kubectl rollout restart deployment/<name> -n <namespace>' },
  { label: 'Scale deployment', category: 'scale', command: 'kubectl scale deployment/<name> --replicas=<n> -n <namespace>' },
  { label: 'Apply manifest', category: 'ops', command: 'kubectl apply -f <file.yaml> -n <namespace>' },
  { label: 'Dry-run apply', category: 'ops', command: 'kubectl apply -f <file.yaml> --dry-run=client' },
  { label: 'Get YAML of resource', category: 'inspect', command: 'kubectl get <resource>/<name> -n <namespace> -o yaml' },
  { label: 'Port forward', category: 'network', command: 'kubectl port-forward pod/<name> 8080:80 -n <namespace>' },
  { label: 'Get contexts', category: 'cluster', command: 'kubectl config get-contexts' },
  { label: 'Config view', category: 'cluster', command: 'kubectl config view --minify' },
  { label: 'API resources', category: 'cluster', command: 'kubectl api-resources' },
  { label: 'Cluster info', category: 'cluster', command: 'kubectl cluster-info' },
  { label: 'Get nodes', category: 'cluster', command: 'kubectl get nodes -o wide' },
  { label: 'Label node', category: 'ops', command: 'kubectl label node <node-name> <key>=<value>' },
  { label: 'Get service account', category: 'rbac', command: 'kubectl get sa -n <namespace>' },
  { label: 'Get secrets (names)', category: 'rbac', command: 'kubectl get secrets -n <namespace>' },
  { label: 'Delete pod (restart)', category: 'ops', command: 'kubectl delete pod <pod-name> -n <namespace>' },
];

const CATEGORIES = ['inspect', 'debug', 'ops', 'scale', 'network', 'rbac', 'cluster', 'custom'];
const CATEGORY_COLORS: Record<string, string> = {
  inspect: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-400 dark:border-sky-500/30',
  debug: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30',
  ops: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/15 dark:text-violet-400 dark:border-violet-500/30',
  scale: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30',
  network: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-400 dark:border-blue-500/30',
  rbac: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30',
  cluster: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-400 dark:border-teal-500/30',
  custom: 'bg-zinc-100 text-zinc-700 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700',
};

// ─── Output Parser Helper ───────────────────────────────────────────────────

function parseKubectlTableOutput(raw: string): { headers: string[]; items: ParsedResource[] } {
  if (!raw || raw.trim().startsWith('No resources found') || raw.startsWith('Error:')) {
    return { headers: [], items: [] };
  }

  const lines = raw.trim().split('\n').filter(l => l.trim().length > 0);
  if (lines.length === 0) return { headers: [], items: [] };

  const headerLine = lines[0];
  const colNames = headerLine.split(/\s{2,}/).map(c => c.trim());

  const items: ParsedResource[] = [];

  for (let i = 1; i < lines.length; i++) {
    const line = lines[i];
    const tokens = line.split(/\s{2,}/).map(t => t.trim());
    if (tokens.length === 0) continue;

    const extraCols: Record<string, string> = {};
    colNames.forEach((col, idx) => {
      extraCols[col] = tokens[idx] || '';
    });

    const name = extraCols['NAME'] || tokens[0] || 'unknown';
    const status = extraCols['STATUS'] || extraCols['STATE'] || (colNames.includes('READY') ? 'Running' : 'Active');
    const ready = extraCols['READY'];
    const restarts = extraCols['RESTARTS'];
    const age = extraCols['AGE'];
    const ip = extraCols['IP'] || extraCols['CLUSTER-IP'] || extraCols['EXTERNAL-IP'];
    const node = extraCols['NODE'];
    const type = extraCols['TYPE'];

    items.push({
      name,
      status,
      ready,
      restarts,
      age,
      ip,
      node,
      type,
      rawLine: line,
      extraCols
    });
  }

  return { headers: colNames, items };
}

// ─── Utility Components ───────────────────────────────────────────────────────

function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toLowerCase();
  if (s === 'running' || s === 'connected' || s === 'active' || s === 'ready' || s === 'true' || s === 'bound')
    return <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-400 dark:border-emerald-500/30"><span className="h-1.5 w-1.5 bg-emerald-500 dark:bg-emerald-400 rounded-full animate-pulse" />{status}</span>;
  if (s === 'pending' || s === 'connecting' || s === 'terminating' || s === 'containercreating')
    return <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30"><span className="h-1.5 w-1.5 bg-amber-500 dark:bg-amber-400 rounded-full animate-pulse" />{status}</span>;
  if (s === 'error' || s === 'failed' || s === 'crashloopbackoff' || s === 'disconnected' || s === 'false' || s === 'evicted')
    return <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-400 dark:border-rose-500/30"><span className="h-1.5 w-1.5 bg-rose-500 rounded-full" />{status}</span>;
  return <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-700 border border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700">{status || 'Unknown'}</span>;
}

function CatBadge({ category }: { category: string }) {
  const cls = CATEGORY_COLORS[category] || CATEGORY_COLORS.custom;
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${cls}`}>{category}</span>;
}

// ─── Tab: Overview ────────────────────────────────────────────────────────────

function OverviewTab({
  profiles,
  activeContext,
  namespaces,
  onSwitchTab,
}: {
  profiles: KubeProfile[];
  activeContext: string;
  namespaces: string[];
  onSwitchTab: (t: KubeMateTab) => void;
}) {
  const activeProfile = profiles.find(p => p.isActive || p.loginStatus === 'connected');
  const connectedCount = profiles.filter(p => p.loginStatus === 'connected').length;

  return (
    <div className="space-y-6">
      {/* Active Cluster Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-violet-600 via-indigo-600 to-purple-700 text-white shadow-xl shadow-violet-500/10 p-6 md:p-8">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl pointer-events-none" />
        <div className="relative flex items-start justify-between flex-wrap gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-200 mb-1">Active Cluster Context</p>
            <h2 className="text-2xl md:text-3xl font-extrabold font-mono tracking-tight text-white drop-shadow-xs">
              {activeContext || <span className="text-violet-200/60 font-sans text-xl">No active context selected</span>}
            </h2>
            {activeProfile && (
              <div className="flex items-center gap-3 mt-3 flex-wrap">
                <StatusBadge status={activeProfile.loginStatus} />
                {activeProfile.namespace && (
                  <span className="text-xs font-mono bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/20 text-white font-semibold">
                    ns: {activeProfile.namespace}
                  </span>
                )}
                {activeProfile.region && (
                  <span className="text-xs bg-white/15 backdrop-blur-md px-2.5 py-1 rounded-md border border-white/20 text-white font-semibold">
                    🌍 {activeProfile.region}
                  </span>
                )}
                <span className={`text-xs font-bold px-3 py-1 rounded-md border backdrop-blur-md flex items-center gap-1.5 ${
                  activeProfile.executionMode === 'READ_WRITE_CONFIRMED'
                    ? 'bg-amber-500/30 text-amber-100 border-amber-400/40'
                    : 'bg-emerald-500/30 text-emerald-100 border-emerald-400/40'
                }`}>
                  {activeProfile.executionMode === 'READ_WRITE_CONFIRMED' ? (
                    <>⚠️ Read-Write (Confirmation Guard)</>
                  ) : (
                    <>🛡️ Strict Read-Only Mode</>
                  )}
                </span>
              </div>
            )}
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => onSwitchTab('terminal')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-violet-900 hover:bg-violet-50 text-xs font-extrabold transition-all shadow-md active:scale-95"
            >
              <Terminal size={15} className="text-violet-600" /> Open Terminal
            </button>
            <button
              onClick={() => onSwitchTab('contexts')}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-all border border-white/20 backdrop-blur-xs"
            >
              <GitBranch size={15} /> Contexts
            </button>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-4 gap-4">
        {[
          { label: 'Profiles', value: profiles.length, icon: Server, color: 'text-violet-600 dark:text-violet-400', bg: 'bg-violet-50 dark:bg-violet-500/10' },
          { label: 'Connected', value: connectedCount, icon: CheckCircle2, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/10' },
          { label: 'Namespaces', value: namespaces.length, icon: Layers, color: 'text-sky-600 dark:text-sky-400', bg: 'bg-sky-50 dark:bg-sky-500/10' },
          { label: 'Runbook Items', value: 0, icon: BookOpen, color: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/10' },
        ].map(stat => (
          <div key={stat.label} className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
            <div className={`h-11 w-11 rounded-xl ${stat.bg} flex items-center justify-center shrink-0`}>
              <stat.icon size={20} className={stat.color} />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-zinc-900 dark:text-white">{stat.value}</p>
              <p className="text-xs text-zinc-500 font-semibold">{stat.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
          {[
            { label: 'List All Pods', cmd: 'kubectl get pods --all-namespaces', icon: Box, color: 'text-violet-600 dark:text-violet-400' },
            { label: 'Cluster Info', cmd: 'kubectl cluster-info', icon: Activity, color: 'text-emerald-600 dark:text-emerald-400' },
            { label: 'Top Nodes', cmd: 'kubectl top nodes', icon: Cpu, color: 'text-sky-600 dark:text-sky-400' },
            { label: 'Recent Events', cmd: 'kubectl get events --sort-by=.lastTimestamp', icon: Zap, color: 'text-amber-600 dark:text-amber-400' },
            { label: 'API Resources', cmd: 'kubectl api-resources', icon: Database, color: 'text-teal-600 dark:text-teal-400' },
          ].map(action => (
            <button
              key={action.label}
              onClick={() => onSwitchTab('terminal')}
              className="flex items-center gap-3 p-4 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 hover:border-violet-300 dark:hover:border-zinc-700 hover:shadow-sm transition-all text-left group"
              title={action.cmd}
            >
              <action.icon size={16} className={action.color} />
              <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200 group-hover:text-violet-700 dark:group-hover:text-white transition-colors">{action.label}</span>
              <ArrowRight size={12} className="ml-auto text-zinc-400 dark:text-zinc-600 group-hover:text-violet-600 transition-colors" />
            </button>
          ))}
        </div>
      </div>

      {/* Profiles Summary */}
      {profiles.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">Connection Profiles</h3>
          <div className="space-y-2">
            {profiles.map(p => (
              <div key={p.id} className="flex items-center justify-between p-4 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 shadow-xs">
                <div className="flex items-center gap-3">
                  <div className="h-9 w-9 rounded-lg bg-violet-50 dark:bg-violet-500/15 flex items-center justify-center">
                    <Server size={16} className="text-violet-600 dark:text-violet-400" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-zinc-900 dark:text-white">{p.alias}</p>
                    <p className="text-xs text-zinc-500 font-mono">{p.contextName || 'No context'}</p>
                  </div>
                </div>
                <StatusBadge status={p.loginStatus} />
              </div>
            ))}
          </div>
        </div>
      )}

      {profiles.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl text-center bg-white/50 dark:bg-transparent">
          <Server size={36} className="text-zinc-400 dark:text-zinc-600 mb-3" />
          <p className="text-zinc-700 dark:text-zinc-300 font-bold">No clusters configured</p>
          <p className="text-xs text-zinc-500 mt-1 mb-4">Add a kconnect profile to get started</p>
          <button
            onClick={() => onSwitchTab('contexts')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all shadow-md"
          >
            <Plus size={14} /> Add Profile
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Contexts ────────────────────────────────────────────────────────────

function ContextsTab({
  profiles,
  kubeContexts,
  activeContext,
  onRefresh,
}: {
  profiles: KubeProfile[];
  kubeContexts: string[];
  activeContext: string;
  onRefresh: () => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [previewCmd, setPreviewCmd] = useState<string>('');
  const [showPreview, setShowPreview] = useState(false);
  const [connectingId, setConnectingId] = useState<string | null>(null);
  const [switchingCtx, setSwitchingCtx] = useState<string | null>(null);
  const [connectOutput, setConnectOutput] = useState<string>('');
  const [localProfiles, setLocalProfiles] = useState<KubeProfile[]>(profiles);

  useEffect(() => { setLocalProfiles(profiles); }, [profiles]);

  const emptyForm = { alias: '', username: '', password: '', role: '', region: '', namespace: 'default', provider: 'eks' };
  const [form, setForm] = useState(emptyForm);

  const handleSaveProfile = async () => {
    if (!form.alias || !form.username) return;
    const payload = editingId ? { ...form, id: editingId } : form;
    try {
      const saved = await apiFetch<KubeProfile>('/kube/profiles', { method: 'POST', body: JSON.stringify(payload) });
      setLocalProfiles(prev => editingId ? prev.map(p => p.id === editingId ? saved : p) : [...prev, saved]);
      setForm(emptyForm);
      setShowForm(false);
      setEditingId(null);
      onRefresh();
    } catch (e) { console.error(e); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this profile?')) return;
    await apiFetch(`/kube/profiles/${id}`, { method: 'DELETE' });
    setLocalProfiles(prev => prev.filter(p => p.id !== id));
    onRefresh();
  };

  const handleToggleMode = async (p: KubeProfile) => {
    const newMode = p.executionMode === 'READ_WRITE_CONFIRMED' ? 'READ_ONLY' : 'READ_WRITE_CONFIRMED';
    const updated = { ...p, executionMode: newMode };
    try {
      const saved = await apiFetch<KubeProfile>('/kube/profiles', { method: 'POST', body: JSON.stringify(updated) });
      setLocalProfiles(prev => prev.map(item => item.id === p.id ? saved : item));
      onRefresh();
    } catch (e) { console.error(e); }
  };

  const handlePreview = async (profileId: string) => {
    try {
      const data = await apiFetch<{ command: string }>(`/kube/connect/preview?profileId=${profileId}`);
      setPreviewCmd(data.command);
      setShowPreview(true);
    } catch (e) { console.error(e); }
  };

  const handleConnect = async (profileId: string) => {
    setConnectingId(profileId);
    setConnectOutput('');
    try {
      const result = await apiFetch<{ exitCode: number; output: string; loginStatus: string; contextName: string; error?: string }>(
        '/kube/connect', { method: 'POST', body: JSON.stringify({ profileId }) }
      );
      setConnectOutput(result.output || result.error || '');
      onRefresh();
    } catch (e: unknown) {
      setConnectOutput('Connection failed: ' + String(e));
    } finally {
      setConnectingId(null);
    }
  };

  const handleSwitchContext = async (ctx: string) => {
    setSwitchingCtx(ctx);
    await apiFetch('/kube/context/switch', { method: 'POST', body: JSON.stringify({ context: ctx }) });
    setSwitchingCtx(null);
    onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Command Preview Modal */}
      {showPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-700 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800">
              <div className="flex items-center gap-2">
                <Eye size={16} className="text-violet-600 dark:text-violet-400" />
                <h3 className="font-bold text-zinc-900 dark:text-white text-sm">Command Preview</h3>
              </div>
              <button onClick={() => setShowPreview(false)} className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"><X size={16} /></button>
            </div>
            <div className="p-4">
              <p className="text-xs text-zinc-500 mb-2 font-medium">This sequence will be executed. Password is masked for safety.</p>
              <pre className="bg-zinc-900 text-emerald-400 font-mono text-sm p-4 rounded-xl overflow-x-auto border border-zinc-800 leading-relaxed">{previewCmd}</pre>
            </div>
            <div className="flex justify-end gap-3 p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-transparent">
              <button onClick={() => setShowPreview(false)} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-extrabold text-zinc-900 dark:text-white">Connection Profiles</h2>
          <p className="text-xs text-zinc-500 mt-0.5">Manage kconnect authentication profiles for your clusters</p>
        </div>
        <button
          onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all shadow-md"
        >
          <Plus size={14} /> New Profile
        </button>
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white dark:bg-zinc-900/80 border border-violet-300 dark:border-violet-500/30 rounded-2xl p-6 space-y-4 shadow-sm">
          <h3 className="text-sm font-bold text-violet-700 dark:text-violet-300 flex items-center gap-2"><Server size={15} />{editingId ? 'Edit Profile' : 'New kconnect Profile'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Alias / Profile Name<span className="text-rose-500 ml-1">*</span></label>
              <input
                type="text"
                value={form.alias}
                onChange={e => setForm(prev => ({ ...prev, alias: e.target.value }))}
                placeholder="e.g. prod-us-east-1"
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm placeholder-zinc-400 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Username<span className="text-rose-500 ml-1">*</span></label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm(prev => ({ ...prev, username: e.target.value }))}
                placeholder="e.g. siva.developer"
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm placeholder-zinc-400 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Password<span className="text-rose-500 ml-1">*</span></label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={form.password}
                  onChange={e => setForm(prev => ({ ...prev, password: e.target.value }))}
                  placeholder="••••••••"
                  className="w-full px-3 py-2 pr-10 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm focus:outline-none focus:border-violet-500 transition-colors"
                />
                <button onClick={() => setShowPassword(!showPassword)} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                  {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">AWS Region</label>
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={form.region}
                  onChange={e => setForm(prev => ({ ...prev, region: e.target.value }))}
                  placeholder="us-east-1"
                  className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm placeholder-zinc-400 focus:outline-none focus:border-violet-500 transition-colors"
                />
                <div className="flex gap-1.5">
                  {['us-east-1', 'us-east-2', 'us-west-2', 'eu-west-1'].map(r => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, region: r }))}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border transition-all ${form.region === r ? 'bg-violet-100 text-violet-700 border-violet-300 dark:bg-violet-500/20 dark:text-violet-300 dark:border-violet-500/30' : 'bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-400 dark:border-zinc-700 hover:bg-zinc-200'}`}
                    >{r}</button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">EKS Role ARN / Role</label>
              <input
                type="text"
                value={form.role}
                onChange={e => setForm(prev => ({ ...prev, role: e.target.value }))}
                placeholder="arn:aws:iam::123456789:role/EKSRole"
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm placeholder-zinc-400 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Default Namespace</label>
              <input
                type="text"
                value={form.namespace}
                onChange={e => setForm(prev => ({ ...prev, namespace: e.target.value }))}
                placeholder="default"
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm placeholder-zinc-400 focus:outline-none focus:border-violet-500 transition-colors"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleSaveProfile} className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all flex items-center gap-2 shadow-sm">
              <Check size={14} /> Save Profile
            </button>
            <button onClick={() => { setShowForm(false); setEditingId(null); }} className="px-5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Connect Output */}
      {connectOutput && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 shadow-sm">
          <p className="text-xs font-bold text-zinc-400 mb-2 flex items-center gap-2"><Terminal size={12} />Connection Output</p>
          <pre className="text-emerald-400 font-mono text-xs overflow-x-auto whitespace-pre-wrap">{connectOutput}</pre>
        </div>
      )}

      {/* Profile Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
        {localProfiles.map(profile => (
          <div key={profile.id} className={`bg-white dark:bg-zinc-900/80 border rounded-2xl p-5 shadow-xs transition-all ${profile.loginStatus === 'connected' ? 'border-emerald-300 dark:border-emerald-500/30' : 'border-zinc-200 dark:border-zinc-800/80'}`}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${profile.loginStatus === 'connected' ? 'bg-emerald-50 dark:bg-emerald-500/15' : 'bg-violet-50 dark:bg-violet-500/15'}`}>
                  <Server size={18} className={profile.loginStatus === 'connected' ? 'text-emerald-600 dark:text-emerald-400' : 'text-violet-600 dark:text-violet-400'} />
                </div>
                <div>
                  <h4 className="font-extrabold text-zinc-900 dark:text-white text-sm">{profile.alias}</h4>
                  <p className="text-xs text-zinc-500 font-mono">{profile.provider?.toUpperCase() || 'EKS'} · {profile.region || 'N/A'}</p>
                </div>
              </div>
              <StatusBadge status={profile.loginStatus} />
            </div>
            <div className="space-y-2 mb-4 bg-zinc-50 dark:bg-zinc-800/40 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800/40">
              {[
                { label: 'User', value: profile.username },
                { label: 'Namespace', value: profile.namespace || 'default' },
                { label: 'Context', value: profile.contextName || '—' },
                { label: 'Last Connected', value: profile.lastConnected ? new Date(profile.lastConnected).toLocaleString() : 'Never' },
              ].map(row => (
                <div key={row.label} className="flex justify-between text-xs">
                  <span className="text-zinc-500 font-semibold">{row.label}</span>
                  <span className="text-zinc-800 dark:text-zinc-200 font-mono max-w-[60%] truncate text-right font-medium">{row.value}</span>
                </div>
              ))}
            </div>
            {profile.loginError && (
              <div className="flex items-start gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 mb-3">
                <XCircle size={14} className="text-rose-500 shrink-0 mt-0.5" />
                <p className="text-[11px] text-rose-700 dark:text-rose-400 font-mono">{profile.loginError}</p>
              </div>
            )}
            <div className="flex gap-2 flex-wrap pt-1">
              <button
                onClick={() => handleToggleMode(profile)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  profile.executionMode === 'READ_WRITE_CONFIRMED'
                    ? 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30'
                    : 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30'
                }`}
                title="Click to toggle Read-Only vs Read-Write Safety Guard Mode"
              >
                {profile.executionMode === 'READ_WRITE_CONFIRMED' ? (
                  <>⚠️ Read-Write (Guard)</>
                ) : (
                  <>🛡️ Strict Read-Only</>
                )}
              </button>
              <button
                onClick={() => handlePreview(profile.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
              ><Eye size={12} /> Preview</button>
              <button
                onClick={() => handleConnect(profile.id)}
                disabled={connectingId === profile.id}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all disabled:opacity-50 shadow-xs"
              >
                {connectingId === profile.id ? <RefreshCw size={12} className="animate-spin" /> : <Play size={12} />}
                {connectingId === profile.id ? 'Connecting…' : 'Connect'}
              </button>
              <button
                onClick={() => { setForm({ alias: profile.alias, username: profile.username, password: '', role: profile.role || '', region: profile.region || '', namespace: profile.namespace || 'default', provider: profile.provider || 'eks' }); setEditingId(profile.id); setShowForm(true); }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
              ><Edit3 size={12} /></button>
              <button
                onClick={() => handleDelete(profile.id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
              ><Trash2 size={12} /></button>
            </div>
          </div>
        ))}
        {localProfiles.length === 0 && !showForm && (
          <div className="col-span-full flex flex-col items-center py-12 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl text-center bg-white/50 dark:bg-transparent">
            <Server size={32} className="text-zinc-400 dark:text-zinc-600 mb-2" />
            <p className="text-sm text-zinc-700 dark:text-zinc-300 font-bold">No profiles yet</p>
            <p className="text-xs text-zinc-500 mt-1">Click "New Profile" to add your first cluster</p>
          </div>
        )}
      </div>

      {/* Kubeconfig Contexts Section */}
      {kubeContexts.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2">
            <GitBranch size={13} /> Kubeconfig Contexts
          </h3>
          <div className="space-y-2">
            {kubeContexts.map(ctx => (
              <div key={ctx} className={`flex items-center justify-between p-3.5 rounded-xl border shadow-xs transition-all ${ctx === activeContext ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-300 dark:border-violet-500/30' : 'bg-white dark:bg-zinc-900/40 border-zinc-200 dark:border-zinc-800/60 hover:border-zinc-300 dark:hover:border-zinc-700'}`}>
                <div className="flex items-center gap-3">
                  {ctx === activeContext
                    ? <CheckCircle2 size={16} className="text-emerald-600 dark:text-emerald-400" />
                    : <Circle size={16} className="text-zinc-400 dark:text-zinc-600" />}
                  <span className="text-sm font-mono font-bold text-zinc-800 dark:text-zinc-200">{ctx}</span>
                  {ctx === activeContext && <span className="text-[10px] font-bold text-violet-700 dark:text-violet-400 bg-violet-100 dark:bg-violet-500/15 px-2.5 py-0.5 rounded-full border border-violet-200 dark:border-violet-500/30">ACTIVE</span>}
                </div>
                {ctx !== activeContext && (
                  <button
                    onClick={() => handleSwitchContext(ctx)}
                    disabled={switchingCtx === ctx}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold transition-all disabled:opacity-50"
                  >
                    {switchingCtx === ctx ? <RefreshCw size={12} className="animate-spin" /> : <ArrowRight size={12} />}
                    Switch
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Visual Explorer ─────────────────────────────────────────────────────

function ExplorerTab({
  namespaces,
  activeContext,
  onSendToTerminal,
}: {
  namespaces: string[];
  activeContext: string;
  onSendToTerminal?: (cmd: string) => void;
}) {
  const [selectedNamespace, setSelectedNamespace] = useState<string>(namespaces[0] || 'default');
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Workloads']);
  const [selectedResourceType, setSelectedResourceType] = useState<{ name: string; cmd: string; singular: string } | null>(RESOURCE_GROUPS[0].types[0]);
  const [output, setOutput] = useState<string>('');
  const [parsedData, setParsedData] = useState<{ headers: string[]; items: ParsedResource[] }>({ headers: [], items: [] });
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<'table' | 'cards' | 'raw'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Inspector Drawer State
  const [inspectingResource, setInspectingResource] = useState<ParsedResource | null>(null);
  const [inspectTab, setInspectTab] = useState<'summary' | 'describe' | 'yaml' | 'logs'>('summary');
  const [inspectContent, setInspectContent] = useState<string>('');
  const [inspectLoading, setInspectLoading] = useState(false);

  const toggleGroup = (g: string) => setExpandedGroups(prev => prev.includes(g) ? prev.filter(x => x !== g) : [...prev, g]);

  const fetchResource = useCallback(async (type: { name: string; cmd: string; singular: string }, ns: string) => {
    setSelectedResourceType(type);
    setLoading(true);
    setOutput('');
    setParsedData({ headers: [], items: [] });
    setInspectingResource(null);

    const cmd = `${type.cmd} -n ${ns} -o wide`;
    try {
      const result = await apiFetch<ExecResult>('/kube/exec', { method: 'POST', body: JSON.stringify({ command: cmd }) });
      const rawOut = result.output || result.stdout || result.stderr || '';
      setOutput(rawOut);
      const parsed = parseKubectlTableOutput(rawOut);
      setParsedData(parsed);
    } catch (e) {
      setOutput('Error fetching resources: ' + String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedResourceType) {
      fetchResource(selectedResourceType, selectedNamespace);
    }
  }, [selectedNamespace, selectedResourceType, fetchResource]);

  const [yamlEditing, setYamlEditing] = useState(false);
  const [editedYaml, setEditedYaml] = useState('');
  const [logFilter, setLogFilter] = useState('');
  const [autoScroll, setAutoScroll] = useState(true);
  const logContainerRef = useRef<HTMLDivElement>(null);

  const handleInspect = async (res: ParsedResource, tab: 'describe' | 'yaml' | 'logs') => {
    setInspectingResource(res);
    setInspectTab(tab);
    setInspectLoading(true);
    setInspectContent('');
    setYamlEditing(false);

    let cmd = '';
    const kind = selectedResourceType?.singular || 'pod';

    if (tab === 'describe') {
      cmd = `kubectl describe ${kind} ${res.name} -n ${selectedNamespace}`;
    } else if (tab === 'yaml') {
      cmd = `kubectl get ${kind} ${res.name} -n ${selectedNamespace} -o yaml`;
    } else if (tab === 'logs') {
      cmd = `kubectl logs ${res.name} -n ${selectedNamespace} --tail=500`;
    }

    try {
      const result = await apiFetch<ExecResult>('/kube/exec', { method: 'POST', body: JSON.stringify({ command: cmd }) });
      const content = result.output || result.stdout || result.stderr || '';
      setInspectContent(content);
      if (tab === 'yaml') setEditedYaml(content);
    } catch (e) {
      setInspectContent('Error fetching detail: ' + String(e));
    } finally {
      setInspectLoading(false);
    }
  };

  const handleDownloadLogs = () => {
    if (!inspectContent || !inspectingResource) return;
    const blob = new Blob([inspectContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${inspectingResource.name}-logs.log`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const filteredItems = parsedData.items.filter(item => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return item.name.toLowerCase().includes(q) ||
           (item.status && item.status.toLowerCase().includes(q)) ||
           (item.ip && item.ip.toLowerCase().includes(q)) ||
           (item.node && item.node.toLowerCase().includes(q));
  });

  const healthyCount = parsedData.items.filter(i => {
    const s = (i.status || '').toLowerCase();
    return s === 'running' || s === 'active' || s === 'ready' || s === 'bound' || s === 'true';
  }).length;

  return (
    <div className="flex flex-col md:flex-row gap-4 min-h-[550px] relative">

      {/* Detail Inspector Modal / Drawer */}
      {inspectingResource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-700 rounded-2xl w-full max-w-4xl max-h-[85vh] shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900/60">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center">
                  <Box size={18} className="text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h3 className="font-extrabold text-zinc-900 dark:text-white text-sm font-mono">{inspectingResource.name}</h3>
                  <p className="text-xs text-zinc-500 font-mono">ns: {selectedNamespace} · kind: {selectedResourceType?.singular}</p>
                </div>
              </div>
              <button onClick={() => setInspectingResource(null)} className="p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-white rounded-lg"><X size={18} /></button>
            </div>

            {/* Inspector Tabs */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/40">
              {[
                { id: 'summary', label: 'Summary', icon: Info },
                { id: 'describe', label: 'Describe Output', icon: FileText },
                { id: 'yaml', label: 'YAML Spec', icon: Code },
                ...(selectedResourceType?.name === 'Pods' ? [{ id: 'logs', label: 'Container Logs', icon: Terminal }] : []),
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => {
                    setInspectTab(t.id as any);
                    if (t.id !== 'summary') handleInspect(inspectingResource, t.id as any);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${inspectTab === t.id ? 'bg-violet-600 text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
                >
                  <t.icon size={13} />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-4 bg-zinc-900 text-emerald-400 font-mono text-xs leading-relaxed">
              {inspectLoading && (
                <div className="flex items-center gap-2 text-zinc-400 py-8 justify-center">
                  <RefreshCw size={16} className="animate-spin text-violet-400" /> Inspecting resource details...
                </div>
              )}

              {!inspectLoading && inspectTab === 'summary' && (
                <div className="space-y-4 font-sans text-zinc-800 dark:text-zinc-200">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                      <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Status</p>
                      <StatusBadge status={inspectingResource.status} />
                    </div>
                    {inspectingResource.ready && (
                      <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                        <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Containers Ready</p>
                        <p className="text-sm font-extrabold text-white font-mono">{inspectingResource.ready}</p>
                      </div>
                    )}
                    {inspectingResource.restarts && (
                      <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                        <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Restarts</p>
                        <p className="text-sm font-extrabold text-white font-mono">{inspectingResource.restarts}</p>
                      </div>
                    )}
                    {inspectingResource.age && (
                      <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                        <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Age</p>
                        <p className="text-sm font-extrabold text-white font-mono">{inspectingResource.age}</p>
                      </div>
                    )}
                    {inspectingResource.ip && (
                      <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                        <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">IP Address</p>
                        <p className="text-sm font-extrabold text-emerald-400 font-mono">{inspectingResource.ip}</p>
                      </div>
                    )}
                    {inspectingResource.node && (
                      <div className="p-3 bg-zinc-800/40 dark:bg-zinc-800/60 rounded-xl border border-zinc-700/60">
                        <p className="text-[10px] uppercase font-bold text-zinc-400 mb-1">Node</p>
                        <p className="text-sm font-extrabold text-sky-400 font-mono">{inspectingResource.node}</p>
                      </div>
                    )}
                  </div>

                  <div className="p-4 bg-zinc-800/30 rounded-xl border border-zinc-700/40 space-y-2">
                    <h4 className="text-xs font-bold uppercase text-zinc-400 tracking-wider">All Formatted Attributes</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                      {Object.entries(inspectingResource.extraCols).map(([k, v]) => (
                        <div key={k} className="flex justify-between border-b border-zinc-800 pb-1">
                          <span className="text-zinc-400 font-bold">{k}:</span>
                          <span className="text-emerald-300 font-semibold">{v || '—'}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {!inspectLoading && inspectTab === 'logs' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 pb-2 border-b border-zinc-800 flex-wrap">
                    <div className="flex items-center gap-2 bg-zinc-800 px-3 py-1 rounded-lg border border-zinc-700 text-xs">
                      <Search size={12} className="text-zinc-400" />
                      <input
                        type="text"
                        value={logFilter}
                        onChange={e => setLogFilter(e.target.value)}
                        placeholder="Search container logs..."
                        className="bg-transparent text-emerald-400 outline-none text-xs w-48 placeholder-zinc-500"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={handleDownloadLogs}
                        className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold border border-zinc-700 transition-all"
                      >
                        <Download size={12} /> Download .log
                      </button>
                    </div>
                  </div>

                  <pre className="whitespace-pre overflow-x-auto text-xs text-emerald-400 leading-relaxed font-mono max-h-96">
                    {inspectContent
                      .split('\n')
                      .filter(l => !logFilter || l.toLowerCase().includes(logFilter.toLowerCase()))
                      .join('\n')}
                  </pre>
                </div>
              )}

              {!inspectLoading && inspectTab === 'yaml' && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between pb-2 border-b border-zinc-800">
                    <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">Manifest YAML Spec</span>
                    <button
                      onClick={() => setYamlEditing(!yamlEditing)}
                      className="px-3 py-1 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all flex items-center gap-1.5"
                    >
                      <Edit3 size={12} /> {yamlEditing ? 'Cancel Edit' : 'Edit Spec'}
                    </button>
                  </div>

                  {yamlEditing ? (
                    <div className="space-y-3">
                      <textarea
                        value={editedYaml}
                        onChange={e => setEditedYaml(e.target.value)}
                        className="w-full h-80 bg-zinc-950 text-emerald-400 font-mono text-xs p-3 rounded-xl border border-zinc-800 focus:outline-none focus:border-violet-500"
                      />
                      <button
                        onClick={() => {
                          alert("Manifest editing active! Applying changes will route through Safety Guard Modal.");
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <Save size={14} /> Apply Manifest Changes
                      </button>
                    </div>
                  ) : (
                    <pre className="whitespace-pre overflow-x-auto text-xs text-emerald-400 leading-relaxed font-mono max-h-96">{inspectContent}</pre>
                  )}
                </div>
              )}

              {!inspectLoading && inspectTab === 'describe' && (
                <pre className="whitespace-pre overflow-x-auto text-xs text-emerald-400 leading-relaxed font-mono">{inspectContent}</pre>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Left: Tree Sidebar */}
      <div className="w-full md:w-64 shrink-0 bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl overflow-y-auto shadow-xs">
        {/* Namespace selector */}
        <div className="p-3 border-b border-zinc-200 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-transparent">
          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-500 block mb-1.5">Namespace</label>
          <select
            value={selectedNamespace}
            onChange={e => setSelectedNamespace(e.target.value)}
            className="w-full px-2.5 py-2 rounded-lg bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-xs font-bold focus:outline-none focus:border-violet-500"
          >
            {namespaces.length > 0 ? namespaces.map(ns => (
              <option key={ns} value={ns}>{ns}</option>
            )) : <option value="default">default</option>}
          </select>
        </div>

        {/* Resource groups */}
        <div className="p-2 space-y-1">
          {RESOURCE_GROUPS.map(group => (
            <div key={group.label}>
              <button
                onClick={() => toggleGroup(group.label)}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800/60 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 transition-all text-xs font-bold uppercase tracking-wider"
              >
                <group.icon size={13} className="text-violet-600 dark:text-violet-400" />
                <span className="flex-1 text-left">{group.label}</span>
                {expandedGroups.includes(group.label) ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              </button>
              {expandedGroups.includes(group.label) && (
                <div className="ml-3 mt-1 space-y-0.5 border-l-2 border-zinc-100 dark:border-zinc-800 pl-2">
                  {group.types.map(type => (
                    <button
                      key={type.name}
                      onClick={() => fetchResource(type, selectedNamespace)}
                      className={`w-full text-left text-xs px-2.5 py-1.5 rounded-lg transition-all font-semibold ${selectedResourceType?.name === type.name ? 'bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 font-bold' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800/40'}`}
                    >
                      {type.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Right: Visual Kubernetes Resource Explorer Main Pane */}
      <div className="flex-1 bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl flex flex-col overflow-hidden shadow-xs">
        
        {/* Explorer Top Toolbar */}
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-transparent space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center">
                <Database size={18} className="text-violet-600 dark:text-violet-400" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                  {selectedResourceType?.name || 'Kubernetes Explorer'}
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 dark:bg-violet-500/15 text-violet-700 dark:text-violet-400">
                    {filteredItems.length} {filteredItems.length === 1 ? 'Item' : 'Items'}
                  </span>
                </h3>
                <p className="text-xs text-zinc-500 font-mono">
                  ns: <span className="font-bold text-zinc-800 dark:text-zinc-200">{selectedNamespace}</span>
                  {activeContext && <span> · ctx: <span className="font-bold text-zinc-800 dark:text-zinc-200">{activeContext}</span></span>}
                </p>
              </div>
            </div>

            {/* Controls & View Switcher */}
            <div className="flex items-center gap-2">
              {/* Search Filter */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-xs">
                <Search size={13} className="text-zinc-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Filter resources..."
                  className="bg-transparent text-zinc-900 dark:text-white placeholder-zinc-400 outline-none w-32 sm:w-48 text-xs font-medium"
                />
                {searchQuery && <button onClick={() => setSearchQuery('')}><X size={12} className="text-zinc-400" /></button>}
              </div>

              {/* View Modes */}
              <div className="flex items-center gap-0.5 p-1 rounded-xl bg-zinc-200/60 dark:bg-zinc-800 border border-zinc-300/60 dark:border-zinc-700">
                <button
                  onClick={() => setViewMode('table')}
                  title="Visual Table View"
                  className={`p-1.5 rounded-lg text-xs transition-all ${viewMode === 'table' ? 'bg-white dark:bg-zinc-700 text-violet-600 dark:text-violet-300 shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'}`}
                ><List size={14} /></button>
                <button
                  onClick={() => setViewMode('cards')}
                  title="Visual Card Grid View"
                  className={`p-1.5 rounded-lg text-xs transition-all ${viewMode === 'cards' ? 'bg-white dark:bg-zinc-700 text-violet-600 dark:text-violet-300 shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'}`}
                ><Grid size={14} /></button>
                <button
                  onClick={() => setViewMode('raw')}
                  title="Raw CLI Output"
                  className={`p-1.5 rounded-lg text-xs transition-all ${viewMode === 'raw' ? 'bg-white dark:bg-zinc-700 text-violet-600 dark:text-violet-300 shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900'}`}
                ><Code size={14} /></button>
              </div>

              {/* Refresh Button */}
              <button
                onClick={() => selectedResourceType && fetchResource(selectedResourceType, selectedNamespace)}
                disabled={loading}
                className="p-2 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-700 transition-all shadow-2xs"
                title="Refresh Resources"
              >
                <RefreshCw size={14} className={loading ? 'animate-spin text-violet-600 dark:text-violet-400' : ''} />
              </button>
            </div>
          </div>
        </div>

        {/* Resource Main Content Area */}
        <div className="flex-1 overflow-auto p-4">
          {loading && (
            <div className="flex flex-col items-center justify-center h-64 gap-2 text-zinc-500 text-sm">
              <RefreshCw size={24} className="animate-spin text-violet-600 dark:text-violet-400" />
              <span className="font-bold">Querying Kubernetes Cluster...</span>
            </div>
          )}

          {!loading && !output && (
            <div className="flex flex-col items-center justify-center h-64 text-center text-zinc-500">
              <Layers size={40} className="text-zinc-400 dark:text-zinc-600 mb-3" />
              <p className="text-zinc-800 dark:text-zinc-200 text-sm font-bold">No resources found</p>
              <p className="text-xs text-zinc-500 mt-1">Select a resource type from the sidebar or verify cluster connection</p>
            </div>
          )}

          {!loading && output && filteredItems.length === 0 && viewMode !== 'raw' && (
            <div className="flex flex-col items-center justify-center h-64 text-center text-zinc-500">
              <Search size={36} className="text-zinc-400 mb-2" />
              <p className="text-zinc-700 dark:text-zinc-300 text-sm font-bold">No matching items</p>
              <p className="text-xs text-zinc-500 mt-1">Clear search filter to view all {selectedResourceType?.name}</p>
            </div>
          )}

          {/* VIEW MODE 1: VISUAL INTERACTIVE TABLE */}
          {!loading && viewMode === 'table' && filteredItems.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 shadow-xs">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-100/80 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-300 uppercase tracking-wider font-extrabold text-[10px] border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="py-3 px-4">Resource Name</th>
                    <th className="py-3 px-4">Status / Health</th>
                    {parsedData.headers.includes('READY') && <th className="py-3 px-4">Ready</th>}
                    {parsedData.headers.includes('RESTARTS') && <th className="py-3 px-4">Restarts</th>}
                    <th className="py-3 px-4">Age</th>
                    {(parsedData.headers.includes('IP') || parsedData.headers.includes('CLUSTER-IP')) && <th className="py-3 px-4">IP / Endpoint</th>}
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800/60 bg-white dark:bg-zinc-900/60 font-medium">
                  {filteredItems.map(item => (
                    <tr key={item.name} className="hover:bg-violet-50/50 dark:hover:bg-zinc-800/40 transition-colors group">
                      <td className="py-3 px-4 font-mono font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                        <Box size={14} className="text-violet-600 dark:text-violet-400 shrink-0" />
                        <span className="truncate max-w-xs">{item.name}</span>
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={item.status} />
                      </td>
                      {parsedData.headers.includes('READY') && (
                        <td className="py-3 px-4 font-mono text-zinc-700 dark:text-zinc-300 font-bold">{item.ready || '—'}</td>
                      )}
                      {parsedData.headers.includes('RESTARTS') && (
                        <td className="py-3 px-4 font-mono text-zinc-700 dark:text-zinc-300 font-bold">{item.restarts || '0'}</td>
                      )}
                      <td className="py-3 px-4 text-zinc-500 font-mono text-[11px]">{item.age || '—'}</td>
                      {(parsedData.headers.includes('IP') || parsedData.headers.includes('CLUSTER-IP')) && (
                        <td className="py-3 px-4 font-mono text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">{item.ip || '—'}</td>
                      )}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              navigator.clipboard.writeText(item.name);
                              alert(`Copied "${item.name}" to clipboard!`);
                            }}
                            className="p-1 rounded-md bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 text-[11px] font-bold transition-all"
                            title="Copy Resource Name"
                          ><Copy size={11} /></button>
                          <button
                            onClick={() => handleInspect(item, 'describe')}
                            className="px-2 py-1 rounded-md bg-zinc-100 hover:bg-violet-100 dark:bg-zinc-800 dark:hover:bg-violet-500/20 text-zinc-700 dark:text-zinc-300 hover:text-violet-700 dark:hover:text-violet-300 text-[11px] font-bold transition-all flex items-center gap-1"
                          ><Eye size={11} /> Describe</button>
                          <button
                            onClick={() => handleInspect(item, 'yaml')}
                            className="px-2 py-1 rounded-md bg-zinc-100 hover:bg-violet-100 dark:bg-zinc-800 dark:hover:bg-violet-500/20 text-zinc-700 dark:text-zinc-300 hover:text-violet-700 dark:hover:text-violet-300 text-[11px] font-bold transition-all flex items-center gap-1"
                          ><Code size={11} /> YAML</button>
                          {selectedResourceType?.name === 'Pods' && (
                            <button
                              onClick={() => handleInspect(item, 'logs')}
                              className="px-2 py-1 rounded-md bg-zinc-100 hover:bg-emerald-100 dark:bg-zinc-800 dark:hover:bg-emerald-500/20 text-zinc-700 dark:text-zinc-300 hover:text-emerald-700 dark:hover:text-emerald-300 text-[11px] font-bold transition-all flex items-center gap-1"
                            ><Terminal size={11} /> Logs</button>
                          )}
                          <button
                            onClick={() => {
                              const kind = selectedResourceType?.singular || 'pod';
                              const restartCmd = kind === 'pod'
                                ? `kubectl delete pod ${item.name} -n ${selectedNamespace}`
                                : `kubectl rollout restart ${kind}/${item.name} -n ${selectedNamespace}`;
                              onSendToTerminal?.(restartCmd);
                            }}
                            className="px-2 py-1 rounded-md bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-[11px] font-bold transition-all flex items-center gap-1"
                            title="Restart resource (routed through Safety Guard)"
                          ><RotateCcw size={11} /> Restart</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* VIEW MODE 2: VISUAL CARD GRID */}
          {!loading && viewMode === 'cards' && filteredItems.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredItems.map(item => (
                <div key={item.name} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xs hover:border-violet-300 dark:hover:border-zinc-700 transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-lg bg-violet-50 dark:bg-violet-500/15 flex items-center justify-center">
                          <Box size={16} className="text-violet-600 dark:text-violet-400" />
                        </div>
                        <h4 className="font-extrabold text-zinc-900 dark:text-white text-xs font-mono truncate max-w-[140px]" title={item.name}>{item.name}</h4>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="space-y-1.5 bg-zinc-50 dark:bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-100 dark:border-zinc-800/40 text-[11px] mb-3">
                      {item.ready && (
                        <div className="flex justify-between">
                          <span className="text-zinc-500 font-semibold">Containers Ready:</span>
                          <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{item.ready}</span>
                        </div>
                      )}
                      {item.restarts && (
                        <div className="flex justify-between">
                          <span className="text-zinc-500 font-semibold">Restarts:</span>
                          <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{item.restarts}</span>
                        </div>
                      )}
                      {item.age && (
                        <div className="flex justify-between">
                          <span className="text-zinc-500 font-semibold">Age:</span>
                          <span className="font-mono font-bold text-zinc-800 dark:text-zinc-200">{item.age}</span>
                        </div>
                      )}
                      {item.ip && (
                        <div className="flex justify-between">
                          <span className="text-zinc-500 font-semibold">IP:</span>
                          <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 truncate max-w-[100px]">{item.ip}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800/60">
                    <button
                      onClick={() => handleInspect(item, 'describe')}
                      className="flex-1 py-1.5 rounded-lg bg-zinc-100 hover:bg-violet-100 dark:bg-zinc-800 dark:hover:bg-violet-500/20 text-zinc-700 dark:text-zinc-300 hover:text-violet-700 dark:hover:text-violet-300 text-[11px] font-bold transition-all text-center"
                    >Describe</button>
                    <button
                      onClick={() => handleInspect(item, 'yaml')}
                      className="flex-1 py-1.5 rounded-lg bg-zinc-100 hover:bg-violet-100 dark:bg-zinc-800 dark:hover:bg-violet-500/20 text-zinc-700 dark:text-zinc-300 hover:text-violet-700 dark:hover:text-violet-300 text-[11px] font-bold transition-all text-center"
                    >YAML</button>
                    {selectedResourceType?.name === 'Pods' && (
                      <button
                        onClick={() => handleInspect(item, 'logs')}
                        className="flex-1 py-1.5 rounded-lg bg-zinc-100 hover:bg-emerald-100 dark:bg-zinc-800 dark:hover:bg-emerald-500/20 text-zinc-700 dark:text-zinc-300 hover:text-emerald-700 dark:hover:text-emerald-300 text-[11px] font-bold transition-all text-center"
                      >Logs</button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* VIEW MODE 3: RAW CLI OUTPUT */}
          {!loading && (viewMode === 'raw' || (output && parsedData.items.length === 0)) && (
            <div className="bg-zinc-900 text-emerald-400 p-4 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed border border-zinc-800 shadow-inner">
              <pre className="whitespace-pre">{output}</pre>
            </div>
          )}
        </div>

        {/* Footer command prompt info */}
        {selectedResourceType && (
          <div className="px-4 py-2 border-t border-zinc-200 dark:border-zinc-800/60 bg-zinc-50/50 dark:bg-transparent shrink-0 flex items-center justify-between text-[11px]">
            <code className="text-zinc-500 font-mono">{selectedResourceType.cmd} -n {selectedNamespace} -o wide</code>
            <span className="text-zinc-400 font-semibold">{healthyCount} / {parsedData.items.length} Healthy</span>
          </div>
        )}

      </div>
    </div>
  );
}

// ─── Tab: Terminal ────────────────────────────────────────────────────────────

function TerminalTab({ activeContext, defaultNamespace }: { activeContext: string; defaultNamespace: string }) {
  const [command, setCommand] = useState('kubectl get pods -o wide');
  const [output, setOutput] = useState('');
  const [exitCode, setExitCode] = useState<number | null>(null);
  const [durationMs, setDurationMs] = useState<number | null>(null);
  const [executing, setExecuting] = useState(false);
  const [isDryRun, setIsDryRun] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templateSearch, setTemplateSearch] = useState('');
  const [history, setHistory] = useState<CommandHistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [saveForm, setSaveForm] = useState({ name: '', category: 'custom', description: '' });
  const [previewData, setPreviewData] = useState<{ isDestructive: boolean; warning: string } | null>(null);
  const [showDestructiveWarning, setShowDestructiveWarning] = useState(false);
  const [showSafetyGuardModal, setShowSafetyGuardModal] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const outputRef = useRef<HTMLDivElement>(null);

  const effectiveCommand = isDryRun
    ? command.replace(/(\s--dry-run=\S+)?$/, ' --dry-run=client')
    : command;

  const checkPreview = async (cmd: string) => {
    try {
      const data = await apiFetch<{ isDestructive: boolean; warning: string; allowed: boolean }>('/kube/preview', { method: 'POST', body: JSON.stringify({ command: cmd }) });
      setPreviewData(data);
      return data;
    } catch { return null; }
  };

  const executeCommand = async (force = false) => {
    const cmd = effectiveCommand.trim();
    if (!cmd) return;

    // Check if destructive / write first
    const preview = await checkPreview(cmd);
    if (preview?.isDestructive && !force) {
      setShowSafetyGuardModal(true);
      return;
    }

    setExecuting(true);
    setOutput('');
    setExitCode(null);
    setShowDestructiveWarning(false);

    try {
      const result = await apiFetch<ExecResult>('/kube/exec', {
        method: 'POST',
        body: JSON.stringify({ command: cmd, timeoutSeconds: 60, confirmed: force })
      });
      const out = result.output || result.stdout || result.stderr || '';
      setOutput(out);
      setExitCode(result.exitCode);
      setDurationMs(result.durationMs);

      const entry: CommandHistoryEntry = {
        command: cmd,
        output: out.slice(0, 500),
        exitCode: result.exitCode,
        durationMs: result.durationMs,
        timestamp: new Date().toISOString(),
      };
      setHistory(prev => [entry, ...prev.slice(0, 19)]);
      setHistoryIndex(-1);
    } catch (e) {
      setOutput('Error: ' + String(e));
      setExitCode(-1);
    } finally {
      setExecuting(false);
      setTimeout(() => outputRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      executeCommand();
    } else if (e.key === 'ArrowUp' && history.length > 0) {
      e.preventDefault();
      const idx = Math.min(historyIndex + 1, history.length - 1);
      setHistoryIndex(idx);
      setCommand(history[idx].command);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      const idx = historyIndex - 1;
      if (idx < 0) { setHistoryIndex(-1); setCommand(''); }
      else { setHistoryIndex(idx); setCommand(history[idx].command); }
    }
  };

  const handleSaveToRunbook = async () => {
    if (!saveForm.name) return;
    await apiFetch('/kube/commands', { method: 'POST', body: JSON.stringify({ ...saveForm, command: effectiveCommand, lastOutput: output.slice(0, 500) }) });
    setShowSaveDialog(false);
    setSaveForm({ name: '', category: 'custom', description: '' });
  };

  const filteredTemplates = CMD_TEMPLATES.filter(t => !templateSearch || t.label.toLowerCase().includes(templateSearch.toLowerCase()) || t.category.toLowerCase().includes(templateSearch.toLowerCase()));

  const getOutputLineClass = (line: string) => {
    const l = line.toLowerCase();
    if (l.startsWith('error') || l.includes('failed') || l.includes('error:')) return 'text-rose-400';
    if (l.startsWith('warning') || l.includes('warning:')) return 'text-amber-400';
    if (l.includes('running') || l.includes('succeeded') || l.includes('bound')) return 'text-emerald-400';
    if (l.startsWith('name') || l.startsWith('namespace') || l.match(/^[A-Z]+\s/)) return 'text-sky-400';
    return 'text-zinc-300';
  };

  return (
    <div className="space-y-4">
      {/* Safety Guard Modal */}
      <KubeSafetyGuardModal
        isOpen={showSafetyGuardModal}
        command={effectiveCommand}
        profileAlias={activeContext || 'Active Context'}
        namespace={defaultNamespace}
        onClose={() => setShowSafetyGuardModal(false)}
        onConfirmExecute={() => executeCommand(true)}
      />

      {/* Save to Runbook Modal */}
      {showSaveDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-700 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <h3 className="font-bold text-zinc-900 dark:text-white flex items-center gap-2"><BookOpen size={15} className="text-violet-600 dark:text-violet-400" />Save to Runbook</h3>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Name <span className="text-rose-500">*</span></label>
              <input type="text" value={saveForm.name} onChange={e => setSaveForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Check API pods" className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm focus:outline-none focus:border-violet-500" />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Category</label>
              <select value={saveForm.category} onChange={e => setSaveForm(p => ({ ...p, category: e.target.value }))} className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm focus:outline-none focus:border-violet-500">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1.5">Description</label>
              <input type="text" value={saveForm.description} onChange={e => setSaveForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional description" className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white text-sm focus:outline-none focus:border-violet-500" />
            </div>
            <div className="flex gap-3 pt-1">
              <button onClick={handleSaveToRunbook} className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold transition-all flex items-center gap-2"><Check size={12} />Save</button>
              <button onClick={() => setShowSaveDialog(false)} className="px-4 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Command Builder Panel */}
      <div className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
        {/* Topbar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-800/60 bg-zinc-50/60 dark:bg-black/20">
          <div className="flex items-center gap-3">
            <Terminal size={15} className="text-violet-600 dark:text-violet-400" />
            <span className="text-sm font-extrabold text-zinc-900 dark:text-white">Command Builder</span>
            {activeContext && <span className="text-[10px] font-mono text-zinc-600 dark:text-zinc-400 bg-zinc-200 dark:bg-zinc-800 px-2 py-0.5 rounded font-semibold">ctx: {activeContext}</span>}
          </div>
          <div className="flex items-center gap-2">
            {/* Dry run toggle */}
            <button
              onClick={() => setIsDryRun(!isDryRun)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all border ${isDryRun ? 'bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-500/15 dark:border-amber-500/30 dark:text-amber-400' : 'border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
            ><Shield size={12} />{isDryRun ? 'Dry Run ON' : 'Dry Run'}</button>
            {/* Templates Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowTemplates(!showTemplates)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all"
              ><Zap size={12} />Templates <ChevronDown size={11} /></button>
              {showTemplates && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white dark:bg-[#111113] border border-zinc-200 dark:border-zinc-700 rounded-xl shadow-2xl z-30 overflow-hidden">
                  <div className="p-2 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-transparent">
                    <div className="flex items-center gap-2 px-2 py-1.5 bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-lg">
                      <Search size={12} className="text-zinc-400" />
                      <input autoFocus type="text" value={templateSearch} onChange={e => setTemplateSearch(e.target.value)} placeholder="Search templates…" className="flex-1 bg-transparent text-zinc-900 dark:text-white text-xs outline-none placeholder-zinc-400" />
                    </div>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {filteredTemplates.map(t => (
                      <button key={t.label} onClick={() => { setCommand(t.command); setShowTemplates(false); textareaRef.current?.focus(); }}
                        className="w-full text-left px-3 py-2.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all border-b border-zinc-100 dark:border-zinc-800/40 last:border-0">
                        <div className="flex items-center justify-between mb-0.5">
                          <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{t.label}</span>
                          <CatBadge category={t.category} />
                        </div>
                        <code className="text-[10px] text-zinc-500 font-mono truncate block">{t.command}</code>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Command textarea */}
        <div className="p-4">
          <textarea
            ref={textareaRef}
            value={command}
            onChange={e => setCommand(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={3}
            placeholder="kubectl get pods -n default -o wide"
            spellCheck={false}
            className="w-full bg-zinc-900 text-emerald-400 border border-zinc-800 rounded-xl px-4 py-3 text-sm font-mono placeholder-zinc-600 focus:outline-none focus:border-violet-500 transition-colors resize-y leading-relaxed shadow-inner"
          />
          <p className="text-[11px] text-zinc-500 mt-1.5 font-medium ml-1">Ctrl+Enter to execute · ↑↓ to navigate history</p>
        </div>

        {/* Destructive warning */}
        {showDestructiveWarning && (
          <div className="mx-4 mb-3 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 flex items-start gap-3">
            <AlertTriangle size={18} className="text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-extrabold text-rose-800 dark:text-rose-300">Destructive Operation Detected</p>
              <p className="text-xs text-rose-700 dark:text-rose-400/90 mt-0.5 font-medium">{previewData?.warning || 'This command may modify or delete cluster resources. Proceed with caution.'}</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => executeCommand(true)} className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all shadow-xs">Execute Anyway</button>
              <button onClick={() => setShowDestructiveWarning(false)} className="px-3.5 py-1.5 rounded-lg border border-rose-300 dark:border-rose-500/30 text-rose-700 dark:text-rose-400 text-xs font-bold hover:bg-rose-100 dark:hover:bg-rose-500/10 transition-all">Cancel</button>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-2 px-4 pb-4 flex-wrap">
          <button
            onClick={() => executeCommand()}
            disabled={executing || !command.trim()}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-bold transition-all shadow-md"
          >
            {executing ? <RefreshCw size={14} className="animate-spin" /> : <Play size={14} />}
            {executing ? 'Running…' : 'Execute'}
          </button>
          <button onClick={() => navigator.clipboard.writeText(effectiveCommand)} className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">
            <Copy size={14} /> Copy
          </button>
          <button onClick={() => setShowSaveDialog(true)} className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all">
            <Save size={14} /> Save to Runbook
          </button>
          {output && <button onClick={() => { setOutput(''); setExitCode(null); setDurationMs(null); }} className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all ml-auto">
            <RotateCcw size={14} /> Clear
          </button>}
        </div>
      </div>

      {/* Output Panel */}
      {(output || executing) && (
        <div ref={outputRef} className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden shadow-md">
          <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800 bg-black/40">
            <div className="flex items-center gap-2">
              <div className={`h-2.5 w-2.5 rounded-full ${exitCode === 0 ? 'bg-emerald-500' : exitCode === null ? 'bg-amber-500 animate-pulse' : 'bg-rose-500'}`} />
              <span className="text-xs font-extrabold text-zinc-200">Terminal Output</span>
              {exitCode !== null && <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${exitCode === 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-rose-500/20 text-rose-400'}`}>Exit: {exitCode}</span>}
              {durationMs !== null && <span className="text-[10px] text-zinc-400 font-mono">{durationMs}ms</span>}
            </div>
            <button onClick={() => navigator.clipboard.writeText(output)} className="text-[11px] text-zinc-400 hover:text-white font-bold flex items-center gap-1"><Copy size={11} />Copy Output</button>
          </div>
          <div className="p-4 max-h-96 overflow-y-auto font-mono text-xs leading-6 text-emerald-400">
            {executing && !output && (
              <div className="flex items-center gap-2 text-zinc-400"><RefreshCw size={13} className="animate-spin text-violet-400" />Executing command…</div>
            )}
            {output.split('\n').map((line, i) => (
              <div key={i} className={getOutputLineClass(line)}>{line || ' '}</div>
            ))}
          </div>
        </div>
      )}

      {/* Command History */}
      {history.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3 flex items-center gap-2"><Clock size={13} />Recent Executions</h3>
          <div className="space-y-2">
            {history.map((entry, i) => (
              <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-zinc-900/60 border border-zinc-200 dark:border-zinc-800/60 shadow-xs hover:border-violet-300 dark:hover:border-zinc-700 transition-all group">
                <span className={`h-2 w-2 rounded-full shrink-0 ${entry.exitCode === 0 ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                <code className="flex-1 text-xs font-mono text-zinc-800 dark:text-zinc-200 font-medium truncate">{entry.command}</code>
                <span className="text-[10px] text-zinc-500 font-mono shrink-0">{new Date(entry.timestamp).toLocaleTimeString()}</span>
                <button onClick={() => setCommand(entry.command)} className="opacity-0 group-hover:opacity-100 transition-opacity text-[11px] text-violet-600 dark:text-violet-400 font-bold hover:underline flex items-center gap-1 shrink-0"><RotateCcw size={11} />Reuse</button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Tab: Runbook ────────────────────────────────────────────────────────────

function RunbookTab({ onSendToTerminal }: { onSendToTerminal: (cmd: string) => void }) {
  const [commands, setCommands] = useState<KubeSavedCommand[]>([]);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const fetchCommands = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<KubeSavedCommand[]>('/kube/commands');
      setCommands(data);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCommands(); }, [fetchCommands]);

  const handleDelete = async (id: string) => {
    await apiFetch(`/kube/commands/${id}`, { method: 'DELETE' });
    setCommands(prev => prev.filter(c => c.id !== id));
  };

  const handleToggleFav = async (cmd: KubeSavedCommand) => {
    const updated = { ...cmd, isFavorite: !cmd.isFavorite };
    await apiFetch('/kube/commands', { method: 'POST', body: JSON.stringify(updated) });
    setCommands(prev => prev.map(c => c.id === cmd.id ? updated : c));
  };

  const categories = ['all', ...new Set(commands.map(c => c.category).filter(Boolean))];
  const filtered = commands.filter(c => {
    const matchCat = activeCategory === 'all' || c.category === activeCategory;
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.command.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const favorites = filtered.filter(c => c.isFavorite);
  const rest = filtered.filter(c => !c.isFavorite);

  const renderCommandCard = (cmd: KubeSavedCommand) => (
    <div key={cmd.id} className="bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-5 shadow-xs hover:border-violet-300 dark:hover:border-zinc-700 transition-all group flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-zinc-900 dark:text-white text-sm">{cmd.name}</span>
            <CatBadge category={cmd.category || 'custom'} />
            {cmd.isFavorite && <Star size={13} className="text-amber-500 fill-amber-400" />}
          </div>
          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button onClick={() => handleToggleFav(cmd)} className="p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-400 hover:text-amber-500 transition-all"><Star size={13} /></button>
            <button onClick={() => { onSendToTerminal(cmd.command); }} className="p-1.5 rounded-lg hover:bg-violet-50 dark:hover:bg-violet-500/15 text-zinc-400 hover:text-violet-600 transition-all"><ExternalLink size={13} /></button>
            <button onClick={() => handleDelete(cmd.id)} className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/15 text-zinc-400 hover:text-rose-600 transition-all"><Trash2 size={13} /></button>
          </div>
        </div>
        {cmd.description && <p className="text-xs text-zinc-500 mb-3 font-medium">{cmd.description}</p>}
        <code className="block text-xs font-mono text-emerald-600 dark:text-emerald-400 bg-zinc-900 text-emerald-400 px-3 py-2.5 rounded-xl overflow-x-auto border border-zinc-800 font-semibold">{cmd.command}</code>
      </div>
      <div>
        {cmd.lastRun && (
          <div className="flex items-center justify-between mt-3 text-[11px] font-medium">
            <span className="text-zinc-500">Last run: {new Date(cmd.lastRun).toLocaleString()}</span>
            {cmd.lastExitCode !== undefined && (
              <span className={`font-bold ${cmd.lastExitCode === 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>exit {cmd.lastExitCode}</span>
            )}
          </div>
        )}
        <button
          onClick={() => onSendToTerminal(cmd.command)}
          className="mt-3.5 w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-violet-50 dark:bg-violet-500/20 hover:bg-violet-600 text-violet-700 dark:text-violet-300 hover:text-white text-xs font-extrabold border border-violet-200 dark:border-violet-500/30 transition-all shadow-2xs"
        ><Play size={13} />Send to Terminal</button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 shadow-xs min-w-48">
          <Search size={15} className="text-zinc-400 shrink-0" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search saved commands…" className="flex-1 bg-transparent text-sm text-zinc-900 dark:text-white placeholder-zinc-400 outline-none font-medium" />
          {search && <button onClick={() => setSearch('')}><X size={13} className="text-zinc-400" /></button>}
        </div>
        <button onClick={fetchCommands} className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/80 text-zinc-700 dark:text-zinc-300 text-xs font-bold hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all shadow-xs">
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Category filter tabs */}
      <div className="flex gap-2 flex-wrap">
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all capitalize border shadow-2xs ${activeCategory === cat ? 'bg-violet-600 text-white border-violet-600' : 'bg-white dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800'}`}
          >{cat}</button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-zinc-500 text-sm py-12 justify-center font-medium">
          <RefreshCw size={15} className="animate-spin text-violet-600 dark:text-violet-400" />Loading runbook commands…
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="flex flex-col items-center py-16 border border-dashed border-zinc-300 dark:border-zinc-700 rounded-2xl text-center bg-white/50 dark:bg-transparent">
          <BookOpen size={36} className="text-zinc-400 dark:text-zinc-600 mb-3" />
          <p className="text-zinc-700 dark:text-zinc-300 font-bold">No saved commands yet</p>
          <p className="text-xs text-zinc-500 mt-1">Use "Save to Runbook" from the Terminal tab to add commands here</p>
        </div>
      )}

      {favorites.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-widest text-amber-600 dark:text-amber-400 mb-3 flex items-center gap-2"><Star size={13} className="fill-amber-400 text-amber-500" />Favorites</h3>
          <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">{favorites.map(renderCommandCard)}</div>
        </div>
      )}

      {rest.length > 0 && (
        <div>
          {favorites.length > 0 && <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-500 mb-3">All Commands</h3>}
          <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">{rest.map(renderCommandCard)}</div>
        </div>
      )}
    </div>
  );
}

// ─── Main KubeMate Module ─────────────────────────────────────────────────────

export function KubeMateModule() {
  const [activeTab, setActiveTab] = useState<KubeMateTab>('overview');
  const [profiles, setProfiles] = useState<KubeProfile[]>([]);
  const [kubeContexts, setKubeContexts] = useState<string[]>([]);
  const [activeContext, setActiveContext] = useState<string>('');
  const [namespaces, setNamespaces] = useState<string[]>([]);
  const [terminalCommand, setTerminalCommand] = useState<string>('kubectl get pods -o wide');
  const [refreshing, setRefreshing] = useState(false);

  const activeProfile = profiles.find(p => p.loginStatus === 'connected');

  const fetchAll = useCallback(async () => {
    setRefreshing(true);
    try {
      const [profs, ctxData, nsData] = await Promise.allSettled([
        apiFetch<KubeProfile[]>('/kube/profiles'),
        apiFetch<{ contexts: string[]; current: string }>('/kube/contexts'),
        apiFetch<{ namespaces: string[] }>('/kube/namespaces'),
      ]);

      if (profs.status === 'fulfilled') setProfiles(profs.value);
      if (ctxData.status === 'fulfilled') {
        setKubeContexts(ctxData.value.contexts || []);
        setActiveContext(ctxData.value.current || '');
      }
      if (nsData.status === 'fulfilled') setNamespaces(nsData.value.namespaces || []);
    } catch (e) { console.error('KubeMate fetch error', e); }
    finally { setRefreshing(false); }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSendToTerminal = (cmd: string) => {
    setTerminalCommand(cmd);
    setActiveTab('terminal');
  };

  const TABS: { id: KubeMateTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'contexts', label: 'Contexts', icon: GitBranch },
    { id: 'explorer', label: 'Explorer', icon: Layers },
    { id: 'terminal', label: 'Terminal', icon: Terminal },
    { id: 'runbook', label: 'Runbook', icon: BookOpen },
  ];

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Page Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 flex items-center justify-center shadow-md shadow-violet-500/20">
              <Server size={20} className="text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-extrabold text-zinc-900 dark:text-white">KubeMate</h1>
                <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400 border border-violet-200 dark:border-violet-500/20 uppercase tracking-wider">Kubernetes</span>
              </div>
            </div>
          </div>
          <p className="text-xs text-zinc-500 ml-13 font-medium">Cluster management — connect, explore, and operate your Kubernetes infrastructure</p>
        </div>
        <div className="flex items-center gap-2">
          {activeContext && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 text-xs shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-zinc-500 font-bold">ctx:</span>
              <span className="font-mono text-zinc-900 dark:text-zinc-200 font-bold max-w-48 truncate">{activeContext}</span>
            </div>
          )}
          {activeProfile?.namespace && (
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 text-xs shadow-2xs">
              <Layers size={13} className="text-zinc-400" />
              <span className="font-mono text-zinc-900 dark:text-zinc-200 font-bold">{activeProfile.namespace}</span>
            </div>
          )}
          <button
            onClick={fetchAll}
            disabled={refreshing}
            className="p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900/80 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-all shadow-2xs"
            title="Refresh"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin text-violet-600 dark:text-violet-400' : ''} />
          </button>
        </div>
      </div>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800/80 w-fit shadow-2xs">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${activeTab === tab.id ? 'bg-violet-600 text-white shadow-md shadow-violet-500/20' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/60'}`}
          >
            <tab.icon size={14} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'overview' && (
          <OverviewTab
            profiles={profiles}
            activeContext={activeContext}
            namespaces={namespaces}
            onSwitchTab={setActiveTab}
          />
        )}
        {activeTab === 'contexts' && (
          <ContextsTab
            profiles={profiles}
            kubeContexts={kubeContexts}
            activeContext={activeContext}
            onRefresh={fetchAll}
          />
        )}
        {activeTab === 'explorer' && (
          <ExplorerTab namespaces={namespaces} activeContext={activeContext} onSendToTerminal={handleSendToTerminal} />
        )}
        {activeTab === 'terminal' && (
          <TerminalTab
            activeContext={activeContext}
            defaultNamespace={activeProfile?.namespace || 'default'}
            key={terminalCommand}
          />
        )}
        {activeTab === 'runbook' && (
          <RunbookTab onSendToTerminal={handleSendToTerminal} />
        )}
      </div>
    </div>
  );
}
