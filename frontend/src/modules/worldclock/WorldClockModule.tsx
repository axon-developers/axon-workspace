import React, { useState, useEffect } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { 
  Plus, Trash2, Clock, Globe, ArrowRightLeft, Calendar, 
  Sun, Moon, Sunset, Sparkles, CheckCircle2, ArrowRight, ArrowLeft,
  ChevronLeft, ChevronRight, RotateCcw, Play, Zap
} from 'lucide-react';

export interface WorldClockSetting {
  id?: string;
  timezone: string;
  label: string;
  displayOrder: number;
}

export function WorldClockModule() {
  const { showToast } = useToast();
  const [clocks, setClocks] = useState<WorldClockSetting[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  // Dedicated Converter State
  const [direction, setDirection] = useState<'IST_TO_EST' | 'EST_TO_IST'>('IST_TO_EST');
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return d.toISOString().split('T')[0];
  });

  // Time in HH:mm format (default to 19:30 for IST or 09:00 for EST)
  const [selectedTime, setSelectedTime] = useState('19:30');

  // Add Timezone Modal State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTimezone, setNewTimezone] = useState('America/New_York');
  const [newLabel, setNewLabel] = useState('EST - New York');

  const timezoneOptions = [
    { value: 'Asia/Kolkata', label: 'IST - India Standard Time' },
    { value: 'America/New_York', label: 'EST / EDT - New York, US Eastern' },
    { value: 'America/Chicago', label: 'CST / CDT - Chicago, US Central' },
    { value: 'America/Denver', label: 'MST / MDT - Denver, US Mountain' },
    { value: 'America/Los_Angeles', label: 'PST / PDT - Los Angeles, US Pacific' },
    { value: 'Europe/London', label: 'GMT / BST - London, UK' },
    { value: 'Europe/Paris', label: 'CET / CEST - Paris, France' },
    { value: 'Asia/Tokyo', label: 'JST - Tokyo, Japan' },
    { value: 'Asia/Singapore', label: 'SGT - Singapore Standard' },
    { value: 'Australia/Sydney', label: 'AEST / AEDT - Sydney, Australia' },
    { value: 'UTC', label: 'UTC - Coordinated Universal Time' }
  ];

  useEffect(() => {
    fetchClocks();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchClocks = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<WorldClockSetting[]>('/clocks');
      setClocks(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleAddClock = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextOrder = clocks.length + 1;
    const clockData: WorldClockSetting = {
      timezone: newTimezone,
      label: newLabel,
      displayOrder: nextOrder
    };

    try {
      await apiFetch<WorldClockSetting>('/clocks', {
        method: 'POST',
        body: JSON.stringify(clockData)
      });
      setShowAddForm(false);
      showToast('Timezone clock added');
      fetchClocks();
    } catch (e) {
      console.error(e);
      showToast('Failed to add clock', 'error');
    }
  };

  const handleDeleteClock = async (id: string) => {
    try {
      await apiFetch(`/clocks/${id}`, { method: 'DELETE' });
      showToast('Timezone clock removed');
      fetchClocks();
    } catch (e) {
      console.error(e);
      showToast('Failed to remove clock', 'error');
    }
  };

  const handleTimezoneChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const tz = e.target.value;
    setNewTimezone(tz);
    const opt = timezoneOptions.find(o => o.value === tz);
    if (opt) {
      setNewLabel(opt.label.split(' - ')[0]);
    }
  };

  // Accurate Timezone Moment Calculation
  const getCalculatedUtcMoment = (dateStr: string, timeStr: string, sourceTz: string) => {
    try {
      const [y, m, d] = dateStr.split('-').map(Number);
      const [hrs, mins] = timeStr.split(':').map(Number);

      const baseUtc = new Date(Date.UTC(y, m - 1, d, hrs, mins));
      
      const targetStr = baseUtc.toLocaleString('en-US', { timeZone: sourceTz });
      const localStr = baseUtc.toLocaleString('en-US', { timeZone: 'UTC' });
      
      const diffMs = new Date(localStr).getTime() - new Date(targetStr).getTime();
      return new Date(baseUtc.getTime() + diffMs);
    } catch (e) {
      return new Date();
    }
  };

  const sourceTz = direction === 'IST_TO_EST' ? 'Asia/Kolkata' : 'America/New_York';
  const targetTz = direction === 'IST_TO_EST' ? 'America/New_York' : 'Asia/Kolkata';

  const utcMoment = getCalculatedUtcMoment(selectedDate, selectedTime, sourceTz);

  const formatZoned = (moment: Date, tz: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
        weekday: 'short',
        month: 'short',
        day: 'numeric'
      }).format(moment);
    } catch (e) {
      return 'Invalid Time';
    }
  };

  const getTimeZoneDetails = (moment: Date, tz: string) => {
    try {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        timeZoneName: 'short'
      }).formatToParts(moment);
      
      const tzCode = parts.find(p => p.type === 'timeZoneName')?.value || '';
      const isDst = tzCode.endsWith('DT') || tzCode === 'BST' || tzCode === 'CEST' || tzCode === 'AEDT';
      
      return {
        code: tzCode,
        isDst,
        label: isDst ? `☀️ Daylight Saving Active (${tzCode})` : `❄️ Standard Time (${tzCode})`
      };
    } catch (e) {
      return { code: 'TZ', isDst: false, label: 'Standard Time' };
    }
  };

  const sourceTzDetails = getTimeZoneDetails(utcMoment, sourceTz);
  const targetTzDetails = getTimeZoneDetails(utcMoment, targetTz);

  const getZonedHours = (moment: Date, tz: string) => {
    try {
      const formatted = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: 'numeric',
        hour12: false
      }).format(moment);
      return parseInt(formatted, 10);
    } catch (e) {
      return 12;
    }
  };

  const getZonedDateObj = (moment: Date, tz: string) => {
    try {
      const str = new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(moment);
      const [m, d, y] = str.split('/').map(Number);
      return new Date(y, m - 1, d);
    } catch (e) {
      return new Date();
    }
  };

  const sourceZonedDate = getZonedDateObj(utcMoment, sourceTz);
  const targetZonedDate = getZonedDateObj(utcMoment, targetTz);

  const dayDiffMs = targetZonedDate.getTime() - sourceZonedDate.getTime();
  const dayDiffDays = Math.round(dayDiffMs / (1000 * 60 * 60 * 24));

  const sourceHours = getZonedHours(utcMoment, sourceTz);
  const targetHours = getZonedHours(utcMoment, targetTz);

  const getWorkStatus = (hrs: number) => {
    if (hrs >= 9 && hrs < 17) {
      return { label: '☀️ Business Hours (Active)', bg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30', icon: Sun };
    } else if (hrs >= 17 && hrs < 22) {
      return { label: '🌆 Evening (Extended)', bg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30', icon: Sunset };
    } else {
      return { label: '🌙 Off Hours / Sleep', bg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30', icon: Moon };
    }
  };

  const sourceStatus = getWorkStatus(sourceHours);
  const targetStatus = getWorkStatus(targetHours);

  const getLiveTime = (tz: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'short'
      }).format(currentTime);
    } catch (e) {
      return 'Invalid TZ';
    }
  };

  const handleApplyPreset = (dir: 'IST_TO_EST' | 'EST_TO_IST', time: string) => {
    setDirection(dir);
    setSelectedTime(time);
    showToast(`Time preset loaded (${time})`);
  };

  const sliderMinutes = (() => {
    const [h, m] = selectedTime.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  })();

  const handleSliderChange = (mins: number) => {
    const clamped = Math.max(0, Math.min(1439, mins));
    const h = Math.floor(clamped / 60);
    const m = clamped % 60;
    const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setSelectedTime(timeStr);
  };

  const adjustMinutes = (delta: number) => {
    handleSliderChange(sliderMinutes + delta);
  };

  const handleResetToNow = () => {
    const now = new Date();
    const h = now.getHours();
    const m = Math.floor(now.getMinutes() / 15) * 15;
    const timeStr = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    setSelectedDate(now.toISOString().split('T')[0]);
    setSelectedTime(timeStr);
    showToast('Reset to current time');
  };

  const format12HourLabel = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const period = h >= 12 ? 'PM' : 'AM';
    const displayH = h % 12 === 0 ? 12 : h % 12;
    const displayM = String(m).padStart(2, '0');
    return `${displayH}:${displayM} ${period}`;
  };

  return (
    <div className="space-y-6 w-full pb-12">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-200 dark:border-zinc-800/60 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2.5">
            <Globe className="text-violet-600 dark:text-violet-400" size={26} />
            World Clock & IST ↔ EST Converter
          </h2>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-0.5">
            Effortlessly convert current & future IST to EST/EDT schedules with automatic Daylight Saving Time (DST) detection.
          </p>
        </div>

        <button 
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-1.5 bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-violet-500/20 transition-all"
        >
          <Plus size={16} /> Add Timezone
        </button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddClock} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs space-y-4 animate-in fade-in duration-200">
          <h3 className="font-bold text-xs text-zinc-900 dark:text-white uppercase tracking-wider">Add New Clock Region</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Timezone Region</label>
              <select 
                value={newTimezone}
                onChange={handleTimezoneChange}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-semibold"
              >
                {timezoneOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Custom Label</label>
              <input 
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-semibold"
                placeholder="e.g. US East Team, NYC Client"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-zinc-100 dark:border-zinc-800">
            <button 
              type="button" 
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold"
            >
              Cancel
            </button>
            <button 
              type="submit"
              className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs"
            >
              Add Clock
            </button>
          </div>
        </form>
      )}

      {/* 🚀 HERO MODULE: DEDICATED IST <-> EST BI-DIRECTIONAL CONVERTER WITH AUTOMATIC DST */}
      <div className="bg-white dark:bg-zinc-900 border-2 border-violet-500/30 rounded-3xl p-6 md:p-8 shadow-xl space-y-6 relative overflow-hidden">
        
        {/* Decorative Background Glow */}
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />

        {/* Converter Header Bar */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="bg-violet-600 text-white text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shadow-xs">
                Dedicated Converter
              </span>
              <span className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-bold px-2.5 py-0.5 rounded-full">
                {targetTzDetails.label}
              </span>
              <h3 className="font-extrabold text-base sm:text-lg text-zinc-900 dark:text-white tracking-tight">
                IST ↔ EST / EDT Schedule Alignment
              </h3>
            </div>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
              Select date & time to calculate future meeting equivalents with automatic Daylight Saving Time (DST) rules for US Eastern.
            </p>
          </div>

          {/* Direction Toggle Switcher */}
          <div className="flex items-center bg-zinc-100 dark:bg-zinc-950 p-1.5 rounded-2xl border border-zinc-200 dark:border-zinc-800 shrink-0">
            <button
              onClick={() => setDirection('IST_TO_EST')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                direction === 'IST_TO_EST'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span>🇮🇳 IST</span>
              <ArrowRight size={13} />
              <span>🇺🇸 {targetTzDetails.code}</span>
            </button>
            <button
              onClick={() => setDirection('EST_TO_IST')}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                direction === 'EST_TO_IST'
                  ? 'bg-violet-600 text-white shadow-md'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <span>🇺🇸 {sourceTzDetails.code}</span>
              <ArrowRight size={13} />
              <span>🇮🇳 IST</span>
            </button>
          </div>
        </div>

        {/* Date & Time Picker Controls Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center bg-zinc-50 dark:bg-zinc-950/60 p-5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800">
          
          {/* Target Date Picker */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Calendar size={13} className="text-violet-600 dark:text-violet-400" />
              1. Meeting Date (Auto-calculates DST)
            </label>
            <input 
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-bold text-violet-600 dark:text-violet-400 font-mono focus:outline-none focus:border-violet-500 shadow-2xs"
            />
          </div>

          {/* Target Time Picker */}
          <div className="space-y-1.5">
            <label className="block text-[10px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <Clock size={13} className="text-violet-600 dark:text-violet-400" />
              2. {direction === 'IST_TO_EST' ? 'IST Time' : `${sourceTzDetails.code} Time`}
            </label>
            <input 
              type="time"
              value={selectedTime}
              onChange={(e) => setSelectedTime(e.target.value)}
              className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 text-xs font-black text-zinc-900 dark:text-white font-mono focus:outline-none focus:border-violet-500 shadow-2xs"
            />
          </div>
        </div>

        {/* 🎛️ LARGE INTERACTIVE TIMELINE SLIDER CONTROLLER */}
        <div className="bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 p-6 md:p-8 rounded-3xl border-2 border-violet-500/40 shadow-2xl space-y-6 text-white relative">
          
          {/* Header Readout + Quick Stepper Buttons */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-4">
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-violet-400 block">
                Interactive 24-Hour Time Scrubber
              </span>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white">
                  {format12HourLabel(sliderMinutes)}
                </span>
                <span className="text-xs font-mono text-zinc-400 font-bold uppercase">
                  ({direction === 'IST_TO_EST' ? 'IST' : sourceTzDetails.code})
                </span>
              </div>
            </div>

            {/* Quick Incremental Stepper Buttons */}
            <div className="flex items-center gap-1.5 bg-zinc-800/80 p-1.5 rounded-2xl border border-zinc-700/80 shadow-inner flex-wrap">
              <button 
                onClick={() => adjustMinutes(-60)}
                className="px-2.5 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl text-xs font-mono font-bold transition-all"
                title="Backward 1 Hour"
              >
                -1h
              </button>
              <button 
                onClick={() => adjustMinutes(-15)}
                className="px-2.5 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl text-xs font-mono font-bold transition-all"
                title="Backward 15 Minutes"
              >
                -15m
              </button>
              <button 
                onClick={() => adjustMinutes(15)}
                className="px-2.5 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl text-xs font-mono font-bold transition-all"
                title="Forward 15 Minutes"
              >
                +15m
              </button>
              <button 
                onClick={() => adjustMinutes(60)}
                className="px-2.5 py-1 bg-zinc-700 hover:bg-zinc-600 text-white rounded-xl text-xs font-mono font-bold transition-all"
                title="Forward 1 Hour"
              >
                +1h
              </button>
              <button 
                onClick={handleResetToNow}
                className="px-3 py-1 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1 shadow-sm"
                title="Reset to current local time"
              >
                <RotateCcw size={12} /> Now
              </button>
            </div>
          </div>

          {/* Large Slider Control */}
          <div className="space-y-3 py-2">
            <input 
              type="range"
              min={0}
              max={1439}
              step={15}
              value={sliderMinutes}
              onChange={(e) => handleSliderChange(Number(e.target.value))}
              className="w-full accent-violet-500 cursor-grab active:cursor-grabbing h-4 bg-gradient-to-r from-indigo-950 via-violet-600 via-amber-500 to-indigo-950 rounded-2xl border border-white/20 shadow-inner hover:scale-[1.005] transition-transform"
            />

            {/* 24-Hour Visual Scale Bar */}
            <div className="grid grid-cols-5 sm:grid-cols-9 text-[10px] font-mono text-zinc-400 text-center font-bold pt-1 select-none">
              <button onClick={() => handleSliderChange(0)} className="hover:text-violet-400 transition-colors">12 AM 🌙</button>
              <button onClick={() => handleSliderChange(180)} className="hidden sm:block hover:text-violet-400 transition-colors">3 AM</button>
              <button onClick={() => handleSliderChange(360)} className="hover:text-violet-400 transition-colors">6 AM 🌅</button>
              <button onClick={() => handleSliderChange(540)} className="hidden sm:block hover:text-amber-400 transition-colors">9 AM ☀️</button>
              <button onClick={() => handleSliderChange(720)} className="hover:text-amber-400 transition-colors">12 PM</button>
              <button onClick={() => handleSliderChange(900)} className="hidden sm:block hover:text-amber-400 transition-colors">3 PM</button>
              <button onClick={() => handleSliderChange(1080)} className="hover:text-amber-400 transition-colors">6 PM 🌆</button>
              <button onClick={() => handleSliderChange(1260)} className="hidden sm:block hover:text-indigo-400 transition-colors">9 PM 🌙</button>
              <button onClick={() => handleSliderChange(1425)} className="hover:text-indigo-400 transition-colors">11:45 PM</button>
            </div>
          </div>
        </div>

        {/* Instant Meeting Presets Bar */}
        <div className="space-y-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 block">Quick Meeting Presets:</span>
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <button
              onClick={() => handleApplyPreset('IST_TO_EST', '19:30')}
              className="bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-300 dark:border-violet-500/30 px-3 py-1.5 rounded-xl font-semibold hover:bg-violet-100 transition-all flex items-center gap-1.5"
            >
              🌅 7:30 PM IST (10:00 AM EDT / 9:00 AM EST Standup)
            </button>
            <button
              onClick={() => handleApplyPreset('EST_TO_IST', '09:00')}
              className="bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 px-3 py-1.5 rounded-xl font-semibold hover:bg-emerald-100 transition-all flex items-center gap-1.5"
            >
              ☀️ 9:00 AM US East (6:30 PM IST US Morning)
            </button>
            <button
              onClick={() => handleApplyPreset('IST_TO_EST', '18:30')}
              className="bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-500/30 px-3 py-1.5 rounded-xl font-semibold hover:bg-amber-100 transition-all flex items-center gap-1.5"
            >
              🌇 6:30 PM IST (9:00 AM EDT Early Sync)
            </button>
            <button
              onClick={() => handleApplyPreset('IST_TO_EST', '21:30')}
              className="bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-500/30 px-3 py-1.5 rounded-xl font-semibold hover:bg-indigo-100 transition-all flex items-center gap-1.5"
            >
              🌙 9:30 PM IST (12:00 PM EDT US Noon)
            </button>
          </div>
        </div>

        {/* DUAL COMPARISON HERO CARDS WITH DST BADGES */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          
          {/* SOURCE TIMEZONE CARD */}
          <div className="bg-gradient-to-br from-zinc-900 to-zinc-950 text-white rounded-3xl p-6 border border-zinc-800 shadow-xl space-y-4 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-violet-400 block">Source Input</span>
                <h4 className="text-xl font-black tracking-wider text-white mt-0.5">
                  {direction === 'IST_TO_EST' ? '🇮🇳 India (IST)' : `🇺🇸 US Eastern (${sourceTzDetails.code})`}
                </h4>
              </div>
              <div className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${sourceStatus.bg}`}>
                {sourceStatus.label}
              </div>
            </div>

            <div className="py-2 border-y border-zinc-800 space-y-1">
              <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-white block">
                {formatZoned(utcMoment, sourceTz)}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs font-mono text-zinc-400">
              <span>Timezone: {sourceTz} ({sourceTzDetails.code})</span>
              <span className="text-emerald-400 font-bold">Base Schedule</span>
            </div>
          </div>

          {/* TARGET TIMEZONE CARD WITH DST STATUS */}
          <div className="bg-gradient-to-br from-violet-950/90 via-indigo-950 to-zinc-950 text-white rounded-3xl p-6 border-2 border-violet-500/50 shadow-2xl space-y-4 relative overflow-hidden">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400 block">Converted Output</span>
                  <span className="text-[9px] bg-white/10 text-emerald-300 font-bold px-2 py-0.2 rounded-md border border-white/15">
                    {targetTzDetails.code}
                  </span>
                </div>
                <h4 className="text-xl font-black tracking-wider text-white mt-0.5">
                  {direction === 'IST_TO_EST' ? `🇺🇸 US Eastern (${targetTzDetails.code})` : '🇮🇳 India (IST)'}
                </h4>
              </div>
              
              <div className={`px-2.5 py-1 rounded-full text-xs font-extrabold border ${targetStatus.bg}`}>
                {targetStatus.label}
              </div>
            </div>

            <div className="py-2 border-y border-white/10 space-y-1">
              <span className="text-3xl sm:text-4xl font-black font-mono tracking-tight text-emerald-300 block drop-shadow-sm">
                {formatZoned(utcMoment, targetTz)}
              </span>
            </div>

            <div className="flex justify-between items-center text-xs font-mono">
              <span className="text-zinc-400">{targetTzDetails.label}</span>
              
              {/* Day Shift Indicator Badge */}
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                dayDiffDays > 0 ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' :
                dayDiffDays < 0 ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' :
                'bg-white/10 text-zinc-200 border-white/20'
              }`}>
                {dayDiffDays === 0 ? '📅 Same Date' : dayDiffDays > 0 ? `📅 Next Day (+${dayDiffDays}d)` : `📅 Prev Day (${dayDiffDays}d)`}
              </span>
            </div>
          </div>

        </div>

        {/* MULTI-REGION CONVERSION MATRIX WITH AUTOMATIC DST CODES */}
        <div className="space-y-3 pt-2">
          <h4 className="font-bold text-xs uppercase tracking-wider text-zinc-500">
            Equivalent Time Across All Active Saved Clocks (with DST Detection):
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {clocks.map(clock => {
              const converted = formatZoned(utcMoment, clock.timezone);
              const tzDetails = getTimeZoneDetails(utcMoment, clock.timezone);
              const hrs = getZonedHours(utcMoment, clock.timezone);
              const status = getWorkStatus(hrs);

              return (
                <div 
                  key={clock.id}
                  className="bg-zinc-50 dark:bg-zinc-950/60 p-3.5 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 space-y-2 hover:border-violet-500/40 transition-all"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-xs text-zinc-900 dark:text-zinc-100">{clock.label}</span>
                      <span className="text-[9px] font-bold font-mono px-1.5 py-0.2 rounded bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300">
                        {tzDetails.code}
                      </span>
                    </div>
                    <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold border ${status.bg}`}>
                      {hrs >= 9 && hrs < 17 ? '☀️ Work' : hrs >= 17 && hrs < 22 ? '<ctrl42> Eve' : '🌙 Night'}
                    </span>
                  </div>

                  <div className="pt-1 border-t border-zinc-200/60 dark:border-zinc-800/60">
                    <span className="text-sm font-extrabold font-mono text-violet-700 dark:text-violet-300 block">
                      {converted}
                    </span>
                    <span className="text-[9px] text-zinc-400 font-mono block mt-0.5">
                      {tzDetails.isDst ? '☀️ Daylight Saving' : '❄️ Standard Time'} ({clock.timezone})
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

      </div>

      {/* REALTIME LIVE CLOCKS GRID WITH REALTIME DST CODES */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h3 className="font-bold text-xs uppercase tracking-wider text-zinc-500">Live Team Region Clocks (Current DST Active)</h3>
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-bold flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Live DST Sync Active
          </span>
        </div>
        
        {loading ? (
          <div className="flex flex-col items-center justify-center h-48 text-zinc-400">
            <div className="animate-spin rounded-full h-7 w-7 border-t-2 border-b-2 border-violet-500 mb-2"></div>
            <p className="text-xs font-medium">Loading live clocks...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {clocks.map(clock => {
              const liveTzDetails = getTimeZoneDetails(currentTime, clock.timezone);

              return (
                <div 
                  key={clock.id}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs flex flex-col justify-between space-y-4 group hover:border-zinc-300 dark:hover:border-zinc-700 transition-all"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-200">{clock.label}</h4>
                        <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 bg-violet-500/10 text-violet-600 dark:text-violet-400 rounded border border-violet-500/20">
                          {liveTzDetails.code}
                        </span>
                      </div>
                      <span className="text-[10px] text-zinc-500 font-mono block mt-0.5">{clock.timezone}</span>
                    </div>
                    <button 
                      onClick={() => handleDeleteClock(clock.id!)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 rounded transition-opacity"
                      title="Remove Clock"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800/60 flex justify-between items-end">
                    <div>
                      <span className="text-[9px] uppercase tracking-wider text-zinc-400 block font-bold">Live Time</span>
                      <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-wide block mt-0.5">
                        {getLiveTime(clock.timezone)}
                      </span>
                    </div>

                    <span className="text-[9px] text-zinc-400 font-mono">
                      {liveTzDetails.isDst ? '☀️ DST' : '❄️ Standard'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MULTI-REGION WORKING HOURS OVERLAP MATRIX (FEATURE 9) */}
      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-zinc-200 dark:border-zinc-800">
          <div>
            <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Zap size={18} className="text-amber-500" />
              Multi-Region Working Hours Meeting Planner
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Evaluates current hour across all your active world clocks for optimal team overlap (9 AM – 6 PM working hours).
            </p>
          </div>
          <span className="text-xs font-mono font-bold px-2.5 py-1 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 rounded-full">
            Working Hours: 9 AM - 6 PM
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {clocks.map(clk => {
            const dateInTz = new Date(currentTime.toLocaleString('en-US', { timeZone: clk.timezone }));
            const hr = dateInTz.getHours();
            const isWorking = hr >= 9 && hr < 18;
            const isExtended = (hr >= 7 && hr < 9) || (hr >= 18 && hr < 21);

            return (
              <div 
                key={clk.id} 
                className={`p-4 rounded-xl border flex items-center justify-between transition-all ${
                  isWorking 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-900 dark:text-emerald-200' 
                    : isExtended 
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200' 
                    : 'bg-zinc-50 dark:bg-zinc-950 border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                <div>
                  <div className="font-bold text-xs">{clk.label}</div>
                  <div className="text-sm font-mono font-black mt-0.5">
                    {dateInTz.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
                  </div>
                </div>

                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  isWorking 
                    ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30' 
                    : isExtended 
                    ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30' 
                    : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400'
                }`}>
                  {isWorking ? '🟢 Working Hours' : isExtended ? '🟡 Extended Hours' : '🔴 Off Hours'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
