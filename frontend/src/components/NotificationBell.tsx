import React, { useState, useEffect } from 'react';
import { Bell, AlertTriangle, TrendingUp, CheckSquare, CreditCard, X } from 'lucide-react';
import { apiFetch } from '../lib/api';

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  severity: 'warning' | 'error' | 'info';
  targetTab: string;
}

interface NotificationBellProps {
  onNavigate: (tab: any) => void;
}

export const NotificationBell: React.FC<NotificationBellProps> = ({ onNavigate }) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 60000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const data = await apiFetch<NotificationItem[]>('/notifications/pending');
      setNotifications(data || []);
    } catch (e) {
      console.error('Failed to fetch notifications', e);
    }
  };

  const handleDismiss = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setNotifications(prev => prev.filter(n => n.id !== id));
    try {
      await apiFetch(`/notifications/${id}`, { method: 'DELETE' });
    } catch (e) {
      console.error('Failed to dismiss notification', e);
    }
  };

  const handleClearAll = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setNotifications([]);
    try {
      await apiFetch('/notifications', { method: 'DELETE' });
    } catch (e) {
      console.error('Failed to clear all notifications', e);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300 transition-all"
        title="Workspace Notifications"
      >
        <Bell size={16} />
        {notifications.length > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white rounded-full text-[10px] font-black flex items-center justify-center animate-bounce">
            {notifications.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-2xl z-50 p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-zinc-200 dark:border-zinc-800">
            <h4 className="font-bold text-xs text-zinc-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
              <Bell size={14} className="text-violet-500" /> Notifications ({notifications.length})
            </h4>
            <div className="flex items-center gap-2">
              {notifications.length > 0 && (
                <button
                  onClick={handleClearAll}
                  className="text-[10px] font-bold text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 uppercase tracking-wider px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60"
                >
                  Clear All
                </button>
              )}
              <button onClick={() => setIsOpen(false)} className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200">
                <X size={14} />
              </button>
            </div>
          </div>

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">All clear! No pending notifications.</div>
            ) : (
              notifications.map(n => (
                <div
                  key={n.id}
                  onClick={() => {
                    onNavigate(n.targetTab);
                    setIsOpen(false);
                  }}
                  className={`p-3 rounded-xl border text-xs cursor-pointer flex items-start justify-between gap-2 transition-all ${
                    n.severity === 'error'
                      ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
                      : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  <div>
                    <div className="font-bold">{n.title}</div>
                    <div className="text-[11px] opacity-80 mt-0.5">{n.message}</div>
                  </div>
                  <button
                    onClick={(e) => handleDismiss(e, n.id)}
                    className="p-1 hover:bg-black/10 dark:hover:bg-white/10 rounded"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
