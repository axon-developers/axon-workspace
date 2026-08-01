import React from 'react';
import { X, Command, Keyboard, Save, Plus, Globe, LayoutDashboard, CheckSquare, CreditCard, FileText, Settings as SettingsIcon } from 'lucide-react';

interface KeyboardShortcutsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcutsModal({ isOpen, onClose }: KeyboardShortcutsModalProps) {
  if (!isOpen) return null;

  const shortcutGroups = [
    {
      title: 'Global Actions',
      items: [
        { keyCombo: ['Ctrl', 'S'], desc: 'Save Active Note, Task, Card, or Settings' },
        { keyCombo: ['Ctrl', 'N'], desc: 'Create New Item in Active Workspace' },
        { keyCombo: ['Ctrl', '/'], desc: 'Toggle Keyboard Shortcuts Sheet' },
        { keyCombo: ['Esc'], desc: 'Close Active Modal, Drawer, or Form' },
      ]
    },
    {
      title: 'Workspace Navigation',
      items: [
        { keyCombo: ['Ctrl', '1'], desc: 'Switch to Dashboard' },
        { keyCombo: ['Ctrl', '2'], desc: 'Switch to Task Planner' },
        { keyCombo: ['Ctrl', '3'], desc: 'Switch to Cards Tracker' },
        { keyCombo: ['Ctrl', '4'], desc: 'Switch to Notebook & Stickies' },
        { keyCombo: ['Ctrl', '5'], desc: 'Switch to World Clock' },
        { keyCombo: ['Ctrl', '6'], desc: 'Switch to Settings' },
      ]
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl space-y-6 relative overflow-hidden">
        
        {/* Header */}
        <div className="flex justify-between items-start border-b border-zinc-100 dark:border-zinc-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-2xl border border-violet-500/20">
              <Keyboard size={22} />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-zinc-900 dark:text-white flex items-center gap-2">
                Axon Keyboard Shortcuts
              </h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Boost productivity with instant global key bindings.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Shortcuts Groups */}
        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-1">
          {shortcutGroups.map(group => (
            <div key={group.title} className="space-y-3">
              <span className="text-[10px] font-extrabold uppercase tracking-widest text-violet-600 dark:text-violet-400 block">
                {group.title}
              </span>

              <div className="space-y-2">
                {group.items.map((item, idx) => (
                  <div 
                    key={idx}
                    className="flex justify-between items-center bg-zinc-50 dark:bg-zinc-950/60 p-3 rounded-xl border border-zinc-200/80 dark:border-zinc-800 text-xs"
                  >
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300">{item.desc}</span>

                    <div className="flex items-center gap-1">
                      {item.keyCombo.map((k, i) => (
                        <React.Fragment key={i}>
                          <kbd className="px-2 py-1 bg-white dark:bg-zinc-800 text-zinc-900 dark:text-zinc-100 font-mono text-[11px] font-bold rounded-md border border-zinc-300 dark:border-zinc-700 shadow-2xs">
                            {k}
                          </kbd>
                          {i < item.keyCombo.length - 1 && <span className="text-zinc-400 font-bold">+</span>}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-zinc-100 dark:border-zinc-800 flex justify-between items-center text-xs text-zinc-500">
          <span>Press <kbd className="px-1.5 py-0.5 bg-zinc-200 dark:bg-zinc-800 rounded font-mono font-bold">Esc</kbd> to close</span>
          <button
            onClick={onClose}
            className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            Done
          </button>
        </div>

      </div>
    </div>
  );
}
