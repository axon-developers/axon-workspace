import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { TodoistTaskItem, Task, Subtask } from './TodoistTaskItem';
export type { Task };
import { useReminders } from './useReminders';

import { QuickAddModal } from './QuickAddModal';
import { TaskDetailDrawer } from './TaskDetailDrawer';
import { PomodoroTimerModal } from './PomodoroTimerModal';
import { 
  Plus, Inbox, Calendar, Sun, Clock, Hash, Tag, Flame, 
  List, LayoutGrid, CheckCircle2, ChevronRight, ChevronLeft, ChevronDown, AlertCircle, Filter, 
  CalendarDays, CalendarRange, X, Check, Trash2, Bell, RefreshCw, SlidersHorizontal,
  Download, Layers, Sparkles, BarChart2, CheckSquare, ArrowUpRight, Folder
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

  // Task Detail Drawer State
  const [detailDrawerTask, setDetailDrawerTask] = useState<Task | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Pomodoro Focus Modal State
  const [activePomodoroTask, setActivePomodoroTask] = useState<Task | null>(null);
  const [isPomodoroOpen, setIsPomodoroOpen] = useState(false);

  // Multi-Select Batch State
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [showBatchRescheduleMenu, setShowBatchRescheduleMenu] = useState(false);
  const [showOverdueRescheduleMenu, setShowOverdueRescheduleMenu] = useState(false);

  // Filter State
  const [showFilters, setShowFilters] = useState(false);
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterLabel, setFilterLabel] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterDue, setFilterDue] = useState<string>('all');

  // Keyboard Navigation Index
  const [focusedTaskIndex, setFocusedTaskIndex] = useState<number>(-1);

  // Backend Stats Data (Streak, Velocity)
  const [statsData, setStatsData] = useState<{
    streakDays?: number;
    last7DaysCompleted?: Record<string, number>;
    totalTimeSpentMinutes?: number;
    completedToday?: number;
  }>({});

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

  // Wire browser reminders
  useReminders(tasks, async (updatedTask) => {
    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updatedTask) });
    } catch (e) { console.error(e); }
  });

  useEffect(() => {
    fetchTasks();
    fetchStats();

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if user typing in input/textarea
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;

      const key = e.key.toLowerCase();
      if (key === 'q') {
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

  const fetchStats = async () => {
    try {
      const res = await apiFetch<any>('/todo/stats');
      setStatsData(res || {});
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveTask = async (taskData: Task) => {
    try {
      await apiFetch<Task>('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData)
      });
      showToast('Task saved');
      fetchTasks();
      fetchStats();
    } catch (e) {
      console.error(e);
      showToast('Failed to save task', 'error');
    }
  };

  const handleToggleComplete = async (task: Task) => {
    const nowIso = new Date().toISOString();
    const isNowCompleted = !task.completed;
    const updated: Task = { 
      ...task, 
      completed: isNowCompleted, 
      status: isNowCompleted ? 'DONE' : 'TODO',
      completedAt: isNowCompleted ? nowIso : undefined
    };
    
    setTasks(prev => prev.map(t => t.id === task.id ? updated : t));

    try {
      await apiFetch('/todo/tasks', {
        method: 'POST',
        body: JSON.stringify(updated)
      });
      if (isNowCompleted) {
        showToast('Task completed! 🎉');
      }
      fetchStats();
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
      fetchStats();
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

  // --- POMODORO TIMER & LOGGING ---
  const handleStartPomodoro = (task: Task) => {
    setActivePomodoroTask(task);
    setIsPomodoroOpen(true);
  };

  const handleLogFocusTime = async (taskId: string, minutes: number) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;
    const updated = {
      ...targetTask,
      timeSpentMinutes: (targetTask.timeSpentMinutes || 0) + minutes
    };
    setTasks(prev => prev.map(t => t.id === taskId ? updated : t));
    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updated) });
      showToast(`Logged ${minutes}m focus time! 🔥`);
      fetchStats();
    } catch (e) { console.error(e); }
  };

  // --- MULTI-SELECT BATCH OPERATIONS ---
  const handleToggleSelectTask = (taskId: string) => {
    setSelectedTaskIds(prev => 
      prev.includes(taskId) ? prev.filter(id => id !== taskId) : [...prev, taskId]
    );
  };

  const handleSelectAllInView = () => {
    const viewTaskIds = filteredTasks.map(t => t.id!).filter(Boolean);
    if (selectedTaskIds.length === viewTaskIds.length) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(viewTaskIds);
    }
  };

  const handleBatchComplete = async () => {
    if (selectedTaskIds.length === 0) return;
    const nowIso = new Date().toISOString();
    const updatedTasks = tasks.map(t => {
      if (selectedTaskIds.includes(t.id!)) {
        return { ...t, completed: true, status: 'DONE' as Task['status'], completedAt: nowIso };
      }
      return t;
    });
    setTasks(updatedTasks);
    try {
      await apiFetch('/todo/tasks/bulk', { method: 'PUT', body: JSON.stringify(updatedTasks) });
      showToast(`Completed ${selectedTaskIds.length} tasks 🎉`);
      setSelectedTaskIds([]);
      fetchStats();
    } catch (e) { console.error(e); fetchTasks(); }
  };

  const handleBatchChangePriority = async (p: 'P1' | 'P2' | 'P3' | 'P4') => {
    if (selectedTaskIds.length === 0) return;
    const updatedTasks = tasks.map(t => selectedTaskIds.includes(t.id!) ? { ...t, priority: p } : t);
    setTasks(updatedTasks);
    try {
      await apiFetch('/todo/tasks/bulk', { method: 'PUT', body: JSON.stringify(updatedTasks) });
      showToast(`Set priority to ${p} for ${selectedTaskIds.length} tasks`);
      setSelectedTaskIds([]);
    } catch (e) { console.error(e); fetchTasks(); }
  };

  const handleBatchReschedule = async (targetDateStr: string) => {
    if (selectedTaskIds.length === 0) return;
    const updatedTasks = tasks.map(t => selectedTaskIds.includes(t.id!) ? { ...t, dueDate: targetDateStr } : t);
    setTasks(updatedTasks);
    try {
      await apiFetch('/todo/tasks/bulk', { method: 'PUT', body: JSON.stringify(updatedTasks) });
      showToast(`Rescheduled ${selectedTaskIds.length} tasks to ${targetDateStr}`);
      setSelectedTaskIds([]);
      setShowBatchRescheduleMenu(false);
    } catch (e) { console.error(e); fetchTasks(); }
  };

  const handleBatchDelete = async () => {
    if (selectedTaskIds.length === 0) return;
    if (!confirm(`Delete ${selectedTaskIds.length} selected tasks?`)) return;
    const remaining = tasks.filter(t => !selectedTaskIds.includes(t.id!));
    setTasks(remaining);
    try {
      await apiFetch('/todo/tasks/bulk', { method: 'PUT', body: JSON.stringify(remaining) });
      showToast(`Deleted ${selectedTaskIds.length} tasks`);
      setSelectedTaskIds([]);
      fetchStats();
    } catch (e) { console.error(e); fetchTasks(); }
  };

  // --- OVERDUE QUICK RESCHEDULER ---
  const handleRescheduleAllOverdue = async (option: 'today' | 'tomorrow' | 'nextweek') => {
    const today = new Date();
    let newDate = today.toISOString().split('T')[0];
    if (option === 'tomorrow') {
      const d = new Date(today); d.setDate(d.getDate() + 1);
      newDate = d.toISOString().split('T')[0];
    } else if (option === 'nextweek') {
      const d = new Date(today); d.setDate(d.getDate() + 7);
      newDate = d.toISOString().split('T')[0];
    }

    const todayStr = today.toISOString().split('T')[0];
    const overdueList = tasks.filter(t => t.dueDate && t.dueDate < todayStr && !t.completed);
    if (overdueList.length === 0) return;

    const overdueIds = overdueList.map(t => t.id);
    const updated = tasks.map(t => overdueIds.includes(t.id) ? { ...t, dueDate: newDate } : t);
    setTasks(updated);

    try {
      await apiFetch('/todo/tasks/bulk', { method: 'PUT', body: JSON.stringify(updated) });
      showToast(`Rescheduled ${overdueList.length} overdue tasks to ${newDate}`);
      setShowOverdueRescheduleMenu(false);
    } catch (e) { console.error(e); fetchTasks(); }
  };

  // --- EXPORT FUNCTIONALITY ---
  const handleExportCSV = () => {
    const headers = ['ID', 'Title', 'Description', 'Status', 'Priority', 'Project', 'Section', 'DueDate', 'DueTime', 'Completed', 'TimeSpentMinutes'];
    const rows = tasks.map(t => [
      t.id || '',
      `"${(t.title || '').replace(/"/g, '""')}"`,
      `"${(t.description || '').replace(/"/g, '""')}"`,
      t.status || 'TODO',
      t.priority || 'P4',
      t.projectId || 'inbox',
      t.sectionName || '',
      t.dueDate || '',
      t.dueTime || '',
      t.completed ? 'TRUE' : 'FALSE',
      t.timeSpentMinutes || 0
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `axon_tasks_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported tasks to CSV');
  };

  const handleExportICS = () => {
    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Axon Task Planner//EN'
    ];

    tasks.filter(t => t.dueDate && !t.completed).forEach(t => {
      const cleanDate = t.dueDate?.replace(/-/g, '');
      lines.push(
        'BEGIN:VEVENT',
        `SUMMARY:${t.title}`,
        `DESCRIPTION:${t.description || ''}`,
        `DTSTART;VALUE=DATE:${cleanDate}`,
        `UID:${t.id}@axon`,
        'END:VEVENT'
      );
    });

    lines.push('END:VCALENDAR');
    const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `axon_tasks_${new Date().toISOString().split('T')[0]}.ics`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Exported tasks to iCal (.ics)');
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
  const overdueTasks = tasks.filter(t => t.dueDate && t.dueDate < todayStr && !t.completed);
  const completedTodayCount = tasks.filter(t => t.completed).length;
  const activeFilterCount = [filterPriority, filterLabel, filterStatus, filterDue].filter(f => f !== 'all').length;

  // --- DRAG AND DROP STATE ---
  const [dragTaskId, setDragTaskId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  const handleDragStart = (taskId: string) => {
    setDragTaskId(taskId);
  };

  const handleDragOver = (e: React.DragEvent, statusOrDate: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverColumn(statusOrDate);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDropStatus = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (!dragTaskId) return;

    const task = tasks.find(t => t.id === dragTaskId);
    if (!task || task.status === newStatus) { setDragTaskId(null); return; }

    const updated: Task = {
      ...task,
      status: newStatus as Task['status'],
      completed: newStatus === 'DONE',
      completedAt: newStatus === 'DONE' ? new Date().toISOString() : undefined
    };

    setTasks(prev => prev.map(t => t.id === dragTaskId ? updated : t));
    setDragTaskId(null);

    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updated) });
      if (newStatus === 'DONE') showToast('Task moved to Done! 🎉');
      else showToast(`Task moved to ${newStatus.replace('_', ' ')}`);
      fetchStats();
    } catch (e) {
      console.error(e);
      fetchTasks();
    }
  };

  const handleDropDate = async (e: React.DragEvent, targetDateStr: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    if (!dragTaskId) return;

    const task = tasks.find(t => t.id === dragTaskId);
    if (!task || task.dueDate === targetDateStr) { setDragTaskId(null); return; }

    const updated: Task = {
      ...task,
      dueDate: targetDateStr
    };

    setTasks(prev => prev.map(t => t.id === dragTaskId ? updated : t));
    setDragTaskId(null);

    try {
      await apiFetch('/todo/tasks', { method: 'POST', body: JSON.stringify(updated) });
      showToast(`Rescheduled task to ${targetDateStr}`);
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
          onDragOver={(e) => handleDragOver(e, cellDateStr)}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDropDate(e, cellDateStr)}
          className={`h-32 border border-zinc-200 dark:border-zinc-800/60 p-2.5 bg-white dark:bg-zinc-900/40 flex flex-col justify-between hover:bg-violet-500/5 dark:hover:bg-violet-500/10 transition-all cursor-pointer group ${
            dragOverColumn === cellDateStr ? 'bg-violet-500/20 border-violet-500' : ''
          }`}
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
                draggable
                onDragStart={() => handleDragStart(t.id!)}
                className={`text-[10px] px-2 py-1 rounded-md truncate font-medium border flex items-center justify-between cursor-grab ${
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

  const hideInternalSidebar = layoutMode === 'weekly' || layoutMode === 'monthly';

  return (
    <div className="w-full space-y-6 pb-12">
      
      {/* Quick Add Hotkey Drawer Modal */}
      <QuickAddModal
        isOpen={showQuickAdd}
        onClose={() => setShowQuickAdd(false)}
        onSaveTask={handleSaveTask}
        projects={projects}
        defaultProjectId={activeView === 'today' || activeView === 'upcoming' ? 'inbox' : activeView}
        initialDueDate={quickAddDateOverride}
      />

      {/* Task Detail Drawer */}
      <TaskDetailDrawer
        task={detailDrawerTask}
        isOpen={isDrawerOpen}
        onClose={() => { setIsDrawerOpen(false); setDetailDrawerTask(null); }}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
        onStartPomodoro={handleStartPomodoro}
        projects={projects}
      />

      {/* Pomodoro Focus Modal */}
      <PomodoroTimerModal
        task={activePomodoroTask}
        isOpen={isPomodoroOpen}
        onClose={() => { setIsPomodoroOpen(false); setActivePomodoroTask(null); }}
        onLogFocusTime={handleLogFocusTime}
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

      {/* TOP HEADER: Productivity Velocity & Export Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-4 shadow-2xs">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded-2xl flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">Task Planner & Focus Engine</h2>
              {statsData.streakDays !== undefined && statsData.streakDays > 0 && (
                <span className="flex items-center gap-1 text-[11px] font-extrabold bg-gradient-to-r from-orange-500/10 to-amber-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 px-2 py-0.5 rounded-full">
                  <Flame size={12} className="text-orange-500 animate-pulse" />
                  {statsData.streakDays}-Day Streak!
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {tasks.filter(t => !t.completed).length} open tasks • {completedTodayCount} completed today • {statsData.totalTimeSpentMinutes || 0}m focus logged
            </p>
          </div>
        </div>

        {/* 7-Day Completion Velocity Heatmap Strip */}
        <div className="flex items-center gap-3 bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800/80 px-3 py-2 rounded-xl">
          <div className="text-[10px] font-mono font-bold uppercase text-zinc-400 shrink-0">
            7-Day Activity
          </div>
          <div className="flex items-end gap-1.5 h-7">
            {statsData.last7DaysCompleted ? (
              Object.entries(statsData.last7DaysCompleted).map(([d, cnt]) => {
                const heightPct = Math.min(100, Math.max(15, cnt * 25));
                return (
                  <div key={d} className="flex flex-col items-center group/bar relative">
                    <div 
                      className={`w-3.5 rounded-xs transition-all ${
                        cnt > 0 ? 'bg-violet-600 dark:bg-violet-500' : 'bg-zinc-200 dark:bg-zinc-800'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    {/* Tooltip */}
                    <div className="absolute bottom-full mb-1 hidden group-hover/bar:block bg-zinc-900 text-white text-[9px] px-1.5 py-0.5 rounded whitespace-nowrap z-20 font-mono">
                      {d}: {cnt} done
                    </div>
                  </div>
                );
              })
            ) : (
              <span className="text-[10px] text-zinc-400">Loading velocity...</span>
            )}
          </div>

          <div className="h-6 w-px bg-zinc-200 dark:bg-zinc-800 mx-1" />

          {/* Export Dropdown */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleExportCSV}
              className="px-2 py-1 text-[10px] font-semibold bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg transition-colors flex items-center gap-1"
              title="Export all tasks to CSV format"
            >
              <Download size={11} /> CSV
            </button>
            <button
              onClick={handleExportICS}
              className="px-2 py-1 text-[10px] font-semibold bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 rounded-lg transition-colors flex items-center gap-1"
              title="Export to iCal (.ics) format"
            >
              <Calendar size={11} /> iCal
            </button>
          </div>
        </div>
      </div>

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
                  className="bg-gradient-to-r from-amber-500 to-rose-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${goalPct}%` }}
                />
              </div>

              <p className="text-[10px] text-zinc-400 text-center">
                {goalPct >= 100 ? '🎉 Daily goal smashed!' : `${dailyGoal - completedTodayCount} more task(s) to reach goal.`}
              </p>
            </div>
          </div>
        )}

        {/* RIGHT TODOIST WORKSPACE CONTENT */}
        <div className={`${hideInternalSidebar ? 'col-span-12' : 'md:col-span-9'} space-y-4`}>
          
          {/* HEADER BAR: View Title & Layout Switcher */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
            
            <div className="flex items-center gap-3">
              <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 capitalize flex items-center gap-2">
                {activeView === 'today' && <Sun className="text-emerald-500" size={18} />}
                {activeView === 'upcoming' && <Calendar className="text-violet-500" size={18} />}
                {activeView === 'inbox' && <Inbox className="text-blue-500" size={18} />}
                {activeView} Tasks
              </h3>
              <span className="text-xs bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 font-mono font-bold px-2 py-0.5 rounded-full">
                {filteredTasks.length}
              </span>
            </div>

            {/* Controls Bar: Layout Selector & Filter Toggle */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              
              {/* Layout Mode Segmented Control */}
              <div className="bg-zinc-100 dark:bg-zinc-950 p-1 rounded-xl flex items-center gap-1 border border-zinc-200 dark:border-zinc-800">
                <button
                  onClick={() => setLayoutMode('list')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'list' 
                      ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-xs' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                  title="List View"
                >
                  <List size={14} /> <span className="hidden sm:inline">List</span>
                </button>
                <button
                  onClick={() => setLayoutMode('board')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'board' 
                      ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-xs' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                  title="Board View"
                >
                  <LayoutGrid size={14} /> <span className="hidden sm:inline">Board</span>
                </button>
                <button
                  onClick={() => setLayoutMode('weekly')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'weekly' 
                      ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-xs' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                  title="Weekly Planner View"
                >
                  <CalendarDays size={14} /> <span className="hidden sm:inline">Weekly</span>
                </button>
                <button
                  onClick={() => setLayoutMode('monthly')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                    layoutMode === 'monthly' 
                      ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-xs' 
                      : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100'
                  }`}
                  title="Monthly Calendar View"
                >
                  <CalendarRange size={14} /> <span className="hidden sm:inline">Monthly</span>
                </button>
              </div>

              {/* Advanced Filter Toggle Button */}
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  showFilters || activeFilterCount > 0
                    ? 'bg-violet-50 dark:bg-violet-500/10 border-violet-500 text-violet-600 dark:text-violet-400'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50'
                }`}
              >
                <SlidersHorizontal size={14} />
                <span className="hidden md:inline">Filters</span>
                {activeFilterCount > 0 && (
                  <span className="bg-violet-600 text-white font-bold text-[9px] h-4 w-4 rounded-full flex items-center justify-center">
                    {activeFilterCount}
                  </span>
                )}
              </button>
            </div>

          </div>

          {/* ADVANCED FILTER TOOLBAR */}
          {showFilters && (
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4 space-y-3 shadow-2xs animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                  <Filter size={14} className="text-violet-500" /> Filter Tasks
                </span>
                {activeFilterCount > 0 && (
                  <button
                    onClick={() => { setFilterPriority('all'); setFilterLabel('all'); setFilterStatus('all'); setFilterDue('all'); }}
                    className="text-[11px] font-semibold text-rose-500 hover:underline flex items-center gap-1"
                  >
                    <X size={12} /> Clear all filters
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-zinc-400">Priority</label>
                  <select
                    value={filterPriority}
                    onChange={(e) => setFilterPriority(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">All Priorities</option>
                    <option value="P1">P1 - High</option>
                    <option value="P2">P2 - Medium</option>
                    <option value="P3">P3 - Low</option>
                    <option value="P4">P4 - None</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-zinc-400">Status</label>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">All Tasks</option>
                    <option value="pending">Open / Pending</option>
                    <option value="done">Completed</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-zinc-400">Due Date</label>
                  <select
                    value={filterDue}
                    onChange={(e) => setFilterDue(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">Any Date</option>
                    <option value="today">Due Today</option>
                    <option value="overdue">Overdue</option>
                    <option value="thisweek">Due Next 7 Days</option>
                    <option value="nodate">No Date Set</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold uppercase text-zinc-400">Label Tag</label>
                  <select
                    value={filterLabel}
                    onChange={(e) => setFilterLabel(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="all">All Labels</option>
                    {allLabels.map(lbl => (
                      <option key={lbl} value={lbl}>@{lbl}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* VIEW MODE 1: STANDARD LIST VIEW */}
          {layoutMode === 'list' && (
            <div className="space-y-4">
              
              {/* OVERDUE TASKS SECTION (Shown only in 'today' view) */}
              {activeView === 'today' && overdueTasks.length > 0 && (
                <div className="bg-rose-500/5 dark:bg-rose-950/20 border border-rose-500/20 rounded-2xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-xs">
                      <AlertCircle size={14} />
                      <span>Overdue Tasks ({overdueTasks.length})</span>
                    </div>

                    {/* Reschedule Overdue Smart Button */}
                    <div className="relative">
                      <button
                        onClick={() => setShowOverdueRescheduleMenu(!showOverdueRescheduleMenu)}
                        className="px-2.5 py-1 bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 rounded-lg text-xs font-semibold transition-all flex items-center gap-1"
                      >
                        <span>Reschedule All</span>
                        <ChevronDown size={12} />
                      </button>

                      {showOverdueRescheduleMenu && (
                        <div className="absolute right-0 mt-1 w-44 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-30 py-1 text-xs">
                          <button
                            onClick={() => handleRescheduleAllOverdue('today')}
                            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium"
                          >
                            Reschedule to Today
                          </button>
                          <button
                            onClick={() => handleRescheduleAllOverdue('tomorrow')}
                            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium"
                          >
                            Reschedule to Tomorrow
                          </button>
                          <button
                            onClick={() => handleRescheduleAllOverdue('nextweek')}
                            className="w-full text-left px-3 py-1.5 hover:bg-zinc-100 dark:hover:bg-zinc-800 font-medium"
                          >
                            Reschedule to Next Week
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    {overdueTasks.map(task => (
                      <TodoistTaskItem
                        key={task.id}
                        task={task}
                        isSelected={selectedTaskIds.includes(task.id!)}
                        onToggleSelect={handleToggleSelectTask}
                        onToggleComplete={handleToggleComplete}
                        onEdit={(t) => { setDetailDrawerTask(t); setIsDrawerOpen(true); }}
                        onDelete={handleDeleteTask}
                        onAddSubtask={handleAddSubtask}
                        onToggleSubtask={handleToggleSubtask}
                        onStartPomodoro={handleStartPomodoro}
                        projectName={projects.find(p => p.id === task.projectId)?.name}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* MAIN TASK LIST */}
              {loading ? (
                <div className="text-center py-12 text-zinc-400 text-xs font-mono">Loading tasks...</div>
              ) : filteredTasks.length === 0 ? (
                <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-12 text-center space-y-3">
                  <CheckCircle2 size={42} className="mx-auto text-emerald-500 opacity-80" />
                  <h4 className="font-bold text-zinc-900 dark:text-zinc-100 text-sm">All caught up!</h4>
                  <p className="text-xs text-zinc-400 max-w-sm mx-auto">No tasks match your active view or filter rules. Press <kbd className="px-1.5 py-0.5 bg-zinc-100 dark:bg-zinc-800 rounded text-[10px] font-mono">Q</kbd> to add a new task.</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1 text-[11px] font-semibold text-zinc-400">
                    <button onClick={handleSelectAllInView} className="hover:text-violet-600 text-left">
                      {selectedTaskIds.length === filteredTasks.length ? 'Deselect All' : 'Select All'}
                    </button>
                    <span>{filteredTasks.length} items</span>
                  </div>

                  {filteredTasks.map((task, idx) => (
                    <TodoistTaskItem
                      key={task.id}
                      task={task}
                      isSelected={selectedTaskIds.includes(task.id!)}
                      isFocusedItem={idx === focusedTaskIndex}
                      onToggleSelect={handleToggleSelectTask}
                      onToggleComplete={handleToggleComplete}
                      onEdit={(t) => { setDetailDrawerTask(t); setIsDrawerOpen(true); }}
                      onDelete={handleDeleteTask}
                      onAddSubtask={handleAddSubtask}
                      onToggleSubtask={handleToggleSubtask}
                      onStartPomodoro={handleStartPomodoro}
                      projectName={projects.find(p => p.id === task.projectId)?.name}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* VIEW MODE 2: KANBAN BOARD VIEW */}
          {layoutMode === 'board' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { id: 'BACKLOG', title: 'Backlog', color: 'border-zinc-400' },
                { id: 'TODO', title: 'To Do', color: 'border-blue-500' },
                { id: 'IN_PROGRESS', title: 'In Progress', color: 'border-amber-500' },
                { id: 'DONE', title: 'Done', color: 'border-emerald-500' }
              ].map(column => {
                const colTasks = filteredTasks.filter(t => (t.status || (t.completed ? 'DONE' : 'TODO')) === column.id);
                return (
                  <div
                    key={column.id}
                    onDragOver={(e) => handleDragOver(e, column.id)}
                    onDragLeave={handleDragLeave}
                    onDrop={(e) => handleDropStatus(e, column.id)}
                    className={`bg-white dark:bg-zinc-900 border-t-4 ${column.color} border border-zinc-200 dark:border-zinc-800 rounded-2xl p-3 flex flex-col space-y-3 min-h-[500px] transition-all ${
                      dragOverColumn === column.id ? 'bg-violet-500/10 border-violet-500' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between px-1">
                      <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">{column.title}</h4>
                      <span className="text-[10px] bg-zinc-100 dark:bg-zinc-800 text-zinc-500 font-bold px-2 py-0.5 rounded-full">
                        {colTasks.length}
                      </span>
                    </div>

                    <div className="flex-1 space-y-2 overflow-y-auto">
                      {colTasks.map(t => (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => handleDragStart(t.id!)}
                          className="cursor-grab active:cursor-grabbing"
                        >
                          <TodoistTaskItem
                            task={t}
                            isSelected={selectedTaskIds.includes(t.id!)}
                            onToggleSelect={handleToggleSelectTask}
                            onToggleComplete={handleToggleComplete}
                            onEdit={(taskToEdit) => { setDetailDrawerTask(taskToEdit); setIsDrawerOpen(true); }}
                            onDelete={handleDeleteTask}
                            onStartPomodoro={handleStartPomodoro}
                            projectName={projects.find(p => p.id === t.projectId)?.name}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* VIEW MODE 3: WEEKLY PLANNER VIEW */}
          {layoutMode === 'weekly' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                <button
                  onClick={() => navigateWeek('prev')}
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 text-xs font-semibold"
                >
                  <ChevronLeft size={16} /> Previous Week
                </button>

                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <CalendarDays size={16} className="text-violet-500" />
                  Week of {currentWeekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </h3>

                <button
                  onClick={() => navigateWeek('next')}
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 text-xs font-semibold"
                >
                  Next Week <ChevronRight size={16} />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
                {getWeekDays(currentWeekStart).map(dayDate => {
                  const dayStr = dayDate.toISOString().split('T')[0];
                  const dayTasks = tasks.filter(t => t.dueDate === dayStr);
                  const isToday = dayStr === todayStr;

                  return (
                    <div
                      key={dayStr}
                      onDragOver={(e) => handleDragOver(e, dayStr)}
                      onDragLeave={handleDragLeave}
                      onDrop={(e) => handleDropDate(e, dayStr)}
                      className={`bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800/80 rounded-2xl p-3 flex flex-col space-y-2 min-h-[350px] transition-all ${
                        isToday ? 'ring-2 ring-violet-500/50 bg-violet-500/5' : ''
                      } ${dragOverColumn === dayStr ? 'bg-violet-500/20 border-violet-500' : ''}`}
                    >
                      <div className="flex justify-between items-center pb-2 border-b border-zinc-100 dark:border-zinc-800">
                        <span className={`text-xs font-bold ${isToday ? 'text-violet-600 dark:text-violet-400' : 'text-zinc-700 dark:text-zinc-300'}`}>
                          {dayDate.toLocaleDateString('en-US', { weekday: 'short', day: 'numeric' })}
                        </span>
                        <button
                          onClick={() => { setQuickAddDateOverride(dayStr); setShowQuickAdd(true); }}
                          className="p-1 text-zinc-400 hover:text-violet-600 rounded"
                          title="Add task for this day"
                        >
                          <Plus size={13} />
                        </button>
                      </div>

                      <div className="flex-1 space-y-2 overflow-y-auto">
                        {dayTasks.map(t => (
                          <div key={t.id} draggable onDragStart={() => handleDragStart(t.id!)} className="cursor-grab">
                            <TodoistTaskItem
                              task={t}
                              onToggleComplete={handleToggleComplete}
                              onEdit={(taskToEdit) => { setDetailDrawerTask(taskToEdit); setIsDrawerOpen(true); }}
                              onDelete={handleDeleteTask}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* VIEW MODE 4: MONTHLY CALENDAR VIEW */}
          {layoutMode === 'monthly' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-4">
                <button
                  onClick={() => navigateMonth('prev')}
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 text-xs font-semibold"
                >
                  <ChevronLeft size={16} /> Previous Month
                </button>

                <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                  <CalendarRange size={16} className="text-violet-500" />
                  {currentMonthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h3>

                <button
                  onClick={() => navigateMonth('next')}
                  className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 text-xs font-semibold"
                >
                  Next Month <ChevronRight size={16} />
                </button>
              </div>

              <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl overflow-hidden p-2">
                <div className="grid grid-cols-7 gap-1 text-center py-2 text-[11px] font-bold text-zinc-400 border-b border-zinc-200 dark:border-zinc-800 mb-1">
                  <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {renderMonthlyCalendar()}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* FLOATING MULTI-SELECT BATCH OPERATIONS TOOLBAR */}
      {selectedTaskIds.length > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-900 text-white border border-zinc-700/80 px-4 py-2.5 rounded-2xl shadow-2xl flex items-center gap-4 animate-in slide-in-from-bottom duration-200">
          <span className="text-xs font-bold text-violet-400 font-mono">
            {selectedTaskIds.length} task(s) selected
          </span>

          <div className="h-4 w-px bg-zinc-700" />

          <div className="flex items-center gap-2">
            <button
              onClick={handleBatchComplete}
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
            >
              <CheckCircle2 size={13} /> Complete
            </button>

            <button
              onClick={() => handleBatchChangePriority('P1')}
              className="px-2.5 py-1 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30 text-xs font-semibold rounded-lg border border-rose-500/30"
            >
              Set P1
            </button>

            <button
              onClick={() => handleBatchChangePriority('P2')}
              className="px-2.5 py-1 bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 text-xs font-semibold rounded-lg border border-amber-500/30"
            >
              Set P2
            </button>

            <div className="relative">
              <button
                onClick={() => setShowBatchRescheduleMenu(!showBatchRescheduleMenu)}
                className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold rounded-lg flex items-center gap-1"
              >
                <Calendar size={13} /> Reschedule
              </button>

              {showBatchRescheduleMenu && (
                <div className="absolute bottom-full mb-2 left-0 w-40 bg-zinc-800 border border-zinc-700 rounded-xl shadow-xl py-1 text-xs text-zinc-100 z-50">
                  <button
                    onClick={() => handleBatchReschedule(todayStr)}
                    className="w-full text-left px-3 py-1.5 hover:bg-zinc-700 font-medium"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => {
                      const tom = new Date(); tom.setDate(tom.getDate() + 1);
                      handleBatchReschedule(tom.toISOString().split('T')[0]);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-zinc-700 font-medium"
                  >
                    Tomorrow
                  </button>
                  <button
                    onClick={() => {
                      const nextWk = new Date(); nextWk.setDate(nextWk.getDate() + 7);
                      handleBatchReschedule(nextWk.toISOString().split('T')[0]);
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-zinc-700 font-medium"
                  >
                    Next Week
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={handleBatchDelete}
              className="px-3 py-1 bg-rose-600/20 text-rose-400 hover:bg-rose-600/30 border border-rose-500/30 text-xs font-semibold rounded-lg flex items-center gap-1 transition-colors"
            >
              <Trash2 size={13} /> Delete
            </button>
          </div>

          <button
            onClick={() => setSelectedTaskIds([])}
            className="p-1 text-zinc-400 hover:text-white rounded-lg"
            title="Clear selection"
          >
            <X size={16} />
          </button>
        </div>
      )}

    </div>
  );
}
