import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { TodoistTaskItem, Task, Subtask } from './TodoistTaskItem';
export type { Task };
import { useReminders } from './useReminders';

import { QuickAddModal } from './QuickAddModal';
import { 
  Plus, Inbox, Calendar, Sun, Clock, Hash, Tag, Flame, 
  List, LayoutGrid, CheckCircle2, ChevronRight, ChevronLeft, AlertCircle, Filter, 
  CalendarDays, CalendarRange, X, Check, Trash2, Bell, RefreshCw, SlidersHorizontal 
} from 'lucide-react';

export function TodoModule() {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Active View State
  const [activeView, setActiveView] = useState<'inbox' | 'today' | 'upcoming' | string>('today');
  const [layoutMode, setLayoutMode] = useState<'list' | 'board' | 'weekly' | 'monthly'>('list');

  // Quick Add Modal State
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickAddDateOverride, setQuickAddDateOverride] = useState<string | undefined>();

  // Filter State (Phase 3)
  const [showFilters, setShowFilters] = useState(false);
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterLabel, setFilterLabel] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDue, setFilterDue] = useState<string>('all');

  // Wire browser reminders
  useReminders(tasks, async (updatedTask) => {
    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updatedTask) });
    } catch (e) { console.error(e); }
  });
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Day Planned Work Popup Modal State (for Monthly view clicks)
  const [selectedDayPopupDate, setSelectedDayPopupDate] = useState<string | null>(null);

  // Projects list
  const [projects, setProjects] = useState([
    { id: 'inbox', name: 'Inbox', color: '#6366f1' },
    { id: 'personal', name: 'Personal', color: '#ec4899' },
    { id: 'work', name: 'Work', color: '#3b82f6' },
    { id: 'ideas', name: 'Ideas', color: '#eab308' },
  ]);

  const [newProjectName, setNewProjectName] = useState('');

  // Weekly & Monthly Navigation States
  const [currentWeekStart, setCurrentWeekStart] = useState<Date>(() => {
    const d = new Date();
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
  });

  const [currentMonthDate, setCurrentMonthDate] = useState<Date>(new Date());

  useEffect(() => {
    fetchTasks();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'q' && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setQuickAddDateOverride(undefined);
        setShowQuickAdd(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Task[]>('/todo/tasks');
      setTasks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveTask = async (taskData: any) => {
    try {
      await apiFetch<Task>('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData)
      });
      showToast('Task saved');
      fetchTasks();
    } catch (e) {
      console.error(e);
      showToast('Failed to save task', 'error');
    }
  };

  const handleToggleComplete = async (task: Task) => {
    const updated = { ...task, completed: !task.completed, status: (!task.completed ? 'DONE' : 'TODO') as Task['status'] };
    
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));

    try {
      await apiFetch('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(updated)
      });
      if (!task.completed) {
        showToast('Task completed! 🎉');
      }
    } catch (e) {
      console.error(e);
      fetchTasks();
    }
  };

  const handleDeleteTask = async (id: string) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    try {
      await apiFetch(`/todo/tasks/${id}`, { method: 'DELETE' });
      showToast('Task deleted');
      fetchTasks();
    } catch (e) {
      console.error(e);
      showToast('Failed to delete task', 'error');
    }
  };

  const handleAddSubtask = async (taskId: string, subtaskTitle: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    const newSub: Subtask = {
      id: String(Date.now()),
      title: subtaskTitle,
      completed: false
    };

    const updatedTask = {
      ...targetTask,
      subtasks: [...(targetTask.subtasks || []), newSub]
    };

    setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));

    try {
      await apiFetch('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(updatedTask)
      });
      showToast('Subtask added');
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleSubtask = async (taskId: string, subtaskId: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask || !targetTask.subtasks) return;

    const updatedSubtasks = targetTask.subtasks.map(s => 
      s.id === subtaskId ? { ...s, completed: !s.completed } : s
    );

    const updatedTask = { ...targetTask, subtasks: updatedSubtasks };
    setTasks(prev => prev.map(t => t.id === taskId ? updatedTask : t));

    try {
      await apiFetch('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(updatedTask)
      });
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    const id = newProjectName.trim().toLowerCase().replace(/\s+/g, '-');
    if (!projects.some(p => p.id === id)) {
      setProjects(prev => [...prev, { id, name: newProjectName.trim(), color: '#8b5cf6' }]);
    }
    setActiveView(id);
    setNewProjectName('');
    showToast(`Project #${newProjectName.trim()} created`);
  };

  // View Filtering Logic
  const todayStr = new Date().toISOString().split('T')[0];
  
  // Collect unique labels from all tasks
  const allLabels = useMemo(() => {
    const labelSet = new Set<string>();
    tasks.forEach(t => { if (t.label && t.label !== 'General') labelSet.add(t.label); });
    return Array.from(labelSet).sort();
  }, [tasks]);

  const getFilteredTasks = () => {
    let base: Task[] = [];
    switch (activeView) {
      case 'inbox':
        base = tasks.filter(t => !t.projectId || t.projectId === 'inbox'); break;
      case 'today':
        // Only EXACTLY today's tasks (NOT overdue — those get a separate section)
        base = tasks.filter(t => t.dueDate === todayStr); break;
      case 'upcoming':
        base = tasks.filter(t => t.dueDate && t.dueDate > todayStr); break;
      default:
        base = tasks.filter(t => t.projectId === activeView);
    }

    // Apply advanced filters
    if (filterPriority !== 'all') base = base.filter(t => t.priority === filterPriority);
    if (filterLabel !== 'all') base = base.filter(t => t.label === filterLabel);
    if (filterStatus === 'pending') base = base.filter(t => !t.completed);
    if (filterStatus === 'done') base = base.filter(t => t.completed);
    if (filterDue === 'today') base = base.filter(t => t.dueDate === todayStr);
    if (filterDue === 'overdue') base = base.filter(t => t.dueDate && t.dueDate < todayStr && !t.completed);
    if (filterDue === 'nodate') base = base.filter(t => !t.dueDate);
    if (filterDue === 'thisweek') {
      const weekEnd = new Date(); weekEnd.setDate(weekEnd.getDate() + 7);
      const weekEndStr = weekEnd.toISOString().split('T')[0];
      base = base.filter(t => t.dueDate && t.dueDate >= todayStr && t.dueDate <= weekEndStr);
    }

    return base;
  };

  const filteredTasks = getFilteredTasks();
  // Overdue = past date, not completed, shown SEPARATELY only in Today view
  const overdueTasks = tasks.filter(t => t.dueDate && t.dueDate < todayStr && !t.completed);
  const completedTodayCount = tasks.filter(t => t.completed).length;
  const activeFilterCount = [filterPriority, filterLabel, filterStatus, filterDue].filter(f => f !== 'all').length;

  // --- DRAG AND DROP STATE ---
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const handleDragStart = (taskId: string) => {
    setDragTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, status: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(status);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (!dragTaskId) return;

    const task = tasks.find(t => t.id === dragTaskId);
    if (!task || task.status === newStatus) { setDragTaskId(null); return; }

    const updated: Task = {
      ...task,
      status: newStatus as Task['status'],
      completed: newStatus === 'DONE',
    };

    // Optimistic update
    setTasks(prev => prev.map(t => t.id === dragTaskId ? updated : t));
    setDragTaskId(null);

    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updated) });
      if (newStatus === 'DONE') showToast('Task moved to Done! 🎉');
      else showToast(`Task moved to ${newStatus.replace('_', ' ')}`);
    } catch (e) {
      console.error(e);
      fetchTasks();
    }
  };

  const dailyGoal = 5;
  const goalPct = Math.min(100, Math.round((completedTodayCount / dailyGoal) * 100));


  // --- WEEKLY VIEW HELPERS ---
  const getWeekDays = (startDate: Date) => {
    const days = [];
    const curr = new Date(startDate);
    for (let i = 0; i < 7; i++) {
      const dateCopy = new Date(curr);
      dateCopy.setDate(curr.getDate() + i);
      days.push(dateCopy);
    }
    return days;
  };

  const navigateWeek = (dir: 'prev' | 'next') => {
    const newStart = new Date(currentWeekStart);
    newStart.setDate(newStart.getDate() + (dir === 'next' ? 7 : -7));
    setCurrentWeekStart(newStart);
  };

  // --- MONTHLY VIEW HELPERS ---
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const days = new Date(year, month + 1, 0).getDate();
    const firstDayIndex = new Date(year, month, 1).getDay();
    return { days, firstDayIndex };
  };

  const navigateMonth = (dir: 'prev' | 'next') => {
    const newMonth = new Date(currentMonthDate);
    newMonth.setMonth(newMonth.getMonth() + (dir === 'next' ? 1 : -1));
    setCurrentMonthDate(newMonth);
  };

  const renderMonthlyCalendar = () => {
    const { days, firstDayIndex } = getDaysInMonth(currentMonthDate);
    const cells = [];

    for (let i = 0; i < firstDayIndex; i++) {
      cells.push(<div key={`empty-${i}`} className="h-32 border border-zinc-200 dark:border-zinc-800/40 bg-zinc-100/40 dark:bg-zinc-950/20 opacity-30"></div>);
    }

    const year = currentMonthDate.getFullYear();
    const month = String(currentMonthDate.getMonth() + 1).padStart(2, '0');

    for (let day = 1; day <= days; day++) {
      const dayStr = String(day).padStart(2, '0');
      const cellDateStr = `${year}-${month}-${dayStr}`;
      const dayTasks = tasks.filter(t => t.dueDate === cellDateStr);

      cells.push(
        <div 
          key={day} 
          onClick={() => setSelectedDayPopupDate(cellDateStr)}
          className="h-32 border border-zinc-200 dark:border-zinc-800/60 p-2.5 bg-white dark:bg-zinc-900/40 flex flex-col justify-between hover:bg-violet-500/5 dark:hover:bg-violet-500/10 transition-all cursor-pointer group"
        >
          <div className="flex justify-between items-start">
            <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
              cellDateStr === todayStr 
                ? 'bg-violet-600 text-white shadow-xs' 
                : 'text-zinc-700 dark:text-zinc-300'
            }`}>{day}</span>
            {dayTasks.length > 0 && (
              <span className="text-[10px] text-violet-700 dark:text-violet-400 bg-violet-100 dark:bg-violet-950/50 px-1.5 py-0.5 rounded-full font-bold">
                {dayTasks.length} task{dayTasks.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto my-1.5 space-y-1.5 pr-1">
            {dayTasks.map(t => (
              <div 
                key={t.id} 
                className={`text-[10px] px-2 py-1 rounded-md truncate font-medium border flex items-center justify-between ${
                  t.priority === 'P1' ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20' :
                  t.priority === 'P2' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20' :
                  t.priority === 'P3' ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20' :
                  'bg-zinc-500/10 text-zinc-600 dark:text-zinc-400 border-zinc-500/20'
                } ${t.completed ? 'line-through opacity-40' : ''}`}
                title={t.title}
              >
                <span className="truncate">{t.title}</span>
                {t.dueTime && <span className="font-mono text-[9px] opacity-75 shrink-0 ml-1">{t.dueTime}</span>}
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center text-[10px] text-zinc-400 group-hover:text-violet-600 dark:group-hover:text-violet-400 font-semibold transition-colors pt-1">
            <span>View All</span>
            <Plus size={12} />
          </div>
        </div>
      );
    }

    return cells;
  };

  // Determine whether internal sidebar should be hidden
  const hideInternalSidebar = layoutMode === 'weekly' || layoutMode === 'monthly';

  return (
    <div className="space-y-6 w-full">
      
      {/* Quick Add Hotkey Drawer Modal */}
      <QuickAddModal
        isOpen={showQuickAdd}
        onClose={() => setShowQuickAdd(false)}
        onSaveTask={handleSaveTask}
        projects={projects}
        defaultProjectId={activeView === 'today' || activeView === 'upcoming' ? 'inbox' : activeView}
        initialDueDate={quickAddDateOverride}
      />

      {/* MONTHLY DAY PLANNED WORK POPUP MODAL */}
      {selectedDayPopupDate && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-lg w-full shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 text-zinc-900 dark:text-zinc-100">
            <div className="flex justify-between items-center px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40">
              <div className="flex items-center gap-2">
                <Calendar className="text-violet-600 dark:text-violet-400" size={18} />
                <h3 className="font-bold text-sm text-zinc-900 dark:text-white">
                  Planned Work for {new Date(selectedDayPopupDate).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
                </h3>
              </div>
              <button 
                onClick={() => setSelectedDayPopupDate(null)}
                className="p-1 text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[450px] overflow-y-auto">
              {tasks.filter(t => t.dueDate === selectedDayPopupDate).length === 0 ? (
                <div className="text-center py-8 space-y-2">
                  <CheckCircle2 size={36} className="mx-auto text-emerald-500 opacity-60" />
                  <p className="text-xs font-semibold text-zinc-500">No tasks scheduled for this day.</p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {tasks.filter(t => t.dueDate === selectedDayPopupDate).map(t => (
                    <div key={t.id} className="p-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <button
                          onClick={() => handleToggleComplete(t)}
                          className={`h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 ${
                            t.completed ? 'bg-zinc-500 border-zinc-500 text-white' : 'border-violet-500'
                          }`}
                        >
                          {t.completed && <Check size={10} strokeWidth={3} />}
                        </button>
                        <div className="min-w-0">
                          <h4 className={`text-xs font-semibold ${t.completed ? 'line-through text-zinc-400' : 'text-zinc-900 dark:text-zinc-100'}`}>
                            {t.title}
                          </h4>
                          {t.dueTime && <span className="text-[10px] text-zinc-400 font-mono">⏰ {t.dueTime}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded font-mono ${
                          t.priority === 'P1' ? 'bg-red-500/10 text-red-500' :
                          t.priority === 'P2' ? 'bg-amber-500/10 text-amber-500' :
                          t.priority === 'P3' ? 'bg-blue-500/10 text-blue-500' : 'bg-zinc-500/10 text-zinc-400'
                        }`}>
                          {t.priority || 'P4'}
                        </span>
                        <button 
                          onClick={() => handleDeleteTask(t.id!)}
                          className="p-1 text-zinc-400 hover:text-rose-500 rounded"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 flex justify-between items-center">
              <button
                onClick={() => {
                  const dateStr = selectedDayPopupDate;
                  setSelectedDayPopupDate(null);
                  setQuickAddDateOverride(dateStr);
                  setShowQuickAdd(true);
                }}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs"
              >
                <Plus size={14} /> Add Task for this Day
              </button>
              <button
                onClick={() => setSelectedDayPopupDate(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Todoist Grid Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 min-h-[600px]">
        
        {/* LEFT TODOIST SIDEBAR (Hidden in Weekly/Monthly mode) */}
        {!hideInternalSidebar && (
          <div className="md:col-span-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 flex flex-col justify-between shadow-2xs space-y-6 select-none">
            
            <div className="space-y-6">
              {/* Quick Add Button */}
              <button
                onClick={() => { setQuickAddDateOverride(undefined); setShowQuickAdd(true); }}
                className="w-full flex items-center justify-center gap-2 bg-violet-600 hover:bg-violet-700 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md shadow-violet-500/20 transition-all"
              >
                <Plus size={16} /> Add Task <span className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded font-mono">Q</span>
              </button>

              {/* Main Views Group */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 block">Views</span>
                
                <button
                  onClick={() => setActiveView('today')}
                  className={`w-full flex justify-between items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeView === 'today'
                      ? 'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 font-bold border-l-[3px] border-violet-600 dark:border-violet-500'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Sun size={16} className="text-emerald-500" />
                    <span>Today</span>
                  </div>
                  <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full">
                    {tasks.filter(t => t.dueDate === todayStr && !t.completed).length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveView('upcoming')}
                  className={`w-full flex justify-between items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeView === 'upcoming'
                      ? 'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 font-bold border-l-[3px] border-violet-600 dark:border-violet-500'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Calendar size={16} className="text-violet-500" />
                    <span>Upcoming</span>
                  </div>
                  <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold px-2 py-0.5 rounded-full">
                    {tasks.filter(t => t.dueDate && t.dueDate > todayStr && !t.completed).length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveView('inbox')}
                  className={`w-full flex justify-between items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                    activeView === 'inbox'
                      ? 'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 font-bold border-l-[3px] border-violet-600 dark:border-violet-500'
                      : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <Inbox size={16} className="text-blue-500" />
                    <span>Inbox</span>
                  </div>
                  <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold px-2 py-0.5 rounded-full">
                    {tasks.filter(t => (!t.projectId || t.projectId === 'inbox') && !t.completed).length}
                  </span>
                </button>
              </div>

              {/* Projects List */}
              <div className="space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 block">Projects</span>
                {projects.filter(p => p.id !== 'inbox').map(p => {
                  const isSelected = activeView === p.id;
                  const pTasksCount = tasks.filter(t => t.projectId === p.id && !t.completed).length;
                  return (
                    <button
                      key={p.id}
                      onClick={() => setActiveView(p.id)}
                      className={`w-full flex justify-between items-center px-3 py-2 rounded-xl text-xs font-semibold transition-all ${
                        isSelected
                          ? 'bg-violet-50 dark:bg-violet-500/10 text-violet-700 dark:text-violet-400 font-bold border-l-[3px] border-violet-600 dark:border-violet-500'
                          : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Hash size={14} style={{ color: p.color }} />
                        <span className="truncate">{p.name}</span>
                      </div>
                      <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold px-2 py-0.5 rounded-full">
                        {pTasksCount}
                      </span>
                    </button>
                  );
                })}

                <form onSubmit={handleAddProject} className="pt-2 px-2">
                  <input
                    type="text"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                    placeholder="+ Add project..."
                  />
                </form>
              </div>

              {/* Labels Panel */}
              {allLabels.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 block">Labels</span>
                  {allLabels.map(lbl => {
                    const isSelected = filterLabel === lbl;
                    const lblCount = tasks.filter(t => t.label === lbl && !t.completed).length;
                    return (
                      <button
                        key={lbl}
                        onClick={() => setFilterLabel(isSelected ? 'all' : lbl)}
                        className={`w-full flex justify-between items-center px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                          isSelected
                            ? 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-400 border-l-[3px] border-amber-500'
                            : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/40 border-l-[3px] border-transparent'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <Tag size={12} className="text-amber-500" />
                          <span className="truncate">@{lbl}</span>
                        </div>
                        <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold px-1.5 py-0.5 rounded-full">{lblCount}</span>
                      </button>
                    );
                  })}
                  {filterLabel !== 'all' && (
                    <button onClick={() => setFilterLabel('all')} className="w-full text-[10px] text-zinc-400 hover:text-rose-500 text-left px-3 py-1">✕ Clear label filter</button>
                  )}
                </div>
              )}
            </div>

            {/* Karma Productivity Widget */}
            <div className="p-3 bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-2">
              <div className="flex justify-between items-center text-xs">
                <div className="flex items-center gap-1.5 font-bold text-amber-600 dark:text-amber-400">
                  <Flame size={15} /> Daily Karma Goal
                </div>
                <span className="font-mono text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                  {completedTodayCount}/{dailyGoal} tasks
                </span>
              </div>
              
              <div className="w-full bg-zinc-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                <div 
                  className="bg-gradient-to-r from-amber-500 to-amber-400 h-full rounded-full transition-all duration-500"
                  style={{ width: `${goalPct}%` }}
                />
              </div>
              <p className="text-[10px] text-zinc-400">Streak: 4 days in a row! 🔥</p>
            </div>

          </div>
        )}

        {/* RIGHT MAIN TASKS AREA (Spans 12 cols in Weekly/Monthly mode, 9 cols in List/Board) */}
        <div className={hideInternalSidebar ? 'md:col-span-12 space-y-6' : 'md:col-span-9 space-y-6'}>
          
          {/* Header & 4 View Mode Controls (List | Board | Weekly | Monthly) */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs flex flex-wrap justify-between items-center gap-4">
            <div>
              <h3 className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-white capitalize flex items-center gap-2">
                {activeView === 'today' ? <Sun className="text-emerald-500" size={20} /> :
                 activeView === 'upcoming' ? <Calendar className="text-violet-500" size={20} /> :
                 activeView === 'inbox' ? <Inbox className="text-blue-500" size={20} /> :
                 <Hash className="text-violet-500" size={20} />}
                {activeView} View
              </h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''} listed
              </p>
            </div>

            {/* Layout Toggle Selector: List / Board / Weekly / Monthly */}
            <div className="flex items-center gap-2">
              <div className="flex bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl p-1">
                <button
                  onClick={() => setLayoutMode('list')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'list' 
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  title="List View"
                >
                  <List size={14} /> List
                </button>
                <button
                  onClick={() => setLayoutMode('board')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'board' 
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  title="Kanban Board View"
                >
                  <LayoutGrid size={14} /> Board
                </button>
                <button
                  onClick={() => setLayoutMode('weekly')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'weekly' 
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  title="Weekly 7-Day View"
                >
                  <CalendarDays size={14} /> Weekly
                </button>
                <button
                  onClick={() => setLayoutMode('monthly')}
                  className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'monthly' 
                      ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
                  }`}
                  title="Monthly Calendar View"
                >
                  <CalendarRange size={14} /> Monthly
                </button>
              </div>

              <button
                onClick={() => { setQuickAddDateOverride(undefined); setShowQuickAdd(true); }}
                className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold shadow-xs"
              >
                <Plus size={14} /> Add Task
              </button>
            </div>
          </div>

          {/* 🔔 Notification Permission Banner */}
          {typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default' && (
            <div className="bg-violet-500/8 border border-violet-500/20 p-3.5 rounded-2xl flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 text-violet-700 dark:text-violet-300">
                <Bell size={16} className="text-violet-500 shrink-0" />
                <span className="font-semibold">Enable browser notifications to get task reminders directly on your desktop.</span>
              </div>
              <button
                onClick={() => Notification.requestPermission()}
                className="shrink-0 bg-violet-600 hover:bg-violet-700 text-white px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all"
              >
                Enable Reminders 🔔
              </button>
            </div>
          )}

          {/* 🎛️ Advanced Filter Bar */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl px-4 py-3 shadow-2xs">
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                <SlidersHorizontal size={13} />
                Filters
                {activeFilterCount > 0 && (
                  <span className="bg-violet-500 text-white px-1.5 py-0.5 rounded-full font-bold">{activeFilterCount}</span>
                )}
              </div>

              {/* Priority Filter */}
              <select
                value={filterPriority}
                onChange={(e) => setFilterPriority(e.target.value)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border focus:outline-none cursor-pointer transition-all ${
                  filterPriority !== 'all'
                    ? 'bg-red-500/10 border-red-500/30 text-red-600 dark:text-red-400'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                <option value="all">🚩 All Priorities</option>
                <option value="P1">🔴 P1 – Urgent</option>
                <option value="P2">🟠 P2 – High</option>
                <option value="P3">🔵 P3 – Medium</option>
                <option value="P4">⚪ P4 – Normal</option>
              </select>

              {/* Status Filter */}
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border focus:outline-none cursor-pointer transition-all ${
                  filterStatus !== 'all'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                <option value="all">✅ All Status</option>
                <option value="pending">⏳ Pending</option>
                <option value="done">✔️ Done</option>
              </select>

              {/* Due Date Filter */}
              <select
                value={filterDue}
                onChange={(e) => setFilterDue(e.target.value)}
                className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border focus:outline-none cursor-pointer transition-all ${
                  filterDue !== 'all'
                    ? 'bg-blue-500/10 border-blue-500/30 text-blue-600 dark:text-blue-400'
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                }`}
              >
                <option value="all">📅 All Dates</option>
                <option value="today">📍 Due Today</option>
                <option value="thisweek">📆 This Week</option>
                <option value="overdue">🚨 Overdue</option>
                <option value="nodate">📭 No Date</option>
              </select>

              {/* Label Filter (from sidebar but also accessible here) */}
              {allLabels.length > 0 && (
                <select
                  value={filterLabel}
                  onChange={(e) => setFilterLabel(e.target.value)}
                  className={`text-[11px] font-semibold px-2.5 py-1.5 rounded-xl border focus:outline-none cursor-pointer transition-all ${
                    filterLabel !== 'all'
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                      : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-500'
                  }`}
                >
                  <option value="all">🏷️ All Labels</option>
                  {allLabels.map(l => <option key={l} value={l}>@{l}</option>)}
                </select>
              )}

              {/* Clear All Filters */}
              {activeFilterCount > 0 && (
                <button
                  onClick={() => { setFilterPriority('all'); setFilterLabel('all'); setFilterStatus('all'); setFilterDue('all'); }}
                  className="text-[11px] text-rose-500 hover:text-rose-600 font-semibold flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-500/20 bg-rose-500/5 transition-all"
                >
                  <X size={12} /> Clear All
                </button>
              )}

              <span className="ml-auto text-[11px] text-zinc-400 font-mono">{filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}</span>
            </div>
          </div>

          {/* Render Active Layout View */}

          {loading ? (
            <div className="flex flex-col items-center justify-center h-64 text-zinc-400">
              <div className="animate-spin rounded-full h-7 w-7 border-t-2 border-b-2 border-violet-500 mb-2"></div>
              <p className="text-xs font-medium">Loading tasks...</p>
            </div>
          ) : layoutMode === 'list' ? (
            /* 1. LIST VIEW */
            <div className="space-y-4">

              {/* ⚠️ OVERDUE SECTION — Only shown in Today view */}
              {activeView === 'today' && overdueTasks.length > 0 && (
                <div className="bg-white dark:bg-zinc-900 border border-rose-400/40 dark:border-rose-500/30 rounded-2xl overflow-hidden shadow-2xs">
                  <div className="flex items-center justify-between px-5 py-3 bg-rose-500/8 dark:bg-rose-500/10 border-b border-rose-400/20">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                      <AlertCircle size={15} />
                      <span className="text-xs font-bold uppercase tracking-wider">Overdue ({overdueTasks.length})</span>
                      <span className="text-[10px] font-medium opacity-70">— These tasks are past their due date</span>
                    </div>
                  </div>
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                    {overdueTasks.map(task => (
                      <div key={task.id} className="px-2 py-1">
                        <TodoistTaskItem
                          task={task}
                          onToggleComplete={handleToggleComplete}
                          onEdit={(t) => { setEditingTask(t); setShowQuickAdd(true); }}
                          onDelete={handleDeleteTask}
                          onAddSubtask={handleAddSubtask}
                          onToggleSubtask={handleToggleSubtask}
                          projectName={projects.find(p => p.id === task.projectId)?.name}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ✅ TODAY'S TASKS */}
              {filteredTasks.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-2xl p-12 text-center shadow-2xs">
                  <CheckCircle2 size={44} className="mx-auto text-emerald-500 mb-3 opacity-60" />
                  <h4 className="font-bold text-zinc-900 dark:text-white text-base">
                    {activeView === 'today' ? 'All done for today! 🎉' : 'No tasks here'}
                  </h4>
                  <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">Press 'Q' on your keyboard to quickly capture a new task in natural language.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredTasks.map(task => (
                    <TodoistTaskItem
                      key={task.id}
                      task={task}
                      onToggleComplete={handleToggleComplete}
                      onEdit={(t) => { setEditingTask(t); setShowQuickAdd(true); }}
                      onDelete={handleDeleteTask}
                      onAddSubtask={handleAddSubtask}
                      onToggleSubtask={handleToggleSubtask}
                      projectName={projects.find(p => p.id === task.projectId)?.name}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : layoutMode === 'board' ? (
            /* 2. KANBAN BOARD VIEW — Drag & Drop */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { status: 'TODO', label: 'To Do', color: 'text-zinc-500', accent: 'bg-zinc-500', ring: 'ring-zinc-400/40', dot: 'bg-zinc-400' },
                { status: 'IN_PROGRESS', label: 'In Progress', color: 'text-amber-600 dark:text-amber-400', accent: 'bg-amber-500', ring: 'ring-amber-400/40', dot: 'bg-amber-400' },
                { status: 'DONE', label: 'Done', color: 'text-emerald-600 dark:text-emerald-400', accent: 'bg-emerald-500', ring: 'ring-emerald-400/40', dot: 'bg-emerald-400' },
              ].map(({ status, label, color, accent, ring, dot }) => {
                const statusTasks = filteredTasks.filter(t => t.status === status);
                const isDropTarget = dragOverColumn === status;
                return (
                  <div
                    key={status}
                    onDragOver={(e) => handleDragOver(e, status)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDrop(e, status)}
                    className={`flex flex-col rounded-2xl border p-4 min-h-[500px] transition-all duration-200 ${
                      isDropTarget
                        ? `bg-violet-50 dark:bg-violet-950/30 border-violet-400 dark:border-violet-500 ring-2 ${ring} scale-[1.01]`
                        : 'bg-zinc-50/60 dark:bg-zinc-900/60 border-zinc-200 dark:border-zinc-800'
                    }`}
                  >
                    {/* Column Header */}
                    <div className="flex justify-between items-center pb-3 mb-1 border-b border-zinc-200 dark:border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${dot}`}></span>
                        <h4 className={`font-bold text-xs uppercase tracking-wider ${color}`}>{label}</h4>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${accent}/10 ${color}`}>
                        {statusTasks.length}
                      </span>
                    </div>

                    {/* Drop Zone hint */}
                    {isDropTarget && (
                      <div className="border-2 border-dashed border-violet-400 dark:border-violet-500 rounded-xl p-3 mb-2 text-center text-xs text-violet-600 dark:text-violet-400 font-semibold bg-violet-500/5">
                        Drop here to move to <strong>{label}</strong>
                      </div>
                    )}

                    {/* Task Cards */}
                    <div className="flex flex-col gap-2 flex-1">
                      {statusTasks.length === 0 && !isDropTarget && (
                        <div className="flex-1 flex items-center justify-center text-zinc-300 dark:text-zinc-700 text-[11px] font-medium text-center border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-4">
                          No tasks here.<br/>Drag a task to move it.
                        </div>
                      )}
                      {statusTasks.map(t => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => handleDragStart(t.id!)}
                          onDragEnd={() => { setDragTaskId(null); setDragOverColumn(null); }}
                          className={`cursor-grab active:cursor-grabbing transition-all duration-150 rounded-xl ${
                            dragTaskId === t.id ? 'opacity-40 scale-95 shadow-lg' : 'opacity-100'
                          }`}
                        >
                          <TodoistTaskItem
                            task={t}
                            onToggleComplete={handleToggleComplete}
                            onEdit={(t) => { setEditingTask(t); setShowQuickAdd(true); }}
                            onDelete={handleDeleteTask}
                            onAddSubtask={handleAddSubtask}
                            onToggleSubtask={handleToggleSubtask}
                            projectName={projects.find(p => p.id === t.projectId)?.name}
                          />
                        </div>
                      ))}
                    </div>

                    {/* Add Task to this column */}
                    <button
                      onClick={() => { setQuickAddDateOverride(undefined); setShowQuickAdd(true); }}
                      className="mt-3 w-full flex items-center gap-1.5 text-[11px] text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 border border-dashed border-zinc-200 dark:border-zinc-800 hover:border-violet-400 rounded-xl px-3 py-2 transition-all"
                    >
                      <Plus size={13} /> Add task
                    </button>
                  </div>
                );
              })}
            </div>

          ) : layoutMode === 'weekly' ? (
            /* 3. REDESIGNED WEEKLY VIEW (7 Full-Width Day Columns) */
            <div className="space-y-4">
              {/* Week Navigation Header */}
              <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <CalendarDays size={16} className="text-violet-600 dark:text-violet-400" />
                  Week of {currentWeekStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                </span>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => navigateWeek('prev')} 
                    className="p-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => {
                      const d = new Date();
                      const day = d.getDay();
                      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
                      setCurrentWeekStart(new Date(d.setDate(diff)));
                    }}
                    className="px-3 py-1 border border-zinc-200 dark:border-zinc-800 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  >
                    This Week
                  </button>
                  <button 
                    onClick={() => navigateWeek('next')} 
                    className="p-1.5 border border-zinc-200 dark:border-zinc-800 rounded-xl hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              {/* 7 Days Columns Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
                {getWeekDays(currentWeekStart).map(dayDate => {
                  const dayDateStr = dayDate.toISOString().split('T')[0];
                  const dayName = dayDate.toLocaleDateString('en-US', { weekday: 'short' });
                  const formattedDay = dayDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                  const isToday = dayDateStr === todayStr;
                  const dayTasks = tasks.filter(t => t.dueDate === dayDateStr);

                  return (
                    <div 
                      key={dayDateStr}
                      className={`bg-white dark:bg-zinc-900 border rounded-2xl p-3 flex flex-col min-h-[480px] space-y-3 shadow-2xs ${
                        isToday ? 'border-violet-500/60 ring-1 ring-violet-500/30' : 'border-zinc-200 dark:border-zinc-800'
                      }`}
                    >
                      {/* Day Column Header */}
                      <div className="flex justify-between items-center pb-2.5 border-b border-zinc-100 dark:border-zinc-800">
                        <div>
                          <span className={`text-[10px] font-extrabold uppercase tracking-wider block ${isToday ? 'text-violet-600 dark:text-violet-400' : 'text-zinc-400'}`}>
                            {dayName}
                          </span>
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{formattedDay}</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          isToday ? 'bg-violet-600 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                        }`}>
                          {dayTasks.length}
                        </span>
                      </div>

                      {/* Redesigned Sleek Cards Container */}
                      <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px] pr-0.5">
                        {dayTasks.map(t => (
                          <div 
                            key={t.id} 
                            className={`p-2.5 rounded-xl border bg-zinc-50/80 dark:bg-zinc-950/60 hover:bg-white dark:hover:bg-zinc-900 transition-all space-y-1.5 group ${
                              t.priority === 'P1' ? 'border-l-4 border-l-rose-500 border-zinc-200 dark:border-zinc-800' :
                              t.priority === 'P2' ? 'border-l-4 border-l-amber-500 border-zinc-200 dark:border-zinc-800' :
                              t.priority === 'P3' ? 'border-l-4 border-l-blue-500 border-zinc-200 dark:border-zinc-800' :
                              'border-l-4 border-l-zinc-400 border-zinc-200 dark:border-zinc-800'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <button
                                onClick={() => handleToggleComplete(t)}
                                className={`h-3.5 w-3.5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                                  t.completed ? 'bg-zinc-500 border-zinc-500 text-white' : 'border-zinc-400 hover:border-violet-500'
                                }`}
                              >
                                {t.completed && <Check size={8} strokeWidth={3} />}
                              </button>
                              <h5 className={`text-xs font-semibold leading-tight flex-1 ${t.completed ? 'line-through text-zinc-400' : 'text-zinc-900 dark:text-zinc-100'}`}>
                                {t.title}
                              </h5>
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-1 text-[9px] text-zinc-400 pt-1 border-t border-zinc-100 dark:border-zinc-800/60">
                              {t.dueTime && <span className="font-mono text-zinc-500">⏰ {t.dueTime}</span>}
                              {t.label && <span className="bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 px-1.5 py-0.2 rounded">@{t.label}</span>}
                            </div>
                          </div>
                        ))}
                      </div>

                      <button
                        onClick={() => {
                          setQuickAddDateOverride(dayDateStr);
                          setShowQuickAdd(true);
                        }}
                        className="w-full text-[10px] text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 border border-dashed border-zinc-200 dark:border-zinc-800 hover:border-violet-500/40 rounded-xl py-1.5 flex items-center justify-center gap-1 font-semibold transition-all"
                      >
                        <Plus size={12} /> Add for {dayName}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            /* 4. REDESIGNED FULL-WIDTH MONTHLY CALENDAR VIEW */
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm flex items-center gap-2">
                  <CalendarRange className="text-violet-600 dark:text-violet-400" size={18} />
                  {currentMonthDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => navigateMonth('prev')}
                    className="p-1.5 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => setCurrentMonthDate(new Date())}
                    className="px-3 py-1 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
                  >
                    This Month
                  </button>
                  <button 
                    onClick={() => navigateMonth('next')}
                    className="p-1.5 border border-zinc-200 dark:border-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white transition-colors"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-px bg-zinc-200 dark:bg-zinc-800 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-800">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                  <div key={d} className="bg-zinc-50 dark:bg-zinc-950 py-2.5 text-center text-[10px] font-bold text-zinc-500 uppercase tracking-wider">
                    {d}
                  </div>
                ))}
                {renderMonthlyCalendar()}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
