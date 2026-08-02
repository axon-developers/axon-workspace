import React, { useState } from 'react';
import { 
  Check, Calendar, Clock, Flag, Tag, Trash2, Edit3, ChevronDown, ChevronRight, Plus, Hash, Bell, RefreshCw, Flame, Layers
} from 'lucide-react';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id?: string;
  title: string;
  description?: string;
  status: 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'DONE';
  priority: 'P1' | 'P2' | 'P3' | 'P4';
  projectId?: string;
  sectionId?: string;
  sectionName?: string;
  dueDate?: string;
  dueTime?: string;
  label?: string;
  completed: boolean;
  subtasks?: Subtask[];
  // Reminder & Recurring
  reminderMinutesBefore?: number;
  recurringType?: 'none' | 'daily' | 'weekly' | 'monthly' | 'weekdays';
  recurringDay?: string;
  // Focus & Meta
  timeSpentMinutes?: number;
  noteId?: string;
  createdAt?: string;
  updatedAt?: string;
  completedAt?: string;
}

interface TodoistTaskItemProps {
  task: Task;
  onToggleComplete: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onAddSubtask?: (taskId: string, subtaskTitle: string) => void;
  onToggleSubtask?: (taskId: string, subtaskId: string) => void;
  onStartPomodoro?: (task: Task) => void;
  isSelected?: boolean;
  onToggleSelect?: (taskId: string) => void;
  projectName?: string;
  isFocusedItem?: boolean;
}

export function TodoistTaskItem({
  task,
  onToggleComplete,
  onEdit,
  onDelete,
  onAddSubtask,
  onToggleSubtask,
  onStartPomodoro,
  isSelected,
  onToggleSelect,
  projectName = 'Inbox',
  isFocusedItem
}: TodoistTaskItemProps) {
  const [expandedSubtasks, setExpandedSubtasks] = useState(false);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [showAddSubtaskInput, setShowAddSubtaskInput] = useState(false);

  const priorityStyles = {
    P1: { ring: 'border-red-500 text-red-500 hover:bg-red-500/20', bg: 'bg-red-500/10 text-red-600 dark:text-red-400' },
    P2: { ring: 'border-amber-500 text-amber-500 hover:bg-amber-500/20', bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
    P3: { ring: 'border-blue-500 text-blue-500 hover:bg-blue-500/20', bg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
    P4: { ring: 'border-zinc-400 text-zinc-400 hover:bg-zinc-400/20', bg: 'bg-zinc-500/10 text-zinc-500' }
  };

  const normalizePriority = (p?: string): 'P1' | 'P2' | 'P3' | 'P4' => {
    if (p === 'P1' || p === 'HIGH') return 'P1';
    if (p === 'P2' || p === 'MEDIUM') return 'P2';
    if (p === 'P3' || p === 'LOW') return 'P3';
    return 'P4';
  };

  const currentPriority = normalizePriority(task.priority);
  const subtasksCount = task.subtasks ? task.subtasks.length : 0;
  const completedSubtasksCount = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;

  const handleCreateSubtaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim() || !onAddSubtask || !task.id) return;
    onAddSubtask(task.id, newSubtaskTitle.trim());
    setNewSubtaskTitle('');
    setShowAddSubtaskInput(false);
  };

  return (
    <div className={`group bg-white dark:bg-zinc-900 border ${
      isFocusedItem ? 'border-violet-500 ring-1 ring-violet-500/50' : 'border-zinc-200 dark:border-zinc-800/80 hover:border-zinc-300 dark:hover:border-zinc-700/80'
    } rounded-xl px-3 py-2 shadow-2xs transition-all space-y-1 ${isSelected ? 'bg-violet-50/50 dark:bg-violet-950/20' : ''}`}>
      
      <div className="flex items-center gap-2.5">
        {/* Multi-Select Checkbox */}
        {onToggleSelect && task.id && (
          <input
            type="checkbox"
            checked={isSelected || false}
            onChange={() => onToggleSelect(task.id!)}
            className="rounded text-violet-600 focus:ring-violet-500 h-3.5 w-3.5 cursor-pointer shrink-0"
            title="Select for batch action"
          />
        )}

        {/* Todoist Circular Radio Button */}
        <button
          onClick={() => onToggleComplete(task)}
          className={`h-4.5 w-4.5 rounded-full border-2 ${priorityStyles[currentPriority].ring} flex items-center justify-center shrink-0 transition-all ${
            task.completed ? 'bg-zinc-400 border-zinc-400 text-white dark:bg-zinc-600 dark:border-zinc-600 scale-105' : ''
          }`}
          title="Mark complete"
        >
          {task.completed && <Check size={11} strokeWidth={3} />}
        </button>

        {/* Task Content */}
        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
          <div className="flex items-center gap-2 min-w-0">
            <h4 
              onClick={() => onEdit(task)}
              className={`text-xs font-semibold leading-snug text-zinc-900 dark:text-zinc-100 truncate cursor-pointer hover:text-violet-600 dark:hover:text-violet-400 ${
                task.completed ? 'line-through text-zinc-400 dark:text-zinc-500' : ''
              }`}
            >
              {task.title}
            </h4>
            
            {task.description && (
              <span className="text-[10px] text-zinc-400 truncate max-w-[200px] hidden md:inline">
                — {task.description}
              </span>
            )}
          </div>

          {/* Badges & Metadata */}
          <div className="flex items-center gap-2 text-[10px] shrink-0">
            {task.dueDate && (
              <span className={`flex items-center gap-1 font-mono font-semibold ${
                task.dueDate < new Date().toISOString().split('T')[0] && !task.completed
                  ? 'text-rose-600 dark:text-rose-400 font-bold'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}>
                <Calendar size={10} /> {task.dueDate} {task.dueTime ? `@ ${task.dueTime}` : ''}
              </span>
            )}

            {projectName && (
              <span className="hidden sm:flex items-center gap-0.5 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 px-1.5 py-0.5 rounded font-mono text-[9px]">
                <Hash size={9} /> {projectName}
              </span>
            )}

            {task.sectionName && (
              <span className="hidden sm:flex items-center gap-0.5 text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded font-mono text-[9px]">
                <Layers size={9} /> {task.sectionName}
              </span>
            )}

            {task.label && (
              <span className="hidden sm:flex items-center gap-0.5 text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800/60 px-1.5 py-0.5 rounded text-[9px]">
                <Tag size={9} /> {task.label}
              </span>
            )}

            {currentPriority !== 'P4' && (
              <span className={`px-1.5 py-0.2 rounded font-bold font-mono text-[9px] ${priorityStyles[currentPriority].bg}`}>
                {currentPriority}
              </span>
            )}

            {/* ⏱️ Logged Focus Time Badge */}
            {task.timeSpentMinutes !== undefined && task.timeSpentMinutes > 0 && (
              <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded font-semibold text-[9px]">
                <Flame size={9} /> {task.timeSpentMinutes}m
              </span>
            )}

            {/* 🔁 Recurring Badge */}
            {task.recurringType && task.recurringType !== 'none' && (
              <span className="flex items-center gap-0.5 text-purple-600 dark:text-purple-400 bg-purple-500/10 px-1.5 py-0.5 rounded font-semibold text-[9px]">
                <RefreshCw size={9} /> {task.recurringType}
              </span>
            )}

            {/* 🔔 Reminder Badge */}
            {task.reminderMinutesBefore !== undefined && task.reminderMinutesBefore >= 0 && (
              <span className="flex items-center gap-0.5 text-violet-600 dark:text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded font-semibold text-[9px]">
                <Bell size={9} /> {task.reminderMinutesBefore === 0 ? 'At time' : `${task.reminderMinutesBefore}m`}
              </span>
            )}

            {subtasksCount > 0 && (
              <button 
                onClick={() => setExpandedSubtasks(!expandedSubtasks)}
                className="flex items-center gap-0.5 text-zinc-500 hover:text-violet-600 dark:hover:text-violet-400 font-semibold"
              >
                {expandedSubtasks ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                <span>{completedSubtasksCount}/{subtasksCount}</span>
              </button>
            )}

            {/* Hover Action Bar */}
            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1">
              {onStartPomodoro && !task.completed && (
                <button
                  onClick={() => onStartPomodoro(task)}
                  className="p-1 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-md"
                  title="Start Pomodoro Focus Session"
                >
                  <Flame size={12} />
                </button>
              )}
              <button 
                onClick={() => onEdit(task)} 
                className="p-1 text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 rounded-md"
                title="Edit task"
              >
                <Edit3 size={12} />
              </button>
              <button 
                onClick={() => onDelete(task.id!)} 
                className="p-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 rounded-md"
                title="Delete task"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>
        </div>
      </div>


          {/* Subtasks Section */}
          {expandedSubtasks && task.subtasks && (
            <div className="mt-2 pl-2 border-l-2 border-zinc-200 dark:border-zinc-800 space-y-1.5 pt-1">
              {task.subtasks.map(sub => (
                <div key={sub.id} className="flex items-center gap-2 text-xs">
                  <button
                    onClick={() => onToggleSubtask && task.id && onToggleSubtask(task.id, sub.id)}
                    className={`h-3.5 w-3.5 rounded border border-zinc-400 flex items-center justify-center ${
                      sub.completed ? 'bg-zinc-500 border-zinc-500 text-white' : ''
                    }`}
                  >
                    {sub.completed && <Check size={9} strokeWidth={3} />}
                  </button>
                  <span className={`text-[11px] ${sub.completed ? 'line-through text-zinc-400' : 'text-zinc-700 dark:text-zinc-300'}`}>
                    {sub.title}
                  </span>
                </div>
              ))}

              {showAddSubtaskInput ? (
                <form onSubmit={handleCreateSubtaskSubmit} className="flex items-center gap-1.5 pt-1">
                  <input
                    type="text"
                    autoFocus
                    value={newSubtaskTitle}
                    onChange={(e) => setNewSubtaskTitle(e.target.value)}
                    className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                    placeholder="Subtask name..."
                  />
                  <button type="submit" className="bg-violet-600 text-white px-2 py-1 rounded-lg text-[10px] font-semibold">
                    Add
                  </button>
                </form>
              ) : (
                <button
                  onClick={() => setShowAddSubtaskInput(true)}
                  className="text-[10px] text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 flex items-center gap-1 font-semibold pt-1"
                >
                  <Plus size={10} /> Add Subtask
                </button>
              )}
            </div>
          )}

    </div>
  );
}
