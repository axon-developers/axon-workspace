import React, { useState, useEffect, useRef } from 'react';
import { Task } from './TodoistTaskItem';
import { Play, Pause, RotateCcw, CheckCircle, Flame, X, Volume2 } from 'lucide-react';

interface PomodoroTimerModalProps {
  task: Task | null;
  isOpen: boolean;
  onClose: () => void;
  onLogFocusTime: (taskId: string, minutes: number) => Promise<void>;
}

export function PomodoroTimerModal({
  task,
  isOpen,
  onClose,
  onLogFocusTime
}: PomodoroTimerModalProps) {
  const [selectedMinutes, setSelectedMinutes] = useState<number>(25);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const intervalRef = useRef<any>(null);

  useEffect(() => {
    if (task) {
      setTimeLeftSeconds(selectedMinutes * 60);
      setElapsedSeconds(0);
      setIsRunning(false);
    }
  }, [task, selectedMinutes]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeftSeconds(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setIsRunning(false);
            return 0;
          }
          return prev - 1;
        });
        setElapsedSeconds(prev => prev + 1);
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  if (!isOpen || !task) return null;

  const toggleTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeftSeconds(selectedMinutes * 60);
    setElapsedSeconds(0);
  };

  const handleFinishAndSave = async () => {
    const minsLogged = Math.max(1, Math.round(elapsedSeconds / 60));
    if (task.id) {
      await onLogFocusTime(task.id, minsLogged);
    }
    onClose();
  };

  const formatTime = (totalSecs: number) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const totalDurationSeconds = selectedMinutes * 60;
  const progressPct = totalDurationSeconds > 0 ? Math.round(((totalDurationSeconds - timeLeftSeconds) / totalDurationSeconds) * 100) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-md bg-white dark:bg-zinc-900 rounded-2xl shadow-2xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-6 z-10 animate-in zoom-in-95 duration-200">
        
        {/* Top Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400 font-bold text-sm">
            <Flame size={18} className="animate-pulse" />
            <span>Focus Mode</span>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
          >
            <X size={18} />
          </button>
        </div>

        {/* Task Title Banner */}
        <div className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800/80 rounded-xl p-3 text-center space-y-1">
          <span className="text-[10px] uppercase font-semibold tracking-wider text-zinc-400">Current Task</span>
          <h4 className="font-semibold text-sm text-zinc-900 dark:text-zinc-100 truncate">
            {task.title}
          </h4>
        </div>

        {/* Session Duration Selector */}
        {!isRunning && elapsedSeconds === 0 && (
          <div className="flex justify-center items-center gap-2">
            {[15, 25, 45].map(m => (
              <button
                key={m}
                onClick={() => setSelectedMinutes(m)}
                className={`px-3 py-1 rounded-full text-xs font-mono font-semibold transition-all ${
                  selectedMinutes === m 
                    ? 'bg-rose-500 text-white shadow-md' 
                    : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200'
                }`}
              >
                {m}m Focus
              </button>
            ))}
          </div>
        )}

        {/* Circular Display */}
        <div className="flex flex-col items-center justify-center space-y-3 py-2">
          <div className="relative w-44 h-44 flex items-center justify-center">
            {/* SVG Progress Ring */}
            <svg className="w-full h-full transform -rotate-90">
              <circle
                cx="88"
                cy="88"
                r="78"
                className="stroke-zinc-200 dark:stroke-zinc-800"
                strokeWidth="10"
                fill="transparent"
              />
              <circle
                cx="88"
                cy="88"
                r="78"
                className="stroke-rose-500 transition-all duration-1000"
                strokeWidth="10"
                strokeDasharray={2 * Math.PI * 78}
                strokeDashoffset={2 * Math.PI * 78 * (1 - progressPct / 100)}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            {/* Countdown text */}
            <div className="absolute flex flex-col items-center">
              <span className="text-4xl font-extrabold font-mono text-zinc-900 dark:text-zinc-100 tracking-tight">
                {formatTime(timeLeftSeconds)}
              </span>
              <span className="text-[10px] font-mono text-zinc-400 uppercase mt-1">
                {isRunning ? 'Session Active' : 'Paused'}
              </span>
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={resetTimer}
            className="p-3 text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 rounded-full transition-all"
            title="Reset Timer"
          >
            <RotateCcw size={18} />
          </button>

          <button
            onClick={toggleTimer}
            className="p-4 bg-rose-500 hover:bg-rose-600 text-white rounded-full shadow-lg shadow-rose-500/25 transition-all transform active:scale-95"
            title={isRunning ? 'Pause' : 'Start'}
          >
            {isRunning ? <Pause size={22} /> : <Play size={22} className="ml-0.5" />}
          </button>

          <button
            onClick={handleFinishAndSave}
            disabled={elapsedSeconds === 0}
            className="p-3 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 disabled:opacity-30 rounded-full transition-all"
            title="Finish & Save Time"
          >
            <CheckCircle size={20} />
          </button>
        </div>

        {/* Log summary */}
        {elapsedSeconds > 0 && (
          <div className="text-center">
            <button
              onClick={handleFinishAndSave}
              className="text-xs font-semibold text-rose-600 dark:text-rose-400 hover:underline"
            >
              Save {Math.max(1, Math.round(elapsedSeconds / 60))} minutes focus time to task
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
