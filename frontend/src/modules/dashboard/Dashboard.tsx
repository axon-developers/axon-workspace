import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { Task } from '../todo/TodoistTaskItem';
import { CreditCard } from '../cards/CardsModule';
import { StickyNote } from '../notes/NotesModule';
import { WorldClockSetting } from '../worldclock/WorldClockModule';
import { StockSummaryDto } from '../stocks/StocksModule';
import { Settings } from '../settings/SettingsModule';
import { CreditCardVisual } from '../../components/CreditCardVisual';
import { 
  CheckSquare, AlertTriangle, CreditCard as CardIcon, StickyNote as StickyIcon, 
  Clock, Calendar, ArrowUpRight, DollarSign, TrendingUp, Sparkles, BarChart3,
  Server, GitBranch, Terminal, Activity, Wrench, Layers, PieChart, Plus, Building2, User
} from 'lucide-react';

export type TabType = 
  | 'dashboard' 
  | 'todo' 
  | 'cards' 
  | 'stocks'
  | 'notes' 
  | 'worldclock' 
  | 'kubemate' 
  | 'jenx' 
  | 'zowe' 
  | 'lora' 
  | 'devutils' 
  | 'settings';

interface DashboardProps {
  onNavigate: (tab: TabType) => void;
}

export function Dashboard({ onNavigate }: DashboardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [stickies, setStickies] = useState<StickyNote[]>([]);
  const [clocks, setClocks] = useState<WorldClockSetting[]>([]);
  const [stocksSummary, setStocksSummary] = useState<StockSummaryDto | null>(null);
  const [userProfile, setUserProfile] = useState<Settings | null>(null);
  const [serviceHealth, setServiceHealth] = useState<Record<string, string>>({});
  
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [tasksData, cardsData, stickiesData, clocksData, stocksData, settingsData, healthData] = await Promise.all([
        apiFetch<Task[]>('/todo/tasks').catch(() => []),
        apiFetch<CreditCard[]>('/cards').catch(() => []),
        apiFetch<StickyNote[]>('/notes/stickies').catch(() => []),
        apiFetch<WorldClockSetting[]>('/clocks').catch(() => []),
        apiFetch<StockSummaryDto>('/stocks/summary').catch(() => null),
        apiFetch<Settings>('/settings').catch(() => null),
        apiFetch<Array<{ service: string; status: string }>>('/health/services').catch(() => [])
      ]);

      setTasks(tasksData);
      setCards(cardsData);
      setStickies(stickiesData);
      setClocks(clocksData);
      setStocksSummary(stocksData);
      setUserProfile(settingsData);

      const healthMap: Record<string, string> = {};
      healthData.forEach(h => { healthMap[h.service] = h.status; });
      setServiceHealth(healthMap);
    } catch (e) {
      console.error('Error fetching dashboard summary data', e);
    } finally {
      setLoading(false);
    }
  };

  // Dynamic Greeting based on time of day
  const greeting = useMemo(() => {
    const hours = currentTime.getHours();
    if (hours < 12) return 'Good Morning';
    if (hours < 18) return 'Good Afternoon';
    return 'Good Evening';
  }, [currentTime]);

  // Logic Calculations
  const pendingTasks = tasks.filter(t => t.status !== 'DONE');
  const highPriorityTasks = pendingTasks.filter(t => t.priority === 'P1' || t.priority === 'P2');
  const todayStr = new Date().toISOString().split('T')[0];
  const overdueTasks = pendingTasks.filter(t => t.dueDate && t.dueDate < todayStr);

  const totalDueAmount = cards.reduce((sum, c) => sum + c.currentDue, 0);
  const totalInvestedStocks = stocksSummary?.holdings?.reduce((sum, h) => sum + h.totalInvested, 0) || 0;

  // Clocks formatting
  const getLiveTime = (tz: string) => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }).format(currentTime);
    } catch (e) {
      return 'Error';
    }
  };

  const displayName = userProfile?.userName || 'Axon User';
  const displayTitle = userProfile?.userTitle || 'Workspace Lead';
  const profilePic = userProfile?.profilePic || '';

  return (
    <div className="w-full space-y-6 pb-12">
      
      {/* VIBRANT HERO WELCOME BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-purple-100/80 via-indigo-50/50 to-white dark:from-purple-900/40 dark:via-indigo-900/30 dark:to-slate-900 border border-purple-200 dark:border-purple-500/20 p-6 md:p-8 shadow-xl text-slate-900 dark:text-slate-100 transition-colors">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start md:items-center gap-4">
            {/* User Avatar Badge */}
            <div 
              onClick={() => onNavigate('settings')}
              className="w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden border-2 border-purple-500/40 shrink-0 shadow-lg cursor-pointer hover:scale-105 transition-transform flex items-center justify-center text-xl font-extrabold uppercase text-white bg-gradient-to-tr from-purple-600 to-indigo-600"
              title="Edit Profile in Settings"
            >
              {profilePic.startsWith('data:image') ? (
                <img src={profilePic} alt="User Profile" className="w-full h-full object-cover" />
              ) : profilePic.startsWith('bg-') ? (
                <div className={`w-full h-full ${profilePic} flex items-center justify-center`}>
                  {displayName.substring(0, 2)}
                </div>
              ) : (
                displayName.substring(0, 2)
              )}
            </div>

            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 text-purple-700 dark:bg-purple-500/20 dark:text-purple-300 border border-purple-500/20 dark:border-purple-500/30 text-xs font-semibold">
                <Sparkles size={14} className="text-purple-600 dark:text-purple-400 animate-pulse" />
                <span>{displayTitle}</span>
              </div>
              <h1 className="text-2xl md:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {greeting}, <span className="bg-gradient-to-r from-purple-600 via-indigo-600 to-teal-600 dark:from-purple-400 dark:via-indigo-300 dark:to-emerald-300 bg-clip-text text-transparent">{displayName}</span>
              </h1>
              <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
                Here is your consolidated command center overview across tasks, stock trade quotas, credit cards, dev tools, and live monitors.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <div className="flex items-center gap-2 bg-white/80 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-4 py-2.5 rounded-xl shadow-inner text-xs font-mono">
              <Calendar size={16} className="text-purple-600 dark:text-purple-400 shrink-0" />
              <div className="flex flex-col">
                <span className="font-bold text-slate-900 dark:text-slate-200">
                  {currentTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: '2-digit', year: 'numeric' })}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">
                  {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center h-64 text-slate-400 space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-purple-500"></div>
          <p className="text-xs font-semibold">Consolidating executive workspace metrics...</p>
        </div>
      ) : (
        <>
          {/* STAT METRICS ROW (5 ADAPTIVE CARDS) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            
            {/* Stat Card 1: Pending Tasks */}
            <div 
              onClick={() => onNavigate('todo')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:border-purple-500/50 group"
            >
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Pending Tasks</span>
                <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 group-hover:scale-110 transition-transform">
                  <CheckSquare size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-slate-100">{pendingTasks.length}</span>
                <span className="text-xs font-semibold text-purple-600 dark:text-purple-400 bg-purple-500/10 px-2 py-0.5 rounded-full">
                  {highPriorityTasks.length} high priority
                </span>
              </div>
            </div>

            {/* Stat Card 2: Stocks Quota Tracker */}
            <div 
              onClick={() => onNavigate('stocks')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:border-indigo-500/50 group"
            >
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Stock Trade Quota</span>
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 group-hover:scale-110 transition-transform">
                  <TrendingUp size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <div>
                  <span className="text-3xl font-black font-mono text-slate-900 dark:text-slate-100">
                    {stocksSummary?.totalTradesUsed || 0}
                  </span>
                  <span className="text-xs text-slate-400 font-mono"> / {stocksSummary?.totalTradesAllowed || 60}</span>
                </div>
                <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded-full">
                  {stocksSummary?.totalTradesRemaining || 0} left ({stocksSummary?.selectedQuarter || 'Q3'})
                </span>
              </div>
            </div>

            {/* Stat Card 3: Card Dues */}
            <div 
              onClick={() => onNavigate('cards')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:border-rose-500/50 group"
            >
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Card Dues</span>
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 group-hover:scale-110 transition-transform">
                  <CardIcon size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-2xl font-black font-mono text-rose-600 dark:text-rose-400">
                  ₹{totalDueAmount.toLocaleString('en-IN')}
                </span>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  {cards.length} cards
                </span>
              </div>
            </div>

            {/* Stat Card 4: Portfolio Holdings */}
            <div 
              onClick={() => onNavigate('stocks')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:border-emerald-500/50 group"
            >
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Stock Invested</span>
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 group-hover:scale-110 transition-transform">
                  <PieChart size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                  ${totalInvestedStocks.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full">
                  {stocksSummary?.holdings?.length || 0} stocks
                </span>
              </div>
            </div>

            {/* Stat Card 5: Sticky Notes */}
            <div 
              onClick={() => onNavigate('notes')}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-xl cursor-pointer transition-all hover:-translate-y-1 hover:border-amber-500/50 group"
            >
              <div className="flex justify-between items-start">
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Sticky Notes</span>
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 group-hover:scale-110 transition-transform">
                  <StickyIcon size={18} />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between">
                <span className="text-3xl font-black font-mono text-slate-900 dark:text-slate-100">{stickies.length}</span>
                <span className="text-xs font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full">
                  pinned
                </span>
              </div>
            </div>

          </div>

          {/* MAIN CONTENT GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6 w-full">
            
            {/* LEFT 2-3 COLS: Stocks Quota + Task Planner + Credit Cards */}
            <div className="lg:col-span-2 2xl:col-span-3 space-y-6">
              
              {/* STOCKS QUOTA & PORTFOLIO WIDGET */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <TrendingUp size={20} className="text-purple-600 dark:text-purple-400" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider">
                      Stock Portfolio & 30-Trade Quota Status
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400">
                      {stocksSummary?.selectedQuarter || 'Current Quarter'}
                    </span>
                  </div>
                  <button 
                    onClick={() => onNavigate('stocks')} 
                    className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Open Stocks Tracker <ArrowUpRight size={15} />
                  </button>
                </div>

                {stocksSummary ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                    {/* Per Account Quota Progress Cards */}
                    {stocksSummary.accountQuotas.map(acc => {
                      const pct = Math.min(100, Math.round((acc.tradesUsed / acc.quotaLimit) * 100));
                      return (
                        <div key={acc.accountId} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-bold text-slate-900 dark:text-slate-200 flex items-center gap-1.5">
                              <Building2 size={14} className="text-purple-500" />
                              {acc.accountName}
                            </span>
                            <span className="font-bold text-purple-600 dark:text-purple-400">{acc.tradesRemaining} Left</span>
                          </div>
                          <div className="flex items-baseline justify-between text-xs text-slate-500 dark:text-slate-400">
                            <span>{acc.tradesUsed} / {acc.quotaLimit} trades</span>
                            <span>{pct}%</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                            <div className="bg-purple-600 dark:bg-purple-400 h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}

                    {/* Stock Position Quick Summary */}
                    <div className="p-4 rounded-xl bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border border-purple-500/20 flex flex-col justify-between">
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 dark:text-slate-200">
                        <span>Holdings Summary</span>
                        <span className="text-emerald-600 dark:text-emerald-400">Active</span>
                      </div>
                      <div className="my-2">
                        <div className="text-xl font-black text-slate-900 dark:text-slate-100">
                          ${totalInvestedStocks.toFixed(2)}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Total Invested across {stocksSummary.holdings?.length || 0} stocks
                        </div>
                      </div>
                      <button
                        onClick={() => onNavigate('stocks')}
                        className="w-full py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition-colors shadow-xs"
                      >
                        + Log Trade
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    Click "Open Stocks Tracker" to configure your stock trading accounts.
                  </div>
                )}
              </div>

              {/* Tasks Quick Summary */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <CheckSquare size={20} className="text-purple-600 dark:text-purple-400" />
                    Task Planner Summary ({pendingTasks.length} pending)
                  </h3>
                  <button 
                    onClick={() => onNavigate('todo')} 
                    className="text-xs text-purple-600 dark:text-purple-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Go to Kanban <ArrowUpRight size={15} />
                  </button>
                </div>

                {pendingTasks.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    No pending tasks! Click "Go to Kanban" to create one.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {overdueTasks.length > 0 && (
                      <div className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 p-3 rounded-xl flex items-center gap-2 text-xs font-semibold">
                        <AlertTriangle size={16} /> You have {overdueTasks.length} overdue task{overdueTasks.length > 1 ? 's' : ''}!
                      </div>
                    )}

                    {pendingTasks.slice(0, 4).map(task => {
                      const isOverdue = task.dueDate && task.dueDate < todayStr;
                      return (
                        <div 
                          key={task.id}
                          className={`p-3.5 rounded-xl border flex items-center justify-between transition-all ${
                            isOverdue
                              ? 'bg-red-500/5 border-red-500/30'
                              : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800/80 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="space-y-0.5 max-w-md">
                            <h4 className="font-semibold text-xs text-slate-900 dark:text-slate-100 truncate">{task.title}</h4>
                            <p className="text-[10px] text-slate-500 line-clamp-1">{task.description || 'No description'}</p>
                          </div>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                              task.priority === 'P1' ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/20' :
                              task.priority === 'P2' ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/20' :
                              task.priority === 'P3' ? 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/20' :
                              'bg-slate-500/15 text-slate-400 border border-slate-500/20'
                            }`}>
                              {task.priority || 'P4'}
                            </span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {task.dueDate || 'No Date'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Credit Card Status Widget */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <CardIcon size={20} className="text-rose-600 dark:text-rose-400" />
                    Credit Cards Due Status
                  </h3>
                  <button 
                    onClick={() => onNavigate('cards')} 
                    className="text-xs text-rose-600 dark:text-rose-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Manage Cards <ArrowUpRight size={15} />
                  </button>
                </div>

                {cards.length === 0 ? (
                  <div className="text-center py-8 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    No credit cards configured. Click "Manage Cards" to add.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {cards.slice(0, 2).map(card => (
                      <CreditCardVisual
                        key={card.id}
                        cardName={card.cardName}
                        bankName={card.bank}
                        cardNumber={card.last4}
                        cardHolder={card.cardHolder || 'CARDHOLDER'}
                        expiry={card.expiryDate || '12/28'}
                        cardType={card.cardType || 'visa'}
                        gradientPreset={card.gradientPreset || 'sapphire'}
                        utilizedBalance={card.currentDue}
                        creditLimit={card.creditLimit}
                        dueDate={`${card.dueDay}th`}
                        mini={true}
                      />
                    ))}
                  </div>
                )}
              </div>

            </div>

            {/* RIGHT COL: Launchpad + World Clock + Sticky Notes */}
            <div className="space-y-6">
              
              {/* QUICK LAUNCHPAD FOR DEV & INFRA MODULES */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <Layers size={20} className="text-purple-600 dark:text-purple-400" />
                    Dev & Cloud Launchpad
                  </h3>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    onClick={() => onNavigate('kubemate')}
                    className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 flex flex-col items-center justify-center gap-1.5 transition-all text-slate-800 dark:text-slate-200 hover:scale-102"
                  >
                    <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${serviceHealth.kubemate === 'UP' ? 'bg-emerald-500 animate-pulse' : serviceHealth.kubemate === 'DOWN' ? 'bg-rose-500' : 'bg-amber-400'}`} title={`KubeMate: ${serviceHealth.kubemate || 'UNKNOWN'}`} />
                    <Server size={18} className="text-sky-500" />
                    <span className="text-xs font-bold">KubeMate</span>
                  </button>

                  <button
                    onClick={() => onNavigate('jenx')}
                    className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 flex flex-col items-center justify-center gap-1.5 transition-all text-slate-800 dark:text-slate-200 hover:scale-102"
                  >
                    <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${serviceHealth.jenx === 'UP' ? 'bg-emerald-500 animate-pulse' : serviceHealth.jenx === 'DOWN' ? 'bg-rose-500' : 'bg-amber-400'}`} title={`JenX: ${serviceHealth.jenx || 'UNKNOWN'}`} />
                    <GitBranch size={18} className="text-amber-500" />
                    <span className="text-xs font-bold">JenX</span>
                  </button>

                  <button
                    onClick={() => onNavigate('zowe')}
                    className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 flex flex-col items-center justify-center gap-1.5 transition-all text-slate-800 dark:text-slate-200 hover:scale-102"
                  >
                    <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${serviceHealth.zowe === 'UP' ? 'bg-emerald-500 animate-pulse' : serviceHealth.zowe === 'DOWN' ? 'bg-rose-500' : 'bg-amber-400'}`} title={`Zowe: ${serviceHealth.zowe || 'UNKNOWN'}`} />
                    <Terminal size={18} className="text-emerald-500" />
                    <span className="text-xs font-bold">Zowe</span>
                  </button>

                  <button
                    onClick={() => onNavigate('lora')}
                    className="relative p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-purple-500/50 flex flex-col items-center justify-center gap-1.5 transition-all text-slate-800 dark:text-slate-200 hover:scale-102"
                  >
                    <span className={`absolute top-2 right-2 w-2 h-2 rounded-full ${serviceHealth.lora === 'UP' ? 'bg-emerald-500 animate-pulse' : serviceHealth.lora === 'DOWN' ? 'bg-rose-500' : 'bg-amber-400'}`} title={`Lora: ${serviceHealth.lora || 'UNKNOWN'}`} />
                    <Activity size={18} className="text-rose-500" />
                    <span className="text-xs font-bold">Lora Logs</span>
                  </button>
                </div>
              </div>

              {/* Live World Clocks */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <Clock size={20} className="text-emerald-600 dark:text-emerald-400" />
                    Live World Clocks
                  </h3>
                  <button 
                    onClick={() => onNavigate('worldclock')} 
                    className="text-xs text-emerald-600 dark:text-emerald-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Converter <ArrowUpRight size={15} />
                  </button>
                </div>

                <div className="space-y-2.5">
                  {clocks.slice(0, 3).map(clock => (
                    <div 
                      key={clock.id}
                      className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 flex justify-between items-center"
                    >
                      <div>
                        <h4 className="font-semibold text-xs text-slate-900 dark:text-slate-100">{clock.label}</h4>
                        <span className="text-[10px] text-slate-500 font-mono">{clock.timezone}</span>
                      </div>
                      <span className="text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400">
                        {getLiveTime(clock.timezone)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick Stickies */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
                <div className="flex justify-between items-center pb-3 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 uppercase tracking-wider flex items-center gap-2">
                    <StickyIcon size={20} className="text-amber-600 dark:text-amber-400" />
                    Pinned Stickies ({stickies.length})
                  </h3>
                  <button 
                    onClick={() => onNavigate('notes')} 
                    className="text-xs text-amber-600 dark:text-amber-400 hover:underline font-bold flex items-center gap-1"
                  >
                    Board <ArrowUpRight size={15} />
                  </button>
                </div>

                {stickies.length === 0 ? (
                  <div className="text-center py-6 text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    No pinned sticky notes.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {stickies.slice(0, 3).map(sticky => (
                      <div 
                        key={sticky.id}
                        className={`p-3.5 rounded-xl border text-xs font-semibold leading-relaxed line-clamp-2 ${sticky.color} border-black/10 shadow-xs text-slate-950`}
                      >
                        {sticky.content}
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>

          </div>
        </>
      )}
    </div>
  );
}
