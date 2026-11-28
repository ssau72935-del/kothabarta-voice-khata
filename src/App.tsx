import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Trash2,
  Plus,
  Check,
  X,
  Sparkles,
  TrendingUp,
  Wallet,
  ChevronDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { supabase, type Transaction, type LedgerItem, type TransactionType } from '@/lib/supabase';
import { parseTransaction, buildConfirmationText, type ParsedTransaction } from '@/lib/parser';
import { useVoice } from '@/hooks/useVoice';
import { useSpeechSynthesis } from '@/hooks/useSpeechSynthesis';

const LANGUAGES = [
  { code: 'en-IN', label: 'English', flag: 'EN' },
  { code: 'hi-IN', label: 'हिन्दी', flag: 'HI' },
  { code: 'bn-IN', label: 'বাংলা', flag: 'BN' },
];

const SAMPLE_LINES = [
  'Add 500 rupees for rice and 100 rupees for oil to Rahim Chacha credit',
  'Cash sale 250 rupees for sugar to Salim Seth',
  'Add 300 rupees for tea and 150 rupees for biscuits to Geeta Didi udhar',
];

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

function formatDay(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export default function App() {
  const [lang, setLang] = useState('en-IN');
  const [langOpen, setLangOpen] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedTransaction | null>(null);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const speak = useSpeechSynthesis();

  const handleFinal = useCallback((text: string) => {
    const result = parseTransaction(text);
    if (result) {
      setParsed(result);
      setShowConfirm(true);
    }
  }, []);

  const voice = useVoice({ lang, onFinal: handleFinal });

  // Load transactions
  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);
      if (!active) return;
      if (error) {
        setDbError(error.message);
      } else {
        setTransactions((data as Transaction[]) ?? []);
        setDbError(null);
      }
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, []);

  const { totalCredit, todaySales } = useMemo(() => {
    const today = new Date().toDateString();
    let credit = 0;
    let sales = 0;
    for (const t of transactions) {
      if (t.type === 'credit') credit += t.total_amount;
      if (new Date(t.created_at).toDateString() === today) sales += t.total_amount;
    }
    return { totalCredit: credit, todaySales: sales };
  }, [transactions]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const confirmEntry = useCallback(async () => {
    if (!parsed) return;
    setSaving(true);
    const row = {
      customer_name: parsed.customerName,
      type: parsed.type,
      total_amount: parsed.totalAmount,
      items: parsed.items as LedgerItem[],
      raw_text: voice.transcript || null,
      language: lang,
    };
    const { data, error } = await supabase
      .from('transactions')
      .insert(row)
      .select('*')
      .single();
    setSaving(false);
    if (error || !data) {
      showToast('Could not save entry. Please try again.');
      return;
    }
    setTransactions((prev) => [data as Transaction, ...prev]);
    setShowConfirm(false);
    setParsed(null);
    voice.reset();
    speak.speak(buildConfirmationText(parsed, lang), lang);
    showToast('Entry added to your ledger');
  }, [parsed, voice, lang, speak, showToast]);

  const cancelEntry = useCallback(() => {
    setShowConfirm(false);
    setParsed(null);
    voice.reset();
  }, [voice]);

  const deleteEntry = useCallback(
    async (id: string) => {
      const prev = transactions;
      setTransactions((cur) => cur.filter((t) => t.id !== id));
      const { error } = await supabase.from('transactions').delete().eq('id', id);
      if (error) {
        setTransactions(prev);
        showToast('Could not delete. Restored.');
      } else {
        showToast('Entry removed');
      }
    },
    [transactions, showToast]
  );

  const trySample = useCallback(() => {
    const line = SAMPLE_LINES[Math.floor(Math.random() * SAMPLE_LINES.length)];
    voice.setTranscript(line);
    const result = parseTransaction(line);
    if (result) {
      setParsed(result);
      setShowConfirm(true);
    }
  }, [voice]);

  const currentLang = LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];

  return (
    <div className="min-h-screen bg-ink-950 text-white font-sans">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute -top-40 -left-20 w-80 h-80 rounded-full bg-brand-600/20 blur-3xl" />
        <div className="absolute top-1/3 -right-24 w-96 h-96 rounded-full bg-ocean-700/20 blur-3xl" />
        <div className="absolute bottom-0 left-1/3 w-72 h-72 rounded-full bg-accent-500/10 blur-3xl" />
      </div>

      <div className="relative max-w-md mx-auto min-h-screen flex flex-col px-5 pb-6">
        {/* Header */}
        <header className="pt-6 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 flex items-center justify-center shadow-lg shadow-brand-900/40">
              <Wallet className="w-5 h-5 text-white" strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight leading-none">Kothabarta</h1>
              <p className="text-[11px] text-brand-300/80 leading-none mt-1">Voice Khata Ledger</p>
            </div>
          </div>

          {/* Language selector */}
          <div className="relative">
            <button
              onClick={() => setLangOpen((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-sm font-semibold transition-colors"
            >
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-brand-500/30 text-brand-200">
                {currentLang.flag}
              </span>
              <span className="hidden xs:inline">{currentLang.label}</span>
              <ChevronDown className={`w-4 h-4 transition-transform ${langOpen ? 'rotate-180' : ''}`} />
            </button>
            {langOpen && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setLangOpen(false)} />
                <div className="absolute right-0 mt-2 z-20 w-40 rounded-xl bg-ink-900 border border-white/10 shadow-2xl overflow-hidden animate-slide-up">
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      onClick={() => {
                        setLang(l.code);
                        setLangOpen(false);
                      }}
                      className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm hover:bg-white/10 transition-colors ${
                        l.code === lang ? 'bg-brand-600/20 text-brand-200' : 'text-white/80'
                      }`}
                    >
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/10 w-7 text-center">
                        {l.flag}
                      </span>
                      <span className="font-medium">{l.label}</span>
                      {l.code === lang && <Check className="w-4 h-4 ml-auto" />}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </header>

        {/* Summary cards */}
        <section className="grid grid-cols-2 gap-3 mb-5">
          <SummaryCard
            label="Total Credit Given"
            value={`₹${totalCredit.toLocaleString('en-IN')}`}
            icon={<TrendingUp className="w-4 h-4" />}
            accent="brand"
          />
          <SummaryCard
            label="Today's Sales"
            value={`₹${todaySales.toLocaleString('en-IN')}`}
            icon={<Wallet className="w-4 h-4" />}
            accent="ocean"
          />
        </section>

        {/* Live transcript / voice area */}
        <section className="flex-1 flex flex-col min-h-0">
          {/* Transcript display */}
          <div className="rounded-2xl bg-white/5 border border-white/10 p-4 mb-4 min-h-[88px] flex flex-col justify-center">
            {voice.interim || voice.transcript ? (
              <p className="text-base leading-relaxed">
                {voice.transcript && <span className="text-white">{voice.transcript} </span>}
                {voice.interim && <span className="text-brand-300/70 italic">{voice.interim}</span>}
              </p>
            ) : voice.listening ? (
              <p className="text-sm text-white/40 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Listening… speak now
              </p>
            ) : (
              <p className="text-sm text-white/40">
                Tap the mic below and say something like{' '}
                <span className="text-brand-300/70">"Add 500 rupees for rice to Rahim Chacha credit"</span>
              </p>
            )}
          </div>

          {/* Recent transactions */}
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-bold text-white/90 uppercase tracking-wider">Recent Transactions</h2>
            {transactions.length > 0 && (
              <span className="text-xs text-white/40">{transactions.length} entries</span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto scrollbar-thin -mr-2 pr-2 space-y-2.5">
            {loading ? (
              <div className="flex items-center justify-center py-10 text-white/40 text-sm">
                <Loader2 className="w-5 h-5 animate-spin mr-2" /> Loading ledger…
              </div>
            ) : dbError ? (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 p-4 flex items-start gap-2.5">
                <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-300">Connection issue</p>
                  <p className="text-xs text-red-300/70 mt-0.5">{dbError}</p>
                </div>
              </div>
            ) : transactions.length === 0 ? (
              <EmptyState />
            ) : (
              transactions.map((t, i) => (
                <TransactionRow
                  key={t.id}
                  tx={t}
                  index={i}
                  onDelete={() => deleteEntry(t.id)}
                />
              ))
            )}
          </div>
        </section>

        {/* Bottom mic + sample */}
        <section className="pt-4">
          <div className="flex items-center justify-center gap-3 mb-3">
            <button
              onClick={trySample}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/8 hover:bg-white/12 border border-white/10 text-xs font-semibold text-white/80 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-accent-400" />
              Try Sample Voice
            </button>
            {speak.speaking && (
              <span className="flex items-center gap-1.5 text-xs text-brand-300 animate-fade-in">
                <Volume2 className="w-3.5 h-3.5" /> Speaking…
              </span>
            )}
          </div>

          {!voice.supported && (
            <p className="text-center text-xs text-accent-400/80 mb-2">
              Voice input isn't supported in this browser — use the Sample Voice button to test.
            </p>
          )}

          <div className="flex justify-center">
            <button
              onClick={voice.listening ? voice.stop : voice.start}
              disabled={!voice.supported}
              className={`relative w-20 h-20 rounded-full flex items-center justify-center transition-all duration-300 ${
                voice.listening
                  ? 'bg-red-500 text-white scale-105 shadow-2xl shadow-red-500/40'
                  : 'bg-gradient-to-br from-brand-400 to-brand-700 text-white shadow-xl shadow-brand-900/50 hover:scale-105'
              } ${!voice.supported ? 'opacity-40 cursor-not-allowed' : ''} ${
                voice.listening ? 'animate-pulse-ring' : ''
              }`}
              style={voice.listening ? { color: 'rgb(248 113 113)' } : undefined}
            >
              {voice.listening ? (
                <MicOff className="w-8 h-8 text-white relative z-10" strokeWidth={2.2} />
              ) : (
                <Mic className="w-8 h-8 text-white relative z-10" strokeWidth={2.2} />
              )}
            </button>
          </div>
          <p className="text-center text-xs text-white/40 mt-2.5">
            {voice.listening ? 'Tap to stop' : 'Tap to Speak'}
          </p>
        </section>
      </div>

      {/* Confirmation sheet */}
      {showConfirm && parsed && (
        <ConfirmSheet
          parsed={parsed}
          saving={saving}
          onConfirm={confirmEntry}
          onCancel={cancelEntry}
        />
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-28 left-1/2 -translate-x-1/2 z-50 animate-slide-up">
          <div className="px-4 py-2.5 rounded-full bg-brand-600 text-white text-sm font-semibold shadow-2xl shadow-brand-900/50 flex items-center gap-2">
            <Check className="w-4 h-4" /> {toast}
          </div>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  icon,
  accent,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  accent: 'brand' | 'ocean';
}) {
  const styles =
    accent === 'brand'
      ? 'from-brand-600/25 to-brand-800/10 border-brand-500/20'
      : 'from-ocean-600/25 to-ocean-800/10 border-ocean-500/20';
  const iconBg = accent === 'brand' ? 'bg-brand-500/25 text-brand-200' : 'bg-ocean-500/25 text-ocean-200';
  return (
    <div className={`rounded-2xl bg-gradient-to-br ${styles} border p-3.5 backdrop-blur-sm`}>
      <div className="flex items-center gap-2 mb-1.5">
        <span className={`w-6 h-6 rounded-lg flex items-center justify-center ${iconBg}`}>{icon}</span>
        <span className="text-[11px] font-semibold text-white/60 uppercase tracking-wide leading-tight">
          {label}
        </span>
      </div>
      <p className="text-xl font-extrabold tracking-tight">{value}</p>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="w-14 h-14 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
        <Mic className="w-6 h-6 text-white/30" />
      </div>
      <p className="text-sm font-semibold text-white/60">No entries yet</p>
      <p className="text-xs text-white/40 mt-1 max-w-[200px]">
        Tap the mic and speak to record your first sale or credit.
      </p>
    </div>
  );
}

function TransactionRow({
  tx,
  index,
  onDelete,
}: {
  tx: Transaction;
  index: number;
  onDelete: () => void;
}) {
  const [confirmDel, setConfirmDel] = useState(false);
  const isCredit = tx.type === 'credit';
  return (
    <div
      className="animate-slide-up rounded-xl bg-white/5 border border-white/8 hover:border-white/15 p-3 transition-colors"
      style={{ animationDelay: `${Math.min(index * 40, 300)}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`text-[10px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wide ${
                isCredit ? 'bg-accent-500/20 text-accent-400' : 'bg-brand-500/20 text-brand-300'
              }`}
            >
              {isCredit ? 'Credit' : 'Cash'}
            </span>
            <h3 className="text-sm font-bold truncate">{tx.customer_name}</h3>
          </div>
          <div className="flex flex-wrap gap-1.5 mb-1.5">
            {(tx.items as LedgerItem[]).map((it, i) => (
              <span
                key={i}
                className="text-[11px] px-2 py-0.5 rounded-md bg-white/8 text-white/70"
              >
                {it.name} · ₹{it.amount}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-white/35">
            {formatDay(tx.created_at)} · {formatTime(tx.created_at)}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
          <span className={`text-lg font-extrabold ${isCredit ? 'text-accent-400' : 'text-brand-300'}`}>
            ₹{tx.total_amount.toLocaleString('en-IN')}
          </span>
          {confirmDel ? (
            <div className="flex items-center gap-1">
              <button
                onClick={onDelete}
                className="w-6 h-6 rounded-md bg-red-500/80 hover:bg-red-500 flex items-center justify-center transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setConfirmDel(false)}
                className="w-6 h-6 rounded-md bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDel(true)}
              className="w-6 h-6 rounded-md text-white/30 hover:text-white/70 hover:bg-white/8 flex items-center justify-center transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function ConfirmSheet({
  parsed,
  saving,
  onConfirm,
  onCancel,
}: {
  parsed: ParsedTransaction;
  saving: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const isCredit = parsed.type === 'credit';
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center animate-fade-in">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative w-full max-w-md rounded-t-3xl bg-ink-900 border-t border-white/10 p-5 pb-7 animate-slide-up">
        <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-4" />

        <div className="flex items-center gap-2 mb-1">
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wide ${
              isCredit ? 'bg-accent-500/20 text-accent-400' : 'bg-brand-500/20 text-brand-300'
            }`}
          >
            {isCredit ? 'Credit / Udhar' : 'Cash Sale'}
          </span>
          <h2 className="text-lg font-extrabold truncate">{parsed.customerName}</h2>
        </div>
        <p className="text-xs text-white/40 mb-4">Please confirm this entry</p>

        {/* Items */}
        <div className="space-y-2 mb-4">
          {parsed.items.map((it, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-xl bg-white/5 border border-white/8 px-3.5 py-2.5"
            >
              <span className="text-sm font-medium text-white/90">{it.name}</span>
              <span className="text-sm font-bold text-white">₹{it.amount}</span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="flex items-center justify-between rounded-xl bg-gradient-to-r from-brand-600/20 to-ocean-700/20 border border-brand-500/20 px-4 py-3 mb-5">
          <span className="text-sm font-bold text-white/80">Total</span>
          <span className="text-2xl font-extrabold text-brand-300">
            ₹{parsed.totalAmount.toLocaleString('en-IN')}
          </span>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            disabled={saving}
            className="flex-1 py-3.5 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 font-semibold text-white/80 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={saving}
            className="flex-1 py-3.5 rounded-xl bg-gradient-to-br from-brand-400 to-brand-700 hover:from-brand-300 hover:to-brand-600 font-bold text-white shadow-lg shadow-brand-900/40 transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {saving ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" /> Saving…
              </>
            ) : (
              <>
                <Plus className="w-5 h-5" strokeWidth={2.5} /> Add to Ledger
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
