import React, { useState } from 'react';
import { Wifi, ShieldCheck, RotateCw, Sparkles, CreditCard as CardIcon, Lock } from 'lucide-react';

export interface CreditCardProps {
  cardName: string;
  bankName?: string;
  cardNumber?: string;
  cardHolder?: string;
  expiry?: string;
  cvv?: string;
  cardType?: 'visa' | 'mastercard' | 'amex' | 'rupay' | string;
  gradientPreset?: string;
  customColor?: string;
  utilizedBalance?: number;
  creditLimit?: number;
  dueDate?: string;
  statementDate?: string;
  dueDay?: number;
  statementDay?: number;
  isOverdue?: boolean;
  mini?: boolean;
}

export function CreditCardVisual({
  cardName,
  bankName = 'AXON BANK',
  cardNumber = '•••• •••• •••• 4582',
  cardHolder = 'PRIMARY CARDHOLDER',
  expiry = '12/28',
  cvv = '•••',
  cardType = 'visa',
  gradientPreset = 'sapphire',
  customColor,
  utilizedBalance,
  creditLimit,
  dueDate,
  statementDate,
  dueDay,
  statementDay,
  isOverdue = false,
  mini = false
}: CreditCardProps) {
  const [isFlipped, setIsFlipped] = useState(false);

  // Preset Gradient Styles
  const getGradientStyle = (preset: string) => {
    switch ((preset || 'sapphire').toLowerCase()) {
      case 'obsidian':
        return 'from-zinc-950 via-zinc-900 to-zinc-800 border-zinc-700/60 text-white shadow-zinc-950/60';
      case 'purple':
        return 'from-violet-950 via-indigo-900 to-purple-900 border-violet-500/40 text-white shadow-purple-950/60';
      case 'emerald':
        return 'from-emerald-950 via-teal-900 to-emerald-800 border-emerald-500/40 text-white shadow-emerald-950/60';
      case 'sunset':
        return 'from-amber-950 via-rose-900 to-red-900 border-rose-500/40 text-white shadow-rose-950/60';
      case 'ocean':
        return 'from-sky-950 via-blue-900 to-cyan-900 border-sky-500/40 text-white shadow-sky-950/60';
      case 'gold':
        return 'from-amber-950 via-yellow-900 to-amber-800 border-amber-400/50 text-amber-100 shadow-amber-950/60';
      case 'rosegold':
        return 'from-rose-950 via-pink-900 to-rose-900 border-rose-400/40 text-white shadow-pink-950/60';
      case 'cyberpunk':
        return 'from-fuchsia-950 via-purple-900 to-cyan-950 border-cyan-400/50 text-white shadow-fuchsia-950/60';
      case 'ruby':
        return 'from-red-950 via-rose-900 to-red-800 border-red-500/40 text-white shadow-red-950/60';
      case 'midnight':
        return 'from-blue-950 via-slate-900 to-zinc-950 border-blue-500/40 text-white shadow-blue-950/60';
      case 'titanium':
        return 'from-slate-900 via-zinc-800 to-stone-900 border-zinc-500/50 text-white shadow-stone-950/60';
      case 'sapphire':
      default:
        return 'from-slate-950 via-slate-900 to-indigo-950 border-indigo-500/40 text-white shadow-indigo-950/60';
    }
  };

  const formattedNumber = cardNumber.length === 4 
    ? `•••• •••• •••• ${cardNumber}` 
    : cardNumber;

  const customBgStyle = customColor ? { background: customColor } : undefined;
  const gradientClasses = customColor ? 'border-zinc-700/50 text-white' : getGradientStyle(gradientPreset);

  const availableCredit = (creditLimit !== undefined && utilizedBalance !== undefined) 
    ? Math.max(0, creditLimit - utilizedBalance) 
    : undefined;

  // Mini Compact Card View (Dashboard style)
  if (mini) {
    return (
      <div 
        style={customBgStyle}
        className={`relative overflow-hidden rounded-xl bg-gradient-to-br ${gradientClasses} p-2.5 border shadow-md flex justify-between items-center transition-all hover:scale-[1.01] select-none`}
      >
        <div className="space-y-0.5 z-10">
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest text-zinc-300">{bankName}</span>
            <span className="text-[8px] px-1 py-0.2 bg-white/10 rounded font-semibold text-zinc-200">{cardName}</span>
          </div>
          <p className="text-[11px] font-mono tracking-widest text-zinc-300 font-bold">{formattedNumber}</p>
        </div>
        {utilizedBalance !== undefined && (
          <div className="text-right z-10">
            <span className="text-[8px] uppercase tracking-wider text-zinc-400 block font-semibold">Balance</span>
            <span className="text-xs font-bold font-mono text-white">₹{utilizedBalance.toLocaleString('en-IN')}</span>
          </div>
        )}
      </div>
    );
  }

  // 3D Large Interactive Flippable Card View
  return (
    <div 
      className="[perspective:1200px] w-full max-w-[460px] mx-auto select-none group cursor-pointer my-1"
      onClick={() => setIsFlipped(!isFlipped)}
      title="Click to flip card details"
    >
      <div 
        className={`relative w-full aspect-[1.586/1] rounded-2xl transition-transform duration-700 [transform-style:preserve-3d] shadow-2xl hover:shadow-violet-500/20 ${
          isFlipped ? '[transform:rotateY(180deg)]' : ''
        }`}
      >
        
        {/* ==================== FRONT FACE ==================== */}
        <div 
          style={customBgStyle}
          className={`absolute inset-0 [backface-visibility:hidden] rounded-2xl bg-gradient-to-br ${gradientClasses} p-6 sm:p-7 border flex flex-col justify-between overflow-hidden shadow-xl`}
        >
          {/* Holographic Shimmer Glare */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />
          
          {/* Decorative Metallic Orbs */}
          <div className="absolute -right-16 -bottom-16 w-60 h-60 rounded-full bg-white/5 blur-3xl pointer-events-none" />
          <div className="absolute -left-16 -top-16 w-60 h-60 rounded-full bg-violet-500/20 blur-3xl pointer-events-none" />

          {/* Top Header */}
          <div className="flex justify-between items-start z-10">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs sm:text-sm font-black uppercase tracking-[0.25em] text-zinc-200 drop-shadow-xs">{bankName}</span>
                <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 bg-white/10 rounded-md border border-white/20 text-zinc-100 backdrop-blur-xs">
                  {cardType}
                </span>
              </div>
              <span className="text-xs sm:text-sm font-bold text-white block mt-1 tracking-wide drop-shadow-xs">{cardName}</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-amber-300 via-rose-300 to-indigo-300 border border-white/50 opacity-90 backdrop-blur-xs flex items-center justify-center shadow-xs">
                <ShieldCheck size={14} className="text-zinc-900" />
              </div>
              <Wifi size={20} className="text-zinc-200 rotate-90 opacity-90 drop-shadow-xs" />
            </div>
          </div>

          {/* Middle Section: Chip + Cycle Badges + Balance */}
          <div className="flex justify-between items-center z-10 my-auto">
            <div className="flex items-center gap-4">
              {/* EMV Metallic Chip */}
              <div className="w-12 h-9 rounded-lg bg-gradient-to-tr from-amber-300 via-yellow-400 to-amber-200 border border-amber-600/70 shadow-md flex flex-col justify-between p-1 relative overflow-hidden shrink-0">
                <div className="w-full h-[1px] bg-amber-700/60" />
                <div className="w-full h-[1px] bg-amber-700/60" />
                <div className="w-full h-[1px] bg-amber-700/60" />
              </div>

              {(dueDay || statementDay || dueDate) && (
                <div className="flex flex-col text-[10px] font-mono text-zinc-200 bg-black/30 backdrop-blur-xs border border-white/15 px-2.5 py-1 rounded-lg">
                  {statementDay && <span>STMT DAY: {statementDay}th</span>}
                  {dueDay && <span className="font-bold text-amber-300">DUE DAY: {dueDay}th</span>}
                </div>
              )}
            </div>

            {utilizedBalance !== undefined && (
              <div className="text-right bg-black/35 backdrop-blur-sm border border-white/15 px-3 py-1.5 rounded-xl shadow-inner">
                <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-zinc-400 font-bold block">Current Due</span>
                <span className="text-sm sm:text-base font-black font-mono text-white drop-shadow-xs">
                  ₹{utilizedBalance.toLocaleString('en-IN')}
                </span>
              </div>
            )}
          </div>

          {/* Bottom Bar: Embossed Number + Cardholder + Expiry + Brand Logo */}
          <div className="space-y-2.5 z-10">
            <p className="text-base sm:text-lg font-mono tracking-[0.22em] text-zinc-100 font-black drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]">
              {formattedNumber}
            </p>

            <div className="flex justify-between items-end">
              <div className="max-w-[200px]">
                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 block">Card Holder</span>
                <span className="text-[10px] sm:text-xs font-black uppercase tracking-wider text-zinc-100 block truncate drop-shadow-xs">
                  {cardHolder}
                </span>
              </div>

              <div className="text-center">
                <span className="text-[8px] font-black uppercase tracking-widest text-zinc-400 block">Valid Thru</span>
                <span className="text-xs font-mono font-black text-zinc-100 block drop-shadow-xs">{expiry}</span>
              </div>

              {/* Brand Logo & Flip Prompt */}
              <div className="flex items-center gap-2">
                <div className="font-black">
                  {cardType.toLowerCase() === 'mastercard' ? (
                    <div className="flex items-center -space-x-2">
                      <div className="w-5 h-5 rounded-full bg-red-500/90 shadow-sm" />
                      <div className="w-5 h-5 rounded-full bg-amber-400/90 shadow-sm" />
                    </div>
                  ) : cardType.toLowerCase() === 'amex' ? (
                    <span className="text-sky-400 text-xs font-black tracking-tighter drop-shadow-xs">AMEX</span>
                  ) : cardType.toLowerCase() === 'rupay' ? (
                    <span className="text-emerald-400 text-xs font-black tracking-tighter drop-shadow-xs">RuPay</span>
                  ) : (
                    <span className="text-blue-400 text-base font-black italic tracking-wider drop-shadow-xs">VISA</span>
                  )}
                </div>

                <div className="flex items-center gap-1 bg-white/10 hover:bg-white/20 border border-white/20 text-[9px] font-bold text-zinc-200 px-2 py-0.5 rounded-full backdrop-blur-xs">
                  <RotateCw size={10} className="animate-spin-slow" /> Flip
                </div>
              </div>
            </div>
          </div>
        </div>


        {/* ==================== BACK FACE ==================== */}
        <div 
          style={customBgStyle}
          className={`absolute inset-0 [backface-visibility:hidden] [transform:rotateY(180deg)] rounded-2xl bg-gradient-to-br ${gradientClasses} p-6 sm:p-7 border flex flex-col justify-between overflow-hidden shadow-xl select-none`}
        >
          {/* Black Magnetic Stripe */}
          <div className="-mx-7 -mt-2 h-11 bg-zinc-950 border-y border-zinc-800/80 shadow-inner flex items-center px-6">
            <span className="text-[8px] font-mono text-zinc-600 tracking-widest">MAGNETIC STRIPE SECURITY CODE LOG</span>
          </div>

          {/* Signature Panel & CVV Box */}
          <div className="my-auto space-y-3 z-10">
            <div className="flex items-center gap-3">
              <div className="flex-1 h-9 bg-zinc-200/90 dark:bg-zinc-100 rounded-md p-1 flex items-center justify-end px-3 shadow-inner bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,rgba(0,0,0,0.05)_5px,rgba(0,0,0,0.05)_10px)]">
                <span className="text-xs font-mono font-bold text-zinc-800 italic">Authorized Signature</span>
              </div>
              <div className="bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 px-3 py-1.5 rounded-md font-mono text-xs font-black text-zinc-900 dark:text-white shadow-xs">
                CVV: <span className="text-violet-600 dark:text-violet-400 font-extrabold">{cvv}</span>
              </div>
            </div>

            {/* Financial Details Grid */}
            <div className="grid grid-cols-2 gap-2 bg-black/40 backdrop-blur-md border border-white/15 p-3 rounded-xl text-xs font-mono">
              <div>
                <span className="text-[9px] uppercase text-zinc-400 font-bold block">Credit Limit</span>
                <span className="text-xs sm:text-sm font-extrabold text-zinc-100">
                  {creditLimit ? `₹${creditLimit.toLocaleString('en-IN')}` : 'N/A'}
                </span>
              </div>

              <div>
                <span className="text-[9px] uppercase text-zinc-400 font-bold block">Available Credit</span>
                <span className="text-xs sm:text-sm font-extrabold text-emerald-400">
                  {availableCredit !== undefined ? `₹${availableCredit.toLocaleString('en-IN')}` : 'N/A'}
                </span>
              </div>

              <div>
                <span className="text-[9px] uppercase text-zinc-400 font-bold block">Statement Cycle</span>
                <span className="text-[11px] text-zinc-200 font-bold">
                  {statementDay ? `${statementDay}th of month` : 'Monthly'}
                </span>
              </div>

              <div>
                <span className="text-[9px] uppercase text-zinc-400 font-bold block">Due Date Cycle</span>
                <span className="text-[11px] text-amber-300 font-bold">
                  {dueDay ? `${dueDay}th of month` : (dueDate || 'Monthly')}
                </span>
              </div>
            </div>
          </div>

          {/* Back Footer */}
          <div className="flex justify-between items-center text-[9px] font-mono text-zinc-400 z-10 pt-1 border-t border-white/10">
            <span>24/7 HELPLINE: 1800-AXON-CARD</span>
            <div className="flex items-center gap-1 text-zinc-200 font-bold bg-white/10 px-2 py-0.5 rounded-full">
              <RotateCw size={10} /> Flip Front
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
