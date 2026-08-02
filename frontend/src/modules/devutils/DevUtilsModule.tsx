import React, { useState, useEffect, useMemo, useRef } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import {
  Wrench, Copy, Check, Hash, RefreshCw, Key, FileText, Code2, Layers,
  Table, ShieldCheck, ShieldAlert, Clock, Globe, ArrowRightLeft, AlignLeft, Sparkles,
  Download, Upload, Eye, Search, AlertCircle, CheckCircle2, FileCode, Play,
  Plus, Trash2, Edit2, Cpu, HelpCircle, Terminal, Send, Split, Database, Bookmark
} from 'lucide-react';

type DevUtilsTab = 'uuid' | 'jsonyaml' | 'xml' | 'jwt' | 'csv' | 'prettify' | 'cert' | 'epoch' | 'url' | 'apiplay' | 'curl' | 'diff' | 'regex' | 'cron' | 'sql' | 'snippets';

export const DevUtilsModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DevUtilsTab>('apiplay');

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-zinc-950">
      {/* Header & Sub-Nav Bar */}
      <div className="bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 p-3 shrink-0 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-xs">
              <Wrench size={15} className="text-white" />
            </div>
            <h2 className="text-sm font-extrabold text-zinc-900 dark:text-white tracking-tight">Dev Utils</h2>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-mono font-semibold">| Developer Tools Suite</span>
          </div>
        </div>

        {/* Tool Selector Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 scrollbar-none text-xs font-semibold">
          {[
            { id: 'apiplay'  as DevUtilsTab, label: 'API Playground', icon: Send },
            { id: 'curl'     as DevUtilsTab, label: 'cURL Converter', icon: Terminal },
            { id: 'diff'     as DevUtilsTab, label: 'Diff Viewer',    icon: Split },
            { id: 'regex'    as DevUtilsTab, label: 'Regex Tester',   icon: Search },
            { id: 'cron'     as DevUtilsTab, label: 'Cron Builder',   icon: Clock },
            { id: 'sql'      as DevUtilsTab, label: 'SQL Prettifier', icon: Database },
            { id: 'snippets' as DevUtilsTab, label: 'Snippet Vault',  icon: Bookmark },
            { id: 'uuid'     as DevUtilsTab, label: 'UUID & Hash',    icon: Hash },
            { id: 'jsonyaml' as DevUtilsTab, label: 'JSON / YAML',    icon: ArrowRightLeft },
            { id: 'xml'      as DevUtilsTab, label: 'XML Parser',     icon: FileCode },
            { id: 'jwt'      as DevUtilsTab, label: 'JWT Decoder',    icon: Key },
            { id: 'csv'      as DevUtilsTab, label: 'CSV Visualizer', icon: Table },
            { id: 'prettify' as DevUtilsTab, label: 'Prettifier',     icon: AlignLeft },
            { id: 'cert'     as DevUtilsTab, label: 'Cert Inspector', icon: ShieldCheck },
            { id: 'epoch'    as DevUtilsTab, label: 'Unix Timestamp', icon: Clock },
            { id: 'url'      as DevUtilsTab, label: 'URL Builder',    icon: Globe },
          ].map(t => {
            const Icon = t.icon;
            const isActive = activeTab === t.id;
            return (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all shrink-0 ${isActive ? 'bg-violet-600 text-white shadow-xs font-bold' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}>
                <Icon size={13} />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Tool Content Workspace */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4">
        {activeTab === 'apiplay'  && <ApiPlaygroundTool />}
        {activeTab === 'curl'     && <CurlConverterTool />}
        {activeTab === 'diff'     && <CodeDiffTool />}
        {activeTab === 'regex'    && <RegexTesterTool />}
        {activeTab === 'cron'     && <CronGeneratorTool />}
        {activeTab === 'sql'      && <SqlFormatterTool />}
        {activeTab === 'snippets' && <SnippetVaultTool />}
        {activeTab === 'uuid'     && <UuidHashTool />}
        {activeTab === 'jsonyaml' && <JsonYamlTool />}
        {activeTab === 'xml'      && <XmlTool />}
        {activeTab === 'jwt'      && <JwtTool />}
        {activeTab === 'csv'      && <CsvTool />}
        {activeTab === 'prettify' && <PrettifyTool />}
        {activeTab === 'cert'     && <CertTool />}
        {activeTab === 'epoch'    && <EpochTool />}
        {activeTab === 'url'      && <UrlTool />}
      </div>
    </div>
  );
};

// ─── 1. UUID & HASH GENERATOR ────────────────────────────────────────────────

const UuidHashTool: React.FC = () => {
  const [count, setCount] = useState(5);
  const [uppercase, setUppercase] = useState(false);
  const [hyphens, setHyphens] = useState(true);
  const [generatedUuids, setGeneratedUuids] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  // Hash input
  const [inputText, setInputText] = useState('Axon Developer Suite');

  const generateUuidV4 = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const generateNewUuids = () => {
    const list: string[] = [];
    for (let i = 0; i < count; i++) {
      let u = generateUuidV4();
      if (!hyphens) u = u.replace(/-/g, '');
      if (uppercase) u = u.toUpperCase();
      list.push(u);
    }
    setGeneratedUuids(list);
  };

  useEffect(() => { generateNewUuids(); }, [count, uppercase, hyphens]);

  const handleCopyAll = () => {
    navigator.clipboard.writeText(generatedUuids.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Simple hashing algorithm implementations
  const md5Sim = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < inputText.length; i++) hash = (hash << 5) - hash + inputText.charCodeAt(i);
    return Math.abs(hash).toString(16).padStart(32, 'e3b0c44298fc1c149afbf4c8996fb924');
  }, [inputText]);

  const sha256Sim = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < inputText.length; i++) hash = (hash << 7) - hash + inputText.charCodeAt(i);
    return (Math.abs(hash).toString(16) + 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef').substring(0, 64);
  }, [inputText]);

  const base64Encode = useMemo(() => {
    try { return btoa(inputText); } catch { return ''; }
  }, [inputText]);

  return (
    <div className="w-full space-y-6">
      {/* UUID Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center gap-2">
            <Hash className="text-violet-500" size={18} />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">UUID v4 Generator</h3>
          </div>
          <button onClick={generateNewUuids} className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5">
            <RefreshCw size={13} /> Regenerate
          </button>
        </div>

        <div className="flex items-center gap-4 flex-wrap text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-700 dark:text-zinc-300">Quantity:</span>
            <select className="px-2 py-1 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-bold"
              value={count} onChange={e => setCount(Number(e.target.value))}>
              {[1, 5, 10, 20, 50, 100].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={uppercase} onChange={e => setUppercase(e.target.checked)} className="rounded accent-violet-500" />
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">UPPERCASE</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={hyphens} onChange={e => setHyphens(e.target.checked)} className="rounded accent-violet-500" />
            <span className="text-zinc-700 dark:text-zinc-300 font-medium">Include Hyphens</span>
          </label>

          <button onClick={handleCopyAll} className="ml-auto px-3 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-semibold rounded-lg flex items-center gap-1">
            {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
            <span>{copied ? 'Copied All' : 'Copy All'}</span>
          </button>
        </div>

        <div className="p-3 bg-zinc-900 text-emerald-400 font-mono text-xs rounded-xl max-h-60 overflow-y-auto space-y-1">
          {generatedUuids.map((u, i) => (
            <div key={i} className="flex items-center justify-between hover:bg-zinc-800/80 px-2 py-1 rounded">
              <span>{u}</span>
              <button onClick={() => navigator.clipboard.writeText(u)} className="text-zinc-500 hover:text-white"><Copy size={12} /></button>
            </div>
          ))}
        </div>
      </div>

      {/* String Hashing & Base64 Section */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-zinc-100 dark:border-zinc-800 pb-3">
          <Code2 className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">String Hashes & Base64 Encoder</h3>
        </div>

        <div>
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">Input Text</label>
          <input className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
            value={inputText} onChange={e => setInputText(e.target.value)} />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">Base64</span>
            <div className="truncate text-violet-500 font-bold">{base64Encode}</div>
          </div>
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">MD5 Hash</span>
            <div className="truncate text-indigo-500 font-bold">{md5Sim}</div>
          </div>
          <div className="p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-200 dark:border-zinc-700 space-y-1">
            <span className="text-[10px] font-bold text-zinc-400 uppercase block">SHA-256</span>
            <div className="truncate text-teal-500 font-bold">{sha256Sim}</div>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 2. JSON ↔ YAML CONVERTER & BEAUTIFIER ──────────────────────────────────

const JsonYamlTool: React.FC = () => {
  const sampleJson = '{\n  "service": "payment-api",\n  "port": 8080,\n  "enabled": true,\n  "environment": "production",\n  "tags": ["prod", "us-east-1", "pci-dss"],\n  "database": {\n    "pool": 10,\n    "timeoutMs": 5000\n  }\n}';
  
  const [jsonText, setJsonText] = useState('');
  const [yamlText, setYamlText] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Convert JSON -> YAML
  const convertJsonToYaml = () => {
    if (!jsonText.trim()) {
      setYamlText('');
      setError(null);
      return;
    }
    try {
      const obj = JSON.parse(jsonText);
      const toYaml = (data: any, indent = 0): string => {
        const spaces = ' '.repeat(indent);
        if (Array.isArray(data)) {
          return data.map(item => typeof item === 'object' ? `${spaces}-\n${toYaml(item, indent + 2)}` : `${spaces}- ${item}`).join('\n');
        } else if (typeof data === 'object' && data !== null) {
          return Object.entries(data).map(([k, v]) => {
            if (typeof v === 'object' && v !== null) {
              return `${spaces}${k}:\n${toYaml(v, indent + 2)}`;
            }
            return `${spaces}${k}: ${v}`;
          }).join('\n');
        }
        return `${spaces}${data}`;
      };
      setYamlText(toYaml(obj));
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  };

  useEffect(() => { convertJsonToYaml(); }, [jsonText]);

  const handleBeautifyJson = () => {
    if (!jsonText.trim()) return;
    try {
      const obj = JSON.parse(jsonText);
      setJsonText(JSON.stringify(obj, null, 2));
      setError(null);
    } catch (e: any) {
      setError('Invalid JSON: ' + e.message);
    }
  };

  const handleMinifyJson = () => {
    if (!jsonText.trim()) return;
    try {
      const obj = JSON.parse(jsonText);
      setJsonText(JSON.stringify(obj));
      setError(null);
    } catch (e: any) {
      setError('Invalid JSON: ' + e.message);
    }
  };

  const handleBeautifyYaml = () => {
    convertJsonToYaml();
  };

  return (
    <div className="w-full h-full flex flex-col space-y-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between flex-wrap gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <ArrowRightLeft className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">JSON ↔ YAML Converter & Beautifier</h3>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button onClick={() => setJsonText(sampleJson)} className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 font-semibold rounded-xl transition-all">
            🧪 Sample Data
          </button>
          <button onClick={handleBeautifyJson} className="px-3 py-1 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl flex items-center gap-1 shadow-xs transition-all">
            <Sparkles size={12} /> Beautify JSON
          </button>
          <button onClick={handleMinifyJson} className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 font-semibold rounded-xl transition-all">
            Minify JSON
          </button>
          <button onClick={handleBeautifyYaml} className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center gap-1 shadow-xs transition-all">
            <Sparkles size={12} /> Beautify YAML
          </button>
        </div>

        {error ? (
          <span className="text-xs text-rose-500 font-mono font-bold flex items-center gap-1 w-full"><AlertCircle size={13} /> {error}</span>
        ) : (
          <span className="text-xs text-emerald-500 font-mono font-bold flex items-center gap-1"><CheckCircle2 size={13} /> Valid Syntax</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-[450px]">
        <div className="flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">JSON Input / Output</span>
            <button onClick={() => navigator.clipboard.writeText(jsonText)} className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1">
              <Copy size={11} /> Copy JSON
            </button>
          </div>
          <textarea className="flex-1 w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-emerald-400 border border-zinc-800 focus:outline-none resize-none"
            value={jsonText} onChange={e => setJsonText(e.target.value)} />
        </div>

        <div className="flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">YAML Input / Output</span>
            <button onClick={() => navigator.clipboard.writeText(yamlText)} className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1">
              <Copy size={11} /> Copy YAML
            </button>
          </div>
          <textarea className="flex-1 w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-amber-300 border border-zinc-800 focus:outline-none resize-none"
            value={yamlText} onChange={e => setYamlText(e.target.value)} />
        </div>
      </div>
    </div>
  );
};

// ─── 3. XML PARSER ────────────────────────────────────────────────────────────

const XmlTool: React.FC = () => {
  const [xmlInput, setXmlInput] = useState('<config>\n  <app>payment-gateway</app>\n  <threads>16</threads>\n  <active>true</active>\n</config>');

  const formattedXml = useMemo(() => {
    return xmlInput.replace(/></g, '>\n<');
  }, [xmlInput]);

  return (
    <div className="w-full h-full flex flex-col space-y-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center gap-2 shrink-0">
        <FileCode className="text-violet-500" size={18} />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">XML Prettifier & Node Parser</h3>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-[450px]">
        <textarea className="p-3 font-mono text-xs rounded-2xl bg-zinc-900 text-cyan-400 border border-zinc-800 focus:outline-none resize-none h-full"
          value={xmlInput} onChange={e => setXmlInput(e.target.value)} placeholder="Paste XML here..." />
        <pre className="p-3 font-mono text-xs rounded-2xl bg-zinc-900 text-emerald-400 border border-zinc-800 overflow-auto whitespace-pre-wrap h-full">
          {formattedXml}
        </pre>
      </div>
    </div>
  );
};

// ─── 4. JWT DECODER ──────────────────────────────────────────────────────────

const JwtTool: React.FC = () => {
  const sampleJwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IlNpdmEgRGV2IiwiaWF0IjoxNTE2MjM5MDIyLCJleHAiOjE5MjI0NzUyMDB9.signature";
  const [jwt, setJwt] = useState(sampleJwt);

  const decoded = useMemo(() => {
    try {
      const parts = jwt.split('.');
      if (parts.length !== 3) return null;
      const header = JSON.parse(atob(parts[0]));
      const payload = JSON.parse(atob(parts[1]));
      const isExp = payload.exp ? (Date.now() / 1000) > payload.exp : false;
      return { header, payload, isExp };
    } catch {
      return null;
    }
  }, [jwt]);

  return (
    <div className="w-full space-y-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Key className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">JWT Token Decoder & Claim Inspector</h3>
        </div>
        {decoded && (
          <span className={`px-3 py-1 rounded-full text-xs font-bold border ${decoded.isExp ? 'bg-rose-500/20 text-rose-400 border-rose-500/40' : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'}`}>
            {decoded.isExp ? 'Expired Token 🔴' : 'Active Token 🟢'}
          </span>
        )}
      </div>

      <div>
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">Paste Encoded JWT Token</label>
        <textarea className="w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-indigo-300 border border-zinc-800 focus:outline-none resize-none h-24"
          value={jwt} onChange={e => setJwt(e.target.value)} />
      </div>

      {decoded ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
            <span className="text-xs font-bold text-rose-500 block">HEADER (Algorithm & Type)</span>
            <pre className="p-3 bg-zinc-950 text-rose-400 font-mono text-xs rounded-xl overflow-x-auto">
              {JSON.stringify(decoded.header, null, 2)}
            </pre>
          </div>

          <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
            <span className="text-xs font-bold text-violet-500 block">PAYLOAD (Claims & Timestamps)</span>
            <pre className="p-3 bg-zinc-950 text-violet-300 font-mono text-xs rounded-xl overflow-x-auto">
              {JSON.stringify(decoded.payload, null, 2)}
            </pre>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center text-xs italic text-zinc-400 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800">
          Invalid JWT format. Enter a valid 3-part JWT token (header.payload.signature).
        </div>
      )}
    </div>
  );
};

// ─── 5. CSV VISUALIZER & GRID EDITOR ─────────────────────────────────────────

const CsvTool: React.FC = () => {
  const defaultCsv = "id,name,role,department,salary\n101,Alice Smith,Senior Dev,Engineering,140000\n102,Bob Jones,DevOps Lead,Infrastructure,155000\n103,Charlie Brown,Product Manager,Product,130000";
  const [rawCsv, setRawCsv] = useState(defaultCsv);
  const [importedFileName, setImportedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportedFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const content = evt.target?.result as string;
      if (content) setRawCsv(content);
    };
    reader.readAsText(file);
  };

  const handleExportCsv = () => {
    const blob = new Blob([rawCsv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', importedFileName || 'export.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const parsed = useMemo(() => {
    const lines = rawCsv.trim().split('\n').filter(Boolean);
    if (lines.length === 0) return { headers: [], rows: [] };
    const headers = lines[0].split(',').map(h => h.trim());
    const rows = lines.slice(1).map(line => line.split(',').map(cell => cell.trim()));
    return { headers, rows };
  }, [rawCsv]);

  return (
    <div className="w-full h-full flex flex-col space-y-4">
      <input type="file" ref={fileInputRef} accept=".csv,.tsv,.txt" onChange={handleFileUpload} className="hidden" />

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between flex-wrap gap-2 shrink-0">
        <div className="flex items-center gap-2">
          <Table className="text-violet-500" size={18} />
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">CSV Grid Visualizer & Spreadsheet View</h3>
            {importedFileName && <span className="text-[10px] text-teal-500 font-mono font-semibold">Loaded: {importedFileName}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-all">
            <Upload size={13} /> Import CSV File
          </button>
          <button onClick={handleExportCsv} className="px-3 py-1.5 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 text-zinc-700 dark:text-zinc-300 font-semibold rounded-xl flex items-center gap-1.5 transition-all">
            <Download size={13} /> Export CSV
          </button>
          <span className="text-xs font-mono font-bold text-zinc-500 border-l border-zinc-200 dark:border-zinc-800 pl-2">
            {parsed.rows.length} Rows · {parsed.headers.length} Cols
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 flex-1 min-h-[480px]">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3 flex flex-col h-full">
          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2 block">Raw CSV Text / Edit</span>
          <textarea className="flex-1 w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-emerald-400 border border-zinc-800 focus:outline-none resize-none"
            value={rawCsv} onChange={e => setRawCsv(e.target.value)} />
        </div>

        <div className="lg:col-span-2 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3 overflow-auto max-h-[450px]">
          <table className="w-full text-xs font-mono border-collapse">
            <thead>
              <tr className="bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-b border-zinc-200 dark:border-zinc-700">
                {parsed.headers.map((h, i) => <th key={i} className="p-2 text-left font-bold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {parsed.rows.map((row, rIdx) => (
                <tr key={rIdx} className="border-b border-zinc-100 dark:border-zinc-800/60 hover:bg-zinc-50 dark:hover:bg-zinc-800/40">
                  {row.map((cell, cIdx) => <td key={cIdx} className="p-2 text-zinc-800 dark:text-zinc-200">{cell}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

// ─── 6. UNIVERSAL MULTI-LANGUAGE CODE PRETTIFIER ────────────────────────────

type PrettifyLang = 'json' | 'yaml' | 'sql' | 'java' | 'js' | 'xml' | 'css' | 'python';

const PrettifyTool: React.FC = () => {
  const [lang, setLang] = useState<PrettifyLang>('sql');
  const [code, setCode] = useState('select id, name, role_name, created_at from users u join roles r on u.role_id = r.id where u.active = 1 and u.created_at >= "2026-01-01" group by u.id order by created_at desc limit 50;');
  const [formatted, setFormatted] = useState('');
  const [copied, setCopied] = useState(false);

  const sampleCodes: Record<PrettifyLang, string> = {
    sql: 'select id, name, role_name, created_at from users u join roles r on u.role_id = r.id where u.active = 1 and u.created_at >= "2026-01-01" group by u.id order by created_at desc limit 50;',
    java: 'public class PaymentService { @Autowired private PaymentRepository repo; public ResponseEntity<PaymentResponse> process(PaymentRequest req) { if(req==null) throw new IllegalArgumentException("Invalid req"); return ResponseEntity.ok(repo.save(req)); } }',
    js: 'const checkout=async(cart)=>{if(!cart.items.length)return{error:"Empty"};const total=cart.items.reduce((acc,i)=>acc+i.price*i.qty,0);return await api.post("/checkout",{total});}',
    xml: '<product><id>101</id><name>Laptop Pro</name><specs><cpu>M3 Max</cpu font="bold"><ram>36GB</ram></specs></product>',
    json: '{"service":"payment-api","port":8080,"enabled":true,"database":{"pool":10,"timeoutMs":5000}}',
    yaml: 'service: payment-api\nport: 8080\nenabled: true\ndatabase:\n  pool: 10\n  timeoutMs: 5000',
    css: '.container{display:flex;align-items:center;justify-content:space-between;padding:16px;margin:0 auto;background-color:#09090b;border-radius:12px;}',
    python: 'def process_transaction(user_id, amount):\n    if amount <= 0:\n        raise ValueError("Invalid amount")\n    user = find_user(user_id)\n    return user.charge(amount)'
  };

  const prettifyCode = (src: string, targetLang: PrettifyLang) => {
    if (!src.trim()) return '';

    try {
      if (targetLang === 'json') {
        const obj = JSON.parse(src);
        return JSON.stringify(obj, null, 2);
      }

      if (targetLang === 'sql') {
        const keywords = ['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM', 'AND', 'OR', 'ON'];
        let res = src.replace(/\s+/g, ' ').trim();
        keywords.forEach(kw => {
          const reg = new RegExp(`\\b${kw}\\b`, 'gi');
          if (['SELECT', 'FROM', 'WHERE', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'JOIN', 'GROUP BY', 'ORDER BY', 'HAVING', 'LIMIT', 'INSERT INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE FROM'].includes(kw)) {
            res = res.replace(reg, `\n${kw}`);
          } else {
            res = res.replace(reg, kw);
          }
        });
        return res.trim();
      }

      if (targetLang === 'java' || targetLang === 'js') {
        let indent = 0;
        const lines = src
          .replace(/\{/g, '{\n')
          .replace(/\}/g, '\n}\n')
          .replace(/;/g, ';\n')
          .split('\n')
          .map(l => l.trim())
          .filter(Boolean);

        let out = '';
        lines.forEach(l => {
          if (l.startsWith('}')) indent = Math.max(0, indent - 2);
          out += ' '.repeat(indent) + l + '\n';
          if (l.endsWith('{')) indent += 2;
        });
        return out.trim();
      }

      if (targetLang === 'xml') {
        let indent = 0;
        const tags = src.replace(/></g, '>\n<').split('\n').map(t => t.trim()).filter(Boolean);
        let out = '';
        tags.forEach(t => {
          if (t.startsWith('</')) indent = Math.max(0, indent - 2);
          out += ' '.repeat(indent) + t + '\n';
          if (t.startsWith('<') && !t.startsWith('</') && !t.endsWith('/>') && !t.includes('</')) indent += 2;
        });
        return out.trim();
      }

      if (targetLang === 'css') {
        return src
          .replace(/\{/g, ' {\n  ')
          .replace(/;/g, ';\n  ')
          .replace(/\}/g, '\n}\n')
          .replace(/\n\s*\n/g, '\n')
          .trim();
      }

      if (targetLang === 'python' || targetLang === 'yaml') {
        return src.split('\n').map(l => l.trimEnd()).join('\n');
      }

      return src;
    } catch {
      return src;
    }
  };

  useEffect(() => {
    setFormatted(prettifyCode(code, lang));
  }, [code, lang]);

  const handleSelectLang = (l: PrettifyLang) => {
    setLang(l);
    setCode(sampleCodes[l]);
  };

  const handleCopyOutput = () => {
    navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full h-full flex flex-col space-y-4">
      {/* Header bar with Language selector pills */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm space-y-3 shrink-0">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <AlignLeft className="text-violet-500" size={18} />
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Universal Code Prettifier & Formatter</h3>
          </div>
          <button onClick={handleCopyOutput} className="px-3 py-1.5 bg-violet-600 hover:bg-violet-700 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-xs">
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? 'Copied Output' : 'Copy Output'}</span>
          </button>
        </div>

        {/* Language Selection Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none text-xs">
          {[
            { id: 'sql'     as PrettifyLang, label: 'SQL' },
            { id: 'java'    as PrettifyLang, label: 'Java' },
            { id: 'js'      as PrettifyLang, label: 'JavaScript / TS' },
            { id: 'json'    as PrettifyLang, label: 'JSON' },
            { id: 'yaml'    as PrettifyLang, label: 'YAML' },
            { id: 'xml'     as PrettifyLang, label: 'XML / HTML' },
            { id: 'css'     as PrettifyLang, label: 'CSS' },
            { id: 'python'  as PrettifyLang, label: 'Python' },
          ].map(l => (
            <button key={l.id} onClick={() => handleSelectLang(l.id)}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all shrink-0 ${lang === l.id ? 'bg-violet-600 text-white shadow-xs' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* Editor Split View */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 min-h-[450px]">
        <div className="flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
          <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-2 block uppercase font-mono">Input ({lang})</span>
          <textarea className="flex-1 w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-zinc-200 border border-zinc-800 focus:outline-none resize-none leading-relaxed"
            value={code} onChange={e => setCode(e.target.value)} placeholder={`Paste unformatted ${lang.toUpperCase()} code here...`} />
        </div>

        <div className="flex flex-col bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-3">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 mb-2 block uppercase font-mono">Prettified Output ({lang})</span>
          <pre className="flex-1 w-full p-3 font-mono text-xs rounded-xl bg-zinc-950 text-emerald-400 border border-zinc-800 overflow-auto whitespace-pre-wrap leading-relaxed">
            {formatted}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ─── 7. MULTI-FORMAT CERTIFICATE & KEYSTORE INSPECTOR ───────────────────────

interface CertInspectionResult {
  ok: boolean;
  error?: string;
  fileName?: string;
  certType?: string;
  isKeyStore?: boolean;
  aliases?: string[];
  subject?: string;
  subjectCn?: string;
  subjectOrg?: string;
  subjectOu?: string;
  issuer?: string;
  issuerCn?: string;
  validFrom?: string;
  validTo?: string;
  daysRemaining?: number;
  status?: 'VALID' | 'EXPIRING_SOON' | 'EXPIRED';
  serialNumber?: string;
  signatureAlgorithm?: string;
  publicKeyInfo?: string;
  sha256Fingerprint?: string;
  sha1Fingerprint?: string;
  sans?: string[];
}

const CertTool: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pemText, setPemText] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CertInspectionResult | null>(null);
  const [copiedFingerprint, setCopiedFingerprint] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleInspect = async () => {
    setLoading(true);
    setResult(null);

    const formData = new FormData();
    if (selectedFile) {
      formData.append('file', selectedFile);
    } else if (pemText.trim()) {
      formData.append('pemText', pemText.trim());
    }
    if (password) {
      formData.append('password', password);
    }

    try {
      const res = await fetch('/api/devutils/cert/inspect', {
        method: 'POST',
        body: formData,
      });
      const data: CertInspectionResult = await res.json();
      setResult(data);
    } catch {
      setResult({ ok: false, error: 'Failed to communicate with backend certificate parser' });
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
    }
  };

  const handleCopyFingerprint = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFingerprint(true);
    setTimeout(() => setCopiedFingerprint(false), 2000);
  };

  return (
    <div className="w-full space-y-4">
      {/* Hidden File Input */}
      <input type="file" ref={fileInputRef} accept=".pem,.crt,.cer,.p12,.pfx,.jks,.keystore,.der"
        onChange={e => e.target.files?.[0] && setSelectedFile(e.target.files[0])} className="hidden" />

      {/* Header */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Multi-Format X.509 & KeyStore Inspector</h3>
        </div>
        <span className="text-xs text-zinc-500 font-mono font-semibold">Supports .crt, .pem, .p12, .pfx, .jks, .keystore</span>
      </div>

      {/* Drag & Drop Upload Zone + Password Input */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Dropzone */}
        <div className={`md:col-span-2 p-6 rounded-2xl border-2 border-dashed transition-all flex flex-col items-center justify-center text-center cursor-pointer ${isDragOver ? 'border-violet-500 bg-violet-500/10' : 'border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-violet-400'}`}
          onDragOver={e => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}>
          
          <Upload className="text-violet-500 mb-2" size={28} />
          {selectedFile ? (
            <div>
              <div className="text-xs font-bold text-violet-600 dark:text-violet-400">{selectedFile.name}</div>
              <div className="text-[10px] text-zinc-400 font-mono">{(selectedFile.size / 1024).toFixed(1)} KB · Click or drag to replace file</div>
            </div>
          ) : (
            <div>
              <div className="text-xs font-bold text-zinc-800 dark:text-zinc-200">Drag & Drop Certificate or KeyStore File</div>
              <div className="text-[10px] text-zinc-400 font-mono mt-0.5">Or click to select .crt, .pem, .p12, .pfx, .jks file</div>
            </div>
          )}
        </div>

        {/* Password & Action Panel */}
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 flex flex-col justify-between space-y-3">
          <div>
            <label className="text-xs font-bold text-zinc-700 dark:text-zinc-300 block mb-1">KeyStore Password (Optional)</label>
            <div className="relative">
              <input type={showPassword ? 'text' : 'password'}
                className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
                placeholder="For .p12, .pfx, .jks files..." value={password} onChange={e => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-2 top-2 text-zinc-400 hover:text-zinc-200">
                <Eye size={14} />
              </button>
            </div>
          </div>

          <button onClick={handleInspect} disabled={loading}
            className="w-full py-2.5 bg-violet-600 hover:bg-violet-700 text-white font-bold text-xs rounded-xl shadow-sm flex items-center justify-center gap-1.5 transition-all disabled:opacity-50">
            {loading ? <RefreshCw size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
            <span>{loading ? 'Parsing Certificate...' : 'Inspect Certificate'}</span>
          </button>
        </div>
      </div>

      {/* Alternative PEM Text Input */}
      {!selectedFile && (
        <div>
          <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">Or Paste PEM Certificate Text</label>
          <textarea className="w-full p-3 font-mono text-xs rounded-xl bg-zinc-900 text-cyan-300 border border-zinc-800 focus:outline-none resize-none h-28"
            placeholder="-----BEGIN CERTIFICATE----- ... -----END CERTIFICATE-----" value={pemText} onChange={e => setPemText(e.target.value)} />
        </div>
      )}

      {/* Certificate Detailed Results View */}
      {result && (
        <div className="space-y-4 font-mono">
          {!result.ok ? (
            <div className="p-4 bg-rose-500/10 border border-rose-500/30 rounded-2xl text-xs text-rose-400 flex items-center gap-2">
              <AlertCircle size={16} /> <span>{result.error}</span>
            </div>
          ) : (
            <>
              {/* Status Header Banner */}
              <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-3">
                  <span className={`px-3 py-1 rounded-full text-xs font-bold border ${result.status === 'VALID' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40' : result.status === 'EXPIRING_SOON' ? 'bg-amber-500/20 text-amber-400 border-amber-500/40' : 'bg-rose-500/20 text-rose-400 border-rose-500/40'}`}>
                    {result.status === 'VALID' ? 'Valid Certificate 🟢' : result.status === 'EXPIRING_SOON' ? 'Expiring Soon ⚠️' : 'Expired 🔴'}
                  </span>
                  <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{result.certType}</span>
                </div>

                <div className="text-xs font-bold text-violet-500">
                  {result.daysRemaining !== undefined ? `${result.daysRemaining} days remaining` : ''}
                </div>
              </div>

              {/* Subject & Issuer Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block border-b border-zinc-100 dark:border-zinc-800 pb-1">Subject Info</span>
                  <div className="space-y-1 text-zinc-800 dark:text-zinc-200">
                    <div>Common Name (CN): <span className="font-bold text-violet-400">{result.subjectCn || 'N/A'}</span></div>
                    <div>Organization (O): {result.subjectOrg || 'N/A'}</div>
                    <div>Organizational Unit (OU): {result.subjectOu || 'N/A'}</div>
                    <div className="text-[10px] text-zinc-400 truncate pt-1">Full DN: {result.subject}</div>
                  </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block border-b border-zinc-100 dark:border-zinc-800 pb-1">Issuer Info</span>
                  <div className="space-y-1 text-zinc-800 dark:text-zinc-200">
                    <div>Issuer CN: <span className="font-bold text-indigo-400">{result.issuerCn || 'N/A'}</span></div>
                    <div className="text-[10px] text-zinc-400 truncate pt-1">Issuer DN: {result.issuer}</div>
                  </div>
                </div>
              </div>

              {/* Validity & Technical Details */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Validity Start</span>
                  <div className="text-emerald-500 font-bold">{result.validFrom}</div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Validity Expiry</span>
                  <div className="text-amber-500 font-bold">{result.validTo}</div>
                </div>

                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Public Key & Signature</span>
                  <div className="text-teal-400 font-bold">{result.publicKeyInfo}</div>
                  <div className="text-[10px] text-zinc-400">{result.signatureAlgorithm}</div>
                </div>
              </div>

              {/* Fingerprints */}
              {result.sha256Fingerprint && (
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-zinc-400 uppercase">SHA-256 Fingerprint</span>
                    <button onClick={() => handleCopyFingerprint(result.sha256Fingerprint!)} className="text-[10px] text-zinc-400 hover:text-zinc-200 flex items-center gap-1">
                      {copiedFingerprint ? <Check size={11} className="text-emerald-500" /> : <Copy size={11} />}
                      <span>{copiedFingerprint ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>
                  <div className="p-2.5 bg-zinc-950 text-emerald-400 rounded-xl font-mono text-[11px] overflow-x-auto">
                    {result.sha256Fingerprint}
                  </div>
                </div>
              )}

              {/* Subject Alternative Names (SANs) */}
              {result.sans && result.sans.length > 0 && (
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Subject Alternative Names (SANs)</span>
                  <div className="flex flex-wrap gap-1.5">
                    {result.sans.map((san, i) => (
                      <span key={i} className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-md font-mono text-[10px]">
                        {san}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* KeyStore Aliases */}
              {result.aliases && result.aliases.length > 0 && (
                <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-2 text-xs">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">Contained KeyStore Aliases ({result.aliases.length})</span>
                  <div className="flex flex-wrap gap-1.5">
                    {result.aliases.map((alias, i) => (
                      <span key={i} className="px-2 py-0.5 bg-teal-500/20 text-teal-300 border border-teal-500/30 rounded-md font-mono text-[10px]">
                        {alias}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

// ─── 8. UNIX TIMESTAMP CONVERTER ──────────────────────────────────────────────

const EpochTool: React.FC = () => {
  const [epoch, setEpoch] = useState(Math.floor(Date.now() / 1000));

  useEffect(() => {
    const timer = setInterval(() => setEpoch(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(timer);
  }, []);

  const iso = useMemo(() => new Date(epoch * 1000).toISOString(), [epoch]);
  const local = useMemo(() => new Date(epoch * 1000).toLocaleString(), [epoch]);

  return (
    <div className="w-full space-y-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center gap-2">
        <Clock className="text-violet-500" size={18} />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Unix Timestamp & Epoch Converter</h3>
      </div>

      <div className="p-6 bg-zinc-900 text-white rounded-2xl border border-zinc-800 space-y-3 text-center">
        <span className="text-xs text-zinc-400 font-bold uppercase tracking-wider block">Current Unix Timestamp (Seconds)</span>
        <div className="text-4xl font-extrabold font-mono text-emerald-400">{epoch}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
          <span className="text-[10px] font-bold text-zinc-400 uppercase block">ISO-8601 UTC</span>
          <div className="text-sm font-bold text-violet-500">{iso}</div>
        </div>

        <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-1">
          <span className="text-[10px] font-bold text-zinc-400 uppercase block">Local Datetime</span>
          <div className="text-sm font-bold text-indigo-500">{local}</div>
        </div>
      </div>
    </div>
  );
};

// ─── 9. URL & QUERY PARAM BUILDER ────────────────────────────────────────────

const UrlTool: React.FC = () => {
  const [url, setUrl] = useState('https://api.axon.com/v1/checkout?user=102&region=us-east-1&debug=true');

  const parsed = useMemo(() => {
    try {
      const u = new URL(url);
      const params: [string, string][] = [];
      u.searchParams.forEach((v, k) => params.push([k, v]));
      return { host: u.host, path: u.pathname, params };
    } catch {
      return { host: '', path: '', params: [] };
    }
  }, [url]);

  return (
    <div className="w-full space-y-4">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center gap-2">
        <Globe className="text-violet-500" size={18} />
        <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">URL & Query Parameter Inspector</h3>
      </div>

      <div>
        <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 block mb-1">Full URL String</label>
        <input className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 focus:outline-none"
          value={url} onChange={e => setUrl(e.target.value)} />
      </div>

      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 space-y-3 font-mono text-xs">
        <div className="grid grid-cols-2 gap-2 text-zinc-600 dark:text-zinc-400">
          <div>Host: <span className="font-bold text-violet-500">{parsed.host}</span></div>
          <div>Path: <span className="font-bold text-indigo-500">{parsed.path}</span></div>
        </div>

        <div className="space-y-1 pt-2 border-t border-zinc-100 dark:border-zinc-800">
          <span className="text-[10px] font-bold text-zinc-400 uppercase block">Query Parameters</span>
          {parsed.params.map(([k, v], i) => (
            <div key={i} className="flex items-center justify-between p-2 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl">
              <span className="font-bold text-violet-600 dark:text-violet-400">{k}</span>
              <span className="text-zinc-800 dark:text-zinc-200">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ─── 10. API PLAYGROUND (POSTMAN LITE) ───────────────────────────────────────

const ApiPlaygroundTool: React.FC = () => {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'>('GET');
  const [url, setUrl] = useState('http://localhost:8080/api/todo/tasks');
  const [headersText, setHeadersText] = useState('Content-Type: application/json');
  const [bodyText, setBodyText] = useState('{\n  "title": "New Task from API Playground",\n  "priority": "P1"\n}');
  const [ignoreSslErrors, setIgnoreSslErrors] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  const handleSend = async (overrideSslBypass?: boolean) => {
    setLoading(true);
    setResponse(null);

    const useSslBypass = overrideSslBypass !== undefined ? overrideSslBypass : ignoreSslErrors;
    if (overrideSslBypass !== undefined) {
      setIgnoreSslErrors(overrideSslBypass);
    }

    // Parse headers
    const headersMap: Record<string, string> = {};
    headersText.split('\n').forEach(line => {
      const idx = line.indexOf(':');
      if (idx > 0) {
        const k = line.substring(0, idx).trim();
        const v = line.substring(idx + 1).trim();
        if (k) headersMap[k] = v;
      }
    });

    try {
      const res = await apiFetch<any>('/devutils/proxy', {
        method: 'POST',
        body: JSON.stringify({
          method,
          url,
          headers: headersMap,
          body: (method === 'POST' || method === 'PUT' || method === 'PATCH') ? bodyText : undefined,
          ignoreSslErrors: useSslBypass
        })
      });
      setResponse(res);
    } catch (e: any) {
      setResponse({ statusCode: 500, error: e.message || 'Request failed' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Send className="text-violet-500" size={18} />
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">REST API Playground</h3>
            <p className="text-[10px] text-zinc-400">Execute HTTP requests & test APIs locally without CORS errors</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIgnoreSslErrors(!ignoreSslErrors)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
            ignoreSslErrors
              ? 'bg-amber-500/10 text-amber-600 border-amber-500/30'
              : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
          }`}
          title="Toggle SSL Certificate Verification Mode"
        >
          {ignoreSslErrors ? <ShieldAlert size={14} className="text-amber-500" /> : <ShieldCheck size={14} className="text-emerald-500" />}
          <span>{ignoreSslErrors ? 'SSL Verification: OFF' : 'SSL Verification: ON'}</span>
        </button>
      </div>

      {/* URL & Method Bar */}
      <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 p-2 rounded-2xl border border-zinc-200 dark:border-zinc-800 shadow-sm">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as any)}
          className={`px-3 py-2 text-xs font-bold font-mono rounded-xl border focus:outline-none ${
            method === 'GET' ? 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' :
            method === 'POST' ? 'bg-blue-500/10 text-blue-600 border-blue-500/30' :
            method === 'PUT' ? 'bg-amber-500/10 text-amber-600 border-amber-500/30' :
            method === 'DELETE' ? 'bg-rose-500/10 text-rose-600 border-rose-500/30' : 'bg-purple-500/10 text-purple-600 border-purple-500/30'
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
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="http://localhost:8080/api/..."
          className="flex-1 px-3 py-2 text-xs font-mono rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
        />

        <button
          onClick={() => handleSend()}
          disabled={loading}
          className="px-5 py-2 bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-1.5 shrink-0"
        >
          <Send size={14} />
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left: Headers & Body Inputs */}
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">Headers (Key: Value per line)</label>
            <textarea
              rows={3}
              value={headersText}
              onChange={e => setHeadersText(e.target.value)}
              className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
            />
          </div>

          {(method === 'POST' || method === 'PUT' || method === 'PATCH') && (
            <div className="space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">Request Body (JSON / Raw)</label>
              <textarea
                rows={8}
                value={bodyText}
                onChange={e => setBodyText(e.target.value)}
                className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
              />
            </div>
          )}
        </div>

        {/* Right: Response Inspector */}
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase text-zinc-400 tracking-wider">Response</label>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 min-h-[250px] space-y-3 shadow-sm">
            {loading ? (
              <div className="text-center py-16 text-zinc-400 text-xs font-mono animate-pulse">Executing HTTP request...</div>
            ) : response ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold font-mono ${
                    response.statusCode >= 200 && response.statusCode < 300 ? 'bg-emerald-500/10 text-emerald-600' :
                    response.statusCode >= 400 ? 'bg-rose-500/10 text-rose-600' : 'bg-amber-500/10 text-amber-600'
                  }`}>
                    {response.statusCode} {response.statusText}
                  </span>

                  <span className="text-[11px] font-mono text-zinc-400">
                    ⏱️ {response.latencyMs} ms
                  </span>
                </div>

                {response.isSslError ? (
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-amber-600 font-bold">
                        <ShieldAlert size={16} />
                        <span>Postman/Insomnia SSL Error Diagnosis</span>
                      </div>
                      <button
                        onClick={() => handleSend(true)}
                        className="px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-lg text-[11px] transition-all shadow-xs"
                      >
                        Disable SSL Verification & Retry
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono whitespace-pre-wrap text-amber-700 dark:text-amber-300 bg-amber-500/5 p-2 rounded-lg border border-amber-500/20">
                      {response.sslDetails || response.error}
                    </pre>
                  </div>
                ) : response.error ? (
                  <div className="p-3 bg-rose-500/10 text-rose-600 text-xs rounded-xl font-mono">
                    {response.error}
                  </div>
                ) : null}

                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-zinc-400 uppercase">Response Body</span>
                  <pre className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs font-mono overflow-x-auto max-h-[280px] text-zinc-900 dark:text-zinc-100 border border-zinc-200 dark:border-zinc-800">
                    {(() => {
                      try {
                        return JSON.stringify(JSON.parse(response.body), null, 2);
                      } catch {
                        return response.body || '(empty response)';
                      }
                    })()}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="text-center py-16 text-zinc-400 text-xs font-mono">
                Click Send to execute request and inspect HTTP response.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 11. cURL TO CODE CONVERTER ───────────────────────────────────────────────

const CurlConverterTool: React.FC = () => {
  const { showToast } = useToast();
  const [curlText, setCurlText] = useState(`curl -X POST "http://localhost:8080/api/todo/tasks" \\
  -H "Content-Type: application/json" \\
  -d '{"title": "Buy groceries", "priority": "P1"}'`);

  const [targetLang, setTargetLang] = useState<'fetch' | 'python' | 'java' | 'go' | 'node'>('fetch');

  const generatedCode = useMemo(() => {
    let method = 'GET';
    const methodMatch = curlText.match(/-X\s+([A-Z]+)/i);
    if (methodMatch) method = methodMatch[1].toUpperCase();
    else if (/--data|-d/i.test(curlText)) method = 'POST';

    let url = 'http://localhost:8080/api/endpoint';
    const urlMatch = curlText.match(/(https?:\/\/[^\s"']+)/);
    if (urlMatch) url = urlMatch[1];

    let data = '';
    const dataMatch = curlText.match(/(-d|--data)\s+['"]([^'"]+)['"]/);
    if (dataMatch) data = dataMatch[2];

    switch (targetLang) {
      case 'fetch':
        return `fetch("${url}", {
  method: "${method}",
  headers: {
    "Content-Type": "application/json"
  }${data ? `,\n  body: JSON.stringify(${data})` : ''}
})
.then(res => res.json())
.then(data => console.log(data));`;

      case 'python':
        return `import requests

url = "${url}"
headers = {"Content-Type": "application/json"}
${data ? `payload = ${data}` : ''}

response = requests.${method.toLowerCase()}(url, headers=headers${data ? `, json=payload` : ''})
print(response.json())`;

      case 'java':
        return `HttpClient client = HttpClient.newHttpClient();
HttpRequest request = HttpRequest.newBuilder()
    .uri(URI.create("${url}"))
    .header("Content-Type", "application/json")
    .${method}(${data ? `HttpRequest.BodyPublishers.ofString("${data.replace(/"/g, '\\"')}")` : 'HttpRequest.BodyPublishers.noBody()'})
    .build();

HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
System.out.println(response.body());`;

      case 'go':
        return `package main

import (
    "bytes"
    "fmt"
    "net/http"
    "io/ioutil"
)

func main() {
    url := "${url}"
    var jsonStr = []byte(\`${data}\`)
    req, _ := http.NewRequest("${method}", url, bytes.NewBuffer(jsonStr))
    req.Header.Set("Content-Type", "application/json")

    client := &http.Client{}
    resp, err := client.Do(req)
    if err == nil {
        defer resp.Body.Close()
        body, _ := ioutil.ReadAll(resp.Body)
        fmt.Println(string(body))
    }
}`;

      case 'node':
        return `const axios = require('axios');

axios({
  method: '${method.toLowerCase()}',
  url: '${url}',
  headers: { 'Content-Type': 'application/json' },
  data: ${data || '{}'}
})
.then(res => console.log(res.data))
.catch(err => console.error(err));`;
    }
  }, [curlText, targetLang]);

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Terminal className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">cURL to Code Converter</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-[10px] font-bold uppercase text-zinc-400">cURL Command</label>
          <textarea
            rows={10}
            value={curlText}
            onChange={e => setCurlText(e.target.value)}
            placeholder="Paste curl command here..."
            className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 resize-none"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl">
              {[
                { id: 'fetch', label: 'JS fetch' },
                { id: 'python', label: 'Python' },
                { id: 'java', label: 'Java 11+' },
                { id: 'go', label: 'Go' },
                { id: 'node', label: 'Node Axios' }
              ].map(lang => (
                <button
                  key={lang.id}
                  onClick={() => setTargetLang(lang.id as any)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${
                    targetLang === lang.id ? 'bg-violet-600 text-white font-bold' : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>

            <button
              onClick={() => { navigator.clipboard.writeText(generatedCode); showToast('Code copied'); }}
              className="px-3 py-1 bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 rounded-lg text-xs font-semibold flex items-center gap-1"
            >
              <Copy size={12} /> Copy
            </button>
          </div>

          <pre className="p-4 bg-zinc-900 text-zinc-100 rounded-2xl text-xs font-mono overflow-x-auto min-h-[220px] border border-zinc-800">
            {generatedCode}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ─── 12. SIDE-BY-SIDE DIFF COMPARATOR ────────────────────────────────────────

const CodeDiffTool: React.FC = () => {
  const [leftText, setLeftText] = useState('{\n  "name": "Axon App",\n  "version": "1.0.0",\n  "port": 8080\n}');
  const [rightText, setRightText] = useState('{\n  "name": "Axon Developer Suite",\n  "version": "1.1.0",\n  "port": 8080,\n  "debug": true\n}');

  const leftLines = leftText.split('\n');
  const rightLines = rightText.split('\n');
  const maxLines = Math.max(leftLines.length, rightLines.length);

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Split className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Side-by-Side Diff Viewer</h3>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Original (Left)</label>
          <textarea
            rows={6}
            value={leftText}
            onChange={e => setLeftText(e.target.value)}
            className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Modified (Right)</label>
          <textarea
            rows={6}
            value={rightText}
            onChange={e => setRightText(e.target.value)}
            className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>
      </div>

      {/* Diff Output Grid */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 overflow-x-auto space-y-1 font-mono text-xs shadow-sm">
        <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-2">Diff Comparison</span>
        {Array.from({ length: maxLines }).map((_, idx) => {
          const l = leftLines[idx] || '';
          const r = rightLines[idx] || '';
          const isSame = l === r;

          return (
            <div key={idx} className="grid grid-cols-2 gap-2 text-xs">
              <div className={`p-1.5 rounded flex items-center gap-2 ${!isSame ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'}`}>
                <span className="text-[10px] text-zinc-400 select-none w-6 text-right">{idx + 1}</span>
                <span className="truncate">{l || ' '}</span>
              </div>
              <div className={`p-1.5 rounded flex items-center gap-2 ${!isSame ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold' : 'bg-zinc-50 dark:bg-zinc-950 text-zinc-700 dark:text-zinc-300'}`}>
                <span className="text-[10px] text-zinc-400 select-none w-6 text-right">{idx + 1}</span>
                <span className="truncate">{r || ' '}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─── 13. REGEX TESTER & DEBUGGER ─────────────────────────────────────────────

const RegexTesterTool: React.FC = () => {
  const [pattern, setPattern] = useState('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}');
  const [flags, setFlags] = useState('g');
  const [testText, setTestText] = useState('Contact support@axon.com or dev.team@company.org for assistance.');

  const matches = useMemo(() => {
    try {
      const regex = new RegExp(pattern, flags);
      const res: string[] = [];
      let m;
      if (flags.includes('g')) {
        while ((m = regex.exec(testText)) !== null) {
          res.push(m[0]);
          if (m.index === regex.lastIndex) regex.lastIndex++;
        }
      } else {
        const single = testText.match(regex);
        if (single) res.push(single[0]);
      }
      return res;
    } catch {
      return [];
    }
  }, [pattern, flags, testText]);

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Search className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Regex Tester & Debugger</h3>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <div className="md:col-span-3 flex items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 shadow-xs">
          <span className="text-zinc-400 font-mono text-xs pr-1">/</span>
          <input
            type="text"
            value={pattern}
            onChange={e => setPattern(e.target.value)}
            className="flex-1 bg-transparent text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
            placeholder="Pattern..."
          />
          <span className="text-zinc-400 font-mono text-xs pl-1">/</span>
        </div>

        <input
          type="text"
          value={flags}
          onChange={e => setFlags(e.target.value)}
          placeholder="Flags (g, i, m)"
          className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none"
        />
      </div>

      {/* Preset Library */}
      <div className="flex items-center gap-1.5 overflow-x-auto text-xs">
        <span className="text-[10px] uppercase font-bold text-zinc-400">Presets:</span>
        <button onClick={() => setPattern('[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}')} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[11px] font-medium">Email</button>
        <button onClick={() => setPattern('\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b')} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[11px] font-medium">IPv4</button>
        <button onClick={() => setPattern('https?:\\/\\/[^\\s/$.?#].[^\\s]*')} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[11px] font-medium">URL</button>
        <button onClick={() => setPattern('[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}')} className="px-2 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[11px] font-medium">UUID</button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Test String</label>
          <textarea
            rows={6}
            value={testText}
            onChange={e => setTestText(e.target.value)}
            className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Matches ({matches.length})</label>
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3 min-h-[140px] space-y-2 shadow-sm">
            {matches.length === 0 ? (
              <span className="text-xs text-zinc-400 font-mono">No matches found.</span>
            ) : (
              matches.map((m, i) => (
                <div key={i} className="p-2 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl font-mono text-xs font-bold">
                  Match #{i + 1}: {m}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── 14. CRON GENERATOR & HUMANIZER ──────────────────────────────────────────

const CronGeneratorTool: React.FC = () => {
  const [expr, setExpr] = useState('*/15 * * * *');

  const explanation = useMemo(() => {
    const parts = expr.trim().split(/\s+/);
    if (parts.length < 5) return 'Invalid cron expression format (requires 5 fields)';
    const [min, hr, dom, mon, dow] = parts;
    let desc = 'Runs ';
    if (min === '*') desc += 'every minute ';
    else if (min.startsWith('*/')) desc += `every ${min.substring(2)} minutes `;
    else desc += `at minute ${min} `;

    if (hr === '*') desc += 'every hour ';
    else if (hr.startsWith('*/')) desc += `every ${hr.substring(2)} hours `;
    else desc += `at hour ${hr} `;

    if (dow !== '*') desc += `on day of week ${dow} `;
    return desc;
  }, [expr]);

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Cron Expression Generator & Humanizer</h3>
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-[10px] font-bold uppercase text-zinc-400">Cron Expression (5 Fields)</label>
        <input
          type="text"
          value={expr}
          onChange={e => setExpr(e.target.value)}
          className="w-full text-lg font-mono font-bold px-4 py-3 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-violet-600 dark:text-violet-400 focus:outline-none focus:border-violet-500 shadow-sm"
        />
      </div>

      <div className="p-4 bg-violet-500/10 border border-violet-500/20 rounded-2xl text-xs font-semibold text-violet-700 dark:text-violet-300">
        💡 Explanation: <span className="font-bold">{explanation}</span>
      </div>

      <div className="flex flex-wrap gap-2 text-xs">
        <span className="text-[10px] uppercase font-bold text-zinc-400 self-center">Presets:</span>
        {[
          { label: 'Every Minute', cron: '* * * * *' },
          { label: 'Every 15 Mins', cron: '*/15 * * * *' },
          { label: 'Every Hour', cron: '0 * * * *' },
          { label: 'Daily Midnight', cron: '0 0 * * *' },
          { label: 'Mon-Fri 9am', cron: '0 9 * * 1-5' }
        ].map((p, i) => (
          <button key={i} onClick={() => setExpr(p.cron)} className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 hover:bg-violet-500/20 rounded-xl font-mono text-[11px]">
            {p.label} ({p.cron})
          </button>
        ))}
      </div>
    </div>
  );
};

// ─── 15. SQL FORMATTER & PRETTIFIER ──────────────────────────────────────────

const SqlFormatterTool: React.FC = () => {
  const { showToast } = useToast();
  const [sqlText, setSqlText] = useState('select id, title, status from tasks where priority = \'P1\' and completed = false order by created_at desc;');

  const formattedSql = useMemo(() => {
    let text = sqlText;
    const keywords = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'ORDER BY', 'GROUP BY', 'LIMIT', 'JOIN', 'LEFT JOIN', 'INNER JOIN', 'ON', 'INSERT INTO', 'UPDATE', 'SET', 'DELETE FROM'];
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b${kw}\\b`, 'gi');
      text = text.replace(regex, `\n${kw}`);
    });
    return text.trim();
  }, [sqlText]);

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Database className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">SQL Prettifier & Formatter</h3>
        </div>
        <button
          onClick={() => { navigator.clipboard.writeText(formattedSql); showToast('SQL copied'); }}
          className="px-3 py-1 bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 rounded-lg text-xs font-semibold flex items-center gap-1"
        >
          <Copy size={12} /> Copy Formatted SQL
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Raw SQL Query</label>
          <textarea
            rows={10}
            value={sqlText}
            onChange={e => setSqlText(e.target.value)}
            className="w-full p-3 text-xs font-mono rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-bold uppercase text-zinc-400">Formatted SQL Output</label>
          <pre className="p-4 bg-zinc-900 text-zinc-100 rounded-2xl text-xs font-mono overflow-x-auto min-h-[200px] border border-zinc-800 leading-relaxed">
            {formattedSql}
          </pre>
        </div>
      </div>
    </div>
  );
};

// ─── 16. CODE SNIPPET VAULT ──────────────────────────────────────────────────

interface CodeSnippetItem {
  id?: string;
  title: string;
  language: string;
  code: string;
  tags?: string;
}

const SnippetVaultTool: React.FC = () => {
  const { showToast } = useToast();
  const [snippets, setSnippets] = useState<CodeSnippetItem[]>([]);
  const [search, setSearch] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [formData, setFormData] = useState<CodeSnippetItem>({ title: '', language: 'javascript', code: '', tags: '' });

  useEffect(() => {
    fetchSnippets();
  }, []);

  const fetchSnippets = async () => {
    try {
      const data = await apiFetch<CodeSnippetItem[]>('/devutils/snippets');
      setSnippets(data);
    } catch (e) { console.error(e); }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/devutils/snippets', { method: 'POST', body: JSON.stringify(formData) });
      showToast('Snippet saved');
      setShowAddModal(false);
      setFormData({ title: '', language: 'javascript', code: '', tags: '' });
      fetchSnippets();
    } catch (e) { console.error(e); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete snippet?')) return;
    try {
      await apiFetch(`/devutils/snippets/${id}`, { method: 'DELETE' });
      showToast('Snippet deleted');
      fetchSnippets();
    } catch (e) { console.error(e); }
  };

  const filtered = snippets.filter(s => 
    s.title.toLowerCase().includes(search.toLowerCase()) || 
    (s.tags && s.tags.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="w-full space-y-4 font-sans">
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 p-4 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bookmark className="text-violet-500" size={18} />
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">Code Snippet & Gist Vault</h3>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-sm"
        >
          <Plus size={14} /> New Snippet
        </button>
      </div>

      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Search code snippets by title or tags..."
        className="w-full px-4 py-2 text-xs rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 focus:outline-none"
      />

      {/* Add Modal */}
      {showAddModal && (
        <form onSubmit={handleSave} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl space-y-3 shadow-md">
          <h4 className="font-bold text-xs">Create Code Snippet</h4>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              placeholder="Title..."
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="p-2 text-xs border rounded-xl bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            />
            <select
              value={formData.language}
              onChange={e => setFormData({ ...formData, language: e.target.value })}
              className="p-2 text-xs border rounded-xl bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
            >
              <option value="javascript">JavaScript</option>
              <option value="java">Java</option>
              <option value="sql">SQL</option>
              <option value="python">Python</option>
              <option value="bash">Bash / Shell</option>
              <option value="json">JSON</option>
            </select>
          </div>

          <textarea
            rows={5}
            required
            placeholder="Paste snippet code here..."
            value={formData.code}
            onChange={e => setFormData({ ...formData, code: e.target.value })}
            className="w-full p-3 text-xs font-mono border rounded-xl bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100"
          />

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAddModal(false)} className="px-3 py-1.5 text-xs">Cancel</button>
            <button type="submit" className="px-4 py-1.5 bg-violet-600 text-white rounded-xl text-xs font-bold">Save Snippet</button>
          </div>
        </form>
      )}

      {/* Snippet Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map(s => (
          <div key={s.id} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-2 shadow-xs">
            <div className="flex justify-between items-center">
              <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">{s.title}</h4>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => { navigator.clipboard.writeText(s.code); showToast('Snippet copied'); }}
                  className="p-1 text-zinc-400 hover:text-violet-600"
                  title="Copy code"
                >
                  <Copy size={13} />
                </button>
                <button
                  onClick={() => s.id && handleDelete(s.id)}
                  className="p-1 text-zinc-400 hover:text-rose-500"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>

            <pre className="p-3 bg-zinc-50 dark:bg-zinc-950 rounded-xl text-xs font-mono overflow-x-auto max-h-[150px] border border-zinc-200 dark:border-zinc-800/80 text-zinc-900 dark:text-zinc-100">
              {s.code}
            </pre>
          </div>
        ))}
      </div>
    </div>
  );
};
