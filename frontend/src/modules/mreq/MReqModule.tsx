import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { 
  Zap, Play, Plus, Trash2, Edit3, Copy, FileSpreadsheet, Clock, Settings,
  CheckCircle2, AlertCircle, RefreshCw, Layers, Cpu, Code2, Download, Upload,
  ChevronRight, ChevronDown, Table, FileText, Check, X, SlidersHorizontal, Activity, ArrowRight,
  ShieldCheck, Key, Bookmark, FileJson, List, Columns
} from 'lucide-react';

export interface MReqItem {
  id: string;
  name: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  url: string;
  headers?: Record<string, string>;
  body?: string;
  expectedStatus?: number;
  maxLatencyMs?: number;
  extractVarName?: string;
  extractRegex?: string;
  oauthProfileId?: string;
  ignoreSslErrors?: boolean;
}

export interface MReqSet {
  id?: string;
  name: string;
  description?: string;
  intervalSeconds?: number;
  concurrency?: number;
  parallel?: boolean;
  csvText?: string;
  csvHeaders?: string[];
  requests: MReqItem[];
  environmentVars?: Record<string, string>;
  oauthProfileId?: string;
  enabled?: boolean;
}

export interface OAuthProfile {
  id?: string;
  name: string;
  grantType: 'client_credentials' | 'password' | 'bearer' | 'apikey';
  tokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
  username?: string;
  password?: string;
  scope?: string;
  tokenHeaderName?: string;
  tokenPrefix?: string;
  currentToken?: string;
}

export interface CsvTemplate {
  id?: string;
  name: string;
  description?: string;
  csvText: string;
  headers?: string[];
  rowCount?: number;
}

export interface IterationLog {
  iterationIndex: number;
  requestId: string;
  requestName: string;
  method: string;
  url: string;
  statusCode: number;
  latencyMs: number;
  passed: boolean;
  failureReason?: string;
  responseBody?: string;
  isSslError?: boolean;
  sslFailureDetails?: string;
}

export interface MReqRunResult {
  runId: string;
  setId: string;
  setName: string;
  timestamp: string;
  durationMs: number;
  totalRequests: number;
  passedCount: number;
  failedCount: number;
  avgLatencyMs: number;
  logs: IterationLog[];
}

export function MReqModule() {
  const { showToast } = useToast();
  const [sets, setSets] = useState<MReqSet[]>([]);
  const [activeSetId, setActiveSetId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'builder' | 'csv' | 'oauth' | 'history' | 'env'>('builder');
  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [lastRunResult, setLastRunResult] = useState<MReqRunResult | null>(null);
  const [history, setHistory] = useState<MReqRunResult[]>([]);

  // OAuth Profiles & CSV Templates State
  const [oauthProfiles, setOauthProfiles] = useState<OAuthProfile[]>([]);
  const [csvTemplates, setCsvTemplates] = useState<CsvTemplate[]>([]);

  // Import / Export Modal
  const [showImportExportModal, setShowImportExportModal] = useState(false);

  const activeSet = useMemo(() => sets.find(s => s.id === activeSetId) || null, [sets, activeSetId]);

  // CSV Parsed Preview State
  const [parsedCsvRows, setParsedCsvRows] = useState<Record<string, string>[]>([]);
  const [parsedCsvHeaders, setParsedCsvHeaders] = useState<string[]>([]);

  useEffect(() => {
    fetchSets();
    fetchOAuthProfiles();
    fetchCsvTemplates();
    fetchHistory();
  }, []);

  useEffect(() => {
    if (activeSet?.csvText) {
      handleParseCsv(activeSet.csvText);
    } else {
      setParsedCsvRows([]);
      setParsedCsvHeaders([]);
    }
  }, [activeSet?.csvText]);

  const fetchSets = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<MReqSet[]>('/mreq/sets');
      setSets(data);
      if (data.length > 0 && !activeSetId) {
        setActiveSetId(data[0].id!);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchOAuthProfiles = async () => {
    try {
      const data = await apiFetch<OAuthProfile[]>('/mreq/oauth');
      setOauthProfiles(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchCsvTemplates = async () => {
    try {
      const data = await apiFetch<CsvTemplate[]>('/mreq/csv-templates');
      setCsvTemplates(data);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHistory = async () => {
    try {
      const data = await apiFetch<MReqRunResult[]>('/mreq/history');
      setHistory(data);
    } catch (e) {
      console.error(e);
    }
  };

  const handleParseCsv = async (csvText: string) => {
    try {
      const res = await apiFetch<any>('/mreq/parse-csv', {
        method: 'POST',
        body: JSON.stringify({ csvText })
      });
      setParsedCsvHeaders(res.headers || []);
      setParsedCsvRows(res.rows || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateNewSet = async () => {
    const newSet: MReqSet = {
      name: `Request Suite #${sets.length + 1}`,
      description: 'Automated parallel HTTP request batch',
      concurrency: 5,
      intervalSeconds: 0,
      parallel: true,
      requests: [
        {
          id: String(Date.now()),
          name: 'Sample Health Check',
          method: 'GET',
          url: 'http://localhost:8080/api/todo/stats',
          expectedStatus: 200,
          maxLatencyMs: 1000
        }
      ]
    };

    try {
      const created = await apiFetch<MReqSet>('/mreq/sets', {
        method: 'POST',
        body: JSON.stringify(newSet)
      });
      showToast('New Request Set created');
      await fetchSets();
      setActiveSetId(created.id!);
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveSet = async (updatedSet: MReqSet) => {
    try {
      await apiFetch<MReqSet>('/mreq/sets', {
        method: 'POST',
        body: JSON.stringify(updatedSet)
      });
      showToast('Request Set saved');
      fetchSets();
    } catch (e) {
      console.error(e);
      showToast('Failed to save set', 'error');
    }
  };

  const handleDeleteSet = async (id: string) => {
    if (!confirm('Delete this request set?')) return;
    try {
      await apiFetch(`/mreq/sets/${id}`, { method: 'DELETE' });
      showToast('Request Set deleted');
      const updated = sets.filter(s => s.id !== id);
      setSets(updated);
      if (activeSetId === id && updated.length > 0) {
        setActiveSetId(updated[0].id!);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleExecuteBatch = async () => {
    if (!activeSetId) return;
    setExecuting(true);
    setLastRunResult(null);

    try {
      const result = await apiFetch<MReqRunResult>(`/mreq/sets/${activeSetId}/execute`, {
        method: 'POST'
      });
      setLastRunResult(result);
      setActiveTab('history');
      showToast(`Batch execution completed! (${result.passedCount}/${result.totalRequests} passed) 🎉`);
      fetchHistory();
    } catch (e: any) {
      console.error(e);
      showToast('Batch execution failed: ' + e.message, 'error');
    } finally {
      setExecuting(false);
    }
  };

  // OAuth Profiles Manager
  const handleSaveOAuthProfile = async (profile: OAuthProfile) => {
    try {
      await apiFetch('/mreq/oauth', {
        method: 'POST',
        body: JSON.stringify(profile)
      });
      showToast('OAuth Profile saved');
      fetchOAuthProfiles();
    } catch (e) {
      console.error(e);
    }
  };

  const handleRefreshToken = async (profileId: string) => {
    try {
      const res = await apiFetch<OAuthProfile>(`/mreq/oauth/${profileId}/token`, { method: 'POST' });
      showToast('OAuth Token fetched successfully! 🔑');
      fetchOAuthProfiles();
    } catch (e) {
      console.error(e);
      showToast('Failed to fetch OAuth token', 'error');
    }
  };

  // CSV Templates Vault
  const handleSaveCsvTemplate = async (name: string, csvText: string) => {
    if (!name || !csvText) return;
    try {
      await apiFetch('/mreq/csv-templates', {
        method: 'POST',
        body: JSON.stringify({
          name,
          csvText,
          headers: parsedCsvHeaders,
          rowCount: parsedCsvRows.length
        })
      });
      showToast('CSV Record Template saved to vault');
      fetchCsvTemplates();
    } catch (e) {
      console.error(e);
    }
  };

  // Export Workspace Collection JSON
  const handleExportWorkspace = async () => {
    try {
      const data = await apiFetch<any>('/mreq/export');
      const jsonStr = JSON.stringify(data, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mreq_collection_${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('mReq Collection exported');
    } catch (e) {
      console.error(e);
    }
  };

  // Import Workspace Collection JSON
  const handleImportWorkspace = async (jsonContent: string) => {
    try {
      const parsed = JSON.parse(jsonContent);
      const res = await apiFetch<any>('/mreq/import', {
        method: 'POST',
        body: JSON.stringify(parsed)
      });
      showToast(`Imported ${res.setsImported} sets, ${res.oauthImported} OAuth profiles, ${res.csvImported} CSV templates`);
      fetchSets();
      fetchOAuthProfiles();
      fetchCsvTemplates();
      setShowImportExportModal(false);
    } catch (e) {
      console.error(e);
      showToast('Invalid JSON file format', 'error');
    }
  };

  const handleAddRequestItem = () => {
    if (!activeSet) return;
    const newItem: MReqItem = {
      id: String(Date.now()),
      name: `Request #${activeSet.requests.length + 1}`,
      method: 'GET',
      url: 'http://localhost:8080/api/endpoint',
      headers: { 'Content-Type': 'application/json' },
      expectedStatus: 200,
      maxLatencyMs: 2000
    };
    handleSaveSet({
      ...activeSet,
      requests: [...activeSet.requests, newItem]
    });
  };

  const handleUpdateRequestItem = (index: number, updatedItem: MReqItem) => {
    if (!activeSet) return;
    const updatedReqs = [...activeSet.requests];
    updatedReqs[index] = updatedItem;
    handleSaveSet({
      ...activeSet,
      requests: updatedReqs
    });
  };

  const handleDeleteRequestItem = (index: number) => {
    if (!activeSet) return;
    const updatedReqs = activeSet.requests.filter((_, i) => i !== index);
    handleSaveSet({
      ...activeSet,
      requests: updatedReqs
    });
  };

  return (
    <div className="w-full space-y-6 pb-12 font-sans">
      
      {/* Top Banner Header */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-gradient-to-br from-violet-500 to-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-md">
            <Zap size={22} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              mReq Automation & Load Suite
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Parallel HTTP request set execution, OAuth 2.0 profiles, CSV data-driven testing & collection import/export
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowImportExportModal(true)}
            className="px-3 py-2 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 text-xs font-bold rounded-xl flex items-center gap-1.5 border border-zinc-200 dark:border-zinc-700 shadow-2xs"
          >
            <FileJson size={14} /> Import / Export Collection
          </button>

          {activeSet && (
            <button
              onClick={handleExecuteBatch}
              disabled={executing}
              className="px-6 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all transform active:scale-95"
            >
              <Play size={15} className="fill-current" />
              {executing ? 'Executing Batch...' : 'Execute Suite Now'}
            </button>
          )}
        </div>
      </div>

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">
        
        {/* LEFT SIDEBAR: Request Sets Manager */}
        <div className="md:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 flex flex-col justify-between shadow-2xs space-y-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Request Suites</span>
              <button
                onClick={handleCreateNewSet}
                className="p-1 text-violet-600 dark:text-violet-400 hover:bg-violet-500/10 rounded-lg flex items-center gap-1 text-xs font-bold"
              >
                <Plus size={14} /> New Set
              </button>
            </div>

            <div className="space-y-1.5 overflow-y-auto max-h-[500px]">
              {loading ? (
                <div className="text-center py-8 text-xs text-zinc-400 font-mono">Loading sets...</div>
              ) : sets.length === 0 ? (
                <div className="text-center py-8 text-xs text-zinc-400 font-semibold">No request sets created.</div>
              ) : (
                sets.map(s => {
                  const isSelected = activeSetId === s.id;
                  return (
                    <div
                      key={s.id}
                      onClick={() => setActiveSetId(s.id!)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between group ${
                        isSelected
                          ? 'bg-violet-50 dark:bg-violet-950/40 border-violet-500 text-violet-700 dark:text-violet-400 font-bold shadow-xs'
                          : 'bg-zinc-50 dark:bg-zinc-950/60 border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-zinc-300'
                      }`}
                    >
                      <div className="min-w-0 flex-1 pr-2">
                        <h4 className="text-xs truncate font-semibold">{s.name}</h4>
                        <div className="flex items-center gap-2 text-[10px] text-zinc-400 font-mono mt-0.5">
                          <span>{s.requests?.length || 0} reqs</span>
                          <span>•</span>
                          <span>{s.concurrency || 5} workers</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteSet(s.id!); }}
                        className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-rose-500 rounded"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">OAuth Profiles</span>
            <div className="text-xs font-mono text-zinc-700 dark:text-zinc-300">
              🔑 Saved Profiles: <span className="font-bold text-violet-500">{oauthProfiles.length} active</span>
            </div>
          </div>
        </div>

        {/* RIGHT WORKSPACE */}
        <div className="md:col-span-9 space-y-4">
          
          {activeSet ? (
            <div className="space-y-4">
              
              {/* Request Set Config Header */}
              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-4">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-3">
                  <input
                    type="text"
                    value={activeSet.name}
                    onChange={e => handleSaveSet({ ...activeSet, name: e.target.value })}
                    className="text-base font-bold text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-violet-500 focus:outline-none"
                    placeholder="Set Name..."
                  />

                  {/* Sub-Tab Switcher */}
                  <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800">
                    {[
                      { id: 'builder', label: 'HTTP Requests', icon: Layers },
                      { id: 'oauth', label: 'OAuth Profiles', icon: ShieldCheck },
                      { id: 'csv', label: 'CSV Data Source', icon: FileSpreadsheet },
                      { id: 'history', label: 'Execution Metrics', icon: Activity },
                      { id: 'env', label: 'Env Variables', icon: Code2 },
                    ].map(tab => {
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setActiveTab(tab.id as any)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                            activeTab === tab.id
                              ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-xs font-bold'
                              : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                          }`}
                        >
                          <Icon size={14} /> <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Configuration Controls Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs font-mono">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-400">OAuth Profile</label>
                    <select
                      value={activeSet.oauthProfileId || ''}
                      onChange={e => handleSaveSet({ ...activeSet, oauthProfileId: e.target.value })}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
                    >
                      <option value="">No Auth Profile Attached</option>
                      {oauthProfiles.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.grantType})</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Worker Concurrency</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min="1"
                        max="50"
                        value={activeSet.concurrency || 5}
                        onChange={e => handleSaveSet({ ...activeSet, concurrency: parseInt(e.target.value, 10) })}
                        className="flex-1 accent-violet-600"
                      />
                      <span className="font-bold text-violet-600 dark:text-violet-400 w-8">{activeSet.concurrency || 5}</span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Execution Interval</label>
                    <select
                      value={activeSet.intervalSeconds || 0}
                      onChange={e => handleSaveSet({ ...activeSet, intervalSeconds: parseInt(e.target.value, 10) })}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none"
                    >
                      <option value={0}>One-shot Manual Execution</option>
                      <option value={10}>Every 10 Seconds</option>
                      <option value={60}>Every 1 Minute</option>
                      <option value={300}>Every 5 Minutes</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase text-zinc-400">Execution Mode</label>
                    <button
                      onClick={() => handleSaveSet({ ...activeSet, parallel: !activeSet.parallel })}
                      className={`w-full py-1.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        activeSet.parallel 
                          ? 'bg-violet-500/10 border-violet-500 text-violet-600 dark:text-violet-400' 
                          : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-600'
                      }`}
                    >
                      <Cpu size={14} /> {activeSet.parallel ? 'Parallel Threads' : 'Sequential'}
                    </button>
                  </div>
                </div>

              </div>

              {/* TAB 1: HTTP REQUESTS BUILDER (Dual-Mode Headers Editor) */}
              {activeTab === 'builder' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                      Requests in Set ({activeSet.requests.length})
                    </span>
                    <button
                      onClick={handleAddRequestItem}
                      className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs"
                    >
                      <Plus size={14} /> Add Request
                    </button>
                  </div>

                  {activeSet.requests.map((req, reqIdx) => (
                    <RequestItemCard
                      key={req.id || reqIdx}
                      req={req}
                      reqIdx={reqIdx}
                      oauthProfiles={oauthProfiles}
                      suiteOAuthProfileId={activeSet.oauthProfileId}
                      onUpdate={item => handleUpdateRequestItem(reqIdx, item)}
                      onDelete={() => handleDeleteRequestItem(reqIdx)}
                    />
                  ))}
                </div>
              )}

              {/* TAB 2: STANDALONE OAUTH PROFILES MANAGER */}
              {activeTab === 'oauth' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                      <ShieldCheck className="text-emerald-500" size={16} /> Standalone OAuth 2.0 & Auth Profiles
                    </span>
                    <button
                      onClick={() => handleSaveOAuthProfile({
                        name: `OAuth Profile #${oauthProfiles.length + 1}`,
                        grantType: 'client_credentials',
                        tokenUrl: 'https://auth.company.com/oauth/token',
                        clientId: 'client_id_123',
                        clientSecret: 'secret_456',
                        tokenHeaderName: 'Authorization',
                        tokenPrefix: 'Bearer '
                      })}
                      className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs"
                    >
                      <Plus size={14} /> Create OAuth Profile
                    </button>
                  </div>

                  {oauthProfiles.map((p, pIdx) => (
                    <div key={p.id || pIdx} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs">
                      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 dark:border-zinc-800 pb-2">
                        <input
                          type="text"
                          value={p.name}
                          onChange={e => handleSaveOAuthProfile({ ...p, name: e.target.value })}
                          className="font-bold text-xs text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-violet-500 focus:outline-none"
                          placeholder="Profile Name..."
                        />

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleRefreshToken(p.id!)}
                            className="px-2.5 py-1 bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 text-xs font-bold rounded-lg flex items-center gap-1"
                          >
                            <RefreshCw size={12} /> Fetch Token
                          </button>

                          <button
                            onClick={async () => {
                              await apiFetch(`/mreq/oauth/${p.id}`, { method: 'DELETE' });
                              fetchOAuthProfiles();
                            }}
                            className="p-1 text-zinc-400 hover:text-rose-500 rounded"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-400 uppercase font-bold">Grant Type</label>
                          <select
                            value={p.grantType}
                            onChange={e => handleSaveOAuthProfile({ ...p, grantType: e.target.value as any })}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                          >
                            <option value="client_credentials">Client Credentials</option>
                            <option value="password">Password Grant</option>
                            <option value="bearer">Static Bearer Token</option>
                            <option value="apikey">API Key</option>
                          </select>
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-400 uppercase font-bold">Token Endpoint URL</label>
                          <input
                            type="text"
                            value={p.tokenUrl || ''}
                            onChange={e => handleSaveOAuthProfile({ ...p, tokenUrl: e.target.value })}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                            placeholder="https://..."
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-400 uppercase font-bold">Header Name & Prefix</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              value={p.tokenHeaderName || 'Authorization'}
                              onChange={e => handleSaveOAuthProfile({ ...p, tokenHeaderName: e.target.value })}
                              className="w-1/2 bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                              placeholder="Header..."
                            />
                            <input
                              type="text"
                              value={p.tokenPrefix || 'Bearer '}
                              onChange={e => handleSaveOAuthProfile({ ...p, tokenPrefix: e.target.value })}
                              className="w-1/2 bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                              placeholder="Prefix..."
                            />
                          </div>
                        </div>
                      </div>

                      {/* Credentials Input Grid based on Grant Type */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                        {(p.grantType === 'client_credentials' || p.grantType === 'password') && (
                          <>
                            <div className="space-y-1">
                              <label className="text-[10px] text-zinc-400 uppercase font-bold">Client ID</label>
                              <input
                                type="text"
                                value={p.clientId || ''}
                                onChange={e => handleSaveOAuthProfile({ ...p, clientId: e.target.value })}
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                                placeholder="client_id_..."
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] text-zinc-400 uppercase font-bold">Client Secret</label>
                              <input
                                type="password"
                                value={p.clientSecret || ''}
                                onChange={e => handleSaveOAuthProfile({ ...p, clientSecret: e.target.value })}
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                                placeholder="client_secret_..."
                              />
                            </div>
                          </>
                        )}

                        {p.grantType === 'password' && (
                          <>
                            <div className="space-y-1">
                              <label className="text-[10px] text-zinc-400 uppercase font-bold">Username</label>
                              <input
                                type="text"
                                value={p.username || ''}
                                onChange={e => handleSaveOAuthProfile({ ...p, username: e.target.value })}
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                                placeholder="username..."
                              />
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] text-zinc-400 uppercase font-bold">Password</label>
                              <input
                                type="password"
                                value={p.password || ''}
                                onChange={e => handleSaveOAuthProfile({ ...p, password: e.target.value })}
                                className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                                placeholder="password..."
                              />
                            </div>
                          </>
                        )}

                        {(p.grantType === 'bearer' || p.grantType === 'apikey') && (
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-[10px] text-zinc-400 uppercase font-bold">Token / Key Value</label>
                            <input
                              type="text"
                              value={p.currentToken || ''}
                              onChange={e => handleSaveOAuthProfile({ ...p, currentToken: e.target.value })}
                              className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                              placeholder="Bearer token or API key value..."
                            />
                          </div>
                        )}

                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-400 uppercase font-bold">Scope (Optional)</label>
                          <input
                            type="text"
                            value={p.scope || ''}
                            onChange={e => handleSaveOAuthProfile({ ...p, scope: e.target.value })}
                            className="w-full bg-zinc-50 dark:bg-zinc-950 border rounded-lg p-1.5 text-xs"
                            placeholder="read write admin"
                          />
                        </div>
                      </div>

                      {p.currentToken && (
                        <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-xs font-mono flex items-center justify-between">
                          <span className="text-emerald-600 dark:text-emerald-400 truncate pr-2">Token: {p.currentToken}</span>
                          <span className="text-[10px] text-zinc-400 shrink-0">Active</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* TAB 3: CSV DATA SOURCE & SAVED PRESET VAULT */}
              {activeTab === 'csv' && (
                <div className="space-y-4">
                  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <FileSpreadsheet className="text-emerald-500" size={16} /> Attach CSV Data Input
                      </span>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            const name = prompt('Enter a name for this CSV Template preset:');
                            if (name) handleSaveCsvTemplate(name, activeSet.csvText || '');
                          }}
                          className="px-2.5 py-1 bg-violet-500/10 text-violet-600 dark:text-violet-400 text-xs font-bold rounded-lg flex items-center gap-1"
                        >
                          <Bookmark size={12} /> Save to CSV Vault
                        </button>
                      </div>
                    </div>

                    {/* Saved CSV Vault Dropdown */}
                    {csvTemplates.length > 0 && (
                      <div className="flex items-center gap-2 text-xs font-mono bg-zinc-50 dark:bg-zinc-950 p-2 rounded-xl border border-zinc-200 dark:border-zinc-800">
                        <span className="text-[10px] font-bold uppercase text-zinc-400">Load Saved Vault Preset:</span>
                        <select
                          onChange={e => {
                            const tpl = csvTemplates.find(t => t.id === e.target.value);
                            if (tpl) handleSaveSet({ ...activeSet, csvText: tpl.csvText });
                          }}
                          className="flex-1 bg-transparent border-none focus:outline-none font-bold text-violet-600 dark:text-violet-400"
                        >
                          <option value="">Select a template...</option>
                          {csvTemplates.map(t => (
                            <option key={t.id} value={t.id}>{t.name} ({t.rowCount} rows)</option>
                          ))}
                        </select>
                      </div>
                    )}

                    <textarea
                      rows={6}
                      value={activeSet.csvText || ''}
                      onChange={e => handleSaveSet({ ...activeSet, csvText: e.target.value })}
                      placeholder="Paste raw CSV content here (first line as header)...\n\nusername,userId,amount\nalice,101,500\nbob,102,1200"
                      className="w-full p-3 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                    />

                    {parsedCsvHeaders.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap pt-1 text-xs">
                        <span className="text-[10px] uppercase font-bold text-zinc-400">Available Variables:</span>
                        {parsedCsvHeaders.map(h => (
                          <span key={h} className="px-2 py-0.5 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-md font-mono text-[11px] font-bold border border-violet-500/20">
                            {`\${${h}}`}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* CSV Parsed Rows Table */}
                  {parsedCsvRows.length > 0 && (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs">
                      <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                        <Table size={15} /> CSV Parsed Rows Table Preview ({parsedCsvRows.length} Rows)
                      </span>

                      <div className="overflow-x-auto border border-zinc-200 dark:border-zinc-800 rounded-xl max-h-[350px]">
                        <table className="w-full text-left text-xs font-mono">
                          <thead className="bg-zinc-100 dark:bg-zinc-950 border-b border-zinc-200 dark:border-zinc-800 text-zinc-500 sticky top-0">
                            <tr>
                              <th className="p-2 border-r"># Row</th>
                              {parsedCsvHeaders.map(h => (
                                <th key={h} className="p-2 border-r">{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                            {parsedCsvRows.map((r, rIdx) => (
                              <tr key={rIdx} className="hover:bg-zinc-50 dark:hover:bg-zinc-950/40">
                                <td className="p-2 border-r font-bold text-violet-500">{rIdx + 1}</td>
                                {parsedCsvHeaders.map(h => (
                                  <td key={h} className="p-2 border-r">{r[h] || ''}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: EXECUTION METRICS & LOGS */}
              {activeTab === 'history' && (
                <div className="space-y-4">
                  {lastRunResult && (
                    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                          <Activity size={16} className="text-violet-500" /> Latest Batch Execution Report
                        </h3>
                        <span className="text-xs font-mono text-zinc-400">{lastRunResult.timestamp}</span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                        <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-bold text-zinc-400">Total Requests</span>
                          <div className="text-lg font-bold font-mono text-zinc-900 dark:text-zinc-100">{lastRunResult.totalRequests}</div>
                        </div>

                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-bold text-emerald-600">Passed</span>
                          <div className="text-lg font-bold font-mono text-emerald-600">{lastRunResult.passedCount}</div>
                        </div>

                        <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-bold text-rose-600">Failed</span>
                          <div className="text-lg font-bold font-mono text-rose-600">{lastRunResult.failedCount}</div>
                        </div>

                        <div className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-1">
                          <span className="text-[10px] uppercase font-bold text-zinc-400">Avg Latency</span>
                          <div className="text-lg font-bold font-mono text-violet-500">{Math.round(lastRunResult.avgLatencyMs)} ms</div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <span className="text-xs font-bold">Iteration Logs</span>
                        <div className="space-y-1.5 max-h-[400px] overflow-y-auto font-mono text-xs">
                          {lastRunResult.logs.map((log, lIdx) => (
                            <div key={lIdx} className="space-y-1.5">
                              <div className={`p-2.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between gap-3 ${
                                log.isSslError ? 'border-amber-500/50 bg-amber-500/5' : ''
                              }`}>
                                <div className="flex items-center gap-2 min-w-0 flex-1">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                    log.passed ? 'bg-emerald-500/10 text-emerald-600' :
                                    log.isSslError ? 'bg-amber-500/10 text-amber-600' : 'bg-rose-500/10 text-rose-600'
                                  }`}>
                                    {log.isSslError ? 'SSL ERROR' : `HTTP ${log.statusCode}`}
                                  </span>
                                  <span className="text-zinc-400 text-[10px]">Iter #{log.iterationIndex}</span>
                                  <span className="font-bold truncate">{log.requestName}</span>
                                  <span className="text-zinc-400 truncate max-w-[200px] text-[10px]">{log.url}</span>
                                </div>

                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="text-zinc-400 text-[11px]">{log.latencyMs}ms</span>
                                  {log.passed ? (
                                    <CheckCircle2 size={16} className="text-emerald-500" />
                                  ) : (
                                    <span title={log.failureReason || 'Failed'}>
                                      <AlertCircle size={16} className={log.isSslError ? "text-amber-500" : "text-rose-500"} />
                                    </span>
                                  )}
                                </div>
                              </div>

                              {log.isSslError && (
                                <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-xs space-y-1 text-amber-800 dark:text-amber-300">
                                  <div className="font-bold flex items-center gap-1.5">
                                    <AlertCircle size={14} className="text-amber-500" />
                                    <span>Postman / Insomnia SSL Certificate Exception</span>
                                  </div>
                                  <pre className="text-[11px] font-mono whitespace-pre-wrap opacity-90 p-2 bg-black/10 rounded-lg">
                                    {log.sslFailureDetails || log.failureReason}
                                  </pre>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs space-y-3">
                    <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">Historical Runs Log</span>
                    <div className="space-y-2">
                      {history.length === 0 ? (
                        <div className="text-center py-6 text-xs text-zinc-400 font-mono">No historical runs recorded.</div>
                      ) : (
                        history.map(h => (
                          <div key={h.runId} className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between text-xs font-mono">
                            <div className="space-y-0.5">
                              <span className="font-bold text-zinc-900 dark:text-zinc-100">{h.setName}</span>
                              <div className="text-[10px] text-zinc-400">{h.timestamp}</div>
                            </div>

                            <div className="flex items-center gap-4">
                              <span className="text-emerald-600 font-bold">{h.passedCount}/{h.totalRequests} Passed</span>
                              <span className="text-violet-500 font-bold">{Math.round(h.avgLatencyMs)}ms avg</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: ENVIRONMENT VARIABLES */}
              {activeTab === 'env' && (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Code2 className="text-indigo-500" size={16} /> Suite Environment Variables
                  </span>

                  <textarea
                    rows={6}
                    value={Object.entries(activeSet.environmentVars || {}).map(([k, v]) => `${k}=${v}`).join('\n')}
                    onChange={e => {
                      const map: Record<string, string> = {};
                      e.target.value.split('\n').forEach(line => {
                        const idx = line.indexOf('=');
                        if (idx > 0) {
                          const k = line.substring(0, idx).trim();
                          const v = line.substring(idx + 1).trim();
                          if (k) map[k] = v;
                        }
                      });
                      handleSaveSet({ ...activeSet, environmentVars: map });
                    }}
                    placeholder="BASE_URL=http://localhost:8080\nDEFAULT_TOKEN=bearer_abc123"
                    className="w-full p-3 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                  />
                </div>
              )}

            </div>
          ) : (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-16 text-center space-y-3 shadow-2xs">
              <Zap size={42} className="mx-auto text-violet-500 opacity-80" />
              <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">Select or Create a Request Set</h3>
              <p className="text-xs text-zinc-400 max-w-sm mx-auto">Choose a request suite from the sidebar to configure parallel HTTP requests, attach OAuth profiles, or execute batch tests.</p>
            </div>
          )}

        </div>
      </div>

      {/* IMPORT / EXPORT MODAL */}
      {showImportExportModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 w-full max-w-lg space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                <FileJson size={18} className="text-violet-500" /> mReq Workspace Import & Export
              </h3>
              <button onClick={() => setShowImportExportModal(false)} className="text-zinc-400 hover:text-zinc-600">
                <X size={16} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={handleExportWorkspace}
                className="p-4 bg-violet-500/10 border border-violet-500/20 hover:bg-violet-500/20 rounded-xl text-left space-y-1 transition-all"
              >
                <Download size={20} className="text-violet-600 dark:text-violet-400" />
                <span className="font-bold text-xs block text-violet-700 dark:text-violet-300">Export Collection</span>
                <p className="text-[10px] text-zinc-400">Download JSON backup of all Request Sets, OAuth profiles, and CSV templates.</p>
              </button>

              <label className="p-4 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20 rounded-xl text-left space-y-1 cursor-pointer transition-all">
                <Upload size={20} className="text-emerald-600 dark:text-emerald-400" />
                <span className="font-bold text-xs block text-emerald-700 dark:text-emerald-300">Import Collection</span>
                <p className="text-[10px] text-zinc-400">Load mReq JSON workspace collection or Postman collection file.</p>
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={e => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = ev => handleImportWorkspace(ev.target?.result as string);
                      reader.readAsText(file);
                    }
                  }}
                />
              </label>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

// ─── REQUEST ITEM CARD (DUAL-MODE HEADERS EDITOR) ──────────────────────────

interface RequestItemCardProps {
  req: MReqItem;
  reqIdx: number;
  oauthProfiles: OAuthProfile[];
  suiteOAuthProfileId?: string;
  onUpdate: (item: MReqItem) => void;
  onDelete: () => void;
}

function RequestItemCard({ req, reqIdx, oauthProfiles, suiteOAuthProfileId, onUpdate, onDelete }: RequestItemCardProps) {
  const [headerMode, setHeaderMode] = useState<'table' | 'bulk'>('table');
  const [bulkHeaderText, setBulkHeaderText] = useState('');

  // Determine active effective profile for badge
  const effectiveProfileId = req.oauthProfileId === 'none' ? null : (req.oauthProfileId || suiteOAuthProfileId);
  const activeProfile = oauthProfiles.find(p => p.id === effectiveProfileId);

  // Sync headers object to bulk text when switching to bulk mode
  const syncToBulkText = () => {
    const lines = Object.entries(req.headers || {}).map(([k, v]) => `${k}: ${v}`);
    setBulkHeaderText(lines.join('\n'));
  };

  // Sync bulk text back to headers object
  const syncFromBulkText = (text: string) => {
    setBulkHeaderText(text);
    const headersMap: Record<string, string> = {};
    text.split('\n').forEach(line => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.substring(0, idx).trim();
        const v = line.substring(idx + 1).trim();
        if (k) headersMap[k] = v;
      }
    });
    onUpdate({ ...req, headers: headersMap });
  };

  return (
    <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span className="text-xs font-mono font-bold text-zinc-400">#{reqIdx + 1}</span>
          <input
            type="text"
            value={req.name}
            onChange={e => onUpdate({ ...req, name: e.target.value })}
            className="font-bold text-xs text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-violet-500 focus:outline-none"
            placeholder="Request Name..."
          />
        </div>

        {/* Active Auth & SSL Badges */}
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 cursor-pointer px-2 py-0.5 rounded-md text-[10px] font-semibold font-mono border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-600 dark:text-zinc-400 hover:border-amber-500/50 transition-colors" title="Postman/Insomnia: Ignore SSL certificate errors for self-signed endpoints">
            <input
              type="checkbox"
              checked={Boolean(req.ignoreSslErrors)}
              onChange={e => onUpdate({ ...req, ignoreSslErrors: e.target.checked })}
              className="rounded text-amber-500 focus:ring-amber-500 bg-transparent border-zinc-300 dark:border-zinc-700"
            />
            <span className={req.ignoreSslErrors ? "text-amber-500 font-bold" : ""}>
              {req.ignoreSslErrors ? "SSL: Bypass" : "SSL: Verify"}
            </span>
          </label>

          {activeProfile ? (
            <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-md text-[10px] font-bold font-mono border border-emerald-500/20 flex items-center gap-1" title={`Auto-injects ${activeProfile.tokenHeaderName || 'Authorization'} header`}>
              <ShieldCheck size={11} /> Auth: {activeProfile.name}
            </span>
          ) : (
            <span className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 rounded-md text-[10px] font-mono">
              Public (No Auth)
            </span>
          )}

          <button onClick={onDelete} className="p-1 text-zinc-400 hover:text-rose-500 rounded">
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <select
          value={req.method}
          onChange={e => onUpdate({ ...req, method: e.target.value as any })}
          className={`px-3 py-1.5 text-xs font-bold font-mono rounded-xl border focus:outline-none ${
            req.method === 'GET' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' :
            req.method === 'POST' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' :
            req.method === 'PUT' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' :
            'bg-rose-500/10 text-rose-600 border-rose-500/30'
          }`}
        >
          <option value="GET">GET</option>
          <option value="POST">POST</option>
          <option value="PUT">PUT</option>
          <option value="DELETE">DELETE</option>
          <option value="PATCH">PATCH</option>
        </select>

        <input
          type="text"
          value={req.url}
          onChange={e => onUpdate({ ...req, url: e.target.value })}
          placeholder="http://localhost:8080/api/endpoint or ${BASE_URL}/..."
          className="flex-1 px-3 py-1.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
        />
      </div>

      {/* DUAL-MODE HEADERS EDITOR (TABLE VS BULK EDIT) */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase text-zinc-400">Request Headers</span>
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 text-[10px]">
            <button
              onClick={() => setHeaderMode('table')}
              className={`px-2 py-0.5 rounded font-bold transition-all ${
                headerMode === 'table' ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-2xs' : 'text-zinc-500'
              }`}
            >
              <List size={10} className="inline mr-1" /> Table Edit
            </button>
            <button
              onClick={() => { syncToBulkText(); setHeaderMode('bulk'); }}
              className={`px-2 py-0.5 rounded font-bold transition-all ${
                headerMode === 'bulk' ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-2xs' : 'text-zinc-500'
              }`}
            >
              <Columns size={10} className="inline mr-1" /> Bulk Edit
            </button>
          </div>
        </div>

        {headerMode === 'table' ? (
          <div className="space-y-1">
            {Object.entries(req.headers || {}).map(([hk, hv], hIdx) => (
              <div key={hIdx} className="flex items-center gap-2">
                <input
                  type="text"
                  value={hk}
                  onChange={e => {
                    const newH = { ...req.headers };
                    delete newH[hk];
                    newH[e.target.value] = hv;
                    onUpdate({ ...req, headers: newH });
                  }}
                  placeholder="Header (e.g. Content-Type)"
                  className="w-1/2 px-2.5 py-1 text-xs font-mono rounded-lg border bg-zinc-50 dark:bg-zinc-950"
                />
                <input
                  type="text"
                  value={hv}
                  onChange={e => onUpdate({ ...req, headers: { ...req.headers, [hk]: e.target.value } })}
                  placeholder="Value (e.g. application/json)"
                  className="w-1/2 px-2.5 py-1 text-xs font-mono rounded-lg border bg-zinc-50 dark:bg-zinc-950"
                />
                <button
                  onClick={() => {
                    const newH = { ...req.headers };
                    delete newH[hk];
                    onUpdate({ ...req, headers: newH });
                  }}
                  className="text-zinc-400 hover:text-rose-500 p-1"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
            <button
              onClick={() => onUpdate({ ...req, headers: { ...req.headers, '': '' } })}
              className="text-[10px] font-bold text-violet-600 dark:text-violet-400 hover:underline pt-1"
            >
              + Add Header Row
            </button>
          </div>
        ) : (
          <textarea
            rows={3}
            value={bulkHeaderText}
            onChange={e => syncFromBulkText(e.target.value)}
            placeholder="Content-Type: application/json\nAuthorization: Bearer token123"
            className="w-full p-2.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none resize-none"
          />
        )}
      </div>

      {(req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') && (
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Request Body Payload (supports `${`var`}`)</label>
          <textarea
            rows={3}
            value={req.body || ''}
            onChange={e => onUpdate({ ...req, body: e.target.value })}
            placeholder='{"userId": "${userId}", "amount": "${amount}"}'
            className="w-full p-2.5 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none resize-none"
          />
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80 text-xs font-mono">
        <div className="space-y-0.5">
          <label className="text-[10px] text-zinc-400">Expected HTTP Status</label>
          <input
            type="number"
            value={req.expectedStatus || 200}
            onChange={e => onUpdate({ ...req, expectedStatus: parseInt(e.target.value, 10) })}
            className="w-full px-2 py-1 bg-zinc-50 dark:bg-zinc-950 border rounded-lg text-xs"
          />
        </div>

        <div className="space-y-0.5">
          <label className="text-[10px] text-zinc-400">Max Latency (ms)</label>
          <input
            type="number"
            value={req.maxLatencyMs || 2000}
            onChange={e => onUpdate({ ...req, maxLatencyMs: parseInt(e.target.value, 10) })}
            className="w-full px-2 py-1 bg-zinc-50 dark:bg-zinc-950 border rounded-lg text-xs"
          />
        </div>

        <div className="space-y-0.5">
          <label className="text-[10px] text-zinc-400">Extract Var Name</label>
          <input
            type="text"
            value={req.extractVarName || ''}
            onChange={e => onUpdate({ ...req, extractVarName: e.target.value })}
            placeholder="e.g. AUTH_TOKEN"
            className="w-full px-2 py-1 bg-zinc-50 dark:bg-zinc-950 border rounded-lg text-xs"
          />
        </div>

        <div className="space-y-0.5">
          <label className="text-[10px] text-zinc-400">Extraction Regex</label>
          <input
            type="text"
            value={req.extractRegex || ''}
            onChange={e => onUpdate({ ...req, extractRegex: e.target.value })}
            placeholder='e.g. "token":"([^"]+)"'
            className="w-full px-2 py-1 bg-zinc-50 dark:bg-zinc-950 border rounded-lg text-xs"
          />
        </div>
      </div>

    </div>
  );
}
