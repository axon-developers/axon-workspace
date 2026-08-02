import React, { useState } from 'react';
import { 
  HelpCircle, Search, LayoutDashboard, CheckSquare, CreditCard as CardIcon, 
  TrendingUp as StocksIcon, FileText as NotesIcon, Globe, Server, GitBranch, 
  Terminal, Activity, Wrench, Settings as SettingsIcon, Zap, Keyboard,
  BookOpen, CheckCircle2, Info, ArrowRight, ShieldCheck, ShieldAlert, Sparkles,
  ExternalLink, Layers, Code2, Folder, RefreshCw, Cpu, Database, Play, Lock, AlertTriangle
} from 'lucide-react';

export interface HelpModuleProps {
  onNavigate?: (tab: string) => void;
}

export interface ControlDetail {
  name: string;
  type: 'Button' | 'Toggle' | 'Select' | 'Input' | 'Badge' | 'Shortcut';
  description: string;
  tip?: string;
}

export interface TutorialStep {
  title: string;
  steps: string[];
  codeOrExample?: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export interface ModuleGuide {
  id: string;
  name: string;
  category: 'Overview' | 'Developer Tools' | 'Cloud & Mainframe' | 'Financial & Tasks';
  icon: any;
  summary: string;
  storagePath: string;
  features: string[];
  controls: ControlDetail[];
  tutorials: TutorialStep[];
  faqs: FaqItem[];
  tips: string[];
}

const MODULE_GUIDES: ModuleGuide[] = [
  {
    id: 'dashboard',
    name: 'Dashboard Overview',
    category: 'Overview',
    icon: LayoutDashboard,
    summary: 'The central command hub for Axon workspace health, navigation, live system alerts, and quick actions.',
    storagePath: '~/.axon/settings/settings.json',
    features: [
      'Workspace Health Indicators across KubeMate, JenX, Zowe, and Lora microservice connections',
      'Quick Navigation shortcuts to all 13 Axon modules',
      'Top-bar Notification Bell with real-time system alerts triggered by log pattern rules',
      'Global Command Palette (Ctrl + K) for rapid keyboard navigation'
    ],
    controls: [
      { name: 'Command Palette (Ctrl + K)', type: 'Shortcut', description: 'Opens global search overlay to switch modules or execute actions instantly from anywhere.' },
      { name: 'Notification Bell', type: 'Button', description: 'Displays live alerts received from background log watchers and system tasks.' },
      { name: 'Theme Mode Switcher', type: 'Toggle', description: 'Toggles between Dark Mode, Light Mode, and System Preference.' },
      { name: 'Module Cards', type: 'Button', description: 'Click any card on the dashboard to jump directly into that tool workspace.' }
    ],
    tutorials: [
      {
        title: 'How to Navigate Rapidly using Command Palette',
        steps: [
          'Press Ctrl + K on Windows/Linux (or Cmd + K on macOS) anywhere in Axon.',
          'Type the name of any module (e.g. "KubeMate", "mReq", "DevUtils", "Stocks").',
          'Use Up/Down arrow keys and hit Enter to jump straight to that workspace.'
        ]
      }
    ],
    faqs: [
      { question: 'Where is Axon data stored on my machine?', answer: 'All data is stored locally under your user home directory: ~/.axon/<module>/.' },
      { question: 'Does Axon require an internet connection?', answer: 'No. Axon runs completely locally. Internet is only used when you connect to remote APIs, Jenkins servers, Kubernetes clusters, or stock price endpoints.' }
    ],
    tips: [
      'Customize your display name and accent color in the Settings module.'
    ]
  },
  {
    id: 'mreq',
    name: 'mReq API Runner & Load Suite',
    category: 'Developer Tools',
    icon: Zap,
    summary: 'Microservice HTTP Request Suite for executing parallel request suites, OAuth 2.0 token injection, CSV data-driven testing, and Postman/Insomnia-style SSL certificate bypass.',
    storagePath: '~/.axon/mreq/sets.json, oauth_profiles.json, csv_templates.json',
    features: [
      '⚡ Parallel & Sequential HTTP Request Suite Execution with worker concurrency slider (1 to 50 threads)',
      '🔒 Postman / Insomnia SSL Certificate Exception Bypass (Ignore SSL Errors for self-signed microservices)',
      '🔑 OAuth 2.0 Profiles: Auto-inject Client Credentials, Password Grant, Static Bearer Tokens, or API Keys',
      '📊 CSV Data-Driven Testing: Parametrize requests with CSV template variables (${username}, ${id})',
      '🔗 Variable Extraction & Chaining: Pass tokens extracted via Regex into subsequent HTTP requests',
      '📦 Workspace Import & Export: Import/Export Postman or Axon collection JSON files'
    ],
    controls: [
      { name: 'Execute Suite Now', type: 'Button', description: 'Launches batch execution for all enabled requests in the active set using configured worker concurrency.' },
      { name: 'Worker Concurrency Slider', type: 'Input', description: 'Adjusts parallel thread count (1-50 threads) for performance load testing.' },
      { name: 'Ignore SSL Errors Checkbox', type: 'Toggle', description: 'Bypasses SSL/TLS certificate validation (PKIX path / self-signed certs) for individual HTTP requests.' },
      { name: 'Disable SSL Verification (Global)', type: 'Toggle', description: 'Postman/Insomnia mode toggle in Settings to trust all HTTPS endpoints application-wide.' },
      { name: 'OAuth Profile Dropdown', type: 'Select', description: 'Attaches a saved OAuth 2.0 profile to automatically inject Authorization header tokens.' },
      { name: 'Extract Var & Regex', type: 'Input', description: 'Captures dynamic fields from response body (e.g. "token":"([^"]+)") for downstream steps.' }
    ],
    tutorials: [
      {
        title: 'How to Run HTTPS Microservices with Self-Signed SSL Certificates',
        steps: [
          'Create or select a Request Set in the left sidebar.',
          'In the HTTP Request item card, check the "SSL: Bypass" / "Ignore SSL Errors" checkbox.',
          'Alternatively, turn on "SSL Certificate Verification: OFF" in Settings to trust all HTTPS endpoints globally.',
          'Click "Execute Suite Now". Axon will connect to untrusted HTTPS servers without throwing PKIX/SSLHandshakeException.'
        ],
        codeOrExample: '// SSL Bypass enables self-signed local microservice testing:\nhttps://localhost:8443/api/v1/users -> HTTP 200 OK'
      },
      {
        title: 'How to Setup CSV Data-Driven Batch Testing',
        steps: [
          'Switch to the "CSV Data Source" tab in your Request Set.',
          'Paste CSV records (e.g. userId, email, role).',
          'Use ${userId} and ${email} inside request URL, headers, or body payload.',
          'Click "Execute Suite Now". Axon will iterate through every CSV row automatically.'
        ],
        codeOrExample: 'userId,email,role\n101,dev1@axon.local,admin\n102,dev2@axon.local,user'
      }
    ],
    faqs: [
      { question: 'Why does my HTTPS request fail with "SSL Certificate Verification Failed"?', answer: 'The target server is using a self-signed or untrusted SSL certificate. Check "Ignore SSL Errors" on the request card or disable SSL verification in Settings.' },
      { question: 'How do OAuth tokens refresh automatically?', answer: 'Click "Fetch Token" under the OAuth Profiles tab. Axon calls the token URL and automatically stores the access token for authorization headers.' }
    ],
    tips: [
      'Use Bulk Edit mode in request headers to quickly paste headers from Chrome DevTools or cURL.'
    ]
  },
  {
    id: 'kubemate',
    name: 'KubeMate Kubernetes Manager',
    category: 'Cloud & Mainframe',
    icon: Server,
    summary: 'Kubernetes cluster operations suite featuring Cluster Safety Guard, multi-namespace resource tree explorer, live streaming pod logs, and manifest spec editor.',
    storagePath: '~/.axon/kubemate/profiles.json, commands.json',
    features: [
      '🛡️ Cluster Safety Mode: Strict Read-Only Mode vs Read-Write Mode with Confirmation Guard Modal',
      '🌳 Resource Tree Explorer: Workloads (Pods, Deployments), Network (Services, Ingresses), Storage (PVCs), Config (ConfigMaps, Secrets)',
      '📡 Live Streaming Container Logs (kubectl logs -f) with auto-scroll and .log file export',
      '📝 Live Manifest Editor with dry-run validation guard before applying changes',
      '⚡ Quick Pod Toolbar: Describe, View YAML, Tail Logs, Rollout Restart, Copy Pod IP'
    ],
    controls: [
      { name: 'Cluster Context Selector', type: 'Select', description: 'Switches between Kubernetes context profiles loaded from ~/.kube/config.' },
      { name: 'Namespace Selector', type: 'Select', description: 'Filters Kubernetes resources by target namespace (or All Namespaces).' },
      { name: 'Cluster Safety Toggle', type: 'Toggle', description: 'Toggles between Read-Only (prevents accidental deletes) and Read-Write (triggers impact guard modal).' },
      { name: 'Tail Pod Logs Button', type: 'Button', description: 'Opens live container log streamer with search filtering and log download.' },
      { name: 'Rollout Restart Button', type: 'Button', description: 'Triggers deployment rollout restart (requires Read-Write safety confirmation).' }
    ],
    tutorials: [
      {
        title: 'How to Tail Live Logs from a Kubernetes Pod',
        steps: [
          'Select your cluster context and target namespace at the top of KubeMate.',
          'Navigate to Workloads -> Pods in the resource tree explorer.',
          'Find your pod and click the "Logs" button on the right action bar.',
          'The log streamer overlay will open, streaming live stdout/stderr logs from the container.',
          'Use the filter input to search for error keywords (e.g. "Exception", "Timeout").'
        ],
        codeOrExample: 'kubectl logs -f pod/auth-service-7f8b9-x4z2 --namespace=production'
      },
      {
        title: 'How Cluster Safety Guard Protects Production Environments',
        steps: [
          'In Read-Only Mode, all destructive actions (delete, restart, apply) are disabled.',
          'Switch to Read-Write Mode in your cluster profile card.',
          'When you click "Delete Pod" or "Apply Manifest", Axon displays the Safety Impact Guard Modal.',
          'Review the affected resource details and type "CONFIRM" to execute the change safely.'
        ]
      }
    ],
    faqs: [
      { question: 'How does KubeMate find my Kubernetes clusters?', answer: 'KubeMate automatically reads your local ~/.kube/config file and displays available context profiles.' },
      { question: 'Can I view secrets in Config & Storage?', answer: 'Yes. Base64 encoded secret data can be decoded with one click inside the secret details drawer.' }
    ],
    tips: [
      'Keep production contexts in Read-Only Safety Mode to eliminate accidental pod deletion risk.'
    ]
  },
  {
    id: 'jenx',
    name: 'JenX Jenkins Pipeline Manager',
    category: 'Cloud & Mainframe',
    icon: GitBranch,
    summary: 'Jenkins REST API build manager, parameter builder, multi-job sequence orchestrator, and live console log viewer.',
    storagePath: '~/.axon/jenx/configs.json, jobs.json, sequences.json, history.json',
    features: [
      '🚀 Jenkins Job Trigger: Execute jobs with String, Boolean, Choice, and Password parameters',
      '🔗 Multi-Job Sequences: Define sequential pipeline workflows (e.g. Build -> Integration Test -> Deploy)',
      '📜 Live Console Log Streamer: Real-time build log tailing with colorized status formatting',
      '🔑 Jenkins Auth Profile Manager: API token & crumb issuer authentication with SSL certificate support'
    ],
    controls: [
      { name: 'Build Now Button', type: 'Button', description: 'Triggers Jenkins job execution with user-defined parameters.' },
      { name: 'Run Sequence Button', type: 'Button', description: 'Executes a multi-job automated workflow pipeline.' },
      { name: 'Console Log View Button', type: 'Button', description: 'Opens live build output console streamer.' },
      { name: 'Test Jenkins Connection', type: 'Button', description: 'Verifies URL and API token credentials against /api/json.' }
    ],
    tutorials: [
      {
        title: 'How to Build & Run Multi-Job Pipeline Sequences',
        steps: [
          'Navigate to the Sequences tab in JenX.',
          'Click "+ Create Sequence" and name your pipeline (e.g. "Nightly Release Suite").',
          'Add steps: Step 1 = Build Job, Step 2 = Integration Test Job, Step 3 = Deployment Job.',
          'Map dynamic parameters using template tags: {{step1.BUILD_NUMBER}}.',
          'Click "Run Sequence". JenX executes each job in order, failing early if any step fails.'
        ]
      }
    ],
    faqs: [
      { question: 'Why does JenX fail connecting to Jenkins HTTPS?', answer: 'If your Jenkins server uses a self-signed SSL certificate, enable "Disable SSL Certificate Verification" in Axon Settings.' },
      { question: 'Do I need a CSRF crumb?', answer: 'API Token authentication bypasses CSRF crumb requirement automatically.' }
    ],
    tips: [
      'Console log viewer auto-scrolls as Jenkins emits live build logs.'
    ]
  },
  {
    id: 'zowe',
    name: 'Zowe Mainframe Workstation',
    category: 'Cloud & Mainframe',
    icon: Terminal,
    summary: 'IBM z/OS Mainframe dataset browser, USS file explorer, and JCL job status viewer powered by Zowe CLI & z/OS REST APIs.',
    storagePath: '~/.axon/zowe/profiles.json',
    features: [
      '📁 Dataset Explorer: Browse Sequential (PS) & Partitioned Datasets (PDS/PDS-E) with member editor',
      '🌐 USS File Explorer: Navigate z/OS Unix System Services directory trees and view USS files',
      '⚙️ JCL Job Runner: Submit JCL code directly to JES2/JES3 and view job status (JOBID, MAXCC)',
      '📜 Spool File Viewer: Inspect SYSPRINT, JESYSMSG, and JESMSGLOG spool outputs'
    ],
    controls: [
      { name: 'Fetch Datasets Button', type: 'Button', description: 'Queries z/OS datasets matching HLQ pattern (e.g. USER.PROCLIB).' },
      { name: 'Submit JCL Button', type: 'Button', description: 'Submits JCL code to z/OS JES job queue.' },
      { name: 'Spool Output Viewer', type: 'Button', description: 'Displays mainframe spool logs and step execution return codes (MAXCC 0000).' }
    ],
    tutorials: [
      {
        title: 'How to Submit a JCL Job to IBM z/OS',
        steps: [
          'Configure your z/OS z/OSMF / Zowe CLI profile under the Profiles tab.',
          'Navigate to the Jobs tab and paste your JCL script.',
          'Click "Submit JCL". Zowe will submit the job to JES.',
          'Axon returns the assigned JOBID (e.g. JOB01234) and execution result (MAXCC 0000 = Success).'
        ],
        codeOrExample: '//MYJOB    JOB (ACCT),\'MAIN FRAME\',CLASS=A,MSGCLASS=X\n//STEP1    EXEC PGM=IEFBR14'
      }
    ],
    faqs: [
      { question: 'What does MAXCC 0000 mean?', answer: 'MAXCC 0000 indicates the z/OS job completed successfully with zero error condition code.' }
    ],
    tips: [
      'Axon automatically formats Fixed-Block (FB 80) dataset records for clean reading.'
    ]
  },
  {
    id: 'lora',
    name: 'Lora EKS Log Analytics & Tracing',
    category: 'Cloud & Mainframe',
    icon: Activity,
    summary: 'EKS microservice log analytics suite featuring live multi-pod streaming, regex alert rules, trace waterfall viewer, and multi-format log exporting.',
    storagePath: '~/.axon/lora/profiles.json, queries.json, alert_rules.json',
    features: [
      '📡 Live Multi-Pod Log Streamer with EKS cluster and namespace selectors',
      '🔔 Log Pattern Alert Rules: Define regex patterns (e.g. "NullPointerException") to trigger top-bar alerts',
      '🔍 JSON Log Tree Explorer: 1-click expandable view for structured JSON logs',
      '🌊 Distributed Trace Explorer: Correlate dd.trace-id / traceparent across microservices with latency waterfall',
      '💾 Multi-format Exporter: Download log feeds as .JSON, .CSV, or .LOG files'
    ],
    controls: [
      { name: 'Start Stream Button', type: 'Button', description: 'Begins streaming live log feeds from targeted microservice pods.' },
      { name: 'Alert Rules Editor', type: 'Button', description: 'Configures background regex match rules for instant error notification.' },
      { name: 'Trace ID Badge', type: 'Button', description: 'Click any trace ID on a log line to view correlated multi-service span waterfall.' }
    ],
    tutorials: [
      {
        title: 'How to Trace Microservice Requests Across EKS Pods',
        steps: [
          'Start live log stream in Lora Log Explorer.',
          'When a log line displays a trace badge (e.g. dd.trace_id), click the badge.',
          'Lora opens the Distributed Trace Explorer, showing all microservice spans involved in that transaction along with execution latency breakdown.'
        ]
      }
    ],
    faqs: [
      { question: 'How do log alert notifications work?', answer: 'When Lora detects a log line matching an active Alert Rule regex, it fires a notification to the top-bar Notification Bell on the Dashboard.' }
    ],
    tips: [
      'Export log streams as CSV or JSON to attach directly to incident post-mortems.'
    ]
  },
  {
    id: 'devutils',
    name: 'DevUtils Toolsuite',
    category: 'Developer Tools',
    icon: Wrench,
    summary: 'Essential developer utilities including REST API Playground, JSON/YAML converter, JWT decoder, Certificate inspector, cURL converter, Diff viewer, Regex tester, Cron builder, and SQL prettifier.',
    storagePath: '~/.axon/devutils/snippets.json',
    features: [
      '🌐 REST API Playground: Proxy HTTP requests without CORS restrictions, featuring SSL verification bypass toggle',
      '🔄 JSON / YAML Converter & Formatter: Pretty-print, minify, validate syntax, convert JSON <-> YAML',
      '🔑 JWT Decoder & Inspector: Inspect header, payload claims, signature, and expiration status (Expired 🔴 vs Valid 🟢)',
      '🛡️ Certificate Inspector: Inspect X.509 SSL certs, SANs, validity dates, issuer, and SHA fingerprints',
      '💻 cURL Code Converter: Convert cURL to Fetch, Python, Java HttpClient, Go, and Node.js code snippets',
      '🔖 Code Snippet Vault: Save, tag, and search code snippets locally',
      '⚖️ Diff Viewer, Regex Tester, Cron Builder, SQL Prettifier, XML Parser, UUID/Hash Generator, Unix Timestamp'
    ],
    controls: [
      { name: 'SSL Verification Toggle (API Playground)', type: 'Toggle', description: 'Toggles SSL certificate validation on/off for proxy request execution.' },
      { name: 'Copy Result Button', type: 'Button', description: 'Copies formatted text, converted code, or generated hashes to clipboard.' },
      { name: 'Format / Prettify Button', type: 'Button', description: 'Validates and pretty-prints JSON, XML, SQL, or HTML code.' }
    ],
    tutorials: [
      {
        title: 'How to Convert cURL Commands to Java or Python Code',
        steps: [
          'Open DevUtils and select the "cURL Converter" tab.',
          'Paste your cURL command string into the input area.',
          'Select your target language (Fetch, Python, Java, Go, Node.js).',
          'Click "Copy Code" to copy ready-to-use production code.'
        ]
      }
    ],
    faqs: [
      { question: 'Is my data sent to external servers when using DevUtils?', answer: 'No. All conversions, formatting, JWT decoding, and hash calculations run 100% locally in your browser/backend.' }
    ],
    tips: [
      'Use the Snippet Vault tab to store frequently used SQL queries, regex patterns, and bash scripts.'
    ]
  },
  {
    id: 'todo',
    name: 'Task Planner & Todo',
    category: 'Financial & Tasks',
    icon: CheckSquare,
    summary: 'Task management suite with priority levels (P1-P4), due date tracking, category tags, and bulk task operations.',
    storagePath: '~/.axon/todo/tasks.json',
    features: [
      'Priority levels: P1 (Critical/Red), P2 (High/Amber), P3 (Normal/Blue), P4 (Low/Gray)',
      'Category badges (Work, Personal, Finance, Infrastructure)',
      'Due date tracking with Due Today and Overdue filter tabs',
      'Bulk task completion and clean-up'
    ],
    controls: [
      { name: '+ Add Task', type: 'Button', description: 'Opens new task modal with title, priority, due date, and category.' },
      { name: 'Filter Tabs', type: 'Button', description: 'Filters tasks by All, Pending, Due Today, Overdue, and Completed.' }
    ],
    tutorials: [
      {
        title: 'How to Manage Priority Deadlines',
        steps: [
          'Create a task with Priority P1 and set a target due date.',
          'Click the "Due Today" or "Overdue" tab to inspect urgent tasks.',
          'Check the checkbox next to any task to mark it complete.'
        ]
      }
    ],
    faqs: [
      { question: 'Where are tasks stored?', answer: 'Saved automatically to ~/.axon/todo/tasks.json.' }
    ],
    tips: [
      'Tasks due today highlight in amber; overdue tasks highlight in red.'
    ]
  },
  {
    id: 'cards',
    name: 'Credit Cards Tracker',
    category: 'Financial & Tasks',
    icon: CardIcon,
    summary: 'Track credit card limits, current balances, statement due dates, and payment history.',
    storagePath: '~/.axon/cards/cards.json',
    features: [
      'Interactive 3D Credit Card visualizer with network branding',
      'Due date countdown alerts (Statement due warning < 5 days)',
      'Payment logging with automatic balance recalculation',
      'Support for Visa, Mastercard, Amex, and Discover'
    ],
    controls: [
      { name: '+ Add Card', type: 'Button', description: 'Adds new credit card details, credit limit, and statement due day.' },
      { name: 'Log Payment', type: 'Button', description: 'Records a credit card payment and updates current balance.' }
    ],
    tutorials: [
      {
        title: 'How to Log Credit Card Payments',
        steps: [
          'Click "Log Payment" on your target credit card visual card.',
          'Enter payment amount and payment date.',
          'Current due balance recalculates automatically, and transaction records to payment history.'
        ]
      }
    ],
    faqs: [
      { question: 'Are credit card numbers stored securely?', answer: 'Axon only stores last 4 digits for identification; full card numbers are never requested or stored.' }
    ],
    tips: [
      'Card visuals adjust aspect ratio dynamically across 15", 24", and 48" ultra-wide displays.'
    ]
  },
  {
    id: 'stocks',
    name: 'Stocks & Trade Portfolio',
    category: 'Financial & Tasks',
    icon: StocksIcon,
    summary: 'Track stock trades (BUY/SELL), holdings positions, P&L summaries, and 30 trades/quarter account quota limit tracking.',
    storagePath: '~/.axon/stocks/trades.json, accounts.json',
    features: [
      'Account Quota Tracker: Enforces 30 trades per quarter account limit tracking',
      'Holdings position summary with average buy price and total invested capital',
      'Realized and Unrealized Profit & Loss (P&L) breakdown charts',
      'Real-time live Yahoo Finance quote fetching'
    ],
    controls: [
      { name: '+ Record Trade', type: 'Button', description: 'Logs a BUY or SELL transaction with symbol, price, quantity, and date.' },
      { name: 'Manage Accounts', type: 'Button', description: 'Defines brokerage accounts (Zerodha, Groww, Schwab) and quarterly quotas.' }
    ],
    tutorials: [
      {
        title: 'How to Track Stock Holdings & Quarterly Quotas',
        steps: [
          'Click "Manage Accounts" to setup your brokerage account.',
          'Click "+ Record Trade" and enter ticker symbol, trade type (BUY/SELL), quantity, and execute price.',
          'Inspect Holdings tab to see position average price, current value, and P&L.'
        ]
      }
    ],
    faqs: [
      { question: 'Why is there a 30 trades/quarter quota indicator?', answer: 'Helps traders track tax classification thresholds and maintain disciplined trading volume.' }
    ],
    tips: [
      'Search trades by symbol (e.g. AAPL, NVDA, RELIANCE).'
    ]
  },
  {
    id: 'notes',
    name: 'Notebooks & Sticky Notes',
    category: 'Financial & Tasks',
    icon: NotesIcon,
    summary: 'Markdown notebook documentation engine and interactive drag-and-drop sticky notes scratchpad.',
    storagePath: '~/.axon/notes/notes.json, stickies.json',
    features: [
      'Markdown documentation editor with split-screen live preview',
      'Draggable, color-coded Sticky Notes for quick scratchpad memo items',
      'Notebook folders and tag organization',
      'Full-text search across documents and stickies'
    ],
    controls: [
      { name: 'New Note', type: 'Button', description: 'Creates a new markdown document.' },
      { name: '+ Add Sticky', type: 'Button', description: 'Spawns a new draggable sticky note.' }
    ],
    tutorials: [
      {
        title: 'How to Use Draggable Sticky Notes',
        steps: [
          'Switch to the "Sticky Notes" tab.',
          'Click "+ Add Sticky", type your quick text note, and select color.',
          'Drag the note around the workspace; position persists automatically.'
        ]
      }
    ],
    faqs: [
      { question: 'Is Markdown supported?', answer: 'Yes. Headings, code blocks, tables, lists, and links are rendered in live preview.' }
    ],
    tips: [
      'Double-click any sticky note title to edit inline.'
    ]
  },
  {
    id: 'worldclock',
    name: 'World Clock Dashboard',
    category: 'Financial & Tasks',
    icon: Globe,
    summary: 'Multi-timezone clock dashboard displaying current local time, daylight status, and time differences.',
    storagePath: '~/.axon/worldclock/clocks.json',
    features: [
      'Live clocks for major financial & tech hubs (IST, EST, PST, GMT, SGT, JST)',
      'Day / Night visual status indicators (Sun ☀️ vs Moon 🌙)',
      'Custom timezone adder with custom alias labels',
      'Relative time offset calculation'
    ],
    controls: [
      { name: '+ Add Timezone', type: 'Button', description: 'Adds custom city/timezone clock.' }
    ],
    tutorials: [
      {
        title: 'How to Add Custom Global Timezones',
        steps: [
          'Click "+ Add Timezone".',
          'Select target timezone (e.g. America/New_York) and enter custom label (e.g. "NYC Office").',
          'The new clock starts ticking live on your dashboard.'
        ]
      }
    ],
    faqs: [
      { question: 'Does Daylight Saving Time update automatically?', answer: 'Yes. Standard IANA timezone definitions handle DST transitions.' }
    ],
    tips: [
      'Reorder clocks to keep your primary client timezones at the top.'
    ]
  },
  {
    id: 'settings',
    name: 'Settings & Workspace Backup',
    category: 'Overview',
    icon: SettingsIcon,
    summary: 'Application theme customizer, accent color selector, configurable HTTP server port, SSL certificate verification toggle, and 1-click ZIP workspace backup export & restore.',
    storagePath: '~/.axon/settings/settings.json',
    features: [
      'Theme Mode Selector: Dark Mode, Light Mode, System Preference',
      'Theme Accent Color Palette: Purple, Blue, Teal, Rose, Amber',
      '⚡ Configurable HTTP Server Listening Port (UI, PORT=9090, --server.port=9090)',
      '🔒 Postman / Insomnia SSL Certificate Verification Bypass Toggle',
      '💾 Export Backup (.ZIP): Package all local ~/.axon/ workspace JSON files into a zip file',
      '📥 Restore Backup (.ZIP): Upload zip file to restore workspace data on a new machine'
    ],
    controls: [
      { name: 'Axon Server Listening Port', type: 'Input', description: 'Sets the HTTP listening port for Axon Spring Boot application server (default 8080).' },
      { name: 'SSL Certificate Verification Toggle', type: 'Toggle', description: 'Global Postman/Insomnia SSL bypass mode for self-signed HTTPS connections.' },
      { name: 'Export Backup (.ZIP)', type: 'Button', description: 'Downloads complete ZIP archive of ~/.axon/ folder.' },
      { name: 'Import Backup', type: 'Button', description: 'Restores workspace JSON files from a backup ZIP.' }
    ],
    tutorials: [
      {
        title: 'How to Change Axon Listening Port (UI, Environment & CLI)',
        steps: [
          'In UI Settings: Enter your desired port (e.g. 9090) in the Port Number input and click "Save Port Preference".',
          'Via Environment Variable: Run $env:PORT="9090"; java -jar axon.jar (or PORT=9090 java -jar axon.jar).',
          'Via CLI Command Line Flag: Run java -jar axon.jar --server.port=9090 (or java -Dserver.port=9090 -jar axon.jar).'
        ],
        codeOrExample: 'java -jar target/axon.jar --server.port=9090'
      },
      {
        title: 'How to Backup & Restore Axon Workspace Data',
        steps: [
          'Navigate to Settings.',
          'Click "Export Backup (.ZIP)". Axon packages all tasks, cards, stock trades, notes, clocks, and service profiles.',
          'On your new laptop/machine, open Settings, click "Import Backup", and select your ZIP file.'
        ]
      }
    ],
    faqs: [
      { question: 'What is the server port resolution order?', answer: 'CLI flag (--server.port=9090) > Environment variables (PORT/SERVER_PORT) > Saved UI Setting (~/.axon/settings/settings.json) > Default (8080).' },
      { question: 'What happens if I disable SSL Certificate Verification?', answer: 'Axon will accept self-signed certificates, custom internal CAs, and non-matching hostnames across all HTTP/HTTPS clients.' }
    ],
    tips: [
      'Back up your workspace before major OS upgrades or laptop migrations.'
    ]
  }
];

export function HelpModule({ onNavigate }: HelpModuleProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [activeGuideId, setActiveGuideId] = useState<string>('mreq');
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'controls' | 'tutorials' | 'faqs' | 'storage'>('overview');

  const categories = ['All', 'Overview', 'Developer Tools', 'Cloud & Mainframe', 'Financial & Tasks'];

  const filteredGuides = MODULE_GUIDES.filter(g => {
    const matchesCat = selectedCategory === 'All' || g.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return matchesCat;

    const matchesName = g.name.toLowerCase().includes(q);
    const matchesSummary = g.summary.toLowerCase().includes(q);
    const matchesFeatures = g.features.some(f => f.toLowerCase().includes(q));
    const matchesControls = g.controls.some(c => c.name.toLowerCase().includes(q) || c.description.toLowerCase().includes(q));
    const matchesTutorials = g.tutorials.some(t => t.title.toLowerCase().includes(q) || t.steps.some(s => s.toLowerCase().includes(q)));
    
    return matchesCat && (matchesName || matchesSummary || matchesFeatures || matchesControls || matchesTutorials);
  });

  const activeGuide = MODULE_GUIDES.find(g => g.id === activeGuideId) || MODULE_GUIDES[0];

  return (
    <div className="w-full h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-[#09090b] font-sans">
      
      {/* TOP BAR HEADER */}
      <div className="p-4 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shrink-0 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <BookOpen size={20} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-zinc-900 dark:text-white tracking-tight flex items-center gap-2">
              Axon Interactive Documentation & Onboarding Manual
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Exhaustive user guide, option breakdowns, step-by-step tutorials, and system specs for all 13 modules
            </p>
          </div>
        </div>

        {/* Search & Category Filters */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-950 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs">
            <Search size={14} className="text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search features, options, SSL, JCL..."
              className="bg-transparent text-zinc-900 dark:text-white outline-none text-xs w-56 placeholder-zinc-500 font-mono"
            />
          </div>

          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  selectedCategory === cat 
                    ? 'bg-violet-600 text-white shadow-xs' 
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* MAIN SPLIT-PANE EXPLORER */}
      <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden p-4 gap-4">
        
        {/* LEFT SIDEBAR: Module Selector List */}
        <div className="w-full md:w-80 shrink-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-y-auto p-2 space-y-1.5 shadow-2xs">
          <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-100 dark:border-zinc-800/80 mb-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Axon Modules ({filteredGuides.length})</span>
            <span className="text-[10px] font-mono text-violet-500 font-bold">13 Total</span>
          </div>

          {filteredGuides.map(guide => {
            const Icon = guide.icon;
            const isSelected = activeGuideId === guide.id;
            return (
              <button
                key={guide.id}
                onClick={() => {
                  setActiveGuideId(guide.id);
                  setActiveSubTab('overview');
                }}
                className={`w-full text-left p-3 rounded-xl transition-all flex items-start gap-3 border ${
                  isSelected 
                    ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-500 text-violet-900 dark:text-violet-200 font-bold shadow-xs' 
                    : 'bg-transparent hover:bg-zinc-100 dark:hover:bg-zinc-800/60 border-transparent text-zinc-700 dark:text-zinc-300'
                }`}
              >
                <div className={`p-2 rounded-lg shrink-0 ${isSelected ? 'bg-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-500'}`}>
                  <Icon size={16} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold truncate">{guide.name}</span>
                  </div>
                  <p className="text-[11px] text-zinc-500 truncate mt-0.5 font-normal">{guide.summary}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* RIGHT MAIN READER PANE */}
        <div className="flex-1 min-h-0 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-y-auto p-6 shadow-2xs space-y-6">
          
          {/* Module Header Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-200 dark:border-zinc-800">
            <div className="flex items-start gap-3.5">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <activeGuide.icon size={26} />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white tracking-tight">{activeGuide.name}</h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20">
                    {activeGuide.category}
                  </span>
                </div>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">{activeGuide.summary}</p>
              </div>
            </div>

            {onNavigate && (
              <button
                onClick={() => onNavigate(activeGuide.id)}
                className="px-4 py-2 bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold rounded-xl flex items-center gap-2 shadow-md transition-all shrink-0 transform active:scale-95"
              >
                <span>Launch {activeGuide.name.split(' ')[0]} Now</span>
                <ArrowRight size={14} />
              </button>
            )}
          </div>

          {/* Sub-Tab Navigation Bar */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl border border-zinc-200 dark:border-zinc-800 text-xs font-semibold overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview & Features', icon: Sparkles },
              { id: 'controls', label: 'Options & Controls Breakdown', icon: Layers },
              { id: 'tutorials', label: 'Step-by-Step Tutorials', icon: BookOpen },
              { id: 'faqs', label: 'Troubleshooting & FAQs', icon: Info },
              { id: 'storage', label: 'Storage & Specs', icon: Folder },
            ].map(tab => {
              const TabIcon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveSubTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all whitespace-nowrap ${
                    activeSubTab === tab.id
                      ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 font-bold shadow-xs'
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                >
                  <TabIcon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* SUB-TAB 1: OVERVIEW & FEATURES */}
          {activeSubTab === 'overview' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Zap size={14} className="text-violet-500" /> Core Capabilities & Architecture
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeGuide.features.map((feat, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex items-start gap-2.5 text-xs text-zinc-800 dark:text-zinc-200">
                    <CheckCircle2 size={16} className="text-emerald-500 shrink-0 mt-0.5" />
                    <span className="font-medium leading-relaxed">{feat}</span>
                  </div>
                ))}
              </div>

              {activeGuide.tips.length > 0 && (
                <div className="p-4 rounded-xl bg-violet-500/10 border border-violet-500/20 text-xs space-y-2">
                  <h5 className="font-bold text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                    <Info size={15} /> Pro Tips & Best Practices
                  </h5>
                  <ul className="list-disc list-inside space-y-1 text-zinc-700 dark:text-zinc-300 font-medium">
                    {activeGuide.tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* SUB-TAB 2: CONTROLS & OPTIONS BREAKDOWN */}
          {activeSubTab === 'controls' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Layers size={14} className="text-violet-500" /> Available Options & Interface Controls
              </h4>
              <div className="space-y-2.5">
                {activeGuide.controls.map((ctrl, idx) => (
                  <div key={idx} className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-zinc-900 dark:text-zinc-100">{ctrl.name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
                          {ctrl.type}
                        </span>
                      </div>
                      <p className="text-zinc-500 dark:text-zinc-400">{ctrl.description}</p>
                    </div>

                    {ctrl.tip && (
                      <span className="text-[11px] font-mono text-violet-600 dark:text-violet-400 bg-violet-500/10 px-2.5 py-1 rounded-lg border border-violet-500/20 shrink-0">
                        💡 {ctrl.tip}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 3: STEP-BY-STEP TUTORIALS */}
          {activeSubTab === 'tutorials' && (
            <div className="space-y-6">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <BookOpen size={14} className="text-violet-500" /> Step-by-Step Task Guides
              </h4>

              {activeGuide.tutorials.map((tut, tIdx) => (
                <div key={tIdx} className="p-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl space-y-3">
                  <h5 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-violet-600 text-white font-mono text-xs">Tutorial #{tIdx + 1}</span>
                    {tut.title}
                  </h5>

                  <div className="space-y-2">
                    {tut.steps.map((step, sIdx) => (
                      <div key={sIdx} className="flex items-start gap-3 text-xs text-zinc-800 dark:text-zinc-200">
                        <span className="h-5 w-5 rounded-full bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 font-mono font-bold text-[10px] flex items-center justify-center shrink-0 mt-0.5">
                          {sIdx + 1}
                        </span>
                        <span className="leading-relaxed font-medium">{step}</span>
                      </div>
                    ))}
                  </div>

                  {tut.codeOrExample && (
                    <div className="mt-2 space-y-1">
                      <span className="text-[10px] font-bold text-zinc-400 uppercase">Script / Payload Example</span>
                      <pre className="p-3 bg-zinc-900 text-zinc-100 font-mono text-xs rounded-xl overflow-x-auto border border-zinc-800">
                        {tut.codeOrExample}
                      </pre>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* SUB-TAB 4: FAQS & TROUBLESHOOTING */}
          {activeSubTab === 'faqs' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Info size={14} className="text-violet-500" /> Frequently Asked Questions & Error Solutions
              </h4>

              <div className="space-y-3">
                {activeGuide.faqs.map((faq, fIdx) => (
                  <div key={fIdx} className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-1.5">
                    <h5 className="font-bold text-xs text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                      <span className="text-violet-500">Q:</span> {faq.question}
                    </h5>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed pl-5 border-l-2 border-violet-500/30">
                      {faq.answer}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SUB-TAB 5: STORAGE & SYSTEM SPECS */}
          {activeSubTab === 'storage' && (
            <div className="space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                <Folder size={14} className="text-violet-500" /> Data Persistence & Storage Specifications
              </h4>

              <div className="p-4 rounded-xl bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 space-y-3 text-xs">
                <div className="space-y-1">
                  <span className="font-bold text-zinc-800 dark:text-zinc-200 block">Local Persistent File Path:</span>
                  <code className="text-violet-600 dark:text-violet-400 bg-white dark:bg-zinc-900 px-3 py-1.5 rounded-lg font-mono text-xs block border border-zinc-200 dark:border-zinc-800">
                    {activeGuide.storagePath}
                  </code>
                </div>

                <p className="text-zinc-500 leading-relaxed">
                  All module definitions, saved records, profiles, and execution history are written to JSON files using Axon's high-performance <code className="font-mono text-violet-500">StorageService.java</code> under your operating system's home directory.
                </p>
              </div>
            </div>
          )}

          {/* GLOBAL KEYBOARD SHORTCUTS REFERENCE CARD */}
          <div className="pt-6 border-t border-zinc-200 dark:border-zinc-800 space-y-3">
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
