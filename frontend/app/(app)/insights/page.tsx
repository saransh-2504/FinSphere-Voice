'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Users } from 'lucide-react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { formatMinorAmount } from '@/lib/utils';

interface CategoryBreakdown { category: string; amountMinor: string; }
interface CustomerOutstanding { customerId: string; name: string; outstandingMinor: string; }

export default function InsightsPage() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [categories, setCategories] = useState<CategoryBreakdown[]>([]);
  const [customers, setCustomers] = useState<CustomerOutstanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    Promise.all([
      apiClient.get<CategoryBreakdown[]>(`/insights/categories?workspaceId=${activeWorkspaceId}&kind=expense`),
      apiClient.get<CustomerOutstanding[]>(`/insights/customers-outstanding?workspaceId=${activeWorkspaceId}`),
    ]).then(([catRes, custRes]) => {
      setCategories(catRes.data);
      setCustomers(custRes.data);
    }).finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  const maxCategory = Math.max(...categories.map((c) => Number(c.amountMinor)), 1);
  const maxCustomer = Math.max(...customers.map((c) => Number(c.outstandingMinor)), 1);

  if (loading) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        <div className="h-10 w-48 skeleton rounded-xl" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="h-64 skeleton rounded-2xl" />
          <div className="h-64 skeleton rounded-2xl" />
        </div>
      </div>
    );
  }

  const hasData = categories.length > 0 || customers.length > 0;

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className="font-display text-3xl font-bold">Insights</h1>
        <p className="mt-1 text-sm text-text-secondary">Financial intelligence from your real data</p>
      </div>

      {!hasData ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-cyan/10 border border-cyan/20">
            <BarChart3 size={28} className="text-cyan" />
          </div>
          <h2 className="font-display text-lg font-bold">Insights will appear here</h2>
          <p className="mt-2 text-sm text-text-secondary max-w-sm mx-auto">
            Record expenses and customer credit to unlock your financial intelligence dashboard.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Category spending */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan/10 border border-cyan/20">
                <TrendingUp size={15} className="text-cyan" />
              </div>
              <h2 className="font-display font-semibold text-text-primary">Category spending</h2>
            </div>
            {categories.length === 0 ? (
              <p className="text-sm text-text-secondary">No expense categories recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {categories.map((cat, i) => {
                  const pct = (Number(cat.amountMinor) / maxCategory) * 100;
                  return (
                    <motion.div key={cat.category} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-sm text-text-secondary">{cat.category}</span>
                        <span className="text-sm font-bold text-text-primary">{formatMinorAmount(cat.amountMinor)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-cyan to-primary"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05, ease: 'easeOut' }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>

          {/* Customer outstanding */}
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel rounded-2xl p-6">
            <div className="flex items-center gap-2 mb-5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
                <Users size={15} className="text-primary" />
              </div>
              <h2 className="font-display font-semibold text-text-primary">Outstanding balances</h2>
            </div>
            {customers.length === 0 ? (
              <p className="text-sm text-text-secondary">No outstanding customer balances.</p>
            ) : (
              <div className="space-y-4">
                {customers.map((customer, i) => {
                  const pct = (Number(customer.outstandingMinor) / maxCustomer) * 100;
                  return (
                    <motion.div key={customer.customerId} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }}>
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                            {customer.name[0].toUpperCase()}
                          </div>
                          <span className="text-sm text-text-secondary">{customer.name}</span>
                        </div>
                        <span className="text-sm font-bold text-primary">{formatMinorAmount(customer.outstandingMinor)}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-surface-3 overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-emerald"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.6, delay: i * 0.05, ease: 'easeOut' }}
                        />
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </div>
  );
}
