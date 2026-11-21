'use client';

import { motion } from 'framer-motion';
import { BookOpen, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { useLedger } from '@/features/ledger/use-ledger';
import { formatDate, formatMinorAmount } from '@/lib/utils';

const typeConfig: Record<string, { label: string; badge: 'emerald' | 'danger' | 'lime' | 'muted'; arrow: 'up' | 'down' | 'neutral' }> = {
  CREDIT_GIVEN:         { label: 'Credit given',      badge: 'lime',    arrow: 'neutral' },
  REPAYMENT_RECEIVED:   { label: 'Repayment',         badge: 'emerald', arrow: 'up' },
  EXPENSE:              { label: 'Expense',            badge: 'danger',  arrow: 'down' },
  INCOME:               { label: 'Income',             badge: 'emerald', arrow: 'up' },
  SALE:                 { label: 'Sale',               badge: 'emerald', arrow: 'up' },
  PURCHASE:             { label: 'Purchase',           badge: 'danger',  arrow: 'down' },
  SUPPLIER_PAYMENT:     { label: 'Supplier payment',   badge: 'danger',  arrow: 'down' },
  CUSTOMER_PAYMENT:     { label: 'Customer payment',   badge: 'emerald', arrow: 'up' },
  REVERSAL:             { label: 'Reversal',           badge: 'muted',   arrow: 'neutral' },
  ADJUSTMENT:           { label: 'Adjustment',         badge: 'muted',   arrow: 'neutral' },
};

export default function LedgerPage() {
  const { transactions, loading } = useLedger();

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className="font-display text-3xl font-bold">Ledger</h1>
        <p className="mt-1 text-sm text-text-secondary">Complete transaction history</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4, 5].map((i) => <div key={i} className="h-16 skeleton rounded-2xl" />)}
        </div>
      ) : transactions.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan/10 border border-cyan/20">
            <BookOpen size={28} className="text-cyan" />
          </div>
          <h2 className="font-display text-lg font-bold">No transactions yet</h2>
          <p className="mt-2 text-sm text-text-secondary max-w-sm mx-auto">
            Record your first sale, expense or credit entry by voice or manually.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {transactions.map((txn, i) => {
            const cfg = typeConfig[txn.type] ?? { label: txn.type, badge: 'muted', arrow: 'neutral' };
            const Arrow = cfg.arrow === 'up' ? ArrowUpRight : cfg.arrow === 'down' ? ArrowDownRight : Minus;
            const arrowColor = cfg.arrow === 'up' ? 'text-emerald' : cfg.arrow === 'down' ? 'text-danger' : 'text-text-muted';

            return (
              <motion.div
                key={txn.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="glass-panel rounded-2xl px-5 py-4 flex items-center gap-4 hover:border-border-bright transition-all"
              >
                <div className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl ${
                  cfg.badge === 'emerald' ? 'bg-emerald/10' : cfg.badge === 'danger' ? 'bg-danger/10' : cfg.badge === 'lime' ? 'bg-primary/10' : 'bg-surface-3'
                }`}>
                  <Arrow size={16} className={arrowColor} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-text-primary">{cfg.label}</span>
                    {txn.customer?.name && (
                      <span className="text-xs text-text-muted">· {txn.customer.name}</span>
                    )}
                    <Badge variant={cfg.badge as 'emerald' | 'danger' | 'lime' | 'muted'} className="text-xs">
                      {txn.source}
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted mt-0.5">{formatDate(txn.transactionDate)}</p>
                </div>

                <p className={`text-base font-bold flex-shrink-0 ${
                  cfg.arrow === 'up' ? 'text-emerald' : cfg.arrow === 'down' ? 'text-danger' : 'text-primary'
                }`}>
                  {formatMinorAmount(txn.amountMinor, txn.currency)}
                </p>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
