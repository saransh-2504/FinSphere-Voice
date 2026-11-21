'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Send, CheckCircle2, X, Edit3, AlertTriangle, Mic, MicOff,
  KeyboardIcon, Users, RotateCcw, Zap,
} from 'lucide-react';
import { VoiceOrb } from '@/features/voice/voice-orb';
import { useVoiceAssistant } from '@/features/voice/use-voice-assistant';
import { CorrectionPanel } from '@/features/voice/correction-panel';
import { PermissionModal } from '@/components/ui/permission-modal';
import { Button } from '@/components/ui/button';
import { formatMinorAmount, formatDate } from '@/lib/utils';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

const EXAMPLE_PHRASES = [
  'Ramesh ko 500 rupaye udhaar diye',
  'Kal Amit ne 2000 rupaye diye',
  '3000 rupees cash received from Rahul',
  'Aaj 800 ka maal becha',
];

const TXN_LABELS: Record<string, { label: string; color: string }> = {
  CREDIT_GIVEN:       { label: 'Credit given',   color: 'text-primary' },
  REPAYMENT_RECEIVED: { label: 'Repayment',       color: 'text-emerald' },
  EXPENSE:            { label: 'Expense',         color: 'text-danger'  },
  INCOME:             { label: 'Income',          color: 'text-emerald' },
  SALE:               { label: 'Sale',            color: 'text-emerald' },
};

interface RecentTxn {
  id: string;
  type: string;
  amountMinor: string;
  currency: string;
  transactionDate: string;
  customer?: { name: string } | null;
  note?: string | null;
}

export default function VoicePage() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);

  const {
    status, micLevel, micPermission, micModal,
    transcript, result, savedTxn, error,
    start, stop, onModalAllow, onModalDeny, onModalClose,
    submitManualText, confirmWithCustomer,
    dismissError, resetVoice,
  } = useVoiceAssistant();

  const [manualText, setManualText]     = useState('');
  const [showManual, setShowManual]     = useState(false);
  const [recentTxns, setRecentTxns]     = useState<RecentTxn[]>([]);
  const [editingTxn, setEditingTxn]     = useState<RecentTxn | null>(null);
  const [editAmount, setEditAmount]     = useState('');
  const [editSaving, setEditSaving]     = useState(false);

  // Load recent 5 transactions
  const loadRecent = useCallback(() => {
    if (!activeWorkspaceId) return;
    apiClient
      .get<RecentTxn[]>(`/ledger/transactions?workspaceId=${activeWorkspaceId}`)
      .then((r) => setRecentTxns(r.data.slice(0, 5)))
      .catch(() => {/* silent */});
  }, [activeWorkspaceId]);

  useEffect(() => { loadRecent(); }, [loadRecent]);

  // Reload after a save
  useEffect(() => {
    if (status === 'success') loadRecent();
  }, [status, loadRecent]);

  const handleOrbClick = () => {
    if (status === 'listening') stop();
    else if (['idle', 'error', 'success'].includes(status)) start();
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualText.trim()) return;
    submitManualText(manualText);
    setManualText('');
    setShowManual(false);
  };

  const handleEditSave = async () => {
    if (!editingTxn || !activeWorkspaceId || !editAmount) return;
    const v = parseFloat(editAmount);
    if (isNaN(v) || v <= 0) return;
    setEditSaving(true);
    try {
      await apiClient.post(
        `/ledger/transactions/${editingTxn.id}/correct?workspaceId=${activeWorkspaceId}`,
        { correctedAmount: v.toFixed(2), reason: 'Manual edit via voice page', idempotencyKey: crypto.randomUUID() },
      );
      setEditingTxn(null);
      loadRecent();
    } finally {
      setEditSaving(false);
    }
  };

  const orbStatus = status === 'speaking' && result?.draft ? 'speaking' : status;
  const showUnsupported = micPermission === 'unsupported';

  // Fuzzy picker — user must choose same/different person
  const isFuzzy     = !!(result?.fuzzyAlternatives?.length);
  const isAmbiguous = !!(result?.candidateCustomers && result.candidateCustomers.length > 1);
  const showPicker  = isFuzzy || isAmbiguous;

  return (
    <>
      <PermissionModal
        open={micModal !== 'hidden'}
        type="microphone"
        state={micModal === 'denied' ? 'denied' : 'request'}
        onAllow={onModalAllow}
        onDeny={onModalDeny}
        onClose={onModalClose}
      />

      <div className="h-full flex flex-col lg:flex-row gap-6 pb-20 lg:pb-0">

        {/* ── LEFT PANEL: Orb + input ─────────────────────────────────────── */}
        <div className="flex-1 flex flex-col items-center gap-5 pt-4 min-w-0">

          {/* Header */}
          <div className="text-center w-full">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary mb-3">
              <Mic size={12} className="fill-primary" />
              Voice assistant
            </div>
            <h1 className="font-display text-2xl font-bold">What happened today?</h1>
            <p className="mt-1 text-xs text-text-secondary">Speak in Hinglish or English</p>
          </div>

          {/* Unsupported banner */}
          <AnimatePresence>
            {showUnsupported && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="w-full max-w-md rounded-2xl border border-warning/30 bg-warning/5 p-3 flex items-start gap-2">
                <MicOff size={16} className="text-warning flex-shrink-0 mt-0.5" />
                <p className="text-xs text-text-secondary">Mic not available. Use the text input below.</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Orb */}
          <VoiceOrb status={orbStatus} level={micLevel} onActivate={handleOrbClick} />

          {/* Success toast */}
          <AnimatePresence>
            {savedTxn && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="w-full max-w-md rounded-2xl bg-emerald/10 border border-emerald/25 p-4"
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2 size={18} className="text-emerald flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-emerald">Saved!</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {formatMinorAmount(savedTxn.amountMinor, savedTxn.currency)}
                      {' · '}
                      {(TXN_LABELS[savedTxn.type]?.label ?? savedTxn.type.replace(/_/g, ' ').toLowerCase())}
                      {savedTxn.customerName ? ` · ${savedTxn.customerName}` : ''}
                      {savedTxn.autoCreated && (
                        <span className="ml-1 text-primary">(new customer created)</span>
                      )}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Live transcript */}
          <AnimatePresence>
            {transcript && !savedTxn && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="w-full max-w-md glass-panel rounded-2xl p-4">
                <p className="text-xs uppercase tracking-wider text-text-muted mb-1">Transcript</p>
                <p className="text-text-primary text-sm">{transcript}</p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="w-full max-w-md rounded-2xl border border-danger/30 bg-danger/5 p-3 flex items-start gap-2">
                <AlertTriangle size={15} className="text-danger flex-shrink-0 mt-0.5" />
                <p className="text-xs text-danger flex-1 leading-relaxed">{error}</p>
                <button type="button" onClick={dismissError}><X size={14} className="text-text-muted" /></button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Fuzzy / ambiguous customer picker */}
          <AnimatePresence>
            {showPicker && result && (
              <motion.div
                initial={{ opacity: 0, scale: 0.97, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97 }}
                className="w-full max-w-md glass-panel rounded-2xl p-5 border-warning/20"
              >
                <div className="flex items-center gap-2 mb-3">
                  <Users size={16} className="text-warning" />
                  <p className="text-sm font-semibold text-text-primary">
                    {isFuzzy ? 'Is this the same person?' : 'Which customer?'}
                  </p>
                </div>
                <p className="text-xs text-text-secondary mb-4">
                  {isFuzzy
                    ? `Found similar names for "${result.draft?.customerName}". Select one or save as new.`
                    : `Multiple customers match "${result.draft?.customerName}". Choose the correct one.`}
                </p>
                <div className="space-y-2 mb-4">
                  {(isFuzzy ? result.fuzzyAlternatives! : result.candidateCustomers!).map((c) => (
                    <button key={c.id} type="button"
                      onClick={() => confirmWithCustomer(c.id)}
                      className="w-full flex items-center gap-3 rounded-xl border border-border hover:border-primary/40 bg-surface/50 hover:bg-primary/5 px-4 py-2.5 text-left transition-all">
                      <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary flex-shrink-0">
                        {c.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm text-text-primary">{c.name}</span>
                    </button>
                  ))}
                </div>
                <div className="flex gap-2">
                  {isFuzzy && (
                    <Button size="sm" variant="secondary" className="flex-1" onClick={() => confirmWithCustomer('')}>
                      Save as new &ldquo;{result.draft?.customerName}&rdquo;
                    </Button>
                  )}
                  <Button size="sm" variant="ghost" className="border border-border" onClick={resetVoice}>
                    Cancel
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Correction panel */}
          <AnimatePresence>
            {result && result.extraction.intent === 'transaction_correction' && (
              <div className="w-full max-w-md">
                <CorrectionPanel
                  correctedAmountMinor={result.extraction.correctedAmountMinor}
                  transcript={transcript}
                  onDone={() => { resetVoice(); loadRecent(); }}
                  onCancel={resetVoice}
                />
              </div>
            )}
          </AnimatePresence>

          {/* Manual text input */}
          <div className="w-full max-w-md glass-panel rounded-2xl overflow-hidden">
            <button type="button" onClick={() => setShowManual((s) => !s)}
              className="flex w-full items-center justify-between px-4 py-3 text-sm text-text-secondary hover:text-text-primary transition-colors">
              <span className="flex items-center gap-2"><KeyboardIcon size={14} /> Type instead</span>
              <span className="text-xs text-text-muted">{showManual ? 'Hide' : 'Show'}</span>
            </button>
            <AnimatePresence>
              {showManual && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <form onSubmit={handleManualSubmit} className="flex gap-2 px-4 pb-4">
                    <input autoFocus value={manualText} onChange={(e) => setManualText(e.target.value)}
                      placeholder="e.g. Prem ko 500 udhaar diya"
                      className="flex-1 rounded-xl bg-surface border border-border px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-primary/50 transition-all" />
                    <Button type="submit" variant="primary" size="sm" disabled={!manualText.trim()}><Send size={14} /></Button>
                  </form>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Example phrases */}
          <AnimatePresence>
            {status === 'idle' && !transcript && !result && !savedTxn && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="w-full max-w-md">
                <p className="text-xs text-center text-text-muted mb-2 uppercase tracking-wider">Try saying</p>
                <div className="flex flex-wrap gap-1.5 justify-center">
                  {EXAMPLE_PHRASES.map((p) => (
                    <button key={p} type="button" onClick={() => submitManualText(p)}
                      className="rounded-xl border border-border bg-surface/50 px-3 py-1.5 text-xs text-text-secondary hover:border-border-bright hover:text-text-primary transition-all">
                      &ldquo;{p}&rdquo;
                    </button>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ── RIGHT PANEL: Recent 5 transactions ─────────────────────────── */}
        <div className="lg:w-80 xl:w-96 flex-shrink-0">
          <div className="glass-panel rounded-2xl p-4 h-full">
            <div className="flex items-center gap-2 mb-4">
              <Zap size={15} className="text-primary" />
              <h2 className="font-display text-sm font-semibold text-text-primary">Recent activity</h2>
            </div>

            {recentTxns.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <div className="w-10 h-10 rounded-xl bg-surface-3 flex items-center justify-center mb-3">
                  <Mic size={18} className="text-text-muted" />
                </div>
                <p className="text-xs text-text-muted">Your last 5 transactions will appear here</p>
              </div>
            ) : (
              <div className="space-y-2">
                {recentTxns.map((txn, i) => {
                  const cfg = TXN_LABELS[txn.type] ?? { label: txn.type.replace(/_/g, ' ').toLowerCase(), color: 'text-text-secondary' };
                  const isEditing = editingTxn?.id === txn.id;

                  return (
                    <motion.div
                      key={txn.id}
                      layout
                      animate={isEditing ? { scale: 1.02 } : { scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className={`rounded-xl border transition-all ${isEditing ? 'border-primary/40 bg-primary/5 shadow-glow-lime-sm' : 'border-border bg-surface/50 hover:border-border-bright'}`}
                    >
                      {!isEditing ? (
                        /* Normal view */
                        <div className="flex items-center gap-3 px-3 py-2.5">
                          <div className={`w-6 h-6 rounded-lg bg-surface-3 flex items-center justify-center text-xs font-bold flex-shrink-0 ${cfg.color}`}>
                            {String(i + 1)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-text-primary truncate">
                              {cfg.label}{txn.customer?.name ? ` · ${txn.customer.name}` : ''}
                            </p>
                            <p className="text-xs text-text-muted">{formatDate(txn.transactionDate)}</p>
                          </div>
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            <span className={`text-sm font-bold ${cfg.color}`}>
                              {formatMinorAmount(txn.amountMinor, txn.currency)}
                            </span>
                            <button type="button"
                              onClick={() => { setEditingTxn(txn); setEditAmount(String(Number(txn.amountMinor) / 100)); }}
                              className="w-6 h-6 flex items-center justify-center rounded-lg hover:bg-surface-3 text-text-muted hover:text-text-secondary transition-colors">
                              <Edit3 size={12} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Inline edit */
                        <div className="p-3 space-y-2">
                          <p className="text-xs font-medium text-primary">{cfg.label}</p>
                          <div className="flex items-center gap-1.5">
                            <span className="text-primary text-sm font-bold">₹</span>
                            <input
                              autoFocus
                              type="number"
                              min="1"
                              step="0.01"
                              value={editAmount}
                              onChange={(e) => setEditAmount(e.target.value)}
                              className="flex-1 bg-surface border border-primary/30 rounded-lg px-3 py-1.5 text-sm text-primary font-bold outline-none focus:border-primary/60 transition-all"
                            />
                          </div>
                          <div className="flex gap-1.5">
                            <Button size="xs" variant="emerald" className="flex-1" loading={editSaving} onClick={handleEditSave}>
                              <RotateCcw size={11} /> Save
                            </Button>
                            <Button size="xs" variant="ghost" className="border border-border" onClick={() => setEditingTxn(null)}>
                              <X size={11} />
                            </Button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
