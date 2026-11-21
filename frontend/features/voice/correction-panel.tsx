'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Edit3, CheckCircle2, X, ArrowRight, AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { formatMinorAmount, formatDate } from '@/lib/utils';

interface LedgerTxn {
  id: string;
  type: string;
  amountMinor: string;
  currency: string;
  transactionDate: string;
  customer?: { name: string } | null;
}

interface CorrectionPanelProps {
  /** The corrected amount extracted from the voice command (in minor units) */
  correctedAmountMinor?: string;
  /** Raw transcript for display */
  transcript: string;
  onDone: () => void;
  onCancel: () => void;
}

const TYPE_LABELS: Record<string, string> = {
  CREDIT_GIVEN: 'Credit given',
  REPAYMENT_RECEIVED: 'Repayment',
  EXPENSE: 'Expense',
  INCOME: 'Income',
  SALE: 'Sale',
  PURCHASE: 'Purchase',
};

export function CorrectionPanel({ correctedAmountMinor, transcript, onDone, onCancel }: CorrectionPanelProps) {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [recentTxns, setRecentTxns] = useState<LedgerTxn[]>([]);
  const [selectedTxn, setSelectedTxn] = useState<LedgerTxn | null>(null);
  const [customAmount, setCustomAmount] = useState(
    correctedAmountMinor
      ? String(Number(correctedAmountMinor) / 100)
      : '',
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the 5 most recent transactions to let user pick which one to correct
  useEffect(() => {
    if (!activeWorkspaceId) return;
    apiClient
      .get<LedgerTxn[]>(`/ledger/transactions?workspaceId=${activeWorkspaceId}`)
      .then((res) => {
        const recent = res.data.slice(0, 5);
        setRecentTxns(recent);
        if (recent.length > 0) setSelectedTxn(recent[0]);
      })
      .catch(() => setError('Could not load recent transactions.'))
      .finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  const handleCorrect = async () => {
    if (!selectedTxn || !activeWorkspaceId || !customAmount) return;
    const amountNum = parseFloat(customAmount);
    if (isNaN(amountNum) || amountNum <= 0) {
      setError('Please enter a valid amount.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      // Use the correction endpoint — creates a reversal + new transaction
      await apiClient.post(`/ledger/transactions/${selectedTxn.id}/correct?workspaceId=${activeWorkspaceId}`, {
        correctedAmount: amountNum.toFixed(2),
        reason: `Voice correction: "${transcript}"`,
        idempotencyKey: crypto.randomUUID(),
      });
      setSaved(true);
      setTimeout(() => onDone(), 1800);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Correction failed. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (saved) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        className="glass-panel rounded-3xl p-6 border-emerald/20 shadow-glow-emerald text-center"
      >
        <CheckCircle2 size={36} className="text-emerald mx-auto mb-3" />
        <p className="font-display text-lg font-bold text-text-primary">Correction saved!</p>
        <p className="text-sm text-text-secondary mt-1">
          The transaction has been corrected to{' '}
          <span className="text-emerald font-semibold">
            ₹{parseFloat(customAmount).toLocaleString('en-IN')}
          </span>
        </p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="glass-panel rounded-3xl p-6 border-warning/20"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-warning/10 border border-warning/20">
            <Edit3 size={18} className="text-warning" />
          </div>
          <div>
            <p className="font-display font-bold text-text-primary">Correct a transaction</p>
            <p className="text-xs text-text-secondary">Select which one to fix</p>
          </div>
        </div>
        <button type="button" onClick={onCancel}
          className="h-8 w-8 flex items-center justify-center rounded-xl text-text-muted hover:text-text-secondary hover:bg-surface-2 transition-colors">
          <X size={15} />
        </button>
      </div>

      {/* Transcript echo */}
      <div className="rounded-xl bg-surface border border-border px-4 py-2.5 mb-5">
        <p className="text-xs text-text-muted mb-0.5">You said</p>
        <p className="text-sm text-text-secondary">&ldquo;{transcript}&rdquo;</p>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => <div key={i} className="h-14 skeleton rounded-xl" />)}
        </div>
      ) : recentTxns.length === 0 ? (
        <div className="rounded-xl bg-surface p-4 text-center">
          <p className="text-sm text-text-secondary">No recent transactions to correct.</p>
        </div>
      ) : (
        <>
          {/* Transaction selector */}
          <p className="text-xs uppercase tracking-wider text-text-muted mb-2">
            Which transaction?
          </p>
          <div className="space-y-2 mb-5">
            {recentTxns.map((txn) => {
              const isSelected = selectedTxn?.id === txn.id;
              return (
                <button
                  key={txn.id}
                  type="button"
                  onClick={() => setSelectedTxn(txn)}
                  className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left transition-all ${
                    isSelected
                      ? 'border-primary/40 bg-primary/8'
                      : 'border-border hover:border-border-bright bg-surface/50'
                  }`}
                >
                  <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isSelected ? 'bg-primary' : 'bg-text-muted'}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-primary truncate">
                      {TYPE_LABELS[txn.type] ?? txn.type}
                      {txn.customer?.name ? ` · ${txn.customer.name}` : ''}
                    </p>
                    <p className="text-xs text-text-muted">{formatDate(txn.transactionDate)}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className={`text-sm font-bold ${isSelected ? 'text-primary' : 'text-text-secondary'}`}>
                      {formatMinorAmount(txn.amountMinor, txn.currency)}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Amount correction */}
          {selectedTxn && (
            <div className="mb-5">
              <p className="text-xs uppercase tracking-wider text-text-muted mb-2">
                Correct amount
              </p>
              <div className="flex items-center gap-3">
                {/* Old amount */}
                <div className="flex-1 rounded-xl bg-surface border border-border px-4 py-3 text-center">
                  <p className="text-xs text-text-muted mb-0.5">Was</p>
                  <p className="text-base font-bold text-danger line-through">
                    {formatMinorAmount(selectedTxn.amountMinor)}
                  </p>
                </div>

                <ArrowRight size={16} className="text-text-muted flex-shrink-0" />

                {/* New amount input */}
                <div className="flex-1 rounded-xl bg-surface-2 border border-primary/30 px-4 py-2 text-center">
                  <p className="text-xs text-text-muted mb-0.5">Should be</p>
                  <div className="flex items-center justify-center gap-1">
                    <span className="text-primary text-sm font-bold">₹</span>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="w-24 bg-transparent text-base font-bold text-primary text-center outline-none"
                      placeholder="0.00"
                      autoFocus
                    />
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {error && (
        <div className="rounded-xl bg-danger/5 border border-danger/20 p-3 mb-4 flex items-start gap-2">
          <AlertTriangle size={14} className="text-danger flex-shrink-0 mt-0.5" />
          <p className="text-xs text-danger">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        <Button
          variant="emerald"
          size="lg"
          className="flex-1"
          onClick={handleCorrect}
          loading={saving}
          disabled={!selectedTxn || !customAmount || parseFloat(customAmount) <= 0}
          glow
        >
          <RotateCcw size={16} /> Apply Correction
        </Button>
        <Button variant="ghost" size="lg"
          className="border border-border hover:border-border-bright"
          onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </motion.div>
  );
}
