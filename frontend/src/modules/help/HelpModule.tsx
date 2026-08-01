import React, { useState } from 'react';
import { 
  HelpCircle, Search, LayoutDashboard, CheckSquare, CreditCard as CardIcon, 
  TrendingUp as StocksIcon, FileText as NotesIcon, Globe, Server, GitBranch, 
  Terminal, Activity, Wrench, Settings as SettingsIcon, Zap, Keyboard,
  BookOpen, CheckCircle2, Info
} from 'lucide-react';

interface ModuleGuide {
  id: string;
  name: string;
  category: 'Overview' | 'Developer Tools' | 'Cloud & Mainframe' | 'Financial & Tasks';
  icon: any;
  summary: string;
  features: string[];
  usage: string[];
  tips: string[];
}

const MODULE_GUIDES: ModuleGuide[] = [
  {
    id: 'dashboard',
    name: 'Dashboard Overview',
    category: 'Overview',
    icon: LayoutDashboard,
    summary: 'The central hub for workspace health, quick actions, recent updates, and active notifications.',
    features: [
      'Workspace Health Indicators across KubeMate, JenX, Zowe, and Lora',
      'Quick Navigation shortcuts to all 12 modules',
      'Top-bar Notification Bell with real-time system alerts',
      'Global Command Palette (Ctrl + K) for instant navigation'
    ],
    usage: [
      'Use Ctrl + K anywhere in Axon to open the Command Palette and switch tools rapidly.',
      'Check system health cards at the top to ensure backend microservice connections are active.',
      'Click the Notification Bell to review live alerts triggered by Lora log pattern rules.'
    ],
    tips: [
      'Toggle dark/light mode instantly using the sun/moon icon in the top header.'
    ]
  },
  {
    id: 'todo',
    name: 'Task Planner',
    category: 'Financial & Tasks',
    icon: CheckSquare,
    summary: 'A task management suite supporting priority levels, due dates, categories, and progress tracking.',
    features: [
      'Priority tags: P1 (High/Red), P2 (Medium/Amber), P3 (Normal/Blue), P4 (Low/Gray)',
      'Category badges (Work, Personal, Finance, Infrastructure)',
      'Due date tracking with overdue and due-today filter tabs',
      'Bulk complete and task filtering'
    ],
    usage: [
      'Click "+ Add Task" to create a task with target due date and priority.',
      'Use filter tabs (All, Pending, Due Today, Overdue, Completed) to focus on urgent tasks.',
      'Click the checkbox next to any task row to mark it complete.'
    ],
    tips: [
      'Tasks are automatically saved in local persistent storage under ~/.axon/todo/tasks.json.'
    ]
  },
  {
    id: 'cards',
    name: 'Credit Cards Tracker',
    category: 'Financial & Tasks',
    icon: CardIcon,
    summary: 'Track credit card limits, due balances, minimum payments, and log payment history.',
    features: [
      'Interactive 3D Credit Card visualizer with chip & brand styling',
      'Due date countdown alerts (High alert when statement due in < 5 days)',
      'Payment logging with automatic balance recalculation',
      'Support for multiple card networks (Visa, Mastercard, Amex, Discover)'
    ],
    usage: [
      'Click "+ Add Card" to enter card details, total credit limit, current due, and due day of month.',
      'Click "Log Payment" on any card to record a payment; the current due updates automatically.',
      'Inspect past payment history records by expanding the card detail drawer.'
    ],
    tips: [
      'Card visuals scale dynamically across screen resolutions from laptops to 48" ultra-wides.'
    ]
  },
  {
    id: 'stocks',
    name: 'Stocks Portfolio',
    category: 'Financial & Tasks',
    icon: StocksIcon,
    summary: 'Track stock trades (BUY/SELL), holdings position, unrealized & realized P&L, and 30 trades/quarter account limits.',
    features: [
      'Account Quota Tracker: Enforces 30 trades per quarter per brokerage account limit',
      'Real-time live stock quotes integration',
      'Holdings position summary calculating average buy price and total invested capital',
      'Realized & Unrealized Profit & Loss (P&L) breakdown charts'
    ],
    usage: [
      'Click "Manage Accounts" to define brokerage accounts (e.g. Zerodha, Groww, Charles Schwab).',
      'Click "+ Record Trade" to log a BUY or SELL transaction with symbol, price, quantity, and date.',
      'Check the Quarterly Quota progress bar to ensure trade counts remain under 30 trades/quarter.'
    ],
    tips: [
      'Use the search bar to filter trades by ticker symbol (e.g., RELIANCE, AAPL, NVDA).'
    ]
  },
  {
    id: 'notes',
    name: 'Notebook & Stickies',
    category: 'Financial & Tasks',
    icon: NotesIcon,
    summary: 'Markdown notebook documentation and interactive drag-and-drop sticky notes.',
    features: [
      'Markdown editor with split-screen live preview',
      'Notebook folder organization and tag filtering',
      'Draggable, color-coded Sticky Notes for quick scratchpad items',
      'Full-text search across notebooks and stickies'
    ],
    usage: [
      'Switch between "Notebooks" and "Sticky Notes" tabs at the top.',
      'In Notebooks, write Markdown code; the rendered preview updates instantly.',
      'In Sticky Notes, click "+ Add Sticky" to spawn a quick memo note.'
    ],
    tips: [
      'Sticky note positions and colors persist across server restarts.'
    ]
  },
  {
    id: 'worldclock',
    name: 'World Clock',
    category: 'Financial & Tasks',
    icon: Globe,
    summary: 'Multi-timezone clock dashboard displaying current local time, daylight status, and time differences.',
    features: [
      'Live clocks for key global financial and tech hubs (IST, EST, PST, GMT, SGT, JST)',
      'Day/Night visual indicators (Sun ☀️ vs Moon 🌙)',
      'Custom timezone adder with alias labels',
      'Time difference offset relative to local time'
    ],
    usage: [
      'Click "+ Add Timezone" to add custom cities or global regions.',
      'Use the reorder handles to organize clocks by priority.'
    ],
    tips: [
      'Clocks tick live with zero CPU overhead using optimized React timers.'
    ]
  },
  {
    id: 'kubemate',
    name: 'KubeMate',
    category: 'Cloud & Mainframe',
    icon: Server,
    summary: 'Kubernetes cluster management suite featuring cluster safety controls, resource tree explorer, live streaming logs, and manifest editor.',
    features: [
      '🛡️ Cluster Safety Mode: Strict Read-Only Mode vs Read-Write (Confirmation Guard)',
      'Resource Tree Explorer across Workloads, Network, Storage, Config, and RBAC',
      '📡 Live Streaming Container Logs (kubectl logs -f) with search & .log file download',
      '📝 Live Manifest Spec Editor with dry-run apply guard modal',
      '⚡ Quick Pod Action Toolbar (Describe, YAML, Logs, Restart, Copy Pod IP)'
    ],
    usage: [
      'Select active cluster profile and target namespace from the sidebar selector.',
      'Browse cluster resources (Pods, Deployments, Services, ConfigMaps, Ingresses) in the Explorer.',
      'Click "Logs" on any pod row to open the live streaming container log viewer.',
      'Any modifying action (delete pod, rollout restart, apply YAML) in Read-Write mode automatically triggers the Safety Guard Modal with impact explanation.'
    ],
    tips: [
      'Toggle Safety Mode directly in the cluster profile card under the Contexts tab.'
    ]
  },
  {
    id: 'jenx',
    name: 'JenX',
    category: 'Cloud & Mainframe',
    icon: GitBranch,
    summary: 'Jenkins job runner, parameter builder, multi-job sequence orchestrator, and console log viewer.',
    features: [
      'Job Runner: Trigger Jenkins builds with custom parameters',
      'Multi-Job Sequences: Define sequential pipeline workflows (e.g. Build → Test → Deploy)',
      'Live Build Console Log viewer with colorized status badges',
      'Jenkins server connection profile manager'
    ],
    usage: [
      'Configure Jenkins URL and API credentials in the Profiles tab.',
      'Select a job in the Jobs tab, input build parameters, and click "Build Now".',
      'Create multi-job pipelines under the Sequences tab to run automated build pipelines.'
    ],
    tips: [
      'Console log viewer auto-scrolls to live build output as Jenkins executes.'
    ]
  },
  {
    id: 'zowe',
    name: 'Zowe Mainframe',
    category: 'Cloud & Mainframe',
    icon: Terminal,
    summary: 'IBM Mainframe dataset browser, USS file explorer, and JCL job status viewer via Zowe CLI & z/OS REST APIs.',
    features: [
      'Dataset Explorer: Browse & view Sequential and Partitioned Datasets (PDS/PS)',
      'USS File Explorer: Inspect z/OS Unix System Services file directories',
      'JCL Job Runner: Submit JCL jobs and view output spool files (JOBID, MAXCC)',
      'Zowe profile authentication manager'
    ],
    usage: [
      'Set up Zowe CLI credentials (host, port, user, password) in the Profiles tab.',
      'In Datasets tab, enter dataset pattern (e.g., USER.PROCLIB) to browse files.',
      'In Jobs tab, submit JCL code directly to z/OS and inspect execution return codes.'
    ],
    tips: [
      'Dataset content viewer automatically formats fixed-block (FB) records for easy reading.'
    ]
  },
  {
    id: 'lora',
    name: 'Lora Log Analytics',
    category: 'Cloud & Mainframe',
    icon: Activity,
    summary: 'EKS microservice log analytics suite with live streaming, log pattern alert rules, and multi-format exporting.',
    features: [
      '📡 Live EKS Pod Log Streamer with region and namespace filters',
      '🔔 Log Pattern Alert Rules Editor: Define regex rules to trigger in-app alerts',
      '📜 Multi-format Log Exporter: Download log streams as .JSON, .CSV, or .LOG',
      '📊 Log Volume & Error Density Histogram Bar Chart',
      '🔍 JSON Log Tree Explorer: Expand structured JSON logs with 1-click field filters'
    ],
    usage: [
      'Select target EKS profile, namespace, and microservice pods under the Log Explorer tab.',
      'Click "Start Stream" to monitor live log feeds across pods.',
      'Define regex rules under "Alert Rules" to receive top-bar notifications whenever critical errors occur.',
      'Use the Export buttons (.JSON, .CSV, .LOG) to download log evidence for incident reports.'
    ],
    tips: [
      'Click any dd.trace-id badge on a log line to filter correlated logs across microservices.'
    ]
  },
  {
    id: 'devutils',
    name: 'Dev Utils',
    category: 'Developer Tools',
    icon: Wrench,
    summary: 'Essential developer utilities including JSON Formatter, JWT Debugger, Base64 Encoder, Hash Generator, and Code Prettifier.',
    features: [
      'JSON Formatter & Validator: Pretty-print, minify, and validate JSON syntax',
      'JWT Decoder: Decode JWT tokens, inspect claims, expiration time, and headers',
      'Base64 Encoder / Decoder for text and binary payloads',
      'Hash Generator: Compute MD5, SHA-1, SHA-256, SHA-512 hashes',
      'Code Prettifier supporting HTML, CSS, JavaScript, TypeScript, SQL, and XML'
    ],
    usage: [
      'Select the desired utility tool tab at the top.',
      'Paste input data into the left pane; formatted output renders instantly on the right.',
      'Click "Copy Result" to copy output to clipboard.'
    ],
    tips: [
      'JWT Decoder automatically displays token status (Valid vs Expired 🔴).'
    ]
  },
  {
    id: 'settings',
    name: 'Settings & Backup',
    category: 'Overview',
    icon: SettingsIcon,
    summary: 'Application theme customizer, accent color selector, and 1-click ZIP backup export & restore.',
    features: [
      'Theme Mode Selector: Dark Mode, Light Mode, or System Preference',
      'Accent Color Palette: Purple, Blue, Teal, Rose, Amber',
      '💾 Export Backup ZIP: Package all local ~/.axon/ data into a zip file',
      '📥 Restore Backup ZIP: Import backup zip file to restore user data'
    ],
    usage: [
      'Select your preferred Theme Mode and Accent Color; UI updates instantly.',
      'Click "Export Data Backup (.ZIP)" to download a full snapshot of your workspace data.',
      'To restore workspace data on a new machine, click "Restore Data Backup" and upload your ZIP.'
    ],
    tips: [
      'Backups preserve all tasks, credit cards, stock trades, notes, clocks, and service profiles.'
    ]
  }
];

export function HelpModule() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeGuideId, setActiveGuideId] = useState<string>('dashboard');

  const categories = ['All', 'Overview', 'Financial & Tasks', 'Cloud & Mainframe', 'Developer Tools'];

  const filteredGuides = MODULE_GUIDES.filter(g => {
    const matchesCat = selectedCategory === 'All' || g.category === selectedCategory;
    const matchesSearch = !searchQuery || 
      g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      g.features.some(f => f.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesSearch;
  });

  const activeGuide = MODULE_GUIDES.find(g => g.id === activeGuideId) || MODULE_GUIDES[0];

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b]">
      {/* Top Header */}
      <div className="p-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shrink-0 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-violet-600 flex items-center justify-center shadow-sm">
            <HelpCircle className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white tracking-tight">Axon Documentation & Module Guide</h2>
            <p className="text-xs text-zinc-500">Comprehensive usage instructions and operational guide for all 12 Axon modules</p>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs">
            <Search size={14} className="text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search documentation..."
              className="bg-transparent text-zinc-900 dark:text-white outline-none text-xs w-44 placeholder-zinc-500"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-xl border border-zinc-200 dark:border-zinc-700 text-xs font-semibold">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg transition-all ${selectedCategory === cat ? 'bg-violet-600 text-white shadow-xs' : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'}`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Split-Pane Explorer */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden p-4 gap-4">
        
        {/* Left Sidebar: Module Selector Cards */}
        <div className="w-full md:w-80 shrink-0 bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-y-auto p-2 space-y-1.5 shadow-2xs">
          <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 block px-3 py-1">Select Module ({filteredGuides.length})</span>
          {filteredGuides.map(guide => {
            const Icon = guide.icon;
            const isSelected = activeGuideId === guide.id;
            return (
              <button
                key={guide.id}
                onClick={() => setActiveGuideId(guide.id)}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 border ${
                  isSelected 
                    ? 'bg-violet-50/80 dark:bg-violet-500/10 border-violet-500/50 text-violet-900 dark:text-violet-200 font-bold shadow-xs' 
                    : 'bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800/60 border-transparent text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold truncate">{guide.name}</span>
                    <span className="text-[9px] px-1.5 py-0.2 rounded font-semibold bg-zinc-100 dark:bg-zinc-800 text-zinc-500 shrink-0">{guide.category}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-normal">{guide.summary}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Main Pane: Comprehensive Guide Reader */}
        <div className="flex-1 min-h-0 bg-white dark:bg-zinc-900/80 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-y-auto p-6 shadow-2xs space-y-6">
          
          {/* Header Banner */}
          <div className="flex items-start gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="h-12 w-12 rounded-2xl bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-md">
              <activeGuide.icon size={26} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{activeGuide.name}</h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 dark:bg-violet-500/20 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                  {activeGuide.category}
                </span>
              </div>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">{activeGuide.summary}</p>
            </div>
          </div>

          {/* Core Features */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Zap size={14} className="text-violet-500" /> Key Features & Capabilities
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {activeGuide.features.map((feat, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-800 flex items-start gap-2.5 text-xs text-zinc-800 dark:text-zinc-200">
                  <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                  <span className="font-medium leading-relaxed">{feat}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Usage Instructions */}
          <div className="space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <BookOpen size={14} className="text-violet-500" /> How to Use
            </h4>
            <div className="space-y-2">
              {activeGuide.usage.map((step, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-zinc-50 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-800/60 flex items-start gap-3 text-xs text-zinc-800 dark:text-zinc-200">
                  <span className="h-5 w-5 rounded-full bg-violet-600 text-white font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed font-medium">{step}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tips & Best Practices */}
          <div className="p-4 rounded-2xl bg-violet-500/10 border border-violet-500/20 text-xs space-y-2">
            <h4 className="font-bold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
              <Info size={15} /> Pro Tips & Best Practices
            </h4>
            <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300 font-medium">
              {activeGuide.tips.map((tip, idx) => (
                <li key={idx}>{tip}</li>
              ))}
            </ul>
          </div>

          {/* Global Keyboard Shortcuts Reference */}
          <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
              <Keyboard size={14} className="text-violet-500" /> Global Keyboard Shortcuts Reference
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs font-mono">
              {[
                { keys: 'Ctrl + K', desc: 'Open Command Palette' },
                { keys: 'Ctrl + S', desc: 'Save Active Form' },
                { keys: 'Ctrl + N', desc: 'Create New Item' },
                { keys: 'Ctrl + /', desc: 'Open Shortcuts Sheet' },
                { keys: 'Ctrl + 1..9', desc: 'Switch Navigation Tabs' },
                { keys: 'Esc', desc: 'Close Overlay Modals' },
              ].map((k, idx) => (
                <div key={idx} className="p-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-800/80 border border-zinc-200 dark:border-zinc-700 flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-white font-bold text-[11px]">{k.keys}</span>
                  <span className="text-[11px] text-zinc-500 font-sans">{k.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
