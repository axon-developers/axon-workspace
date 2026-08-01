import { useEffect, useRef, useCallback } from 'react';

export interface ReminderTask {
  id?: string;
  title: string;
  dueDate?: string;
  dueTime?: string;
  priority?: 'P1' | 'P2' | 'P3' | 'P4';
  projectId?: string;
  label?: string;
  completed?: boolean;
  reminderMinutesBefore?: number; // -1 = no reminder, 0 = at time, 5/15/30/60/120/1440 = before
}

export function useReminders(tasks: ReminderTask[], _onUpdate?: (task: ReminderTask) => void) {
  const firedNotifications = useRef<Set<string>>(new Set());

  // Request notification permission on mount
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const fireNotification = useCallback((task: ReminderTask, minutesBefore: number) => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!task.id) return;

    // unique key per task+date+time+offset so it fires once
    const notifKey = `${task.id}-${task.dueDate}-${task.dueTime}-${minutesBefore}`;
    if (firedNotifications.current.has(notifKey)) return;
    firedNotifications.current.add(notifKey);

    const priorityEmoji = { P1: '🔴', P2: '🟠', P3: '🔵', P4: '⚪' }[task.priority || 'P4'];
    const msgWhen = minutesBefore === 0
      ? 'is due now!'
      : minutesBefore >= 1440
      ? `is due tomorrow at ${task.dueTime || ''}`
      : `is due in ${minutesBefore} minute${minutesBefore > 1 ? 's' : ''}`;

    const n = new Notification(`${priorityEmoji} ${task.title}`, {
      body: `📅 ${msgWhen}\n📁 ${task.projectId || 'Inbox'}${task.label ? ` · @${task.label}` : ''}`,
      icon: '/favicon.ico',
      tag: notifKey,
      requireInteraction: minutesBefore === 0, // only persist for "at due time"
    });

    n.onclick = () => { window.focus(); n.close(); };
    if (minutesBefore > 0) setTimeout(() => n.close(), 12000);
  }, []);

  // Poll every 30 seconds
  useEffect(() => {
    const checkReminders = () => {
      if (!tasks || tasks.length === 0) return;

      const now = new Date();
      // Current time in minutes since epoch (for comparison)
      const nowMs = now.getTime();

      tasks.forEach(task => {
        if (task.completed) return;
        if (!task.dueDate || !task.dueTime) return;

        const reminderOffset = task.reminderMinutesBefore;
        if (reminderOffset === undefined || reminderOffset === null || reminderOffset < 0) return;

        // Build the exact due datetime
        const [dueYear, dueMonth, dueDay] = task.dueDate.split('-').map(Number);
        const [dueHr, dueMin] = task.dueTime.split(':').map(Number);
        const dueDateObj = new Date(dueYear, dueMonth - 1, dueDay, dueHr, dueMin, 0, 0);
        const dueMs = dueDateObj.getTime();

        // Reminder fires at: dueMs - (offset * 60000)
        const reminderMs = dueMs - (reminderOffset * 60 * 1000);

        // Fire if we're within 0–59 seconds PAST the reminder time
        const diffMs = nowMs - reminderMs;
        if (diffMs >= 0 && diffMs < 60000) {
          fireNotification(task, reminderOffset);
        }
      });
    };

    // Check immediately on mount / tasks change
    checkReminders();

    const interval = setInterval(checkReminders, 30000);
    return () => clearInterval(interval);
  }, [tasks, fireNotification]);
}
