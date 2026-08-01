import React, { useState, useEffect } from 'react';
import { parseTaskInput, ParsedTaskInput } from './parseTaskInput';
import { 
  Plus, Calendar, Clock, Flag, Hash, Tag, X, CornerDownLeft, Sparkles, 
  Trash2, ListChecks, Bell, RefreshCw 
} from 'lucide-react';

interface SubtaskItem {
  id: string;
  title: string;
  completed: boolean;
}

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTask: (taskData: any) => void;
  projects: { id: string; name: string; color: string }[];
  defaultProjectId?: string;
  initialDueDate?: string;
}

export function QuickAddModal({
  isOpen,
  onClose,
  onSaveTask,
  projects,
  defaultProjectId = 'inbox',
  initialDueDate
}: QuickAddModalProps) {
  const [rawInput, setRawInput] = useState('');
  const [description, setDescription] = useState('');
  const [selectedProject, setSelectedProject] = useState(defaultProjectId);
  const [selectedPriority, setSelectedPriority] = useState<'P1' | 'P2' | 'P3' | 'P4'>('P4');
  const [selectedDueDate, setSelectedDueDate] = useState('');
  const [selectedDueTime, setSelectedDueTime] = useState('');
  const [selectedLabel, setSelectedLabel] = useState('');
  const [parsedPreview, setParsedPreview] = useState<ParsedTaskInput | null>(null);

  // Reminder state
  const [reminderMinutesBefore, setReminderMinutesBefore] = useState<number>(-1); // -1 = no reminder

  // Recurring state
  const [recurringType, setRecurringType] = useState<'none' | 'daily' | 'weekly' | 'monthly' | 'weekdays'>('none');
  const [recurringDay, setRecurringDay] = useState('');

  // Subtasks State
  const [subtasks, setSubtasks] = useState<SubtaskItem[]>([]);
  const [newSubtaskInput, setNewSubtaskInput] = useState('');

  useEffect(() => {
    if (isOpen) {
      setRawInput('');
      setDescription('');
      setSelectedProject(defaultProjectId);
      setSelectedPriority('P4');
      setSelectedDueDate(initialDueDate || new Date().toISOString().split('T')[0]);
      setSelectedDueTime('');
      setSelectedLabel('');
      setReminderMinutesBefore(-1);
      setRecurringType('none');
      setRecurringDay('');
      setSubtasks([]);
      setNewSubtaskInput('');
      setParsedPreview(null);
    }
  }, [isOpen, defaultProjectId, initialDueDate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setRawInput(text);

    if (text.trim()) {
      const parsed = parseTaskInput(text);
      setParsedPreview(parsed);

      if (parsed.priority !== 'P4') setSelectedPriority(parsed.priority);
      if (parsed.projectId) {
        const found = projects.find(p => p.id.toLowerCase() === parsed.projectId?.toLowerCase() || p.name.toLowerCase() === parsed.projectId?.toLowerCase());
        if (found) setSelectedProject(found.id);
      }
      if (parsed.dueDate) setSelectedDueDate(parsed.dueDate);
      if (parsed.dueTime) {
        setSelectedDueTime(parsed.dueTime);
        // Auto-set reminder to 15 mins before if dueTime detected
        if (reminderMinutesBefore === -1) setReminderMinutesBefore(15);
      }
      if (parsed.label) setSelectedLabel(parsed.label);
      if (parsed.recurringType && parsed.recurringType !== 'none') {
        setRecurringType(parsed.recurringType);
        if (parsed.recurringDay) setRecurringDay(parsed.recurringDay);
      }
    } else {
      setParsedPreview(null);
    }
  };

  const handleAddSubtask = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newSubtaskInput.trim()) return;
    setSubtasks(prev => [
      ...prev,
      { id: String(Date.now()), title: newSubtaskInput.trim(), completed: false }
    ]);
    setNewSubtaskInput('');
  };

  const handleRemoveSubtask = (id: string) => {
    setSubtasks(prev => prev.filter(s => s.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const finalTitle = parsedPreview ? parsedPreview.title : rawInput;
    if (!finalTitle.trim()) return;

    onSaveTask({
      title: finalTitle,
      description,
      priority: selectedPriority,
      projectId: selectedProject,
      dueDate: selectedDueDate,
      dueTime: selectedDueTime,
      label: selectedLabel || 'General',
      status: 'TODO',
      completed: false,
      subtasks,
      reminderMinutesBefore: reminderMinutesBefore,
      recurringType: recurringType,
      recurringDay: recurringDay || undefined,
    });

    onClose();
  };

  if (!isOpen) return null;

  const priorityColors = {
    P1: { flag: 'text-red-500', bg: 'bg-red-500/10 text-red-500 border-red-500/30', label: 'P1 – Urgent' },
    P2: { flag: 'text-amber-500', bg: 'bg-amber-500/10 text-amber-500 border-amber-500/30', label: 'P2 – High' },
    P3: { flag: 'text-blue-500', bg: 'bg-blue-500/10 text-blue-500 border-blue-500/30', label: 'P3 – Medium' },
    P4: { flag: 'text-zinc-400', bg: 'bg-zinc-800/40 text-zinc-400 border-zinc-700', label: 'P4 – Normal' }
  };

  return (
    <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-start justify-center pt-12 p-4 overflow-y-auto">
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-zinc-900 dark:text-zinc-100 my-4">
        
        {/* Header */}
        <div className="flex justify-between items-center px-6 py-4 border-b border-zinc-100 dark:border-zinc-800/80 bg-zinc-50/50 dark:bg-zinc-950/40">
          <div className="flex items-center gap-2 text-xs font-bold text-violet-600 dark:text-violet-400 uppercase tracking-wider">
            <Sparkles size={16} /> Create Task <span className="text-[10px] text-zinc-400 font-mono font-normal">(Press Q anywhere)</span>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-zinc-900 dark:hover:text-white p-1 rounded-lg">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          {/* Title Input */}
          <div className="space-y-2">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Task Name *</label>
            <input
              type="text"
              autoFocus
              value={rawInput}
              onChange={handleInputChange}
              className="w-full text-lg font-bold bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-4 py-2.5 text-zinc-900 dark:text-white focus:outline-none focus:border-violet-500 placeholder-zinc-400"
              placeholder="e.g. Team standup every Monday at 9am #Work @meeting p2"
              required
            />
          </div>

          {/* Smart Parsed Preview */}
          {parsedPreview && (
            <div className="flex flex-wrap items-center gap-1.5 p-2.5 rounded-xl bg-violet-500/5 border border-violet-500/15 text-[11px]">
              <span className="text-violet-600 dark:text-violet-400 font-mono text-[10px] font-bold">SMART PARSED:</span>
              <span className="px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 font-semibold">
                "{parsedPreview.title}"
              </span>
              {parsedPreview.dueDate && <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono">📅 {parsedPreview.dueDate}</span>}
              {parsedPreview.dueTime && <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-mono">⏰ {parsedPreview.dueTime}</span>}
              {parsedPreview.projectId && <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400 font-mono">#{parsedPreview.projectId}</span>}
              {parsedPreview.label && <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 font-mono">@{parsedPreview.label}</span>}
              {parsedPreview.recurringType && parsedPreview.recurringType !== 'none' && (
                <span className="px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 font-mono">🔁 {parsedPreview.recurringType}{parsedPreview.recurringDay ? ' ' + parsedPreview.recurringDay : ''}</span>
              )}
              <span className={`px-2 py-0.5 rounded-full font-bold font-mono border ${priorityColors[parsedPreview.priority].bg}`}>{parsedPreview.priority}</span>
            </div>
          )}

          {/* Description */}
          <div className="space-y-1">
            <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full h-20 text-xs bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-3 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 placeholder-zinc-400 resize-none leading-relaxed"
              placeholder="Add extra notes, requirements, links or context..."
            />
          </div>

          {/* Grid Selectors */}
          <div className="grid grid-cols-2 gap-3">
            {/* Due Date */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Due Date</label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Calendar size={14} className="text-zinc-400 shrink-0" />
                <input type="date" value={selectedDueDate} onChange={(e) => setSelectedDueDate(e.target.value)} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] font-mono w-full" />
              </div>
            </div>

            {/* Due Time */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Due Time</label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Clock size={14} className="text-zinc-400 shrink-0" />
                <input type="time" value={selectedDueTime} onChange={(e) => { setSelectedDueTime(e.target.value); if (reminderMinutesBefore === -1) setReminderMinutesBefore(15); }} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] font-mono w-full" />
              </div>
            </div>

            {/* Project */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Project</label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Hash size={14} className="text-zinc-400 shrink-0" />
                <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] w-full">
                  {projects.map(p => (<option key={p.id} value={p.id}>{p.name}</option>))}
                </select>
              </div>
            </div>

            {/* Priority */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Priority</label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Flag size={14} className={priorityColors[selectedPriority].flag} />
                <select value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value as any)} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] font-bold w-full">
                  <option value="P1">P1 – Urgent (Red)</option>
                  <option value="P2">P2 – High (Orange)</option>
                  <option value="P3">P3 – Medium (Blue)</option>
                  <option value="P4">P4 – Normal (Gray)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Reminder & Recurring Row */}
          <div className="grid grid-cols-2 gap-3 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            
            {/* Reminder Bell */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <Bell size={11} /> Reminder Notification
              </label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Bell size={14} className={reminderMinutesBefore >= 0 ? 'text-violet-500' : 'text-zinc-400'} />
                <select 
                  value={reminderMinutesBefore}
                  onChange={(e) => setReminderMinutesBefore(Number(e.target.value))}
                  className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] w-full"
                >
                  <option value={-1}>No reminder</option>
                  <option value={0}>At due time</option>
                  <option value={5}>5 mins before</option>
                  <option value={15}>15 mins before</option>
                  <option value={30}>30 mins before</option>
                  <option value={60}>1 hour before</option>
                  <option value={120}>2 hours before</option>
                  <option value={1440}>1 day before</option>
                </select>
              </div>
              {reminderMinutesBefore >= 0 && (
                <p className="text-[10px] text-violet-600 dark:text-violet-400 font-semibold px-1">
                  🔔 Browser notification will fire {reminderMinutesBefore === 0 ? 'at due time' : `${reminderMinutesBefore} min${reminderMinutesBefore > 1 ? 's' : ''} before`}
                </p>
              )}
            </div>

            {/* Recurring */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <RefreshCw size={11} /> Recurring Schedule
              </label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <RefreshCw size={14} className={recurringType !== 'none' ? 'text-purple-500' : 'text-zinc-400'} />
                <select value={recurringType} onChange={(e) => setRecurringType(e.target.value as any)} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] w-full">
                  <option value="none">No repeat</option>
                  <option value="daily">Every day</option>
                  <option value="weekdays">Every weekday (Mon-Fri)</option>
                  <option value="weekly">Every week</option>
                  <option value="monthly">Every month</option>
                </select>
              </div>
              {recurringType !== 'none' && (
                <p className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold px-1">
                  🔁 Repeats {recurringType}{recurringDay ? ` on ${recurringDay}` : ''}
                </p>
              )}
            </div>
          </div>

          {/* Label & Subtasks */}
          <div className="grid grid-cols-2 gap-4 pt-1 border-t border-zinc-100 dark:border-zinc-800">
            
            {/* Label */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400">Label Tag</label>
              <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-2 rounded-xl">
                <Tag size={14} className="text-zinc-400 shrink-0" />
                <input type="text" value={selectedLabel} onChange={(e) => setSelectedLabel(e.target.value)} className="bg-transparent text-zinc-900 dark:text-zinc-100 focus:outline-none text-[11px] w-full" placeholder="e.g. urgent, meeting, call..." />
              </div>
            </div>

            {/* Subtasks area */}
            <div className="space-y-1">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1">
                <ListChecks size={11} /> Subtasks ({subtasks.length})
              </label>
              {subtasks.length > 0 && (
                <div className="space-y-0.5 max-h-20 overflow-y-auto">
                  {subtasks.map((st, i) => (
                    <div key={st.id} className="flex items-center justify-between px-2 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800/40 border border-zinc-200 dark:border-zinc-700 text-[10px]">
                      <span className="text-zinc-800 dark:text-zinc-200 truncate">{i + 1}. {st.title}</span>
                      <button type="button" onClick={() => handleRemoveSubtask(st.id)} className="text-zinc-400 hover:text-rose-500 ml-1 shrink-0"><Trash2 size={11} /></button>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newSubtaskInput}
                  onChange={(e) => setNewSubtaskInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddSubtask(); }}}
                  className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-lg px-2 py-1 text-[10px] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  placeholder="Add subtask..."
                />
                <button type="button" onClick={() => handleAddSubtask()} className="px-2 py-1 bg-zinc-200 dark:bg-zinc-800 rounded-lg text-[10px] font-semibold text-zinc-800 dark:text-zinc-200">+</button>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex justify-end items-center gap-3 pt-4 border-t border-zinc-100 dark:border-zinc-800">
            <button type="button" onClick={onClose} className="px-5 py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-xl">
              Cancel
            </button>
            <button type="submit" className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white px-6 py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-violet-500/20 transition-all">
              Save Task <CornerDownLeft size={14} />
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
