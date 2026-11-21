'use client';

import { motion } from 'framer-motion';
import { Wallet, TrendingDown, TrendingUp, Users, Mic, ArrowRight, Plus } from 'lucide-react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useDashboard } from '@/features/dashboard/use-dashboard';
import { useLedger } from '@/features/ledger/use-ledger';
import { formatMinorAmount, formatDate } from '@/lib/utils';
import { useAuthStore } from '@/lib/stores/auth-store';

const metricConfig = [
  {
    key: 'totalIncomeMinor' as const,
    label: 'Total income',
    icon: TrendingUp,
    color: 'emerald',
    iconColor: 'text-emerald',
    bg: 'bg-emerald/10',
    border: 'border-emerald/20',
  },
  {
    key: 'totalExpenseMinor' as const,
    label: 'Total expenses',
    icon: TrendingDown,
    color: 'danger',
    iconColor: 'text-danger',
    bg: 'bg-danger/10',
    border: 'border-danger/20',
  },
  {
    key: 'outstandingCustomerCreditMinor' as const,
    label: 'Outstanding credit',
    icon: Users,
    color: 'primary',
    iconColor: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/20',
  },
  {
    key: 'netCashMovementMinor' as const,
    label: 'Net cash flow',
    icon: Wallet,
    color: 'cyan',
    iconColor: 'text-cyan',
    bg: 'bg-cyan/10',
    border: 'border-cyan/20',
  },
];

export default function DashboardPage() {
  const { data, loading, error } = useDashboard();
  const { transactions } = useLedger();
  const { user, workspaces, activeWorkspaceId } = useAuthStore();
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        <div className="h-16 w-80 skeleton rounded-2xl" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 skeleton rounded-2xl" />
          ))}
        </div>
        <div className="h-64 skeleton rounded-2xl" />
      </div>
    );
  }

  if (error) {
    return (
      <Card className="border-danger/30 bg-danger/5">
        <p className="text-sm text-danger">{error}</p>
      </Card>
    );
  }

  if (!data?.hasAnyActivity) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        {/* Greeting */}
        <div>
          <h1 className="font-display text-3xl font-bold">
            {greeting}, {user?.fullName?.split(' ')[0] ?? 'there'} 👋
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            {activeWorkspace?.name} · Let&apos;s get started
          </p>
        </div>

        {/* Empty state */}
        <div className="glass-panel rounded-3xl p-10 border-border-bright text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary/10 border border-primary/20">
            <Mic size={36} className="text-primary" />
          </div>
          <h2 className="font-display text-xl font-bold">Your financial command center awaits</h2>
          <p className="mt-3 max-w-md mx-auto text-text-secondary text-sm leading-relaxed">
            {data?.message ?? 'Start by recording your first transaction by voice or manually. Your dashboard will come alive with real data.'}
          </p>
          <div className="mt-8 flex flex-wrap gap-3 justify-center">
            <Link href="/voice">
              <Button variant="primary" size="lg" glow>
                <Mic size={18} /> Start talking
              </Button>
            </Link>
            <Link href="/ledger">
              <Button variant="secondary" size="lg">
                <Plus size={16} /> Manual entry
              </Button>
            </Link>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {[
            { href: '/customers', label: 'Add a customer', icon: Users, color: 'primary' },
            { href: '/insights', label: 'View insights', icon: TrendingUp, color: 'emerald' },
            { href: '/settings', label: 'Settings', icon: Wallet, color: 'cyan' },
          ].map((item) => (
            <Link key={item.href} href={item.href}>
              <Card className="flex items-center gap-3 hover:border-border-bright cursor-pointer transition-all group">
                <item.icon size={18} className={`text-${item.color}`} />
                <span className="text-sm font-medium text-text-secondary group-hover:text-text-primary transition-colors">
                  {item.label}
                </span>
                <ArrowRight size={14} className="ml-auto text-text-muted opacity-0 group-hover:opacity-100 transition-opacity" />
              </Card>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="font-display text-3xl font-bold">
          {greeting}, {user?.fullName?.split(' ')[0] ?? 'there'} 👋
        </h1>
        <p className="mt-1 text-sm text-text-secondary">{activeWorkspace?.name}</p>
      </motion.div>

      {/* Quick action */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
        <Link href="/voice">
          <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-primary/5 px-6 py-4 cursor-pointer hover:border-primary/40 hover:bg-primary/8 transition-all group">
            <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-10 group-hover:opacity-20 transition-opacity">
              <Mic size={64} className="text-primary" />
            </div>
            <div className="flex items-center gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 border border-primary/30 flex-shrink-0">
                <Mic size={20} className="text-primary" />
              </div>
              <div>
                <p className="font-display text-sm font-semibold text-primary">Record a transaction</p>
                <p className="text-xs text-text-secondary mt-0.5">Speak or type &mdash; &ldquo;Ramesh ko 500 udhaar diye&rdquo;</p>
              </div>
              <ArrowRight size={18} className="ml-auto text-primary/60 group-hover:text-primary transition-colors" />
            </div>
          </div>
        </Link>
      </motion.div>

      {/* Metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {metricConfig.map((metric, index) => (
          <motion.div
            key={metric.key}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 + index * 0.05 }}
          >
            <div className="glass-panel rounded-2xl p-5 h-full">
              <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${metric.bg} border ${metric.border} mb-3`}>
                <metric.icon size={18} className={metric.iconColor} />
              </div>
              <p className="text-xs text-text-secondary uppercase tracking-wider font-medium mb-1">{metric.label}</p>
              <p className="font-display text-xl font-bold text-text-primary tracking-tight">
                {formatMinorAmount(data[metric.key])}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Recent transactions */}
      {transactions.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-lg font-bold">Recent transactions</h2>
            <Link href="/ledger">
              <span className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1">
                View all <ArrowRight size={12} />
              </span>
            </Link>
          </div>
          <Card className="overflow-hidden">
            <div className="space-y-0">
              {transactions.slice(0, 5).map((txn, i) => (
                <motion.div
                  key={txn.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + i * 0.04 }}
                  className="flex items-center justify-between py-3 border-b border-border/50 last:border-0 group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                      txn.type === 'INCOME' || txn.type === 'SALE' || txn.type === 'REPAYMENT_RECEIVED'
                        ? 'bg-emerald/10 text-emerald'
                        : txn.type === 'CREDIT_GIVEN'
                        ? 'bg-primary/10 text-primary'
                        : 'bg-danger/10 text-danger'
                    }`}>
                      {txn.type[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-primary truncate">
                        {txn.type.replace(/_/g, ' ').toLowerCase()}
                        {txn.customer?.name ? ` · ${txn.customer.name}` : ''}
                      </p>
                      <p className="text-xs text-text-muted">{formatDate(txn.transactionDate)}</p>
                    </div>
                  </div>
                  <p className={`text-sm font-bold flex-shrink-0 ml-4 ${
                    txn.type === 'INCOME' || txn.type === 'SALE' || txn.type === 'REPAYMENT_RECEIVED'
                      ? 'text-emerald'
                      : txn.type === 'CREDIT_GIVEN'
                      ? 'text-primary'
                      : 'text-danger'
                  }`}>
                    {formatMinorAmount(txn.amountMinor, txn.currency)}
                  </p>
                </motion.div>
              ))}
            </div>
          </Card>
        </motion.div>
      )}
    </div>
  );
}
