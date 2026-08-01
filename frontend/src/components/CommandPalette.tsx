import React, { useState, useEffect, useRef } from 'react';
import { Search, X, CheckSquare, CreditCard, TrendingUp, FileText, Globe, Server, Terminal, Wrench, Settings, ArrowRight } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface SearchResult {
  category: string;
  title: string;
  subtitle: string;
  targetTab: string;
  itemId?: string;
}

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: any) => void;
}

const MODULE_SHORTCUTS = [
  { title: 'Dashboard', subtitle: 'Overview & Stats', targetTab: 'dashboard', icon: ArrowRight },
  { title: 'Stocks Portfolio', subtitle: '30-Trade Quotas & Holdings', targetTab: 'stocks', icon: TrendingUp },
  { title: 'Tasks & Todo', subtitle: 'Task List & Reminders', targetTab: 'todo', icon: CheckSquare },
  { title: 'Credit Cards', subtitle: 'Payment Records & Vault', targetTab: 'cards', icon: CreditCard },
  { title: 'Notes & Stickies', subtitle: 'Markdown Notebooks', targetTab: 'notes', icon: FileText },
  { title: 'World Clock', subtitle: 'Timezones & Converter', targetTab: 'worldclock', icon: Globe },
  { title: 'KubeMate', subtitle: 'Kubernetes Cluster Manager', targetTab: 'kubemate', icon: Server },
  { title: 'JenX', subtitle: 'Jenkins Job Runner', targetTab: 'jenx', icon: Terminal },
  { title: 'DevUtils', subtitle: 'Developer Utilities & Formatters', targetTab: 'devutils', icon: Wrench },
  { title: 'Settings', subtitle: 'Themes & User Profile', targetTab: 'settings', icon: Settings }
];

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, onNavigate }) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setResults([]);
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setSelectedIndex(0);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await apiFetch<SearchResult[]>(`/search?q=${encodeURIComponent(query.trim())}`);
        setResults(data || []);
        setSelectedIndex(0);
      } catch (err) {
        console.error('Command Palette search failed', err);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => clearTimeout(timer);
  }, [query]);

  if (!isOpen) return null;

  const combinedList = query.trim()
    ? results
    : MODULE_SHORTCUTS.map(m => ({ category: 'Module', title: m.title, subtitle: m.subtitle, targetTab: m.targetTab }));

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % Math.max(1, combinedList.length));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + combinedList.length) % Math.max(1, combinedList.length));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (combinedList[selectedIndex]) {
        onNavigate(combinedList[selectedIndex].targetTab);
        onClose();
      }
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-16 md:pt-24 px-4 transition-opacity">
      <div 
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col transition-all"
        onKeyDown={handleKeyDown}
      >
        {/* Search Bar Input */}
        <div className="relative border-b border-slate-200 dark:border-slate-800 p-4 flex items-center gap-3">
          <Search className="text-purple-600 dark:text-purple-400 shrink-0" size={20} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search tasks, notes, stocks, cards... (Press Esc to exit)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-base outline-hidden"
          />
          <button 
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          >
            <X size={18} />
          </button>
        </div>

        {/* Results / Navigation List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1">
          {!query.trim() && (
            <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Quick Navigation Modules
            </div>
          )}

          {loading ? (
            <div className="py-8 text-center text-xs text-slate-400">Searching Axon workspace...</div>
          ) : combinedList.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">No results found for "{query}"</div>
          ) : (
            combinedList.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={idx}
                  onClick={() => {
                    onNavigate(item.targetTab);
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected 
                      ? 'bg-purple-500/10 dark:bg-purple-500/20 text-purple-900 dark:text-purple-100 border border-purple-500/30' 
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 uppercase">
                      {item.category}
                    </span>
                    <div>
                      <div className="text-sm font-semibold">{item.title}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</div>
                    </div>
                  </div>
                  <ArrowRight size={16} className={isSelected ? 'text-purple-600 dark:text-purple-400' : 'opacity-0'} />
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="bg-slate-50 dark:bg-slate-950 px-4 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">↑↓</kbd> Navigate</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">↵</kbd> Select</span>
            <span><kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 font-mono">esc</kbd> Dismiss</span>
          </div>
          <span>Axon Quick Launcher</span>
        </div>
      </div>
    </div>
  );
};
