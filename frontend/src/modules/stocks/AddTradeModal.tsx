import React, { useState, useEffect } from 'react';
import { X, TrendingUp, TrendingDown, DollarSign, Calendar, AlertTriangle, Building2, Tag, Hash } from 'lucide-react';
import { StockAccount, StockTrade, StockSummaryDto } from './StocksModule';

interface AddTradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (trade: Partial<StockTrade>) => Promise<void>;
  editingTrade: StockTrade | null;
  accounts: StockAccount[];
  summary: StockSummaryDto | null;
}

export const AddTradeModal: React.FC<AddTradeModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingTrade,
  accounts,
  summary
}) => {
  const [accountId, setAccountId] = useState<string>('');
  const [symbol, setSymbol] = useState<string>('');
  const [stockName, setStockName] = useState<string>('');
  const [type, setType] = useState<'BUY' | 'SELL'>('BUY');
  const [quantity, setQuantity] = useState<number | ''>('');
  const [price, setPrice] = useState<number | ''>('');
  const [tradeDate, setTradeDate] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fetchingPrice, setFetchingPrice] = useState(false);
  const [priceNotice, setPriceNotice] = useState<string | null>(null);

  useEffect(() => {
    if (editingTrade) {
      setAccountId(editingTrade.accountId || (accounts[0]?.id || ''));
      setSymbol(editingTrade.symbol || '');
      setStockName(editingTrade.stockName || '');
      setType(editingTrade.type === 'SELL' ? 'SELL' : 'BUY');
      setQuantity(editingTrade.quantity || '');
      setPrice(editingTrade.price || '');
      setTradeDate(editingTrade.tradeDate || new Date().toISOString().substring(0, 10));
      setNotes(editingTrade.notes || '');
      setPriceNotice(null);
    } else {
      setAccountId(accounts[0]?.id || '');
      setSymbol('');
      setStockName('');
      setType('BUY');
      setQuantity('');
      setPrice('');
      setTradeDate(new Date().toISOString().substring(0, 10));
      setNotes('');
      setPriceNotice(null);
    }
  }, [editingTrade, isOpen, accounts]);

  const handleSymbolBlur = async () => {
    if (!symbol.trim() || price !== '') return;
    setFetchingPrice(true);
    setPriceNotice(null);
    try {
      const res = await fetch(`/api/stocks/price/${encodeURIComponent(symbol.trim().toUpperCase())}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.price > 0) {
          setPrice(data.price);
          if (data.name && !stockName) {
            setStockName(data.name);
          }
          setPriceNotice(`Live ${data.currency || 'USD'} ${data.price.toFixed(2)}`);
        }
      }
    } catch (e) {
      console.error('Failed to fetch live price', e);
    } finally {
      setFetchingPrice(false);
    }
  };

  if (!isOpen) return null;

  // Find account quota info for selected date's quarter
  const computeQuarter = (dateStr: string) => {
    if (!dateStr || dateStr.length < 7) return '';
    const month = parseInt(dateStr.substring(5, 7), 10);
    const q = Math.floor((month - 1) / 3) + 1;
    return `${dateStr.substring(0, 4)}-Q${q}`;
  };

  const currentTradeQuarter = computeQuarter(tradeDate);
  const selectedAccQuota = summary?.accountQuotas?.find(a => a.accountId === accountId);
  const selectedAccObj = accounts.find(a => a.id === accountId);

  const numericQty = typeof quantity === 'number' ? quantity : 0;
  const numericPrice = typeof price === 'number' ? price : 0;
  const totalAmount = numericQty * numericPrice;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountId || !symbol || !quantity || !price || !tradeDate) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: editingTrade?.id,
        accountId,
        accountName: selectedAccObj?.name || '',
        symbol: symbol.trim().toUpperCase(),
        stockName: stockName.trim(),
        type,
        quantity: numericQty,
        price: numericPrice,
        totalAmount,
        tradeDate,
        notes: notes.trim()
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${type === 'BUY' ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : 'bg-rose-500/10 text-rose-600 dark:text-rose-400'}`}>
              {type === 'BUY' ? <TrendingUp size={20} /> : <TrendingDown size={20} />}
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight text-slate-900 dark:text-slate-100">
                {editingTrade ? 'Edit Stock Trade' : 'Record New Trade'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Log buy/sell execution details into your portfolio</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Quota Warning Banner */}
        {selectedAccQuota && (
          <div className={`px-6 py-2.5 text-xs border-b flex items-center justify-between ${
            selectedAccQuota.tradesRemaining <= 0
              ? 'bg-red-500/10 border-red-500/30 text-red-700 dark:text-red-300'
              : selectedAccQuota.tradesRemaining <= 5
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300'
              : 'bg-slate-100 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
          }`}>
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="shrink-0" />
              <span>
                Account <strong>{selectedAccQuota.accountName}</strong> has{' '}
                <strong>{selectedAccQuota.tradesUsed} / {selectedAccQuota.quotaLimit}</strong> trades used in {currentTradeQuarter}.
              </span>
            </div>
            <span className="font-bold px-2 py-0.5 rounded bg-black/10 dark:bg-black/20">
              {selectedAccQuota.tradesRemaining} Left
            </span>
          </div>
        )}

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {/* Account Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Trading Account *
            </label>
            <div className="relative">
              <Building2 className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={16} />
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              >
                {accounts.map(acc => (
                  <option key={acc.id} value={acc.id} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                    {acc.name} ({acc.broker || 'Broker'}) — Quota: {acc.quarterlyQuota}/quarter
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Trade Type Selector (BUY / SELL) */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setType('BUY')}
              className={`py-2.5 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                type === 'BUY'
                  ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850'
              }`}
            >
              <TrendingUp size={16} />
              BUY Stock
            </button>
            <button
              type="button"
              onClick={() => setType('SELL')}
              className={`py-2.5 px-4 rounded-xl border text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                type === 'SELL'
                  ? 'bg-rose-500/20 border-rose-500/60 text-rose-700 dark:text-rose-400 shadow-xs'
                  : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-850'
              }`}
            >
              <TrendingDown size={16} />
              SELL Stock
            </button>
          </div>

          {/* Symbol & Company Name */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Stock Symbol / Ticker *
                </label>
                {fetchingPrice && (
                  <span className="text-[10px] text-purple-600 dark:text-purple-400 font-semibold animate-pulse">Fetching live price...</span>
                )}
              </div>
              <div className="relative">
                <Tag className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={16} />
                <input
                  type="text"
                  placeholder="e.g. AAPL, NVDA, INFY"
                  value={symbol}
                  onChange={(e) => setSymbol(e.target.value.toUpperCase())}
                  onBlur={handleSymbolBlur}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm font-mono uppercase text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>
              {priceNotice && (
                <div className="mt-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  ✓ {priceNotice}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Company Name (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Apple Inc."
                value={stockName}
                onChange={(e) => setStockName(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Shares / Quantity *
              </label>
              <div className="relative">
                <Hash className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={16} />
                <input
                  type="number"
                  step="any"
                  min="0.0001"
                  placeholder="e.g. 10"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Execution Price per Share *
              </label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={16} />
                <input
                  type="number"
                  step="any"
                  min="0.01"
                  placeholder="e.g. 185.50"
                  value={price}
                  onChange={(e) => setPrice(e.target.value === '' ? '' : parseFloat(e.target.value))}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>

          {/* Trade Date & Total Calculation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Trade Execution Date *
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-3 text-slate-400 dark:text-slate-500" size={16} />
                <input
                  type="date"
                  value={tradeDate}
                  onChange={(e) => setTradeDate(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                Total Transaction Value
              </label>
              <div className="w-full bg-slate-100 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm font-semibold text-purple-700 dark:text-purple-400 flex items-center justify-between">
                <span>Total Amount:</span>
                <span>${totalAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
              Trade Notes / Tags (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Swing trade target hit, Dividend reinvestment, Long-term position"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500 focus:ring-1 focus:ring-purple-500"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 flex items-center justify-end gap-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-lg transition-all ${
                type === 'BUY'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-600/20'
                  : 'bg-gradient-to-r from-rose-600 to-red-600 hover:from-rose-500 hover:to-red-500 shadow-rose-600/20'
              }`}
            >
              {isSubmitting ? 'Saving...' : editingTrade ? 'Update Trade' : 'Record Trade'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
