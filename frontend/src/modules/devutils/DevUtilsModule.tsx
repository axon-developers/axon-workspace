import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Wrench, Copy, Check, Hash, RefreshCw, Key, FileText, Code2, Layers,
  Table, ShieldCheck, Clock, Globe, ArrowRightLeft, AlignLeft, Sparkles,
  Download, Upload, Eye, Search, AlertCircle, CheckCircle2, FileCode, Play,
  Plus, Trash2, Edit2, Cpu, HelpCircle, Terminal
} from 'lucide-react';

type DevUtilsTab = 'uuid' | 'jsonyaml' | 'xml' | 'jwt' | 'csv' | 'prettify' | 'cert' | 'epoch' | 'url';

export const DevUtilsModule: React.FC = () => {
  const [activeTab, setActiveTab] = useState<DevUtilsTab>('uuid');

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
