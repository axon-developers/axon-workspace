import React, { useState, useEffect } from 'react';
import { AlertTriangle, ShieldAlert, Check, X, Terminal, Server } from 'lucide-react';
import { apiFetch } from '../../lib/api';

interface CommandExplanation {
  command: string;
  actionCategory: string;
  riskLevel: string;
  actionVerb: string;
  targetResource: string;
  impactExplanation: string;
  safetyWarning: string;
}

interface KubeSafetyGuardModalProps {
  isOpen: boolean;
  command: string;
  profileAlias?: string;
  namespace?: string;
  onClose: () => void;
  onConfirmExecute: () => void;
}

export const KubeSafetyGuardModal: React.FC<KubeSafetyGuardModalProps> = ({
  isOpen,
  command,
  profileAlias = 'Active Profile',
  namespace = 'default',
  onClose,
  onConfirmExecute
}) => {
  const [explanation, setExplanation] = useState<CommandExplanation | null>(null);
  const [loading, setLoading] = useState(true);
  const [isChecked, setIsChecked] = useState(false);

  useEffect(() => {
    if (isOpen && command) {
      setIsChecked(false);
      fetchExplanation();
    }
  }, [isOpen, command]);

  const fetchExplanation = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<CommandExplanation>(`/kube/explain?command=${encodeURIComponent(command)}`);
      setExplanation(data);
    } catch (e) {
      setExplanation({
        command,
        actionCategory: 'WRITE',
        riskLevel: 'HIGH',
        actionVerb: 'mutate',
        targetResource: 'cluster resource',
        impactExplanation: 'Modifies Kubernetes cluster resource configuration.',
        safetyWarning: 'Ensure you have verified the target context before proceeding.'
      });
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const isCritical = explanation?.riskLevel === 'CRITICAL' || explanation?.riskLevel === 'HIGH';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white dark:bg-zinc-900 border border-amber-500/40 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden space-y-0">
        
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between ${
          isCritical
            ? 'bg-rose-500/10 border-rose-500/30 text-rose-900 dark:text-rose-200'
            : 'bg-amber-500/10 border-amber-500/30 text-amber-900 dark:text-amber-200'
        }`}>
          <div className="flex items-center gap-2 font-bold text-sm">
            <ShieldAlert size={20} className={isCritical ? 'text-rose-600' : 'text-amber-600'} />
            <span>KubeMate Safety Confirmation Guard</span>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-black/10 dark:hover:bg-white/10">
            <X size={16} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5">
          
          {/* Target Cluster Context */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-zinc-50 dark:bg-zinc-950/50 border border-zinc-200 dark:border-zinc-800 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-700 dark:text-zinc-300">
              <Server size={14} className="text-purple-500" />
              <span>Cluster Profile:</span>
              <span className="font-bold text-zinc-900 dark:text-white">{profileAlias}</span>
            </div>
            <div className="text-zinc-400">|</div>
            <div className="font-semibold text-zinc-700 dark:text-zinc-300">
              Namespace: <span className="font-bold text-purple-600 dark:text-purple-400">{namespace}</span>
            </div>
          </div>

          {/* Command display */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Exact Action Command</span>
            <div className="bg-zinc-950 text-emerald-400 p-3 rounded-xl font-mono text-xs overflow-x-auto border border-zinc-800 flex items-center gap-2">
              <Terminal size={14} className="text-emerald-500 shrink-0" />
              <code>{command}</code>
            </div>
          </div>

          {/* Risk & Impact Analysis */}
          {loading ? (
            <div className="py-6 text-center text-xs text-zinc-400 animate-pulse">Analyzing command safety risk...</div>
          ) : (
            explanation && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">Impact Analysis</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                    explanation.riskLevel === 'CRITICAL'
                      ? 'bg-rose-500/20 text-rose-600 border border-rose-500/30'
                      : 'bg-amber-500/20 text-amber-600 border border-amber-500/30'
                  }`}>
                    {explanation.riskLevel} Risk Action
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-900 dark:text-amber-200 space-y-2">
                  <p className="font-semibold leading-relaxed">{explanation.impactExplanation}</p>
                  {explanation.safetyWarning && (
                    <div className="flex items-start gap-1.5 text-[11px] opacity-90 border-t border-amber-500/20 pt-2 mt-2">
                      <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                      <span>{explanation.safetyWarning}</span>
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {/* User Confirmation Checkbox */}
          <label className="flex items-start gap-3 p-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isChecked}
              onChange={(e) => setIsChecked(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded text-rose-600 focus:ring-rose-500"
            />
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200 leading-snug">
              I understand the impact of executing this write action on the active Kubernetes cluster environment.
            </span>
          </label>
        </div>

        {/* Footer */}
        <div className="p-4 bg-zinc-50 dark:bg-zinc-950/60 border-t border-zinc-200 dark:border-zinc-800 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-800 transition-all"
          >
            Cancel
          </button>
          <button
            disabled={!isChecked}
            onClick={() => {
              onConfirmExecute();
              onClose();
            }}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white shadow-md transition-all ${
              isChecked
                ? 'bg-rose-600 hover:bg-rose-700 cursor-pointer'
                : 'bg-zinc-400 dark:bg-zinc-700 cursor-not-allowed opacity-50'
            }`}
          >
            <Check size={14} /> Execute Write Action
          </button>
        </div>
      </div>
    </div>
  );
};
