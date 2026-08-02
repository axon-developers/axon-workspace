import React, { useState, useEffect } from 'react';
import { Task, Subtask } from './TodoistTaskItem';
import { 
  X, Calendar, Clock, Flag, Hash, Tag, CheckSquare, Plus, Trash2, 
  Flame, Play, Link, Save, CheckCircle2, AlertCircle, Folder, Layers
} from 'lucide-react';

interface TaskDetailDrawerProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedTask: Task) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onStartPomodoro?: (task: Task) => void;
  onOpenLinkedNote?: (noteId: string) => void;
  projects?: { id: string; name: string; color: string }[];
}

export function TaskDetailDrawer({
  task,
  isOpen,
  onClose,
  onSave,
  onDelete,
  onStartPomodoro,
  onOpenLinkedNote,
  projects = [
    { id: 'inbox', name: 'Inbox', color: '#6366f1' },
    { id: 'personal', name: 'Personal', color: '#ec4899' },
    { id: 'work', name: 'Work', color: '#3b82f6' },
    { id: 'ideas', name: 'Ideas', color: '#eab308' },
  ]
}: TaskDetailDrawerProps) {
  const [formData, setFormData] = useState<Task | null>(null);
  const [newSubtaskText, setNewSubtaskText] = useState('');
  const [manualTime, setManualTime] = useState<number>(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (task) {
      setFormData({ ...task });
      setManualTime(task.timeSpentMinutes || 0);
    }
  }, [task]);

  if (!isOpen || !formData) return null;

  const handleToggleSubtask = (subId: string) => {
    if (!formData.subtasks) return;
    const updatedSubtasks = formData.subtasks.map(s => 
      s.id === subId ? { ...s, completed: !s.completed } : s
    );
    setFormData({ ...formData, subtasks: updatedSubtasks });
  };

  const handleAddSubtask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskText.trim()) return;
    const newSub: Subtask = {
      id: String(Date.now()),
      title: newSubtaskText.trim(),
      completed: false
    };
    setFormData({
      ...formData,
      subtasks: [...(formData.subtasks || []), newSub]
    });
    setNewSubtaskText('');
  };

  const handleDeleteSubtask = (subId: string) => {
    if (!formData.subtasks) return;
    setFormData({
      ...formData,
      subtasks: formData.subtasks.filter(s => s.id !== subId)
    });
  };

  const handleLogTime = (minutes: number) => {
    const updated = (formData.timeSpentMinutes || 0) + minutes;
    setFormData({ ...formData, timeSpentMinutes: Math.max(0, updated) });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        ...formData,
        updatedAt: new Date().toISOString()
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const subtasks = formData.subtasks || [];
  const completedSubtasks = subtasks.filter(s => s.completed).length;
  const subtaskProgress = subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden flex justify-end">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Drawer */}
      <div className="relative w-full max-w-xl bg-white dark:bg-zinc-900 shadow-2xl h-full flex flex-col border-l border-zinc-200 dark:border-zinc-800 z-10 animate-in slide-in-from-right duration-200">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-900/50">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-xs font-bold font-mono ${
              formData.priority === 'P1' ? 'bg-red-500/10 text-red-600' :
              formData.priority === 'P2' ? 'bg-amber-500/10 text-amber-600' :
              formData.priority === 'P3' ? 'bg-blue-500/10 text-blue-600' : 'bg-zinc-500/10 text-zinc-500'
            }`}>
              {formData.priority}
            </span>
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 text-sm truncate">
              Task Details
            </h3>
          </div>

          <div className="flex items-center gap-2">
            {onStartPomodoro && (
              <button
                type="button"
                onClick={() => onStartPomodoro(formData)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold transition-all"
                title="Start Pomodoro Focus Timer"
              >
                <Flame size={13} />
                <span>Focus</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          
          {/* Title Input */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Task Title
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
              className="w-full text-lg font-bold text-zinc-900 dark:text-zinc-100 bg-transparent border-b border-zinc-200 dark:border-zinc-800 pb-2 focus:outline-none focus:border-violet-500"
              placeholder="What needs to be done?"
            />
          </div>

          {/* Status & Priority Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <CheckSquare size={12} /> Status
              </label>
              <select
                value={formData.status}
                onChange={e => {
                  const st = e.target.value as Task['status'];
                  setFormData({ ...formData, status: st, completed: st === 'DONE' });
                }}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                <option value="BACKLOG">Backlog</option>
                <option value="TODO">To Do</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <Flag size={12} /> Priority
              </label>
              <select
                value={formData.priority}
                onChange={e => setFormData({ ...formData, priority: e.target.value as Task['priority'] })}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                <option value="P1">P1 - High Priority</option>
                <option value="P2">P2 - Medium Priority</option>
                <option value="P3">P3 - Low Priority</option>
                <option value="P4">P4 - None</option>
              </select>
            </div>
          </div>

          {/* Project & Section Row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <Folder size={12} /> Project
              </label>
              <select
                value={formData.projectId || 'inbox'}
                onChange={e => setFormData({ ...formData, projectId: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              >
                {projects.map(p => (
                  <option key={p.id} value={p.id}>#{p.name}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <Layers size={12} /> Section
              </label>
              <input
                type="text"
                value={formData.sectionName || ''}
                onChange={e => setFormData({ ...formData, sectionName: e.target.value })}
                placeholder="e.g. Sprint 1, Backlog"
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {/* Due Date & Time */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <Calendar size={12} /> Due Date
              </label>
              <input
                type="date"
                value={formData.dueDate || ''}
                onChange={e => setFormData({ ...formData, dueDate: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1">
                <Clock size={12} /> Due Time
              </label>
              <input
                type="time"
                value={formData.dueTime || ''}
                onChange={e => setFormData({ ...formData, dueTime: e.target.value })}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          {/* Description & Rich Notes */}
          <div className="space-y-1">
            <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
              Description & Notes
            </label>
            <textarea
              rows={4}
              value={formData.description || ''}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              placeholder="Add detailed notes, acceptance criteria, links, or context..."
              className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg p-3 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 resize-none font-mono"
            />
          </div>

          {/* Subtasks Section with Progress Bar */}
          <div className="space-y-3 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                <CheckSquare size={12} /> Subtasks Checklist
              </label>
              {subtasks.length > 0 && (
                <span className="text-[10px] font-mono text-zinc-400 font-medium">
                  {completedSubtasks}/{subtasks.length} ({subtaskProgress}%)
                </span>
              )}
            </div>

            {/* Progress Bar */}
            {subtasks.length > 0 && (
              <div className="w-full bg-zinc-100 dark:bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-violet-600 h-full transition-all duration-300 rounded-full" 
                  style={{ width: `${subtaskProgress}%` }}
                />
              </div>
            )}

            {/* Subtask list */}
            <div className="space-y-2">
              {subtasks.map(sub => (
                <div key={sub.id} className="flex items-center gap-2 group/sub bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 rounded-lg">
                  <input
                    type="checkbox"
                    checked={sub.completed}
                    onChange={() => handleToggleSubtask(sub.id)}
                    className="rounded text-violet-600 focus:ring-violet-500 h-3.5 w-3.5 cursor-pointer"
                  />
                  <span className={`flex-1 text-xs ${sub.completed ? 'line-through text-zinc-400' : 'text-zinc-800 dark:text-zinc-200'}`}>
                    {sub.title}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteSubtask(sub.id)}
                    className="opacity-0 group-hover/sub:opacity-100 p-1 text-zinc-400 hover:text-rose-500"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>

            {/* Add subtask input */}
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSubtaskText}
                onChange={e => setNewSubtaskText(e.target.value)}
                placeholder="Add subtask step..."
                className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="px-3 py-1.5 bg-violet-600 text-white text-xs font-semibold rounded-lg hover:bg-violet-700 transition-colors flex items-center gap-1 shrink-0"
              >
                <Plus size={13} /> Add
              </button>
            </div>
          </div>

          {/* Time Tracking / Focus Section */}
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Flame size={12} className="text-amber-500" /> Focus Time Spent
            </label>
            <div className="flex items-center justify-between bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 p-3 rounded-lg">
              <div className="space-y-0.5">
                <div className="text-sm font-bold font-mono text-zinc-900 dark:text-zinc-100">
                  {formData.timeSpentMinutes || 0} minutes
                </div>
                <div className="text-[10px] text-zinc-400">
                  Total logged focus time
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleLogTime(15)}
                  className="px-2 py-1 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 rounded text-[11px] font-mono font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  +15m
                </button>
                <button
                  type="button"
                  onClick={() => handleLogTime(30)}
                  className="px-2 py-1 bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 rounded text-[11px] font-mono font-semibold text-zinc-800 dark:text-zinc-200"
                >
                  +30m
                </button>
              </div>
            </div>
          </div>

          {/* Linked Note Integration */}
          <div className="space-y-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <label className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
              <Link size={12} /> Linked Note ID
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={formData.noteId || ''}
                onChange={e => setFormData({ ...formData, noteId: e.target.value })}
                placeholder="Optional Note ID reference..."
                className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono"
              />
              {formData.noteId && onOpenLinkedNote && (
                <button
                  type="button"
                  onClick={() => onOpenLinkedNote(formData.noteId!)}
                  className="px-2.5 py-1.5 bg-violet-500/10 text-violet-600 dark:text-violet-400 hover:bg-violet-500/20 rounded-lg text-xs font-semibold flex items-center gap-1"
                >
                  Open Note
                </button>
              )}
            </div>
          </div>

        </form>

        {/* Footer Actions */}
        <div className="p-4 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => formData.id && onDelete(formData.id)}
            className="px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Trash2 size={14} /> Delete
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-xs font-semibold transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-5 py-2 bg-violet-600 text-white hover:bg-violet-700 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-sm"
            >
              <Save size={14} /> {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
