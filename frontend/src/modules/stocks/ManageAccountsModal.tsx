import React, { useState } from 'react';
import { X, Plus, Trash2, Edit3, Building2, Shield, Hash, Check } from 'lucide-react';
import { StockAccount } from './StocksModule';

interface ManageAccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: StockAccount[];
  onSaveAccount: (account: Partial<StockAccount>) => Promise<void>;
  onDeleteAccount: (id: string) => Promise<void>;
}

export const ManageAccountsModal: React.FC<ManageAccountsModalProps> = ({
  isOpen,
  onClose,
  accounts,
  onSaveAccount,
  onDeleteAccount
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [broker, setBroker] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [quarterlyQuota, setQuarterlyQuota] = useState<number>(30);
  const [color, setColor] = useState('bg-blue-600');
  const [isFormOpen, setIsFormOpen] = useState(false);

  if (!isOpen) return null;

  const handleOpenAdd = () => {
    setEditingId(null);
    setName('');
    setBroker('');
    setAccountNumber('');
    setQuarterlyQuota(30);
    setColor('bg-blue-600');
    setIsFormOpen(true);
  };

  const handleOpenEdit = (acc: StockAccount) => {
    setEditingId(acc.id);
    setName(acc.name);
    setBroker(acc.broker || '');
    setAccountNumber(acc.accountNumber || '');
    setQuarterlyQuota(acc.quarterlyQuota || 30);
    setColor(acc.color || 'bg-blue-600');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    await onSaveAccount({
      id: editingId || undefined,
      name: name.trim(),
      broker: broker.trim(),
      accountNumber: accountNumber.trim(),
      quarterlyQuota: quarterlyQuota > 0 ? quarterlyQuota : 30,
      color
    });

    setIsFormOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400">
              <Building2 size={20} />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight text-slate-900 dark:text-slate-100">Manage Trading Accounts</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Configure accounts & quarterly trade quota limits</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {!isFormOpen ? (
            <>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                  Configured Accounts ({accounts.length})
                </span>
                <button
                  onClick={handleOpenAdd}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus size={14} /> Add Account
                </button>
              </div>

              <div className="space-y-3">
                {accounts.map(acc => (
                  <div
                    key={acc.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-slate-300 dark:hover:border-slate-700 transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-3 h-10 rounded-full ${acc.color || 'bg-purple-600'}`} />
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900 dark:text-slate-200">{acc.name}</h4>
                          {acc.broker && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-200 dark:bg-slate-800 text-purple-700 dark:text-purple-300">
                              {acc.broker}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {acc.accountNumber && <span>A/C: {acc.accountNumber}</span>}
                          <span>Quota: <strong className="text-purple-600 dark:text-purple-400">{acc.quarterlyQuota} trades</strong>/quarter</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(acc)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
                        title="Edit Account"
                      >
                        <Edit3 size={15} />
                      </button>
                      {accounts.length > 1 && (
                        <button
                          onClick={() => onDeleteAccount(acc.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors"
                          title="Delete Account"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h4 className="font-bold text-sm text-slate-900 dark:text-slate-200">
                {editingId ? 'Edit Trading Account' : 'Add New Trading Account'}
              </h4>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Account Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Primary Zerodha, Groww Account"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Broker / Platform
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Zerodha, IBKR"
                    value={broker}
                    onChange={(e) => setBroker(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                    Account # (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ACC-123"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-hidden focus:border-purple-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1">
                  Quarterly Trade Limit (Quota) *
                </label>
                <input
                  type="number"
                  min="1"
                  max="1000"
                  value={quarterlyQuota}
                  onChange={(e) => setQuarterlyQuota(parseInt(e.target.value, 10) || 30)}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm font-bold text-purple-600 dark:text-purple-400 focus:outline-hidden focus:border-purple-500"
                />
                <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">Default rule: 30 trades allowed per quarter per account.</p>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors shadow-xs"
                >
                  Save Account
                </button>
              </div>
            </form>
          )}
        </div>

        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
