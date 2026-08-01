import React, { useState, useEffect, useMemo } from 'react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../lib/ToastContext';
import { CreditCardVisual } from '../../components/CreditCardVisual';
import { 
  Plus, CreditCard as CardIcon, Trash2, Landmark, DollarSign, Calendar, RefreshCw, 
  Edit3, CheckCircle2, AlertCircle, FileSpreadsheet, SlidersHorizontal, 
  Check, X, Sparkles, ArrowUpDown, History, Lock, ShieldCheck, TrendingUp, Palette, 
  Columns3, FileText, Eye, EyeOff, Copy, BarChart3, LayoutGrid, Table, CheckCheck, Wallet,
  ChevronDown, ArrowUpRight, ShieldAlert, Sparkle, Percent, Layers, GripVertical, MoveRight
} from 'lucide-react';

export interface PaymentRecord {
  id?: string;
  paymentDate: string;
  amount: number;
  note: string;
  monthKey?: string;
}

export interface StatementRecord {
  monthKey: string;
  statementAmount: number;
  minimumDue: number;
  enteredDate: string;
  isZeroBill?: boolean;
}

export interface CreditCard {
  id?: string;
  cardName: string;
  bank: string;
  last4: string;
  fullCardNumber?: string;
  cvv?: string;
  cardHolder?: string;
  expiryDate?: string;
  cardType?: string;
  gradientPreset?: string;
  customColor?: string;
  creditLimit: number;
  dueDay: number;
  statementDay: number;
  currentDue: number;
  minimumDue: number;
  cardColor?: string;
  lastStatementMonth?: string;
  payments: PaymentRecord[];
  monthlyStatements?: StatementRecord[];
}

const PRESET_THEMES = [
  { id: 'sapphire', name: 'Sapphire Midnight', bg: 'bg-slate-900 text-indigo-400 border-indigo-500/30', color: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)' },
  { id: 'obsidian', name: 'Obsidian Black', bg: 'bg-zinc-950 text-zinc-300 border-zinc-700/50', color: 'linear-gradient(135deg, #09090b 0%, #27272a 100%)' },
  { id: 'purple', name: 'Royal Purple', bg: 'bg-purple-950 text-violet-400 border-violet-500/30', color: 'linear-gradient(135deg, #2e1065 0%, #581c87 100%)' },
  { id: 'emerald', name: 'Emerald Forest', bg: 'bg-emerald-950 text-emerald-400 border-emerald-500/30', color: 'linear-gradient(135deg, #022c22 0%, #064e3b 100%)' },
  { id: 'sunset', name: 'Sunset Crimson', bg: 'bg-rose-950 text-rose-400 border-rose-500/30', color: 'linear-gradient(135deg, #450a0a 0%, #881337 100%)' },
  { id: 'ocean', name: 'Pacific Blue', bg: 'bg-blue-950 text-sky-400 border-sky-500/30', color: 'linear-gradient(135deg, #082f49 0%, #1e40af 100%)' },
  { id: 'gold', name: 'Gold Reserve', bg: 'bg-amber-950 text-amber-300 border-amber-500/40', color: 'linear-gradient(135deg, #451a03 0%, #78350f 100%)' },
  { id: 'rosegold', name: 'Rose Gold', bg: 'bg-pink-950 text-pink-300 border-pink-400/30', color: 'linear-gradient(135deg, #500724 0%, #831843 100%)' },
  { id: 'cyberpunk', name: 'Cyberpunk Neon', bg: 'bg-fuchsia-950 text-cyan-400 border-cyan-500/40', color: 'linear-gradient(135deg, #4c0519 0%, #164e63 100%)' },
  { id: 'ruby', name: 'Ruby Crimson', bg: 'bg-red-950 text-red-400 border-red-500/40', color: 'linear-gradient(135deg, #450a0a 0%, #7f1d1d 100%)' },
  { id: 'midnight', name: 'Midnight Blue', bg: 'bg-blue-950 text-blue-300 border-blue-500/30', color: 'linear-gradient(135deg, #172554 0%, #1e1b4b 100%)' },
  { id: 'titanium', name: 'Titanium Slate', bg: 'bg-stone-900 text-zinc-300 border-stone-600/40', color: 'linear-gradient(135deg, #1c1917 0%, #44403c 100%)' },
];

export function CardsModule() {
  const { showToast } = useToast();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [loading, setLoading] = useState(true);

  // View Mode: 'settlement' | 'gallery' | 'compact' | 'dashboard'
  const [viewMode, setViewMode] = useState<'settlement' | 'gallery' | 'compact' | 'dashboard'>('settlement');

  // Active Billing Month Filter (Format: YYYY-MM)
  const currentMonthKey = useMemo(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }, []);

  const [selectedMonthKey, setSelectedMonthKey] = useState(currentMonthKey);

  // Modals & Menus State
  const [showCardModal, setShowCardModal] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [showBulkPayModal, setShowBulkPayModal] = useState(false);
  const [showVaultModal, setShowVaultModal] = useState(false);
  const [showSingleStmtModal, setShowSingleStmtModal] = useState(false);
  const [showBulkActionsMenu, setShowBulkActionsMenu] = useState(false);
  const [selectedCard, setSelectedCard] = useState<CreditCard | null>(null);

  // Drag and Drop State
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [draggedSourceColumn, setDraggedSourceColumn] = useState<'needs_action' | 'settled' | null>(null);
  const [isDraggingOverSettled, setIsDraggingOverSettled] = useState(false);
  const [isDraggingOverNeedsAction, setIsDraggingOverNeedsAction] = useState(false);

  // Single Card Statement + Optional Payment Modal State
  const [singleStmtAmt, setSingleStmtAmt] = useState<number | ''>(0);
  const [singleMinDue, setSingleMinDue] = useState<number | ''>(0);
  const [singleIsZeroBill, setSingleIsZeroBill] = useState(false);
  const [singlePayAmt, setSinglePayAmt] = useState<number | ''>('');
  const [singlePayNote, setSinglePayNote] = useState('');

  // Vault Sensitive Data Unmask State
  const [unmaskCardNumber, setUnmaskCardNumber] = useState(false);
  const [unmaskCVV, setUnmaskCVV] = useState(false);

  // Filter & Sort State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterBank, setFilterBank] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('dueDay');

  // Card Metadata Form State
  const [cardName, setCardName] = useState('');
  const [bank, setBank] = useState('');
  const [last4, setLast4] = useState('');
  const [fullCardNumber, setFullCardNumber] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardHolder, setCardHolder] = useState('PRIMARY CARDHOLDER');
  const [expiryDate, setExpiryDate] = useState('12/28');
  const [cardType, setCardType] = useState('visa');
  const [gradientPreset, setGradientPreset] = useState('sapphire');
  const [customColor, setCustomColor] = useState('');
  const [creditLimit, setCreditLimit] = useState(100000);
  const [dueDay, setDueDay] = useState(15);
  const [statementDay, setStatementDay] = useState(1);
  const [currentDue, setCurrentDue] = useState(0);
  const [minimumDue, setMinimumDue] = useState(0);

  // Payment Form State
  const [paymentAmount, setPaymentAmount] = useState<number | ''>(0);
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [paymentNote, setPaymentNote] = useState('');

  // Bulk Statement Entry Form State
  const [bulkEntries, setBulkEntries] = useState<Record<string, { statementAmount: number | ''; minimumDue: number | ''; isZeroBill: boolean }>>({});

  // Bulk Payment Entry Form State
  const [bulkPayEntries, setBulkPayEntries] = useState<Record<string, { paymentAmount: number | ''; note: string }>>({});

  useEffect(() => {
    fetchCards();
  }, []);

  const fetchCards = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<CreditCard[]>('/cards');
      setCards(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const getCardKey = (c: CreditCard, idx: number) => c.id || `card_${c.last4}_${idx}`;

  const getCardStatementForMonth = (card: CreditCard, monthKey: string) => {
    return card.monthlyStatements?.find(s => s.monthKey === monthKey);
  };

  // Stacked sum of all payments logged for this card in selected month
  const getCardPaymentsForMonth = (card: CreditCard, monthKey: string) => {
    if (!card.payments) return 0;
    return card.payments
      .filter(p => p.monthKey === monthKey || (p.paymentDate && p.paymentDate.startsWith(monthKey)))
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  };

  // Precise Derived Payment Status
  const getCardStatusInfo = (card: CreditCard, monthKey: string) => {
    const stmt = getCardStatementForMonth(card, monthKey);
    const totalPaid = getCardPaymentsForMonth(card, monthKey);

    if (!stmt) {
      if (card.currentDue === 0 && card.lastStatementMonth === monthKey) {
        return { code: 'ZERO_BILL', label: 'No Bill (₹0)', badgeBg: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20', isCompleted: true, remaining: 0, statusDot: 'bg-zinc-400' };
      }
      return { code: 'PENDING', label: 'Statement Pending', badgeBg: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold', isCompleted: false, remaining: card.currentDue || 0, statusDot: 'bg-rose-500 animate-ping' };
    }

    if (stmt.isZeroBill || stmt.statementAmount === 0) {
      return { code: 'ZERO_BILL', label: 'No Bill (₹0)', badgeBg: 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20', isCompleted: true, remaining: 0, statusDot: 'bg-zinc-400' };
    }

    const remaining = Math.max(0, stmt.statementAmount - totalPaid);

    if (totalPaid >= stmt.statementAmount) {
      return { code: 'PAID_FULL', label: 'Fully Paid ✅', badgeBg: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 font-bold', isCompleted: true, remaining: 0, statusDot: 'bg-emerald-500' };
    }

    if (totalPaid >= stmt.minimumDue && stmt.minimumDue > 0) {
      return { code: 'PAID_MIN', label: `Min Paid (₹${totalPaid.toLocaleString('en-IN')})`, badgeBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30 font-semibold', isCompleted: true, remaining, statusDot: 'bg-amber-500' };
    }

    if (totalPaid > 0) {
      return { code: 'PARTIAL', label: `Partial (₹${totalPaid.toLocaleString('en-IN')} paid)`, badgeBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/30', isCompleted: false, remaining, statusDot: 'bg-sky-500' };
    }

    return { code: 'UNPAID', label: `Unpaid (₹${stmt.statementAmount.toLocaleString('en-IN')})`, badgeBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 font-bold', isCompleted: false, remaining, statusDot: 'bg-rose-500' };
  };

  const getThemeForCard = (card: CreditCard, index: number) => {
    if (card.gradientPreset) return card.gradientPreset;
    return PRESET_THEMES[index % PRESET_THEMES.length].id;
  };

  // Drag and Drop Drop Handlers
  const handleDropToSettled = (cardId: string) => {
    const card = cards.find(c => (c.id || c.last4) === cardId || c.id === cardId);
    if (!card) return;

    // Pop up statement and payment modal
    handleOpenSingleStmtModal(card);
    showToast(`Dropped ${card.bank} ${card.cardName} to Settled. Confirm statement & payment details.`);
  };

  const handleDropToNeedsAction = async (cardId: string) => {
    const card = cards.find(c => (c.id || c.last4) === cardId || c.id === cardId);
    if (!card) return;

    // Reset payments for selectedMonthKey back to 0!
    const filteredPayments = (card.payments || []).filter(p => p.monthKey !== selectedMonthKey && (!p.paymentDate || !p.paymentDate.startsWith(selectedMonthKey)));
    
    const stmt = getCardStatementForMonth(card, selectedMonthKey);
    const stmtAmt = stmt ? stmt.statementAmount : card.currentDue;
    const minAmt = stmt ? stmt.minimumDue : card.minimumDue;

    const updatedCard: CreditCard = {
      ...card,
      currentDue: stmtAmt,
      minimumDue: minAmt,
      payments: filteredPayments
    };

    try {
      await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
      showToast(`Reset payments for ${card.bank} ${card.cardName}. Card moved back to Needs Action.`);
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Failed to reset card settlement state', 'error');
    }
  };

  const handleOpenCreateModal = () => {
    setSelectedCard(null);
    setCardName('');
    setBank('');
    setLast4('');
    setFullCardNumber('');
    setCvv('');
    setCardHolder('PRIMARY CARDHOLDER');
    setExpiryDate('12/28');
    setCardType('visa');
    setGradientPreset(PRESET_THEMES[cards.length % PRESET_THEMES.length].id);
    setCustomColor('');
    setCreditLimit(100000);
    setDueDay(15);
    setStatementDay(1);
    setCurrentDue(0);
    setMinimumDue(0);
    setShowCardModal(true);
  };

  const handleOpenEditModal = (card: CreditCard) => {
    setSelectedCard(card);
    setCardName(card.cardName);
    setBank(card.bank);
    setLast4(card.last4);
    setFullCardNumber(card.fullCardNumber || '');
    setCvv(card.cvv || '');
    setCardHolder(card.cardHolder || 'PRIMARY CARDHOLDER');
    setExpiryDate(card.expiryDate || '12/28');
    setCardType(card.cardType || 'visa');
    setGradientPreset(card.gradientPreset || 'sapphire');
    setCustomColor(card.customColor || '');
    setCreditLimit(card.creditLimit);
    setDueDay(card.dueDay);
    setStatementDay(card.statementDay);
    setCurrentDue(card.currentDue);
    setMinimumDue(card.minimumDue);
    setShowCardModal(true);
  };

  const handleOpenSingleStmtModal = (card: CreditCard) => {
    setSelectedCard(card);
    const existing = getCardStatementForMonth(card, selectedMonthKey);
    const totalPaid = getCardPaymentsForMonth(card, selectedMonthKey);

    setSingleStmtAmt(existing ? existing.statementAmount : (card.currentDue || 0));
    setSingleMinDue(existing ? existing.minimumDue : (card.minimumDue || 0));
    setSingleIsZeroBill(existing ? !!existing.isZeroBill : (card.currentDue === 0));
    
    const stmtVal = existing ? existing.statementAmount : (card.currentDue || 0);
    const rem = Math.max(0, stmtVal - totalPaid);
    setSinglePayAmt(rem > 0 ? rem : '');
    setSinglePayNote('');
    setShowSingleStmtModal(true);
  };

  const handleSaveSingleStatementAndPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;

    const today = new Date().toISOString().split('T')[0];
    const stmtAmount = singleIsZeroBill ? 0 : (singleStmtAmt === '' ? 0 : Number(singleStmtAmt));
    const minAmount = singleIsZeroBill ? 0 : (singleMinDue === '' ? 0 : Number(singleMinDue));

    const stmtRecord: StatementRecord = {
      monthKey: selectedMonthKey,
      statementAmount: stmtAmount,
      minimumDue: minAmount,
      enteredDate: today,
      isZeroBill: singleIsZeroBill
    };

    const existingStmts = selectedCard.monthlyStatements?.filter(s => s.monthKey !== selectedMonthKey) || [];

    let updatedPayments = [...(selectedCard.payments || [])];
    const pAmt = singlePayAmt === '' ? 0 : Number(singlePayAmt);

    if (pAmt > 0 || (singleIsZeroBill && pAmt === 0)) {
      const newPay: PaymentRecord = {
        id: String(Date.now()),
        paymentDate: today,
        amount: pAmt,
        note: singlePayNote || (pAmt === 0 ? 'Zero Bill Settlement' : 'Statement Settlement'),
        monthKey: selectedMonthKey
      };
      updatedPayments = [newPay, ...updatedPayments];
    }

    const totalPaid = updatedPayments
      .filter(p => p.monthKey === selectedMonthKey || (p.paymentDate && p.paymentDate.startsWith(selectedMonthKey)))
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const updatedCard: CreditCard = {
      ...selectedCard,
      currentDue: Math.max(0, stmtAmount - totalPaid),
      minimumDue: Math.max(0, minAmount - totalPaid),
      lastStatementMonth: selectedMonthKey,
      monthlyStatements: [stmtRecord, ...existingStmts],
      payments: updatedPayments
    };

    try {
      await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
      setShowSingleStmtModal(false);
      showToast(`Updated statement & payment for ${selectedCard.bank} ${selectedCard.cardName}`);
      fetchCards();
    } catch (err) {
      console.error(err);
      showToast('Failed to save statement', 'error');
    }
  };

  const handleOpenPayModal = (card: CreditCard) => {
    setSelectedCard(card);
    const info = getCardStatusInfo(card, selectedMonthKey);
    setPaymentAmount(info.remaining > 0 ? info.remaining : card.currentDue);
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentNote('Statement settlement');
    setShowPayModal(true);
  };

  const handleOpenVaultModal = (card: CreditCard) => {
    setSelectedCard(card);
    setUnmaskCardNumber(false);
    setUnmaskCVV(false);
    setShowVaultModal(true);
  };

  const handleOpenBulkModal = () => {
    const entriesMap: Record<string, { statementAmount: number | ''; minimumDue: number | ''; isZeroBill: boolean }> = {};
    cards.forEach((c, idx) => {
      const key = getCardKey(c, idx);
      const existing = getCardStatementForMonth(c, selectedMonthKey);
      entriesMap[key] = {
        statementAmount: existing ? existing.statementAmount : (c.currentDue || 0),
        minimumDue: existing ? existing.minimumDue : (c.minimumDue || 0),
        isZeroBill: existing ? !!existing.isZeroBill : (c.currentDue === 0)
      };
    });
    setBulkEntries(entriesMap);
    setShowBulkActionsMenu(false);
    setShowBulkModal(true);
  };

  const handleOpenBulkPayModal = () => {
    const payMap: Record<string, { paymentAmount: number | ''; note: string }> = {};
    cards.forEach((c, idx) => {
      const key = getCardKey(c, idx);
      const info = getCardStatusInfo(c, selectedMonthKey);
      payMap[key] = {
        paymentAmount: info.remaining > 0 ? info.remaining : '',
        note: 'Bulk monthly settlement'
      };
    });
    setBulkPayEntries(payMap);
    setShowBulkActionsMenu(false);
    setShowBulkPayModal(true);
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardName.trim() || !bank.trim() || last4.length !== 4) return;

    const cardData: CreditCard = {
      id: selectedCard?.id,
      cardName,
      bank,
      last4,
      fullCardNumber: fullCardNumber.replace(/\s+/g, ''),
      cvv,
      cardHolder,
      expiryDate,
      cardType,
      gradientPreset,
      customColor,
      creditLimit: Number(creditLimit),
      dueDay: Number(dueDay),
      statementDay: Number(statementDay),
      currentDue: Number(currentDue),
      minimumDue: Number(minimumDue),
      cardColor: gradientPreset,
      payments: selectedCard?.payments || [],
      monthlyStatements: selectedCard?.monthlyStatements || []
    };

    try {
      await apiFetch<CreditCard>('/cards', {
        method: 'POST',
        body: JSON.stringify(cardData)
      });
      setShowCardModal(false);
      showToast(selectedCard ? 'Card details updated' : 'Credit card added');
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Failed to save credit card', 'error');
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm('Are you sure you want to remove this credit card?')) return;
    try {
      await apiFetch(`/cards/${id}`, { method: 'DELETE' });
      showToast('Credit card deleted');
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Failed to delete card', 'error');
    }
  };

  const handleLogPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCard) return;
    const amt = paymentAmount === '' ? 0 : Number(paymentAmount);
    if (amt < 0) return;

    const newPayment: PaymentRecord = {
      id: String(Date.now()),
      paymentDate,
      amount: amt,
      note: paymentNote || (amt === 0 ? 'No bill zero payment' : 'Statement settlement'),
      monthKey: selectedMonthKey
    };

    const newCurrentDue = Math.max(0, selectedCard.currentDue - amt);
    const newMinDue = Math.max(0, selectedCard.minimumDue - amt);

    const updatedCard: CreditCard = {
      ...selectedCard,
      currentDue: newCurrentDue,
      minimumDue: newMinDue,
      payments: [newPayment, ...(selectedCard.payments || [])]
    };

    try {
      await apiFetch('/cards', {
        method: 'POST',
        body: JSON.stringify(updatedCard)
      });
      setShowPayModal(false);
      showToast(amt === 0 ? 'Logged ₹0 payment' : `Logged ₹${amt.toLocaleString('en-IN')} payment`);
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Failed to log payment', 'error');
    }
  };

  const handleQuickPayFull = async (card: CreditCard) => {
    const stmt = getCardStatementForMonth(card, selectedMonthKey);
    const totalPaid = getCardPaymentsForMonth(card, selectedMonthKey);
    const stmtAmt = stmt ? stmt.statementAmount : card.currentDue;
    const remAmt = Math.max(0, stmtAmt - totalPaid);

    if (remAmt <= 0 && stmt) {
      showToast('Card is already fully paid for this month!');
      return;
    }

    const amtToPay = remAmt > 0 ? remAmt : card.currentDue;

    const newPayment: PaymentRecord = {
      id: String(Date.now()),
      paymentDate: new Date().toISOString().split('T')[0],
      amount: amtToPay,
      note: 'Quick Full Settlement',
      monthKey: selectedMonthKey
    };

    const updatedCard: CreditCard = {
      ...card,
      currentDue: 0,
      minimumDue: 0,
      payments: [newPayment, ...(card.payments || [])]
    };

    try {
      await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
      showToast(`Logged payment ₹${amtToPay.toLocaleString('en-IN')} for ${card.bank} ${card.cardName}`);
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Payment failed', 'error');
    }
  };

  const handleQuickPayMin = async (card: CreditCard) => {
    const amt = card.minimumDue;
    if (amt <= 0) {
      showToast('Minimum due is ₹0 for this card');
      return;
    }

    const newPayment: PaymentRecord = {
      id: String(Date.now()),
      paymentDate: new Date().toISOString().split('T')[0],
      amount: amt,
      note: 'Quick Minimum Payment',
      monthKey: selectedMonthKey
    };

    const updatedCard: CreditCard = {
      ...card,
      currentDue: Math.max(0, card.currentDue - amt),
      minimumDue: 0,
      payments: [newPayment, ...(card.payments || [])]
    };

    try {
      await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
      showToast(`Logged minimum payment ₹${amt.toLocaleString('en-IN')} for ${card.bank} ${card.cardName}`);
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Payment failed', 'error');
    }
  };

  const handleQuickNoBill = async (card: CreditCard) => {
    const today = new Date().toISOString().split('T')[0];
    const stmtRecord: StatementRecord = {
      monthKey: selectedMonthKey,
      statementAmount: 0,
      minimumDue: 0,
      enteredDate: today,
      isZeroBill: true
    };

    const existingStmts = card.monthlyStatements?.filter(s => s.monthKey !== selectedMonthKey) || [];

    const updatedCard: CreditCard = {
      ...card,
      currentDue: 0,
      minimumDue: 0,
      lastStatementMonth: selectedMonthKey,
      monthlyStatements: [stmtRecord, ...existingStmts]
    };

    try {
      await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
      showToast(`Logged ₹0 No-Bill for ${card.bank} ${card.cardName}`);
      fetchCards();
    } catch (e) {
      console.error(e);
      showToast('Failed to log zero bill', 'error');
    }
  };

  const handleSaveBulkStatements = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];

    let updateCount = 0;
    for (let idx = 0; idx < cards.length; idx++) {
      const card = cards[idx];
      const key = getCardKey(card, idx);
      const entry = bulkEntries[key];
      if (!entry) continue;

      const stmtAmt = entry.isZeroBill ? 0 : (entry.statementAmount === '' ? 0 : Number(entry.statementAmount));
      const minAmt = entry.isZeroBill ? 0 : (entry.minimumDue === '' ? 0 : Number(entry.minimumDue));

      const stmtRecord: StatementRecord = {
        monthKey: selectedMonthKey,
        statementAmount: stmtAmt,
        minimumDue: minAmt,
        enteredDate: today,
        isZeroBill: entry.isZeroBill
      };

      const existingStmts = card.monthlyStatements?.filter(s => s.monthKey !== selectedMonthKey) || [];
      const totalPaid = getCardPaymentsForMonth(card, selectedMonthKey);

      const updatedCard: CreditCard = {
        ...card,
        currentDue: Math.max(0, stmtAmt - totalPaid),
        minimumDue: Math.max(0, minAmt - totalPaid),
        lastStatementMonth: selectedMonthKey,
        monthlyStatements: [stmtRecord, ...existingStmts]
      };

      try {
        await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
        updateCount++;
      } catch (err) {
        console.error(err);
      }
    }

    setShowBulkModal(false);
    showToast(`Saved monthly statement dues for ${updateCount} credit cards!`);
    fetchCards();
  };

  const handleSaveBulkPayments = async (e: React.FormEvent) => {
    e.preventDefault();
    const today = new Date().toISOString().split('T')[0];

    let payCount = 0;
    for (let idx = 0; idx < cards.length; idx++) {
      const card = cards[idx];
      const key = getCardKey(card, idx);
      const entry = bulkPayEntries[key];
      if (!entry || entry.paymentAmount === '' || entry.paymentAmount === 0) continue;

      const pAmt = Number(entry.paymentAmount);
      const newPay: PaymentRecord = {
        id: String(Date.now() + idx),
        paymentDate: today,
        amount: pAmt,
        note: entry.note || 'Bulk Payment Settlement',
        monthKey: selectedMonthKey
      };

      const updatedCard: CreditCard = {
        ...card,
        currentDue: Math.max(0, card.currentDue - pAmt),
        minimumDue: Math.max(0, card.minimumDue - pAmt),
        payments: [newPay, ...(card.payments || [])]
      };

      try {
        await apiFetch('/cards', { method: 'POST', body: JSON.stringify(updatedCard) });
        payCount++;
      } catch (err) {
        console.error(err);
      }
    }

    setShowBulkPayModal(false);
    showToast(`Logged payments for ${payCount} credit cards!`);
    fetchCards();
  };

  const handleExportCSV = () => {
    if (cards.length === 0) return;
    const headers = ['Bank', 'Card Name', 'Last 4', 'Limit', 'Current Due', 'Min Due', 'Due Day', 'Statement Day', 'Status (This Month)', 'Paid Amount'];
    const rows = cards.map(c => {
      const status = getCardStatusInfo(c, selectedMonthKey);
      const paidAmt = getCardPaymentsForMonth(c, selectedMonthKey);
      return [
        `"${c.bank}"`, `"${c.cardName}"`, `"${c.last4}"`, c.creditLimit, c.currentDue, c.minimumDue, c.dueDay, c.statementDay, `"${status.label}"`, paidAmt
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `credit_cards_${selectedMonthKey}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setShowBulkActionsMenu(false);
    showToast('Exported card data to CSV');
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast(`Copied ${label} to clipboard!`);
  };

  const allBanks = useMemo(() => {
    const set = new Set<string>();
    cards.forEach(c => { if (c.bank) set.add(c.bank); });
    return Array.from(set).sort();
  }, [cards]);

  const totalUtilized = cards.reduce((sum, c) => sum + c.currentDue, 0);
  const totalLimit = cards.reduce((sum, c) => sum + c.creditLimit, 0);
  const totalMinDue = cards.reduce((sum, c) => sum + c.minimumDue, 0);
  const avgUtilization = totalLimit > 0 ? ((totalUtilized / totalLimit) * 100).toFixed(1) : '0.0';

  const completedCount = cards.filter(c => {
    const info = getCardStatusInfo(c, selectedMonthKey);
    return info.isCompleted;
  }).length;

  const pendingEntryCount = cards.filter(c => {
    const info = getCardStatusInfo(c, selectedMonthKey);
    return info.code === 'PENDING';
  }).length;

  const unpaidCount = cards.filter(c => {
    const info = getCardStatusInfo(c, selectedMonthKey);
    return !info.isCompleted;
  }).length;

  const completionPct = cards.length > 0 ? Math.round((completedCount / cards.length) * 100) : 0;

  const historyMonths = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const key = `${y}-${m}`;
      const label = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });

      let monthTotal = 0;
      let monthPaid = 0;
      cards.forEach(c => {
        const stmt = c.monthlyStatements?.find(s => s.monthKey === key);
        if (stmt) monthTotal += stmt.statementAmount;
        else if (key === currentMonthKey) monthTotal += c.currentDue;

        if (c.payments) {
          c.payments.forEach(p => {
            if (p.monthKey === key || (p.paymentDate && p.paymentDate.startsWith(key))) {
              monthPaid += p.amount;
            }
          });
        }
      });

      months.push({ key, label, totalSpend: monthTotal, totalPaid: monthPaid });
    }
    return months;
  }, [cards, currentMonthKey]);

  const maxHistoricalSpend = Math.max(...historyMonths.map(h => h.totalSpend), 10000);

  const processedCards = useMemo(() => {
    let result = [...cards];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(c => 
        c.cardName.toLowerCase().includes(q) || 
        c.bank.toLowerCase().includes(q) || 
        c.last4.includes(q)
      );
    }

    if (filterBank !== 'all') {
      result = result.filter(c => c.bank.toLowerCase() === filterBank.toLowerCase());
    }

    if (filterStatus !== 'all') {
      result = result.filter(c => {
        const info = getCardStatusInfo(c, selectedMonthKey);
        if (filterStatus === 'pending') return info.code === 'PENDING';
        if (filterStatus === 'unpaid') return info.code === 'UNPAID' || info.code === 'PARTIAL';
        if (filterStatus === 'paid') return info.code === 'PAID_FULL' || info.code === 'PAID_MIN';
        if (filterStatus === 'zero') return info.code === 'ZERO_BILL';
        return true;
      });
    }

    result.sort((a, b) => {
      if (sortBy === 'dueDay') return a.dueDay - b.dueDay;
      if (sortBy === 'currentDue') return b.currentDue - a.currentDue;
      if (sortBy === 'bank') return a.bank.localeCompare(b.bank);
      if (sortBy === 'utilization') {
        const utilA = a.creditLimit > 0 ? a.currentDue / a.creditLimit : 0;
        const utilB = b.creditLimit > 0 ? b.currentDue / b.creditLimit : 0;
        return utilB - utilA;
      }
      return 0;
    });

    return result;
  }, [cards, searchQuery, filterBank, filterStatus, sortBy, selectedMonthKey]);

  const pendingSettlementCards = useMemo(() => {
    return processedCards.filter(c => !getCardStatusInfo(c, selectedMonthKey).isCompleted);
  }, [processedCards, selectedMonthKey]);

  const completedSettlementCards = useMemo(() => {
    return processedCards.filter(c => getCardStatusInfo(c, selectedMonthKey).isCompleted);
  }, [processedCards, selectedMonthKey]);

  const getDaysUntilDue = (dueDay: number) => {
    const today = new Date();
    const currentDay = today.getDate();

    let targetMonth = today.getMonth();
    let targetYear = today.getFullYear();

    if (currentDay > dueDay) {
      targetMonth++;
      if (targetMonth > 11) {
        targetMonth = 0;
        targetYear++;
      }
    }

    const dueDateObj = new Date(targetYear, targetMonth, dueDay);
    const diffTime = dueDateObj.getTime() - new Date(today.getFullYear(), today.getMonth(), currentDay).getTime();
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6 w-full pb-12">
      
      {/* 🚀 GLOBAL STANDARD HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800 p-5 rounded-2xl shadow-xs backdrop-blur-md">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold tracking-tight text-zinc-900 dark:text-white flex items-center gap-2">
              <CardIcon className="text-violet-600 dark:text-violet-400" size={22} />
              Credit Card Vault & Payment Manager
            </h2>
            <span className="text-xs bg-violet-500/10 text-violet-600 dark:text-violet-400 font-mono font-bold px-2.5 py-0.5 rounded-full border border-violet-500/20">
              {cards.length} Active Cards
            </span>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
            Track monthly bill statements, record stacked payments, drag-and-drop settlement columns, and secure card numbers in your vault.
          </p>
        </div>

        {/* Action Controls & Navigation */}
        <div className="flex items-center gap-3 flex-wrap w-full md:w-auto justify-between md:justify-end">
          
          {/* Segmented View Tabs */}
          <div className="flex bg-zinc-100 dark:bg-zinc-950 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-1 shadow-inner">
            <button
              onClick={() => setViewMode('settlement')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'settlement'
                  ? 'bg-white dark:bg-zinc-800 text-violet-600 dark:text-violet-400 shadow-2xs font-bold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Columns3 size={14} /> Checklist
            </button>

            <button
              onClick={() => setViewMode('gallery')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'gallery'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid size={14} /> 3D Cards
            </button>

            <button
              onClick={() => setViewMode('compact')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'compact'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Table size={14} /> Table
            </button>

            <button
              onClick={() => setViewMode('dashboard')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'dashboard'
                  ? 'bg-white dark:bg-zinc-800 text-zinc-900 dark:text-white shadow-2xs font-bold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <BarChart3 size={14} /> Analytics
            </button>
          </div>

          <div className="flex items-center gap-2 relative">
            
            {/* Bulk Actions Dropdown Trigger */}
            <div className="relative">
              <button 
                onClick={() => setShowBulkActionsMenu(!showBulkActionsMenu)}
                className="flex items-center gap-1.5 bg-violet-600/10 hover:bg-violet-600/20 text-violet-600 dark:text-violet-400 px-3 py-2 rounded-xl text-xs font-bold border border-violet-500/20 transition-all"
              >
                <Sparkles size={14} /> ✦ Bulk Actions <ChevronDown size={14} />
              </button>

              {showBulkActionsMenu && (
                <div className="absolute right-0 mt-2 w-52 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-xl z-30 py-1.5 animate-in fade-in slide-in-from-top-2 text-xs">
                  <button 
                    onClick={handleOpenBulkModal}
                    className="w-full text-left px-3.5 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center gap-2 font-medium"
                  >
                    <Sparkles size={14} className="text-violet-500" /> ✨ Bulk Statement Entry
                  </button>
                  <button 
                    onClick={handleOpenBulkPayModal}
                    className="w-full text-left px-3.5 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-800 dark:text-zinc-200 flex items-center gap-2 font-medium"
                  >
                    <Wallet size={14} className="text-emerald-500" /> 💳 Bulk Payment Entry
                  </button>
                  <div className="border-t border-zinc-100 dark:border-zinc-800 my-1" />
                  <button 
                    onClick={handleExportCSV}
                    className="w-full text-left px-3.5 py-2 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-400 flex items-center gap-2"
                  >
                    <FileSpreadsheet size={14} /> Export CSV Report
                  </button>
                </div>
              )}
            </div>

            <button 
              onClick={handleOpenCreateModal}
              className="flex items-center gap-1.5 bg-zinc-900 hover:bg-zinc-800 dark:bg-white dark:hover:bg-zinc-100 text-white dark:text-zinc-900 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shadow-sm"
            >
              <Plus size={15} /> Add Card
            </button>
          </div>
        </div>
      </div>

      {/* 🔄 VIEW MODE 1: MONTHLY PAYMENT CHECKLIST WITH DRAG AND DROP */}
      {viewMode === 'settlement' && (
        <div className="space-y-5">
          
          {/* Monthly Progress Bar & Quick Search Header */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 px-3 py-1.5 rounded-xl">
                  <Calendar className="text-violet-600 dark:text-violet-400" size={16} />
                  <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Billing Cycle:</span>
                  <input 
                    type="month" 
                    value={selectedMonthKey} 
                    onChange={(e) => setSelectedMonthKey(e.target.value)}
                    className="bg-transparent text-violet-600 dark:text-violet-400 font-bold font-mono text-xs focus:outline-none"
                  />
                </div>

                {/* 🔍 Quick Search Bar for 20+ Cards */}
                <div className="relative flex-1 min-w-[240px]">
                  <input 
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search 20+ cards by bank, name or last 4..."
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-medium"
                  />
                  <SlidersHorizontal size={13} className="absolute left-2.5 top-2.5 text-zinc-400" />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-2.5 text-xs text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 font-bold">
                      ✕
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono shrink-0">
                <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                  {pendingSettlementCards.length} Needs Action
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  {completedSettlementCards.length} Settled
                </span>
              </div>
            </div>

            {/* Visual Progress Bar */}
            <div className="space-y-1.5 pt-1">
              <div className="flex justify-between text-xs font-semibold text-zinc-600 dark:text-zinc-400">
                <span>{completedSettlementCards.length} of {cards.length} cards settled</span>
                <span className="font-mono text-violet-600 dark:text-violet-400 font-bold">{completionPct}% Completed</span>
              </div>
              <div className="w-full bg-zinc-100 dark:bg-zinc-950 h-2.5 rounded-full overflow-hidden border border-zinc-200/80 dark:border-zinc-800">
                <div 
                  className="bg-gradient-to-r from-violet-600 to-emerald-500 h-full rounded-full transition-all duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* LEFT COLUMN: PAYMENT NOT COMPLETED (DROP ZONE TO RESET TO UNPAID) */}
            <div 
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedSourceColumn === 'settled') setIsDraggingOverNeedsAction(true);
              }}
              onDragLeave={() => setIsDraggingOverNeedsAction(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOverNeedsAction(false);
                const cardId = e.dataTransfer.getData('text/plain');
                if (cardId) handleDropToNeedsAction(cardId);
              }}
              className={`border-2 transition-all rounded-2xl p-4 space-y-3 min-h-[500px] ${
                isDraggingOverNeedsAction 
                  ? 'bg-rose-500/10 border-rose-500 ring-4 ring-rose-500/20 scale-[1.01]' 
                  : 'bg-zinc-50/50 dark:bg-zinc-900/40 border-rose-500/20 dark:border-rose-900/30'
              }`}
            >
              <div className="flex justify-between items-center pb-2 border-b border-rose-500/20 dark:border-rose-900/30">
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <AlertCircle size={16} />
                  <h3 className="font-bold text-xs uppercase tracking-wider">Needs Action ({pendingSettlementCards.length})</h3>
                </div>
                <span className="text-[10px] bg-rose-500/10 text-rose-600 dark:text-rose-400 font-bold px-2 py-0.5 rounded-full border border-rose-500/20">
                  Drag cards here to reset
                </span>
              </div>

              <div className="space-y-2">
                {pendingSettlementCards.length === 0 ? (
                  <div className="border border-dashed border-emerald-500/30 bg-emerald-500/5 rounded-xl p-6 text-center text-emerald-600 dark:text-emerald-400 text-xs font-semibold space-y-1">
                    <p className="text-sm font-bold">🎉 All cards settled for {selectedMonthKey}!</p>
                    <p className="text-zinc-500 text-[11px]">Drag any settled card here to revert it back to pending payment.</p>
                  </div>
                ) : (
                  pendingSettlementCards.map(card => {
                    const cardId = card.id || card.last4;
                    const daysLeft = getDaysUntilDue(card.dueDay);
                    const statusInfo = getCardStatusInfo(card, selectedMonthKey);
                    const stmt = getCardStatementForMonth(card, selectedMonthKey);
                    const paidSoFar = getCardPaymentsForMonth(card, selectedMonthKey);

                    return (
                      <div 
                        key={card.id || card.last4}
                        draggable={true}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', cardId);
                          setDraggedCardId(cardId);
                          setDraggedSourceColumn('needs_action');
                        }}
                        onDragEnd={() => {
                          setDraggedCardId(null);
                          setDraggedSourceColumn(null);
                          setIsDraggingOverSettled(false);
                          setIsDraggingOverNeedsAction(false);
                        }}
                        className={`bg-white dark:bg-zinc-900 border-l-4 border-l-rose-500 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 shadow-2xs transition-all cursor-grab active:cursor-grabbing hover:border-zinc-300 dark:hover:border-zinc-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 group ${
                          draggedCardId === cardId ? 'opacity-40 scale-95 border-dashed border-rose-500' : ''
                        }`}
                      >
                        {/* Comfortable Checklist Mini Card Header */}
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GripVertical size={14} className="text-zinc-300 dark:text-zinc-600 group-hover:text-rose-500 transition-colors shrink-0" />
                          <button 
                            onClick={() => handleOpenSingleStmtModal(card)}
                            className="h-5 w-5 rounded-full border-2 border-rose-400/60 hover:bg-rose-500/10 flex items-center justify-center shrink-0 text-rose-500 transition-colors"
                            title="Enter statement and settle"
                          >
                            <div className="h-2 w-2 rounded-full bg-rose-500" />
                          </button>
                          
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md shrink-0">
                              {card.bank}
                            </span>
                            <span className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-white truncate">
                              {card.cardName}
                            </span>
                            <span className="text-xs font-mono text-zinc-400 shrink-0">•••• {card.last4}</span>
                          </div>
                        </div>

                        {/* Right Section: Comfortable Due Details & Action Buttons */}
                        <div className="flex items-center gap-2.5 shrink-0 justify-between sm:justify-end">
                          <div className="text-right flex items-center gap-2">
                            <span className={`text-[10px] sm:text-xs font-mono font-semibold px-2 py-0.5 rounded-lg border ${
                              daysLeft <= 3 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 font-bold' : 'bg-zinc-100 dark:bg-zinc-800/80 text-zinc-500 dark:text-zinc-400 border-zinc-200 dark:border-zinc-700'
                            }`}>
                              Due: {card.dueDay}th ({daysLeft}d)
                            </span>

                            <span className="text-xs sm:text-sm font-extrabold font-mono text-rose-600 dark:text-rose-400 shrink-0">
                              {stmt ? `₹${stmt.statementAmount.toLocaleString('en-IN')}` : 'No Stmt'}
                            </span>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => handleOpenSingleStmtModal(card)}
                              className="bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold px-2.5 py-1 rounded-lg shadow-2xs transition-all flex items-center gap-1"
                              title="Enter statement & log payment"
                            >
                              <FileText size={12} /> Stmt
                            </button>

                            {stmt && stmt.statementAmount > 0 && (
                              <>
                                <button
                                  onClick={() => handleQuickPayFull(card)}
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-2 py-1 rounded-lg transition-all"
                                  title="Pay full due"
                                >
                                  Full
                                </button>
                                <button
                                  onClick={() => handleQuickPayMin(card)}
                                  className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold px-2 py-1 rounded-lg transition-all"
                                  title="Pay minimum due"
                                >
                                  Min
                                </button>
                              </>
                            )}
                            <button
                              onClick={() => handleQuickNoBill(card)}
                              className="bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-300 text-xs font-bold px-2 py-1 rounded-lg transition-all"
                              title="Set ₹0 bill"
                            >
                              ₹0
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: SETTLED CARDS (DROP ZONE FOR STATEMENT + PAYMENT POPUP) */}
            <div 
              onDragOver={(e) => {
                e.preventDefault();
                if (draggedSourceColumn === 'needs_action') setIsDraggingOverSettled(true);
              }}
              onDragLeave={() => setIsDraggingOverSettled(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOverSettled(false);
                const cardId = e.dataTransfer.getData('text/plain');
                if (cardId) handleDropToSettled(cardId);
              }}
              className={`border-2 transition-all rounded-2xl p-4 space-y-3 min-h-[500px] ${
                isDraggingOverSettled 
                  ? 'bg-emerald-500/10 border-emerald-500 ring-4 ring-emerald-500/20 scale-[1.01]' 
                  : 'bg-zinc-50/50 dark:bg-zinc-900/40 border-emerald-500/20 dark:border-emerald-900/30'
              }`}
            >
              <div className="flex justify-between items-center pb-2 border-b border-emerald-500/20 dark:border-emerald-900/30">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={16} />
                  <h3 className="font-bold text-xs uppercase tracking-wider">Settled Cards ({completedSettlementCards.length})</h3>
                </div>
                <span className="text-[10px] bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold px-2 py-0.5 rounded-full border border-emerald-500/20">
                  Drag cards here to settle
                </span>
              </div>

              <div className="space-y-2">
                {completedSettlementCards.length === 0 ? (
                  <div className="border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl p-6 text-center text-zinc-400 text-xs">
                    No settled cards for {selectedMonthKey} yet.<br/>Drag any card from "Needs Action" here to enter statement & payment details!
                  </div>
                ) : (
                  completedSettlementCards.map(card => {
                    const cardId = card.id || card.last4;
                    const statusInfo = getCardStatusInfo(card, selectedMonthKey);
                    const paidAmt = getCardPaymentsForMonth(card, selectedMonthKey);

                    return (
                      <div 
                        key={card.id || card.last4}
                        draggable={true}
                        onDragStart={(e) => {
                          e.dataTransfer.setData('text/plain', cardId);
                          setDraggedCardId(cardId);
                          setDraggedSourceColumn('settled');
                        }}
                        onDragEnd={() => {
                          setDraggedCardId(null);
                          setDraggedSourceColumn(null);
                          setIsDraggingOverSettled(false);
                          setIsDraggingOverNeedsAction(false);
                        }}
                        className={`bg-white dark:bg-zinc-900 border-l-4 border-l-emerald-500 border border-zinc-200/80 dark:border-zinc-800 rounded-xl px-3.5 py-2.5 shadow-2xs transition-all cursor-grab active:cursor-grabbing hover:border-emerald-500/40 flex items-center justify-between gap-3 group ${
                          draggedCardId === cardId ? 'opacity-40 scale-95 border-dashed border-emerald-500' : ''
                        }`}
                      >
                        {/* Comfortable Settled Mini Card Row */}
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GripVertical size={14} className="text-zinc-300 dark:text-zinc-600 group-hover:text-emerald-500 transition-colors shrink-0" />
                          <div className="h-5 w-5 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                            <Check size={12} strokeWidth={3} />
                          </div>
                          
                          <div className="flex items-center gap-2 truncate">
                            <span className="text-[10px] font-black uppercase tracking-wider text-zinc-700 dark:text-zinc-200 bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md shrink-0">
                              {card.bank}
                            </span>
                            <span className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-white truncate">
                              {card.cardName}
                            </span>
                            <span className="text-xs font-mono text-zinc-400 shrink-0">•••• {card.last4}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <span className="text-xs sm:text-sm font-bold font-mono text-emerald-600 dark:text-emerald-400 block">
                              {statusInfo.code === 'ZERO_BILL' ? '₹0 (No Bill)' : `+₹${paidAmt.toLocaleString('en-IN')}`}
                            </span>
                          </div>

                          <button 
                            onClick={() => handleOpenSingleStmtModal(card)} 
                            className="text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 p-1 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                            title="Edit Statement / Payment"
                          >
                            <Edit3 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* 🃏 VIEW MODE 2: 3D VISUAL CARDS GALLERY */}
      {viewMode === 'gallery' && (
        <div className="space-y-6">
          
          {/* Controls Filter Bar */}
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-zinc-500 font-bold uppercase tracking-wider text-xs flex items-center gap-1.5">
                <SlidersHorizontal size={14} /> Filter:
              </span>

              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="all">All Card Statuses</option>
                <option value="pending">🚨 Statement Pending</option>
                <option value="unpaid">🔴 Unpaid / Partial</option>
                <option value="paid">🟢 Fully / Min Paid</option>
                <option value="zero">⚪ No Bill (₹0)</option>
              </select>

              {allBanks.length > 0 && (
                <select 
                  value={filterBank}
                  onChange={(e) => setFilterBank(e.target.value)}
                  className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-violet-500"
                >
                  <option value="all">All Banks</option>
                  {allBanks.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              )}

              {(filterStatus !== 'all' || filterBank !== 'all') && (
                <button onClick={() => { setFilterStatus('all'); setFilterBank('all'); }} className="text-xs text-rose-500 font-bold hover:underline">
                  Reset Filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 font-bold uppercase tracking-wider text-xs flex items-center gap-1.5">
                <ArrowUpDown size={14} /> Sort By:
              </span>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="dueDay">Due Date (Earliest)</option>
                <option value="currentDue">Due Amount (Highest)</option>
                <option value="utilization">Utilization %</option>
                <option value="bank">Bank Name</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 3xl:grid-cols-4 gap-6 lg:gap-8 w-full">
            {processedCards.map((card, idx) => {
              const utilPct = card.creditLimit > 0 ? ((card.currentDue / card.creditLimit) * 100).toFixed(1) : '0.0';
              const availLimit = Math.max(0, card.creditLimit - card.currentDue);
              const statusInfo = getCardStatusInfo(card, selectedMonthKey);
              const daysLeft = getDaysUntilDue(card.dueDay);
              const themePreset = getThemeForCard(card, idx);

              return (
                <div 
                  key={card.id}
                  className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-3xl p-5 sm:p-6 shadow-md space-y-4 flex flex-col justify-between hover:border-violet-500/40 hover:shadow-2xl transition-all duration-300 group relative overflow-hidden min-w-0"
                >
                  
                  {/* Status & Hover Floating Action Bar */}
                  <div className="flex justify-between items-center gap-2 z-10">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusInfo.badgeBg}`}>
                      {statusInfo.label}
                    </span>

                    {/* Floating Action Icons */}
                    <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800/80 p-1.5 rounded-2xl shadow-xs border border-zinc-200/80 dark:border-zinc-700 opacity-90 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => handleOpenSingleStmtModal(card)}
                        className="p-1.5 text-zinc-500 hover:text-violet-600 dark:hover:text-violet-400 rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition-all"
                        title="Enter Monthly Statement & Payment"
                      >
                        <FileText size={15} />
                      </button>
                      <button 
                        onClick={() => handleOpenVaultModal(card)}
                        className="p-1.5 text-zinc-500 hover:text-violet-600 dark:hover:text-violet-400 rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition-all"
                        title="Card Security Vault"
                      >
                        <Lock size={15} />
                      </button>
                      <button 
                        onClick={() => handleOpenEditModal(card)}
                        className="p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-white rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition-all"
                        title="Edit Card Details"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button 
                        onClick={() => handleDeleteCard(card.id!)}
                        className="p-1.5 text-zinc-500 hover:text-rose-600 rounded-lg hover:bg-white dark:hover:bg-zinc-700 transition-all"
                        title="Delete Card"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  {/* 3D Visual Card Component (Enlarged + Click to Flip) */}
                  <div className="my-2 py-1">
                    <CreditCardVisual
                      cardName={card.cardName}
                      bankName={card.bank}
                      cardNumber={card.last4}
                      cardHolder={card.cardHolder || 'PRIMARY CARDHOLDER'}
                      expiry={card.expiryDate || '12/28'}
                      cvv={card.cvv || '•••'}
                      cardType={card.cardType || 'visa'}
                      gradientPreset={themePreset}
                      customColor={card.customColor}
                      utilizedBalance={card.currentDue}
                      creditLimit={card.creditLimit}
                      dueDay={card.dueDay}
                      statementDay={card.statementDay}
                    />
                  </div>

                  {/* Card Financial Details & Utilization Bar */}
                  <div className="space-y-3 pt-2 border-t border-zinc-100 dark:border-zinc-800/80">
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="bg-zinc-50 dark:bg-zinc-950/60 p-3 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Statement Due</span>
                        <span className="font-extrabold font-mono text-base text-rose-600 dark:text-rose-400 block mt-0.5">
                          ₹{card.currentDue.toLocaleString('en-IN')}
                        </span>
                      </div>

                      <div className="bg-zinc-50 dark:bg-zinc-950/60 p-3 rounded-2xl border border-zinc-200/60 dark:border-zinc-800">
                        <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">Available Limit</span>
                        <span className="font-extrabold font-mono text-base text-emerald-600 dark:text-emerald-400 block mt-0.5">
                          ₹{availLimit.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs text-zinc-500 font-mono">
                        <span className="font-semibold">Credit Limit: ₹{card.creditLimit.toLocaleString('en-IN')} ({utilPct}% Utilized)</span>
                        <span className={`font-bold ${daysLeft <= 3 ? 'text-rose-500 animate-pulse' : 'text-zinc-400'}`}>
                          Due: {card.dueDay}th ({daysLeft}d left)
                        </span>
                      </div>
                      <div className="w-full bg-zinc-100 dark:bg-zinc-950 h-2.5 rounded-full overflow-hidden border border-zinc-200/80 dark:border-zinc-800">
                        <div 
                          className={`h-full rounded-full transition-all duration-500 ${
                            Number(utilPct) > 50 ? 'bg-rose-500' :
                            Number(utilPct) > 30 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, Number(utilPct))}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Clean Bottom Action Buttons */}
                  <div className="grid grid-cols-3 gap-2 text-center pt-2">
                    <button onClick={() => handleQuickPayFull(card)} className="bg-emerald-600/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold py-2 rounded-xl border border-emerald-500/20 hover:bg-emerald-500/20 transition-all">
                      Pay Full
                    </button>
                    <button onClick={() => handleQuickPayMin(card)} className="bg-amber-600/10 text-amber-600 dark:text-amber-400 text-xs font-bold py-2 rounded-xl border border-amber-500/20 hover:bg-amber-500/20 transition-all">
                      Pay Min
                    </button>
                    <button onClick={() => handleQuickNoBill(card)} className="bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-xs font-bold py-2 rounded-xl hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">
                      ₹0 Bill
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 📊 VIEW MODE 3: DASHBOARD ANALYTICS */}
      {viewMode === 'dashboard' && (
        <div className="space-y-6">
          
          {/* Header Banner */}
          <div className="bg-white dark:bg-zinc-900 border border-violet-500/20 dark:border-violet-500/30 rounded-2xl p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="text-violet-600 dark:text-violet-400" size={18} />
                <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">Billing Cycle Month:</span>
                <input 
                  type="month" 
                  value={selectedMonthKey} 
                  onChange={(e) => setSelectedMonthKey(e.target.value)}
                  className="bg-zinc-100 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-700 text-violet-600 dark:text-violet-400 font-bold font-mono text-xs px-3 py-1 rounded-xl focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                  <CheckCircle2 size={14} /> {completedCount} Done / Settled
                </span>
                {unpaidCount > 0 && (
                  <span className="text-rose-600 dark:text-rose-400 font-bold flex items-center gap-1">
                    <AlertCircle size={14} /> {unpaidCount} Unpaid
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-950/60 border border-zinc-200 dark:border-zinc-800 text-xs space-y-1">
                <span className="text-zinc-500 text-xs font-bold uppercase">Total Credit Cards</span>
                <p className="text-2xl font-bold font-mono text-zinc-900 dark:text-white">{cards.length}</p>
                <span className="text-xs text-zinc-400">Registered in tracker</span>
              </div>

              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs space-y-1">
                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold uppercase">Completed / Paid</span>
                <p className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">{completedCount}</p>
                <span className="text-xs text-emerald-600/80 dark:text-emerald-500/80">Full, min, or zero bill</span>
              </div>

              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs space-y-1">
                <span className="text-rose-600 dark:text-rose-400 text-xs font-bold uppercase">Unpaid Statements</span>
                <p className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">{unpaidCount}</p>
                <span className="text-xs text-rose-600/80 dark:text-rose-500/80">Pending payment settlement</span>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1">
                <span className="text-amber-600 dark:text-amber-400 text-xs font-bold uppercase">Pending Entry</span>
                <p className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">{pendingEntryCount}</p>
                <span className="text-xs text-amber-600/80 dark:text-amber-500/80">Needs 1st-of-month log</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-500">
                <span className="text-xs font-bold uppercase tracking-wider">Total Utilized Balance</span>
                <div className="h-8 w-8 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <DollarSign size={16} />
                </div>
              </div>
              <h3 className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400">₹{totalUtilized.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-zinc-500 block">Across {cards.length} cards</span>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-500">
                <span className="text-xs font-bold uppercase tracking-wider">Total Credit Limit</span>
                <div className="h-8 w-8 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <Landmark size={16} />
                </div>
              </div>
              <h3 className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400">₹{totalLimit.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-zinc-500 block">Total combined spending power</span>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-500">
                <span className="text-xs font-bold uppercase tracking-wider">Avg Utilization</span>
                <div className="h-8 w-8 rounded-lg bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center">
                  <RefreshCw size={16} />
                </div>
              </div>
              <h3 className="text-2xl font-bold font-mono text-violet-600 dark:text-violet-400">{avgUtilization}%</h3>
              <div className="w-full bg-zinc-100 dark:bg-zinc-950 h-2 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800">
                <div 
                  className="bg-violet-600 h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Number(avgUtilization))}%` }}
                />
              </div>
            </div>

            <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-xl p-4 shadow-xs space-y-2">
              <div className="flex justify-between items-center text-zinc-500">
                <span className="text-xs font-bold uppercase tracking-wider">Total Minimum Due</span>
                <div className="h-8 w-8 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center">
                  <CardIcon size={16} />
                </div>
              </div>
              <h3 className="text-2xl font-bold font-mono text-amber-600 dark:text-amber-400">₹{totalMinDue.toLocaleString('en-IN')}</h3>
              <span className="text-xs text-zinc-500 block">Required to avoid fee charges</span>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
              <div>
                <h3 className="font-bold text-base text-zinc-900 dark:text-white flex items-center gap-2">
                  <TrendingUp className="text-violet-500" size={18} />
                  Historical Spend & Statement Trend
                </h3>
                <p className="text-xs text-zinc-400">Combined statement total across all cards over the past 6 billing cycles.</p>
              </div>
              <span className="text-xs font-mono font-bold text-violet-600 dark:text-violet-400 bg-violet-500/10 px-3 py-1 rounded-full border border-violet-500/20">
                6 Months History
              </span>
            </div>

            <div className="pt-4 pb-2">
              <div className="h-48 flex items-end justify-between gap-4 px-4 border-b border-zinc-200 dark:border-zinc-800 relative">
                <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-zinc-200 dark:border-zinc-800/60 pointer-events-none" />
                <div className="absolute inset-x-0 top-1/4 border-t border-dashed border-zinc-200 dark:border-zinc-800/30 pointer-events-none" />

                {historyMonths.map((h) => {
                  const barHeightPct = maxHistoricalSpend > 0 ? Math.max(12, Math.round((h.totalSpend / maxHistoricalSpend) * 100)) : 12;
                  const isCurrent = h.key === selectedMonthKey;

                  return (
                    <div key={h.key} className="flex-1 flex flex-col items-center gap-2 z-10 group">
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-mono bg-zinc-900 text-white px-2 py-1 rounded-md shadow-lg font-bold">
                        ₹{h.totalSpend.toLocaleString('en-IN')}
                      </div>

                      <div className="w-full max-w-[48px] bg-zinc-100 dark:bg-zinc-950/80 rounded-t-xl overflow-hidden border border-zinc-200 dark:border-zinc-800 flex items-end h-36">
                        <div 
                          className={`w-full rounded-t-xl transition-all duration-500 ${
                            isCurrent
                              ? 'bg-gradient-to-t from-violet-600 to-indigo-400 shadow-md shadow-violet-500/20'
                              : 'bg-gradient-to-t from-zinc-700 to-zinc-500 hover:from-violet-500 hover:to-indigo-400'
                          }`}
                          style={{ height: `${barHeightPct}%` }}
                        />
                      </div>

                      <span className={`text-xs font-mono font-bold ${isCurrent ? 'text-violet-600 dark:text-violet-400 font-extrabold' : 'text-zinc-400'}`}>
                        {h.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 📋 VIEW MODE 4: COMPACT TABLE VIEW */}
      {viewMode === 'compact' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-zinc-500 font-bold uppercase tracking-wider text-xs flex items-center gap-1.5">
                <SlidersHorizontal size={14} /> Filters
              </span>

              <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none"
              >
                <option value="all">All Statuses</option>
                <option value="pending">🚨 Statement Pending</option>
                <option value="unpaid">🔴 Unpaid / Partial</option>
                <option value="paid">🟢 Fully / Min Paid</option>
                <option value="zero">⚪ No Bill (₹0)</option>
              </select>

              {allBanks.length > 0 && (
                <select 
                  value={filterBank}
                  onChange={(e) => setFilterBank(e.target.value)}
                  className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none"
                >
                  <option value="all">All Banks</option>
                  {allBanks.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="text-zinc-500 font-bold uppercase tracking-wider text-xs flex items-center gap-1.5">
                <ArrowUpDown size={14} /> Sort:
              </span>
              <select 
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl px-3 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200 focus:outline-none"
              >
                <option value="dueDay">Due Date (Earliest)</option>
                <option value="currentDue">Due Amount (Highest)</option>
                <option value="utilization">Utilization %</option>
                <option value="bank">Bank Name</option>
              </select>
            </div>
          </div>

          <div className="bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-800 rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-zinc-100/80 dark:bg-zinc-950 text-zinc-500 uppercase font-bold text-xs tracking-wider border-b border-zinc-200 dark:border-zinc-800">
                  <tr>
                    <th className="p-3.5">Card Name</th>
                    <th className="p-3.5">Bank</th>
                    <th className="p-3.5">Last 4</th>
                    <th className="p-3.5">Due Day</th>
                    <th className="p-3.5">Statement Due</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Quick Actions</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                  {processedCards.map((card, idx) => {
                    const statusInfo = getCardStatusInfo(card, selectedMonthKey);
                    const daysLeft = getDaysUntilDue(card.dueDay);

                    return (
                      <tr key={card.id || idx} className="hover:bg-zinc-50 dark:hover:bg-zinc-850/60 transition-colors">
                        <td className="p-3.5 font-bold text-zinc-900 dark:text-zinc-100">
                          {card.cardName}
                          <span className="text-xs text-zinc-400 block font-normal font-mono">Limit: ₹{card.creditLimit.toLocaleString('en-IN')}</span>
                        </td>

                        <td className="p-3.5 font-semibold text-zinc-600 dark:text-zinc-300">{card.bank}</td>
                        <td className="p-3.5 font-mono text-zinc-400">•••• {card.last4}</td>

                        <td className="p-3.5 font-mono text-zinc-600 dark:text-zinc-300">
                          <span className={`px-2 py-0.5 rounded font-bold ${daysLeft <= 3 ? 'text-rose-500 bg-rose-500/10' : 'text-zinc-400'}`}>
                            {card.dueDay}th ({daysLeft}d left)
                          </span>
                        </td>

                        <td className="p-3.5 font-mono font-bold text-rose-600 dark:text-rose-400 text-sm">
                          ₹{card.currentDue.toLocaleString('en-IN')}
                        </td>

                        <td className="p-3.5">
                          <span className={`px-2.5 py-1 rounded-full text-xs border font-semibold ${statusInfo.badgeBg}`}>
                            {statusInfo.label}
                          </span>
                        </td>

                        <td className="p-3.5">
                          <div className="flex items-center gap-1.5">
                            <button onClick={() => handleQuickPayFull(card)} className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 text-xs font-bold border border-emerald-500/20">
                              Pay Full
                            </button>
                            <button onClick={() => handleQuickPayMin(card)} className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 text-xs font-bold border border-amber-500/20">
                              Pay Min
                            </button>
                            <button onClick={() => handleQuickNoBill(card)} className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-xs font-bold">
                              ₹0
                            </button>
                          </div>
                        </td>

                        <td className="p-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button onClick={() => handleOpenSingleStmtModal(card)} className="p-1.5 text-zinc-400 hover:text-violet-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Statement & Payment">
                              <FileText size={14} />
                            </button>
                            <button onClick={() => handleOpenVaultModal(card)} className="p-1.5 text-zinc-400 hover:text-violet-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Vault">
                              <Lock size={14} />
                            </button>
                            <button onClick={() => handleOpenEditModal(card)} className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Edit">
                              <Edit3 size={14} />
                            </button>
                            <button onClick={() => handleDeleteCard(card.id!)} className="p-1.5 text-zinc-400 hover:text-rose-500 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800" title="Delete">
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 📝 SINGLE CARD STATEMENT + PAYMENT COMBINED MODAL */}
      {showSingleStmtModal && selectedCard && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl p-6 relative overflow-hidden animate-in fade-in duration-200 text-zinc-900 dark:text-zinc-100 space-y-4 max-h-[90vh] overflow-y-auto">
            
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <div>
                <h3 className="text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <FileText size={18} className="text-violet-500" />
                  Log Statement & Payment
                </h3>
                <p className="text-xs text-zinc-400">{selectedCard.bank} {selectedCard.cardName} (•••• {selectedCard.last4}) — {selectedMonthKey}</p>
              </div>
              <button onClick={() => setShowSingleStmtModal(false)} className="text-zinc-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveSingleStatementAndPayment} className="space-y-4">
              
              {/* SECTION 1: STATEMENT DUE */}
              <div className="space-y-3 p-3.5 bg-zinc-50 dark:bg-zinc-950/80 border border-zinc-200 dark:border-zinc-800 rounded-xl">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-500 flex items-center gap-1">
                  1. Monthly Statement Dues
                </span>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Statement Amount (₹) *</label>
                  <input 
                    type="number" 
                    min={0}
                    disabled={singleIsZeroBill}
                    value={singleIsZeroBill ? 0 : (singleStmtAmt === 0 ? '0' : (singleStmtAmt ?? ''))}
                    onChange={(e) => {
                      const val = e.target.value;
                      const numVal = val === '' ? '' : Number(val);
                      setSingleStmtAmt(numVal);
                      setSingleIsZeroBill(false);
                      if (typeof numVal === 'number' && singlePayAmt === '') {
                        setSinglePayAmt(numVal);
                      }
                    }}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono disabled:opacity-40"
                    placeholder="e.g. 12500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Minimum Due (₹)</label>
                  <input 
                    type="number" 
                    min={0}
                    disabled={singleIsZeroBill}
                    value={singleIsZeroBill ? 0 : (singleMinDue === 0 ? '0' : (singleMinDue ?? ''))}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSingleMinDue(val === '' ? '' : Number(val));
                      setSingleIsZeroBill(false);
                    }}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono disabled:opacity-40"
                    placeholder="e.g. 500"
                  />
                </div>

                <div className="flex justify-between items-center pt-1">
                  <span className="text-xs text-zinc-400">No spending this month?</span>
                  <button
                    type="button"
                    onClick={() => {
                      const next = !singleIsZeroBill;
                      setSingleIsZeroBill(next);
                      if (next) {
                        setSingleStmtAmt(0);
                        setSingleMinDue(0);
                        setSinglePayAmt(0);
                      }
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      singleIsZeroBill
                        ? 'bg-zinc-700 text-white'
                        : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-300'
                    }`}
                  >
                    {singleIsZeroBill ? '✓ ₹0 Set' : 'Set ₹0 No Bill'}
                  </button>
                </div>
              </div>

              {/* SECTION 2: OPTIONAL PAYMENT RECORD */}
              <div className="space-y-3 p-3.5 bg-emerald-500/5 border border-emerald-500/20 rounded-xl">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    2. Record Payment Made (Optional)
                  </span>

                  {singleStmtAmt !== '' && Number(singleStmtAmt) > 0 && (
                    <button
                      type="button"
                      onClick={() => setSinglePayAmt(Number(singleStmtAmt))}
                      className="text-xs text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
                    >
                      Copy Full Due (₹{Number(singleStmtAmt).toLocaleString('en-IN')})
                    </button>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Amount Paid Now (₹)</label>
                  <input 
                    type="number" 
                    min={0}
                    disabled={singleIsZeroBill}
                    value={singleIsZeroBill ? 0 : (singlePayAmt === 0 ? '0' : (singlePayAmt ?? ''))}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSinglePayAmt(val === '' ? '' : Number(val));
                    }}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500 font-mono disabled:opacity-40"
                    placeholder="Leave empty if not paying right now"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Payment Note / Reference</label>
                  <input 
                    type="text" 
                    value={singlePayNote} 
                    onChange={(e) => setSinglePayNote(e.target.value)}
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Netbanking full payment"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button 
                  type="button"
                  onClick={() => setShowSingleStmtModal(false)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-xs"
                >
                  Save Statement & Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 🔐 CARD VAULT MODAL */}
      {showVaultModal && selectedCard && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl p-6 relative overflow-hidden animate-in fade-in duration-200 text-zinc-900 dark:text-zinc-100 space-y-4">
            
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800 pb-3">
              <h3 className="font-bold text-base text-zinc-900 dark:text-white flex items-center gap-2">
                <ShieldCheck size={20} className="text-emerald-500" />
                Card Security Vault
              </h3>
              <button onClick={() => setShowVaultModal(false)} className="text-zinc-400 hover:text-white p-1">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3.5 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl space-y-3">
                
                <div className="space-y-1">
                  <div className="flex justify-between items-center text-zinc-400 uppercase text-xs font-bold">
                    <span>16-Digit Card Number</span>
                    <button onClick={() => setUnmaskCardNumber(!unmaskCardNumber)} className="text-violet-500 hover:underline flex items-center gap-1">
                      {unmaskCardNumber ? <EyeOff size={13} /> : <Eye size={13} />}
                      {unmaskCardNumber ? 'Hide' : 'Reveal'}
                    </button>
                  </div>
                  
                  <div className="flex justify-between items-center font-mono text-sm bg-zinc-100 dark:bg-zinc-900 p-2.5 rounded-lg border border-zinc-200 dark:border-zinc-800 font-bold text-zinc-900 dark:text-white">
                    <span>
                      {unmaskCardNumber && selectedCard.fullCardNumber
                        ? selectedCard.fullCardNumber.replace(/(.{4})/g, '$1 ').trim()
                        : `•••• •••• •••• ${selectedCard.last4}`}
                    </span>
                    {selectedCard.fullCardNumber && (
                      <button onClick={() => copyToClipboard(selectedCard.fullCardNumber!, 'Card Number')} className="text-zinc-400 hover:text-violet-500 p-1">
                        <Copy size={14} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <span className="text-xs font-bold uppercase text-zinc-400 block">Expiry Date</span>
                    <div className="font-mono text-xs font-bold p-2 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200">
                      {selectedCard.expiryDate || '12/28'}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between items-center text-zinc-400 uppercase text-xs font-bold">
                      <span>CVV</span>
                      <button onClick={() => setUnmaskCVV(!unmaskCVV)} className="text-violet-500 hover:underline">
                        {unmaskCVV ? 'Hide' : 'Show'}
                      </button>
                    </div>
                    <div className="flex justify-between items-center font-mono text-xs font-bold p-2 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200">
                      <span>{unmaskCVV && selectedCard.cvv ? selectedCard.cvv : '•••'}</span>
                      {selectedCard.cvv && (
                        <button onClick={() => copyToClipboard(selectedCard.cvv!, 'CVV')} className="text-zinc-400 hover:text-violet-500">
                          <Copy size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-bold uppercase text-zinc-400 block">Cardholder Name</span>
                  <div className="font-mono text-xs font-bold p-2 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 uppercase">
                    {selectedCard.cardHolder || 'PRIMARY CARDHOLDER'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 📝 BULK MONTHLY STATEMENT ENTRY MODAL */}
      {showBulkModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-4xl w-full shadow-2xl p-6 my-8 text-zinc-900 dark:text-zinc-100 space-y-4">
            
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Sparkles size={20} className="text-violet-500" />
                  Bulk Statement Entry — {selectedMonthKey}
                </h3>
                <p className="text-xs text-zinc-400">Enter this month's statement amount for all 20+ cards in one sheet. Mark ₹0 for cards with no bill.</p>
              </div>

              <button onClick={() => setShowBulkModal(false)} className="text-zinc-400 hover:text-white p-1 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBulkStatements} className="space-y-4">
              <div className="max-h-[480px] overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-zinc-100 dark:bg-zinc-950 text-zinc-400 uppercase font-bold text-xs tracking-wider sticky top-0 border-b border-zinc-200 dark:border-zinc-800">
                    <tr>
                      <th className="p-3.5">Card Name</th>
                      <th className="p-3.5">Bank</th>
                      <th className="p-3.5">Last 4</th>
                      <th className="p-3.5">Statement Due (₹)</th>
                      <th className="p-3.5">Min Due (₹)</th>
                      <th className="p-3.5 text-center">No Bill (₹0)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                    {cards.map((c, idx) => {
                      const key = getCardKey(c, idx);
                      const entry = bulkEntries[key] || { statementAmount: c.currentDue, minimumDue: c.minimumDue, isZeroBill: false };

                      return (
                        <tr key={key} className={`hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors ${entry.isZeroBill ? 'opacity-60 bg-zinc-500/5' : ''}`}>
                          <td className="p-3.5 font-semibold text-zinc-900 dark:text-zinc-100">{c.cardName}</td>
                          <td className="p-3.5 text-zinc-500">{c.bank}</td>
                          <td className="p-3.5 font-mono text-zinc-400">•••• {c.last4}</td>
                          
                          <td className="p-3.5">
                            <input 
                              type="number" 
                              min={0}
                              disabled={entry.isZeroBill}
                              value={entry.isZeroBill ? 0 : (entry.statementAmount === 0 ? '0' : (entry.statementAmount ?? ''))}
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                const numVal = rawVal === '' ? '' : Number(rawVal);
                                setBulkEntries(prev => ({
                                  ...prev,
                                  [key]: { 
                                    statementAmount: numVal, 
                                    minimumDue: prev[key]?.minimumDue ?? c.minimumDue ?? 0, 
                                    isZeroBill: false 
                                  }
                                }));
                              }}
                              className="w-28 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:border-violet-500 disabled:opacity-40 text-zinc-900 dark:text-white"
                              placeholder="0"
                            />
                          </td>

                          <td className="p-3.5">
                            <input 
                              type="number" 
                              min={0}
                              disabled={entry.isZeroBill}
                              value={entry.isZeroBill ? 0 : (entry.minimumDue === 0 ? '0' : (entry.minimumDue ?? ''))}
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                const numVal = rawVal === '' ? '' : Number(rawVal);
                                setBulkEntries(prev => ({
                                  ...prev,
                                  [key]: { 
                                    statementAmount: prev[key]?.statementAmount ?? c.currentDue ?? 0, 
                                    minimumDue: numVal, 
                                    isZeroBill: false 
                                  }
                                }));
                              }}
                              className="w-28 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:border-violet-500 disabled:opacity-40 text-zinc-900 dark:text-white"
                              placeholder="0"
                            />
                          </td>

                          <td className="p-3.5 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                setBulkEntries(prev => ({
                                  ...prev,
                                  [key]: { statementAmount: 0, minimumDue: 0, isZeroBill: !prev[key]?.isZeroBill }
                                }));
                              }}
                              className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                entry.isZeroBill 
                                  ? 'bg-zinc-600 text-white' 
                                  : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-300'
                              }`}
                            >
                              {entry.isZeroBill ? '✓ ₹0 Set' : 'Set ₹0'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const allZero: Record<string, any> = {};
                    cards.forEach((c, idx) => {
                      const key = getCardKey(c, idx);
                      allZero[key] = { statementAmount: 0, minimumDue: 0, isZeroBill: true };
                    });
                    setBulkEntries(allZero);
                  }}
                  className="text-xs text-zinc-400 hover:text-zinc-100 underline font-semibold"
                >
                  Mark All Cards as ₹0 (No Bill)
                </button>

                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setShowBulkModal(false)}
                    className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-white rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="bg-violet-600 hover:bg-violet-700 text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-md"
                  >
                    Save All Statements
                  </button>
                </div>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* 💳 BULK PAYMENT ENTRY MODAL */}
      {showBulkPayModal && (
        <div className="fixed inset-0 bg-black/65 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-4xl w-full shadow-2xl p-6 my-8 text-zinc-900 dark:text-zinc-100 space-y-4">
            
            <div className="flex justify-between items-center border-b border-zinc-100 dark:border-zinc-800/80 pb-3">
              <div>
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white flex items-center gap-2">
                  <Wallet size={20} className="text-emerald-500" />
                  Bulk Payment Entry — {selectedMonthKey}
                </h3>
                <p className="text-xs text-zinc-400">Enter actual payment amounts for all cards. Use quick buttons to fill full statement due or min due.</p>
              </div>

              <button onClick={() => setShowBulkPayModal(false)} className="text-zinc-400 hover:text-white p-1 rounded-lg">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveBulkPayments} className="space-y-4">
              <div className="max-h-[480px] overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
                <table className="w-full text-left border-collapse text-xs">
                  <thead className="bg-zinc-100 dark:bg-zinc-950 text-zinc-400 uppercase font-bold text-xs tracking-wider sticky top-0 border-b border-zinc-200 dark:border-zinc-800">
                    <tr>
                      <th className="p-3.5">Card Name</th>
                      <th className="p-3.5">Bank</th>
                      <th className="p-3.5">Statement Due</th>
                      <th className="p-3.5">Amount Paid (₹)</th>
                      <th className="p-3.5">Quick Fill</th>
                      <th className="p-3.5">Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/60">
                    {cards.map((c, idx) => {
                      const key = getCardKey(c, idx);
                      const info = getCardStatusInfo(c, selectedMonthKey);
                      const stmt = getCardStatementForMonth(c, selectedMonthKey);
                      const entry = bulkPayEntries[key] || { paymentAmount: '', note: '' };

                      return (
                        <tr key={key} className="hover:bg-zinc-50 dark:hover:bg-zinc-850 transition-colors">
                          <td className="p-3.5 font-semibold text-zinc-900 dark:text-zinc-100">{c.cardName}</td>
                          <td className="p-3.5 text-zinc-500">{c.bank}</td>
                          <td className="p-3.5 font-mono">
                            <span className="font-bold text-rose-500">
                              {stmt ? `₹${stmt.statementAmount.toLocaleString('en-IN')}` : 'Not Set'}
                            </span>
                            {info.remaining > 0 && <span className="text-xs text-zinc-400 block">Rem: ₹{info.remaining.toLocaleString('en-IN')}</span>}
                          </td>
                          
                          <td className="p-3.5">
                            <input 
                              type="number" 
                              min={0}
                              value={entry.paymentAmount === 0 ? '0' : (entry.paymentAmount ?? '')}
                              onChange={(e) => {
                                const rawVal = e.target.value;
                                const numVal = rawVal === '' ? '' : Number(rawVal);
                                setBulkPayEntries(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], paymentAmount: numVal }
                                }));
                              }}
                              className="w-28 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono focus:outline-none focus:border-emerald-500 text-zinc-900 dark:text-white"
                              placeholder="0"
                            />
                          </td>

                          <td className="p-3.5">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setBulkPayEntries(prev => ({
                                    ...prev,
                                    [key]: { ...prev[key], paymentAmount: info.remaining > 0 ? info.remaining : (stmt ? stmt.statementAmount : c.currentDue) }
                                  }));
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 text-xs font-bold border border-emerald-500/20"
                              >
                                Full
                              </button>
                              {stmt && stmt.minimumDue > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBulkPayEntries(prev => ({
                                      ...prev,
                                      [key]: { ...prev[key], paymentAmount: stmt.minimumDue }
                                    }));
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-amber-500/10 text-amber-500 hover:bg-amber-500/20 text-xs font-bold border border-amber-500/20"
                                >
                                  Min
                                </button>
                              )}
                            </div>
                          </td>

                          <td className="p-3.5">
                            <input 
                              type="text" 
                              value={entry.note || ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                setBulkPayEntries(prev => ({
                                  ...prev,
                                  [key]: { ...prev[key], note: val }
                                }));
                              }}
                              className="w-36 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs"
                              placeholder="Optional note"
                            />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-between items-center pt-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const allFull: Record<string, any> = {};
                      cards.forEach((c, idx) => {
                        const key = getCardKey(c, idx);
                        const info = getCardStatusInfo(c, selectedMonthKey);
                        const stmt = getCardStatementForMonth(c, selectedMonthKey);
                        allFull[key] = {
                          paymentAmount: info.remaining > 0 ? info.remaining : (stmt ? stmt.statementAmount : c.currentDue),
                          note: 'Full settlement'
                        };
                      });
                      setBulkPayEntries(allFull);
                    }}
                    className="text-xs text-emerald-500 hover:underline font-bold"
                  >
                    Fill Full Due For All Cards
                  </button>
                </div>

                <div className="flex gap-2">
                  <button 
                    type="button" 
                    onClick={() => setShowBulkPayModal(false)}
                    className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-500 hover:text-white rounded-xl text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-semibold shadow-md"
                  >
                    Save All Payments
                  </button>
                </div>
              </div>
            </form>

          </div>
        </div>
      )}

      {/* 🎨 ADD / EDIT CARD MODAL */}
      {showCardModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl p-6 relative overflow-hidden animate-in fade-in duration-200 text-zinc-900 dark:text-zinc-100 space-y-4 max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">
              {selectedCard ? 'Edit Credit Card' : 'Add Credit Card'}
            </h3>

            <form onSubmit={handleSaveCard} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Bank Name *</label>
                  <input 
                    type="text" 
                    value={bank} 
                    onChange={(e) => setBank(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                    placeholder="e.g. HDFC, Axis, ICICI"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Card Name *</label>
                  <input 
                    type="text" 
                    value={cardName} 
                    onChange={(e) => setCardName(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                    placeholder="e.g. Regalia Gold"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Last 4 Digits *</label>
                  <input 
                    type="text" 
                    maxLength={4}
                    pattern="[0-9]{4}"
                    value={last4} 
                    onChange={(e) => setLast4(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono"
                    placeholder="4582"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Card Holder Name</label>
                  <input 
                    type="text" 
                    value={cardHolder} 
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 uppercase"
                    placeholder="SIVA PRASAD"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                  <Palette size={13} className="text-violet-500" /> Choose Unique Card Theme / Custom Color
                </label>
                
                <div className="grid grid-cols-6 gap-1.5">
                  {PRESET_THEMES.map(theme => (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() => { setGradientPreset(theme.id); setCustomColor(''); }}
                      className={`h-7 rounded-lg transition-all flex items-center justify-center border-2 ${
                        gradientPreset === theme.id && !customColor ? 'border-violet-500 scale-105 shadow-md' : 'border-transparent opacity-80 hover:opacity-100'
                      }`}
                      style={{ background: theme.color }}
                      title={theme.name}
                    >
                      {gradientPreset === theme.id && !customColor && <Check size={13} className="text-white drop-shadow-xs" />}
                    </button>
                  ))}
                </div>

                <div className="flex gap-2 pt-1">
                  <input 
                    type="text" 
                    value={customColor} 
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="flex-1 bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono placeholder-zinc-400"
                    placeholder="Custom CSS e.g. #1e1b4b or linear-gradient(...)"
                  />
                  {customColor && (
                    <button type="button" onClick={() => setCustomColor('')} className="text-xs text-rose-500 font-bold px-2">Reset</button>
                  )}
                </div>
              </div>

              <div className="p-3.5 bg-violet-500/5 border border-violet-500/20 rounded-xl space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-400 flex items-center gap-1">
                  <Lock size={13} /> Vault Card Registration (Optional)
                </span>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-400">Full 16-Digit Card #</label>
                    <input 
                      type="text" 
                      maxLength={19}
                      value={fullCardNumber} 
                      onChange={(e) => setFullCardNumber(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono"
                      placeholder="4582 1234 5678 9012"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-zinc-400">CVV</label>
                    <input 
                      type="password" 
                      maxLength={4}
                      value={cvv} 
                      onChange={(e) => setCvv(e.target.value)}
                      className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-xs font-mono"
                      placeholder="123"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Card Network</label>
                  <select 
                    value={cardType}
                    onChange={(e) => setCardType(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  >
                    <option value="visa">VISA</option>
                    <option value="mastercard">Mastercard</option>
                    <option value="amex">American Express</option>
                    <option value="rupay">RuPay</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Credit Limit (₹)</label>
                  <input 
                    type="number" 
                    value={creditLimit} 
                    onChange={(e) => setCreditLimit(Number(e.target.value))}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Statement Day (1-31)</label>
                  <input 
                    type="number" 
                    min={1} max={31}
                    value={statementDay} 
                    onChange={(e) => setStatementDay(Number(e.target.value))}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Due Day (1-31)</label>
                  <input 
                    type="number" 
                    min={1} max={31}
                    value={dueDay} 
                    onChange={(e) => setDueDay(Number(e.target.value))}
                    className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <button 
                  type="button"
                  onClick={() => setShowCardModal(false)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs"
                >
                  Save Credit Card
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Log Single Payment Modal */}
      {showPayModal && selectedCard && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl max-w-md w-full shadow-2xl p-6 relative overflow-hidden animate-in fade-in duration-200 text-zinc-900 dark:text-zinc-100 space-y-4">
            <h3 className="text-base font-bold text-zinc-900 dark:text-white">Record Statement Payment</h3>
            <p className="text-xs text-zinc-500">Logging payment for {selectedCard.bank} {selectedCard.cardName} (•••• {selectedCard.last4})</p>

            <form onSubmit={handleLogPayment} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Amount Paid (₹) *</label>
                <input 
                  type="number" 
                  min={0}
                  value={paymentAmount} 
                  onChange={(e) => setPaymentAmount(e.target.value === '' ? '' : Number(e.target.value))}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500 font-mono"
                  placeholder="0 (Allows ₹0 payments)"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Payment Date *</label>
                <input 
                  type="date" 
                  value={paymentDate} 
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-zinc-500 mb-1">Reference Note</label>
                <input 
                  type="text" 
                  value={paymentNote} 
                  onChange={(e) => setPaymentNote(e.target.value)}
                  className="w-full bg-zinc-50 dark:bg-zinc-950 border border-zinc-300 dark:border-zinc-800 rounded-xl px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-violet-500"
                  placeholder="e.g. Netbanking settlement, Zero bill entry"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                <button 
                  type="button"
                  onClick={() => setShowPayModal(false)}
                  className="px-4 py-2 border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-xs"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
