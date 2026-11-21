'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Users, Search, Phone, TrendingUp, X, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCustomers } from '@/features/customers/use-customers';
import { formatMinorAmount } from '@/lib/utils';

export default function CustomersPage() {
  const { customers, loading, createCustomer } = useCustomers();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = customers.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.phone && c.phone.includes(search)),
  );

  const totalOutstanding = customers.reduce((sum, c) => sum + Number(c.outstandingBalanceMinor ?? 0), 0);

  const handleCreate = async () => {
    if (!name.trim()) return;
    setSaving(true);
    try {
      await createCustomer({ name, phone: phone || undefined });
      setName('');
      setPhone('');
      setShowForm(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Smart Udhari</h1>
          <p className="mt-1 text-sm text-text-secondary">Track customer credit and repayments</p>
        </div>
        <Button onClick={() => setShowForm((s) => !s)} size="sm">
          {showForm ? <X size={15} /> : <Plus size={15} />}
          {showForm ? 'Cancel' : 'Add customer'}
        </Button>
      </div>

      {/* Stats strip */}
      {customers.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Total customers</p>
            <p className="font-display text-2xl font-bold text-text-primary">{customers.length}</p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Total outstanding</p>
            <p className="font-display text-2xl font-bold text-primary">{formatMinorAmount(String(totalOutstanding))}</p>
          </div>
          <div className="glass-panel rounded-2xl p-4">
            <p className="text-xs text-text-muted uppercase tracking-wider mb-1">Avg per customer</p>
            <p className="font-display text-2xl font-bold text-text-primary">
              {formatMinorAmount(String(customers.length > 0 ? Math.round(totalOutstanding / customers.length) : 0))}
            </p>
          </div>
        </div>
      )}

      {/* Add customer form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="glass-panel rounded-2xl p-6 border-border-bright">
              <h3 className="font-display text-sm font-semibold text-text-primary mb-4">New customer</h3>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none">
                    <Users size={14} />
                  </span>
                  <input
                    placeholder="Customer name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl bg-surface border border-border pl-9 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                  />
                </div>
                <div className="relative flex-1">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none">
                    <Phone size={14} />
                  </span>
                  <input
                    placeholder="Phone (optional)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl bg-surface border border-border pl-9 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                  />
                </div>
                <Button onClick={handleCreate} loading={saving} disabled={!name.trim()}>
                  Save
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Search */}
      {customers.length > 0 && (
        <div className="relative">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none">
            <Search size={15} />
          </span>
          <input
            placeholder="Search customers…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl bg-surface border border-border pl-10 pr-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted outline-none hover:border-border-bright focus:border-primary/50 transition-all"
          />
        </div>
      )}

      {/* Customer list */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 skeleton rounded-2xl" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <Users size={28} className="text-primary" />
          </div>
          <h2 className="font-display text-lg font-bold">
            {search ? 'No customers found' : 'No customers yet'}
          </h2>
          <p className="mt-2 text-sm text-text-secondary max-w-sm mx-auto">
            {search
              ? `No customers match "${search}".`
              : 'Add your first customer to start tracking Udhari and repayments.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((customer, i) => {
            const outstanding = Number(customer.outstandingBalanceMinor ?? 0);
            const riskVariant = outstanding > 1000000 ? 'danger' : outstanding > 500000 ? 'warning' : 'emerald';

            return (
              <motion.div
                key={customer.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className="glass-panel rounded-2xl p-5 flex items-center gap-4 hover:border-border-bright transition-all group cursor-pointer"
              >
                {/* Avatar */}
                <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
                  <span className="font-display text-sm font-bold text-primary">
                    {customer.name.charAt(0).toUpperCase()}
                  </span>
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <p className="font-display font-semibold text-text-primary group-hover:text-primary transition-colors truncate">
                    {customer.name}
                  </p>
                  {customer.phone && (
                    <p className="text-xs text-text-muted flex items-center gap-1 mt-0.5">
                      <Phone size={11} /> {customer.phone}
                    </p>
                  )}
                </div>

                {/* Outstanding */}
                <div className="text-right flex-shrink-0">
                  <p className={`font-display text-lg font-bold ${outstanding > 0 ? 'text-primary' : 'text-text-muted'}`}>
                    {formatMinorAmount(customer.outstandingBalanceMinor ?? '0')}
                  </p>
                  {outstanding > 0 && (
                    <Badge variant={riskVariant as 'emerald' | 'warning' | 'danger'} className="text-xs">
                      <TrendingUp size={9} />
                      {riskVariant === 'emerald' ? 'Low' : riskVariant === 'warning' ? 'Medium' : 'High'}
                    </Badge>
                  )}
                </div>

                <ChevronRight size={16} className="text-text-muted opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
