import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { HelpCircle, Activity, LayoutDashboard, CheckSquare, CreditCard as CardIcon, FileText as NotesIcon, Globe, Settings as SettingsIcon, PanelLeftClose, PanelLeftOpen, Menu, X, Sun, Moon, Sparkles, ChevronRight, Keyboard, Server, GitBranch, Terminal, Wrench, TrendingUp as StocksIcon, Search } from 'lucide-react';
import { Dashboard } from './modules/dashboard/Dashboard';
import { Settings } from './modules/settings/SettingsModule';
import { KeyboardShortcutsModal } from './components/KeyboardShortcutsModal';
import { apiFetch } from './lib/api';

import { CommandPalette } from './components/CommandPalette';
import { NotificationBell } from './components/NotificationBell';
import { Zap } from 'lucide-react';

// Lazy-loaded heavy tab modules for fast initial page load & code splitting
const TodoModule = lazy(() => import('./modules/todo/TodoModule').then(m => ({ default: m.TodoModule })));
const CardsModule = lazy(() => import('./modules/cards/CardsModule').then(m => ({ default: m.CardsModule })));
const StocksModule = lazy(() => import('./modules/stocks/StocksModule').then(m => ({ default: m.StocksModule })));
const NotesModule = lazy(() => import('./modules/notes/NotesModule').then(m => ({ default: m.NotesModule })));
const WorldClockModule = lazy(() => import('./modules/worldclock/WorldClockModule').then(m => ({ default: m.WorldClockModule })));
const SettingsModule = lazy(() => import('./modules/settings/SettingsModule').then(m => ({ default: m.SettingsModule })));
const KubeMateModule = lazy(() => import('./modules/kubemate/KubeMateModule').then(m => ({ default: m.KubeMateModule })));
const JenxModule = lazy(() => import('./modules/jenx/JenxModule').then(m => ({ default: m.JenxModule })));
const ZoweModule = lazy(() => import('./modules/zowe/ZoweModule').then(m => ({ default: m.ZoweModule })));
const LoraModule = lazy(() => import('./modules/lora/LoraModule').then(m => ({ default: m.LoraModule })));
const DevUtilsModule = lazy(() => import('./modules/devutils/DevUtilsModule').then(m => ({ default: m.DevUtilsModule })));
const MReqModule = lazy(() => import('./modules/mreq/MReqModule').then(m => ({ default: m.MReqModule })));
const HelpModule = lazy(() => import('./modules/help/HelpModule').then(m => ({ default: m.HelpModule })));

const ModuleLoader = () => (
  <div className="w-full h-full flex flex-col items-center justify-center space-y-3 p-12 text-zinc-400">
    <div className="w-8 h-8 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
    <span className="text-xs font-mono animate-pulse">Loading Axon workspace module...</span>
  </div>
);

type Tab = 'dashboard' | 'todo' | 'cards' | 'stocks' | 'notes' | 'worldclock' | 'kubemate' | 'jenx' | 'zowe' | 'lora' | 'devutils' | 'mreq' | 'help' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  
  // Synchronous zero-flicker settings initialization from localStorage cache
  const [settings, setSettings] = useState<Settings>(() => {
    try {
      const cached = localStorage.getItem('axon_settings');
      if (cached) return JSON.parse(cached);
    } catch (e) {}
    return {
      theme: (localStorage.getItem('axon_theme') as any) || 'dark',
      accentColor: (localStorage.getItem('axon_accent') as any) || 'purple',
      fontSize: 'medium'
    };
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const isDark = useMemo(() => {
    return settings.theme === 'dark' || 
      (settings.theme === 'system' && Boolean(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches));
  }, [settings.theme]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }

    if (settings.accentColor) {
      document.documentElement.setAttribute('data-accent', settings.accentColor);
      localStorage.setItem('axon_accent', settings.accentColor);
    }

    if (settings.theme) {
      localStorage.setItem('axon_theme', settings.theme);
    }
    localStorage.setItem('axon_settings', JSON.stringify(settings));
  }, [settings, isDark]);

  // Global Keybindings Listener (Ctrl+K, Ctrl+S, Ctrl+N, Ctrl+1..6, Ctrl+/, Esc)
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const isCmdOrCtrl = e.ctrlKey || e.metaKey;

      // Ctrl + K (Command Palette)
      if (isCmdOrCtrl && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }

      // Ctrl + S (Save)
      else if (isCmdOrCtrl && e.key.toLowerCase() === 's') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('axon-save'));
      }
      
      // Ctrl + N (New Item)
      else if (isCmdOrCtrl && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('axon-new-item'));
      }

      // Ctrl + / or Shift + ? (Shortcuts Sheet)
      else if ((isCmdOrCtrl && e.key === '/') || (e.shiftKey && e.key === '?')) {
        e.preventDefault();
        setShowShortcutsModal(prev => !prev);
      }

      // Escape (Close Modals)
      else if (e.key === 'Escape') {
        setShowShortcutsModal(false);
        setShowCommandPalette(false);
        setSidebarOpen(false);
      }

      // Ctrl + 1..7 or Alt + 1..7 (Tab Navigation)
      else if (isCmdOrCtrl || e.altKey) {
        if (e.key === '1') { e.preventDefault(); setActiveTab('dashboard'); }
        else if (e.key === '2') { e.preventDefault(); setActiveTab('todo'); }
        else if (e.key === '3') { e.preventDefault(); setActiveTab('cards'); }
        else if (e.key === '4') { e.preventDefault(); setActiveTab('notes'); }
        else if (e.key === '5') { e.preventDefault(); setActiveTab('worldclock'); }
        else if (e.key === '6') { e.preventDefault(); setActiveTab('kubemate'); }
        else if (e.key === '7') { e.preventDefault(); setActiveTab('jenx'); }
        else if (e.key === '8') { e.preventDefault(); setActiveTab('zowe'); }
        else if (e.key === '9') { e.preventDefault(); setActiveTab('lora'); }
        else if (e.key === '0') { e.preventDefault(); setActiveTab('settings'); }
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  const fetchSettings = async () => {
    try {
      const data = await apiFetch<Settings>('/settings');
      setSettings(data);
      if (data.accentColor) {
        document.documentElement.setAttribute('data-accent', data.accentColor);
      }
    } catch (e) {
      console.error('Failed to load settings', e);
    }
  };

  const handleToggleQuickTheme = async () => {
    const nextTheme: Settings['theme'] = settings.theme === 'light' ? 'dark' : 'light';
    const updated = { ...settings, theme: nextTheme };
    setSettings(updated);
    localStorage.setItem('axon_theme', nextTheme);
    localStorage.setItem('axon_settings', JSON.stringify(updated));
    try {
      await apiFetch('/settings', {
        method: 'POST',
        body: JSON.stringify(updated)
      });
    } catch (e) {
      console.error('Failed to update theme mode', e);
    }
  };

  const menuItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard },
    { id: 'todo', name: 'Task Planner', icon: CheckSquare },
    { id: 'cards', name: 'Cards Tracker', icon: CardIcon },
    { id: 'stocks', name: 'Stocks Portfolio', icon: StocksIcon },
    { id: 'notes', name: 'Notebook & Stickies', icon: NotesIcon },
    { id: 'worldclock', name: 'World Clock', icon: Globe },
    { id: 'kubemate', name: 'KubeMate', icon: Server },
    { id: 'jenx', name: 'JenX', icon: GitBranch },
    { id: 'zowe', name: 'Zowe', icon: Terminal },
    { id: 'lora', name: 'Lora Logs', icon: Activity },
    { id: 'devutils', name: 'Dev Utils', icon: Wrench },
    { id: 'mreq', name: 'mReq Suite', icon: Zap },
    { id: 'help', name: 'Help & Guide', icon: HelpCircle },
    { id: 'settings', name: 'Settings', icon: SettingsIcon },
  ] as const;

  const getAccentStyles = (accent: Settings['accentColor'] = 'purple') => {
    switch (accent) {
      case 'blue':
        return {
          activeTab: 'bg-blue-50 dark:bg-blue-500/10 text-blue-700 dark:text-blue-400 font-bold border-l-[3px] border-blue-600 dark:border-blue-500 shadow-2xs',
          activeIcon: 'text-blue-600 dark:text-blue-400 shrink-0',
          brandBg: 'bg-gradient-to-tr from-blue-600 via-sky-600 to-indigo-600 shadow-blue-500/20',
        };
      case 'teal':
        return {
          activeTab: 'bg-teal-50 dark:bg-teal-500/10 text-teal-700 dark:text-teal-400 font-bold border-l-[3px] border-teal-600 dark:border-teal-500 shadow-2xs',
          activeIcon: 'text-teal-600 dark:text-teal-400 shrink-0',
          brandBg: 'bg-gradient-to-tr from-teal-600 via-emerald-600 to-cyan-600 shadow-teal-500/20',
        };
      case 'rose':
        return {
          activeTab: 'bg-rose-50 dark:bg-rose-500/10 text-rose-700 dark:text-rose-400 font-bold border-l-[3px] border-rose-600 dark:border-rose-500 shadow-2xs',
          activeIcon: 'text-rose-600 dark:text-rose-400 shrink-0',
          brandBg: 'bg-gradient-to-tr from-rose-600 via-pink-600 to-red-600 shadow-rose-500/20',
        };
      case 'amber':
        return {
          activeTab: 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 font-bold border-l-[3px] border-amber-600 dark:border-amber-500 shadow-2xs',
          activeIcon: 'text-amber-600 dark:text-amber-400 shrink-0',
          brandBg: 'bg-gradient-to-tr from-amber-600 via-orange-600 to-yellow-600 shadow-amber-500/20',
        };
      case 'purple':
      default:
        return {
          activeTab: 'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 font-bold border-l-[3px] border-violet-600 dark:border-violet-500 shadow-2xs',
          activeIcon: 'text-violet-600 dark:text-violet-400 shrink-0',
          brandBg: 'bg-gradient-to-tr from-violet-600 via-purple-600 to-indigo-600 shadow-violet-500/20',
        };
    }
  };

  const accentStyles = getAccentStyles(settings.accentColor);

  const renderContent = () => {
    return (
      <Suspense fallback={<ModuleLoader />}>
        {(() => {
          switch (activeTab) {
            case 'dashboard':
              return <Dashboard onNavigate={(tab) => setActiveTab(tab)} />;
            case 'todo':
              return <TodoModule />;
            case 'cards':
              return <CardsModule />;
            case 'stocks':
              return <StocksModule />;
            case 'notes':
              return <NotesModule />;
            case 'worldclock':
              return <WorldClockModule />;
            case 'kubemate':
              return <KubeMateModule />;
            case 'jenx':
              return <JenxModule />;
            case 'zowe':
              return <ZoweModule />;
            case 'lora':
              return <LoraModule />;
            case 'devutils':
              return <DevUtilsModule />;
            case 'mreq':
              return <MReqModule />;
            case 'help':
              return <HelpModule onNavigate={(tab) => setActiveTab(tab as Tab)} />;
            case 'settings':
              return <SettingsModule onSettingsChange={(newS) => setSettings(newS)} />;
            default:
              return <Dashboard onNavigate={(tab) => setActiveTab(tab)} />;
          }
        })()}
      </Suspense>
    );
  };

  return (
    <div className={isDark ? 'dark' : ''}>
      <div className="flex h-screen overflow-hidden font-sans bg-zinc-50 dark:bg-[#09090b] text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
        
        {/* DESKTOP SIDEBAR */}
        <aside className={`hidden md:flex flex-col ${isCollapsed ? 'w-[68px]' : 'w-[220px]'} shrink-0 bg-white dark:bg-[#111113] border-r border-zinc-200 dark:border-zinc-800/80 z-20 transition-all duration-300 select-none`}>
          
          {/* Logo Brand Header */}
          <div className="h-16 flex items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800/80 overflow-hidden">
            <div className="flex items-center gap-3">
              <div className={`h-8 w-8 shrink-0 rounded-lg ${accentStyles.brandBg} flex items-center justify-center shadow-md transition-all`}>
                <Sparkles size={16} className="text-white" />
              </div>
              {!isCollapsed && (
                <div>
                  <h1 className="font-extrabold text-sm tracking-wider text-zinc-900 dark:text-white uppercase font-mono">AXON</h1>
                  <span className="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold tracking-widest uppercase block -mt-0.5">Workspace</span>
                </div>
              )}
            </div>

            <button
              onClick={() => setIsCollapsed(!isCollapsed)}
              className="hidden md:flex p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg border border-zinc-200 dark:border-zinc-800/80 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {isCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={isCollapsed ? item.name : undefined}
                  className={`w-full flex items-center ${isCollapsed ? 'justify-center px-0' : 'gap-3 px-3'} py-2.5 text-xs font-semibold rounded-xl transition-all relative ${
                    isActive 
                      ? accentStyles.activeTab 
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                  }`}
                >
                  <Icon size={18} className={isActive ? accentStyles.activeIcon : 'text-zinc-400 dark:text-zinc-500 shrink-0'} />
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </button>
              );
            })}
          </nav>

          {/* Sidebar Bottom Footer */}
          {!isCollapsed && (
            <div className="p-3 m-3 rounded-xl border border-zinc-200 dark:border-zinc-800/80 bg-zinc-100/60 dark:bg-zinc-900/40 space-y-1.5 text-[10px]">
              <div className="flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse"></span>
                <span>Standalone Executable JAR</span>
              </div>
              <p className="text-zinc-500 dark:text-zinc-400 font-mono text-[9px] truncate">
                Local: %USERPROFILE%/.axon
              </p>
            </div>
          )}
        </aside>

        {/* MOBILE SIDEBAR DRAWER */}
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <div 
              onClick={() => setSidebarOpen(false)}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            />
            
            <aside className="relative flex flex-col w-64 bg-white dark:bg-[#111113] border-r border-zinc-200 dark:border-zinc-800 h-full p-4 animate-in slide-in-from-left duration-200">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-zinc-200 dark:border-zinc-800">
                <div className="flex items-center gap-2.5">
                  <div className={`h-8 w-8 rounded-lg ${accentStyles.brandBg} flex items-center justify-center`}>
                    <Sparkles size={16} className="text-white" />
                  </div>
                  <h1 className="font-extrabold text-sm tracking-wider text-zinc-900 dark:text-white uppercase font-mono">AXON</h1>
                </div>
                <button 
                  onClick={() => setSidebarOpen(false)}
                  className="p-1 text-zinc-400 hover:text-zinc-100 rounded-md border border-zinc-800"
                >
                  <X size={16} />
                </button>
              </div>

              <nav className="flex-1 space-y-1">
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-xs font-semibold rounded-xl transition-all ${
                        isActive 
                          ? accentStyles.activeTab 
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                      }`}
                    >
                      <Icon size={16} />
                      <span>{item.name}</span>
                    </button>
                  );
                })}
              </nav>
            </aside>
          </div>
        )}

        {/* MAIN BODY AREA */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          
          {/* Top Header Bar */}
          <header className="h-16 flex items-center justify-between px-6 border-b border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#09090b] shrink-0 z-10 select-none">
            <div className="flex items-center gap-2 text-xs">
              <button 
                onClick={() => setSidebarOpen(true)}
                className="md:hidden p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-md border border-zinc-200 dark:border-zinc-800 mr-2"
              >
                <Menu size={16} />
              </button>

              <span className="font-mono uppercase text-zinc-400 dark:text-zinc-500 text-[11px] font-bold">AXON WORKSPACE</span>
              <ChevronRight size={12} className="text-zinc-400 dark:text-zinc-600" />
              <span className="font-semibold text-zinc-900 dark:text-zinc-100 text-xs">
                {menuItems.find(m => m.id === activeTab)?.name}
              </span>
            </div>

            <div className="flex items-center gap-2.5">
              {/* User Profile Badge Button */}
              <button
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-2 px-2.5 py-1 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 transition-all shadow-2xs group"
                title="Manage User Profile & Settings"
              >
                <div className="w-6 h-6 rounded-lg overflow-hidden shrink-0 border border-violet-500/30 flex items-center justify-center text-[10px] font-extrabold uppercase text-white bg-gradient-to-tr from-violet-600 to-indigo-600">
                  {settings.profilePic?.startsWith('data:image') ? (
                    <img src={settings.profilePic} alt="User" className="w-full h-full object-cover" />
                  ) : settings.profilePic?.startsWith('bg-') ? (
                    <div className={`w-full h-full ${settings.profilePic} flex items-center justify-center`}>
                      {(settings.userName || 'A').substring(0, 1)}
                    </div>
                  ) : (
                    (settings.userName || 'A').substring(0, 1)
                  )}
                </div>
                <span className="hidden sm:inline text-xs font-bold truncate max-w-[100px]">
                  {settings.userName || 'Axon User'}
                </span>
              </button>

              {/* Notification Bell (Feature 11) */}
              <NotificationBell onNavigate={setActiveTab} />

              {/* Quick Search (Ctrl+K) Button */}
              <button
                onClick={() => setShowCommandPalette(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-purple-500/30 bg-purple-500/10 hover:bg-purple-500/20 text-purple-700 dark:text-purple-300 text-xs font-semibold transition-all shadow-2xs"
                title="Search Workspace (Ctrl+K)"
              >
                <Search size={14} className="text-purple-600 dark:text-purple-400" />
                <span className="hidden sm:inline text-[11px]">Search</span>
                <kbd className="hidden md:inline px-1 py-0.2 rounded bg-black/10 dark:bg-black/30 font-mono text-[9px]">Ctrl+K</kbd>
              </button>

              {/* Keyboard Shortcuts Button */}
              <button
                onClick={() => setShowShortcutsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition-all shadow-2xs"
                title="View Keyboard Shortcuts (Ctrl+/)"
              >
                <Keyboard size={14} className="text-violet-600 dark:text-violet-400" />
                <span className="hidden sm:inline text-[11px]">Shortcuts</span>
              </button>

              {/* Quick Theme Switcher */}
              <button
                onClick={handleToggleQuickTheme}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 text-xs font-semibold transition-all shadow-2xs"
                title="Toggle Light / Dark Mode"
              >
                {isDark ? <Sun size={14} className="text-amber-400" /> : <Moon size={14} className="text-violet-600" />}
                <span className="hidden sm:inline text-[11px]">{isDark ? 'Light' : 'Dark'}</span>
              </button>
            </div>
          </header>

          {/* Content Pane */}
          <main className={`flex-1 ${activeTab === 'lora' || activeTab === 'devutils' ? 'overflow-hidden p-0' : 'overflow-y-auto p-6 md:p-8'} bg-zinc-50 dark:bg-[#09090b]`}>
            {renderContent()}
          </main>
        </div>

      </div>

      {/* Command Palette Modal */}
      <CommandPalette 
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
        onNavigate={(tab) => {
          setActiveTab(tab);
          setShowCommandPalette(false);
        }}
      />

      {/* Keyboard Shortcuts Sheet Modal */}
      <KeyboardShortcutsModal 
        isOpen={showShortcutsModal} 
        onClose={() => setShowShortcutsModal(false)} 
      />
    </div>
  );
}
