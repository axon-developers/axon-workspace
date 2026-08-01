import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { AddTradeModal } from './AddTradeModal';
import { ManageAccountsModal } from './ManageAccountsModal';
import { 
  TrendingUp, TrendingDown, Plus, RefreshCw, Building2, Search, Filter, 
  Trash2, Edit3, ShieldAlert, CheckCircle2, AlertTriangle, PieChart, 
  BarChart3, Calendar, Layers, DollarSign, ArrowUpRight, ArrowDownRight, Tag, Wallet
} from 'lucide-react';

export interface StockAccount {
  id: string;
  name: string;
  broker?: string;
  accountNumber?: string;
  quarterlyQuota: number;
  color?: string;
}

export interface StockTrade {
  id?: string;
  accountId: string;
  accountName?: string;
  symbol: string;
  stockName?: string;
  type: 'BUY' | 'SELL';
  quantity: number;
  price: number;
  totalAmount: number;
  tradeDate: string;
  quarter?: string;
  notes?: string;
}

export interface AccountQuotaDto {
  accountId: string;
  accountName: string;
  broker: string;
  quotaLimit: number;
  tradesUsed: number;
  tradesRemaining: number;
}

import { StockCharts } from './StockCharts';

export interface HoldingDto {
  symbol: string;
  stockName: string;
  totalQuantity: number;
  avgBuyPrice: number;
  totalInvested: number;
  realizedProfitLoss: number;
  currentPrice?: number;
  currentValue?: number;
  unrealizedProfitLoss?: number;
  unrealizedProfitLossPct?: number;
}

export interface StockSummaryDto {
  selectedQuarter: string;
  totalTradesAllowed: number;
  totalTradesUsed: number;
  totalTradesRemaining: number;
  accountQuotas: AccountQuotaDto[];
  holdings: HoldingDto[];
}

export const StocksModule: React.FC = () => {
  const { showToast } = useToast();

  const [accounts, setAccounts] = useState<StockAccount[]>([]);
  const [trades, setTrades] = useState<StockTrade[]>([]);
  const [summary, setSummary] = useState<StockSummaryDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Filters
  const [selectedQuarter, setSelectedQuarter] = useState<string>(() => {
    const now = new Date();
    const q = Math.floor(now.getMonth() / 3) + 1;
    return `${now.getFullYear()}-Q${q}`;
  });
  const [selectedAccountFilter, setSelectedAccountFilter] = useState<string>('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState<'ALL' | 'BUY' | 'SELL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals
  const [isAddTradeOpen, setIsAddTradeOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<StockTrade | null>(null);
  const [isAccountsModalOpen, setIsAccountsModalOpen] = useState(false);

  useEffect(() => {
    fetchInitialData();
  }, [selectedQuarter]);

  const fetchInitialData = async () => {
    setIsLoading(true);
    try {
      const [accountsData, summaryData, tradesData] = await Promise.all([
        apiFetch<StockAccount[]>('/stocks/accounts'),
        apiFetch<StockSummaryDto>(`/stocks/summary?quarter=${selectedQuarter}`),
        apiFetch<StockTrade[]>(`/stocks/trades?quarter=${selectedQuarter}`)
      ]);

      setAccounts(accountsData);
      setSummary(summaryData);
      setTrades(tradesData);
    } catch (err) {
      console.error(err);
      showToast('Failed to load stocks data', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveTrade = async (tradeData: Partial<StockTrade>) => {
    try {
      await apiFetch<StockTrade>('/stocks/trades', {
        method: 'POST',
        body: JSON.stringify(tradeData)
      });
      showToast(tradeData.id ? 'Trade updated successfully' : 'Trade recorded successfully', 'success');
      await fetchInitialData();
    } catch (err) {
      console.error(err);
      showToast('Failed to save trade', 'error');
    }
  };

  const handleDeleteTrade = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this trade entry?')) return;
    try {
      await apiFetch(`/stocks/trades/${id}`, { method: 'DELETE' });
      showToast('Trade entry deleted', 'info');
      await fetchInitialData();
    } catch (err) {
      console.error(err);
      showToast('Failed to delete trade', 'error');
    }
  };

  const handleSaveAccount = async (accountData: Partial<StockAccount>) => {
    try {
      await apiFetch<StockAccount>('/stocks/accounts', {
        method: 'POST',
        body: JSON.stringify(accountData)
      });
      showToast('Account saved successfully', 'success');
      await fetchInitialData();
    } catch (err) {
      console.error(err);
      showToast('Failed to save account', 'error');
    }
  };

  const handleDeleteAccount = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this account?')) return;
    try {
      await apiFetch(`/stocks/accounts/${id}`, { method: 'DELETE' });
      showToast('Account deleted', 'info');
      await fetchInitialData();
    } catch (err) {
      console.error(err);
      showToast('Failed to delete account', 'error');
    }
  };

  // Filtered trade list
  const filteredTrades = useMemo(() => {
    return trades.filter(t => {
      if (selectedAccountFilter !== 'ALL' && t.accountId !== selectedAccountFilter) return false;
      if (selectedTypeFilter !== 'ALL' && t.type !== selectedTypeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesSymbol = t.symbol?.toLowerCase().includes(q);
        const matchesName = t.stockName?.toLowerCase().includes(q);
        const matchesNotes = t.notes?.toLowerCase().includes(q);
        if (!matchesSymbol && !matchesName && !matchesNotes) return false;
      }
      return true;
    });
  }, [trades, selectedAccountFilter, selectedTypeFilter, searchQuery]);

  // Quarters list for dropdown
  const quarterOptions = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const options: string[] = [];
    for (let y = currentYear; y >= currentYear - 2; y--) {
      for (let q = 4; q >= 1; q--) {
        options.push(`${y}-Q${q}`);
      }
    }
    return options;
  }, []);

  return (
    <div className="w-full space-y-6 pb-12">
      {/* Top Header & Actions Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3.5 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-500/20">
            <TrendingUp size={28} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Stocks & Trade Quota Tracker</h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                30 Trades / Quarter Rule
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Track portfolio buy/sell transactions and monitor quarterly trade quota limits across accounts
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Quarter Selector */}
          <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2">
            <Calendar size={16} className="text-purple-600 dark:text-purple-400" />
            <select
              value={selectedQuarter}
              onChange={(e) => setSelectedQuarter(e.target.value)}
              className="bg-transparent text-sm font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
            >
              {quarterOptions.map(q => (
                <option key={q} value={q} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                  {q}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setIsAccountsModalOpen(true)}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors border border-slate-200 dark:border-slate-700/50"
          >
            <Building2 size={16} /> Manage Accounts
          </button>

          <button
            onClick={() => {
              setEditingTrade(null);
              setIsAddTradeOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/25 transition-all"
          >
            <Plus size={16} /> Log Trade
          </button>

          <button
            onClick={fetchInitialData}
            className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-750 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 transition-colors border border-slate-200 dark:border-slate-700/50"
            title="Refresh Data"
          >
            <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* QUOTA SUMMARY DASHBOARD ROW */}
      <div className="grid grid-cols-1 lg:grid-cols-3 2xl:grid-cols-4 gap-6">
        {/* Aggregate Quota Card */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-white via-purple-50/30 to-purple-100/40 dark:from-slate-900 dark:via-slate-900 dark:to-purple-950/40 border border-purple-500/20 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-purple-600 dark:text-purple-400 tracking-wider uppercase flex items-center gap-1.5">
                <BarChart3 size={14} /> Total Quarter Quota
              </span>
              <span className="px-2 py-0.5 rounded text-[11px] font-extrabold bg-purple-500/10 dark:bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30">
                {selectedQuarter}
              </span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-black text-slate-900 dark:text-slate-100">{summary?.totalTradesUsed || 0}</span>
              <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">/ {summary?.totalTradesAllowed || 60} trades used</span>
            </div>

            {/* Aggregate Progress Bar */}
            <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-3 mt-4 overflow-hidden p-0.5 border border-slate-200 dark:border-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  ((summary?.totalTradesUsed || 0) / (summary?.totalTradesAllowed || 60)) >= 0.9
                    ? 'bg-gradient-to-r from-red-500 to-rose-600'
                    : ((summary?.totalTradesUsed || 0) / (summary?.totalTradesAllowed || 60)) >= 0.7
                    ? 'bg-gradient-to-r from-amber-500 to-yellow-500'
                    : 'bg-gradient-to-r from-purple-500 to-emerald-400'
                }`}
                style={{
                  width: `${Math.min(100, Math.round(((summary?.totalTradesUsed || 0) / (summary?.totalTradesAllowed || 60)) * 100))}%`
                }}
              />
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">Remaining Allowed:</span>
            <span className="font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
              {summary?.totalTradesRemaining || 0} trades left
            </span>
          </div>
        </div>

        {/* Per Account Quota Progress Cards */}
        {summary?.accountQuotas?.map(acc => {
          const percentage = Math.min(100, Math.round((acc.tradesUsed / (acc.quotaLimit || 30)) * 100));
          const isDanger = acc.tradesRemaining <= 0;
          const isWarning = acc.tradesRemaining <= 5 && !isDanger;

          return (
            <div
              key={acc.accountId}
              className={`p-6 rounded-2xl bg-white dark:bg-slate-900 border transition-all shadow-xl flex flex-col justify-between ${
                isDanger
                  ? 'border-red-500/40 bg-red-50/50 dark:bg-red-950/10'
                  : isWarning
                  ? 'border-amber-500/40 bg-amber-50/50 dark:bg-amber-950/10'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Building2 size={16} className="text-purple-600 dark:text-purple-400" />
                    <h3 className="font-bold text-slate-900 dark:text-slate-200 text-sm">{acc.accountName}</h3>
                  </div>
                  {acc.broker && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                      {acc.broker}
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between mt-3">
                  <div>
                    <span className="text-2xl font-black text-slate-900 dark:text-slate-100">{acc.tradesUsed}</span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400"> / {acc.quotaLimit} trades</span>
                  </div>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                    isDanger ? 'bg-red-500/20 text-red-600 dark:text-red-400 border border-red-500/30' :
                    isWarning ? 'bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30' :
                    'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30'
                  }`}>
                    {acc.tradesRemaining} Left
                  </span>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-950 rounded-full h-2.5 mt-3 overflow-hidden border border-slate-200 dark:border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isDanger ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-purple-500'
                    }`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Usage: {percentage}%</span>
                <button
                  onClick={() => {
                    setEditingTrade(null);
                    setIsAddTradeOpen(true);
                  }}
                  className="text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-semibold flex items-center gap-1"
                >
                  + Add Trade
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* PORTFOLIO HOLDINGS OVERVIEW SECTION */}
      {summary?.holdings && summary.holdings.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <PieChart size={20} className="text-purple-600 dark:text-purple-400" />
              <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base">Current Stock Portfolio Positions</h2>
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <span>Live Market Pricing Active</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {summary.holdings.map(h => {
              const unPnL = h.unrealizedProfitLoss || 0;
              const unPnLPct = h.unrealizedProfitLossPct || 0;
              const isProfit = unPnL >= 0;

              return (
                <div key={h.symbol} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-2 hover:border-slate-300 dark:hover:border-slate-700 transition-all shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100 text-sm bg-purple-500/10 text-purple-700 dark:text-purple-300 px-2 py-0.5 rounded border border-purple-500/20">
                        {h.symbol}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[110px]">{h.stockName}</span>
                    </div>
                    {h.currentPrice && h.currentPrice > 0 && (
                      <span className="text-xs font-mono font-bold text-slate-900 dark:text-white bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">
                        ${h.currentPrice.toFixed(2)}
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase">Shares</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{h.totalQuantity}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase">Avg Cost</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">${h.avgBuyPrice.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase">Cost Basis</span>
                      <span className="font-bold text-purple-600 dark:text-purple-400">${h.totalInvested.toFixed(2)}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 dark:text-slate-500 block text-[10px] uppercase">Unrealized P&L</span>
                      <span className={`font-bold flex items-center gap-0.5 ${isProfit ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {isProfit ? '+' : ''}${unPnL.toFixed(2)} ({unPnLPct >= 0 ? '+' : ''}{unPnLPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Render Visual Charts Component (Feature 2) */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <StockCharts summary={summary} trades={trades} />
          </div>
        </div>
      )}

      {/* TRADE LOG & FILTER TABLE */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        {/* Table Filter Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Layers size={20} className="text-purple-600 dark:text-purple-400" />
            <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base">Trade Execution Log</h2>
            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {filteredTrades.length} entries
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" size={16} />
              <input
                type="text"
                placeholder="Search symbol or notes..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 w-48 sm:w-64"
              />
            </div>

            {/* Account Filter */}
            <select
              value={selectedAccountFilter}
              onChange={(e) => setSelectedAccountFilter(e.target.value)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Accounts</option>
              {accounts.map(acc => (
                <option key={acc.id} value={acc.id}>{acc.name}</option>
              ))}
            </select>

            {/* Type Filter */}
            <select
              value={selectedTypeFilter}
              onChange={(e) => setSelectedTypeFilter(e.target.value as any)}
              className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Types (BUY & SELL)</option>
              <option value="BUY">BUY Trades Only</option>
              <option value="SELL">SELL Trades Only</option>
            </select>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {filteredTrades.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500 space-y-3">
              <TrendingUp size={36} className="mx-auto opacity-40" />
              <p className="text-sm font-semibold">No trade records found for {selectedQuarter}.</p>
              <button
                onClick={() => {
                  setEditingTrade(null);
                  setIsAddTradeOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-xs"
              >
                Log First Trade
              </button>
            </div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3 px-4">Date & Quarter</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Symbol / Stock</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4 text-right">Shares</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Total Amount</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                {filteredTrades.map(trade => (
                  <tr key={trade.id} className="hover:bg-slate-50 dark:hover:bg-slate-850/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-200">{trade.tradeDate}</div>
                      <div className="text-[10px] text-purple-600 dark:text-purple-400 font-mono">{trade.quarter}</div>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                      {trade.accountName || 'Trading Account'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900 dark:text-slate-100 font-mono text-sm">{trade.symbol}</div>
                      {trade.stockName && <div className="text-[11px] text-slate-500 dark:text-slate-400">{trade.stockName}</div>}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-bold text-[11px] ${
                        trade.type === 'BUY'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30'
                      }`}>
                        {trade.type === 'BUY' ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                        {trade.type}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-800 dark:text-slate-200">
                      {trade.quantity}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700 dark:text-slate-300">
                      ${trade.price?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-purple-700 dark:text-purple-300">
                      ${trade.totalAmount?.toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 max-w-[200px] truncate">
                      {trade.notes || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={() => {
                            setEditingTrade(trade);
                            setIsAddTradeOpen(true);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                          title="Edit Trade"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteTrade(trade.id!)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Delete Trade"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* MODALS */}
      <AddTradeModal
        isOpen={isAddTradeOpen}
        onClose={() => setIsAddTradeOpen(false)}
        onSave={handleSaveTrade}
        editingTrade={editingTrade}
        accounts={accounts}
        summary={summary}
      />

      <ManageAccountsModal
        isOpen={isAccountsModalOpen}
        onClose={() => setIsAccountsModalOpen(false)}
        accounts={accounts}
        onSaveAccount={handleSaveAccount}
        onDeleteAccount={handleDeleteAccount}
      />
    </div>
  );
};
