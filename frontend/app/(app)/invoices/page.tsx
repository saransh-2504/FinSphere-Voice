'use client';

import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { formatMinorAmount, formatDate } from '@/lib/utils';

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  totalMinor: string;
  customer?: { name: string } | null;
  createdAt: string;
}

export default function InvoicesPage() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    apiClient
      .get<Invoice[]>(`/invoices?workspaceId=${activeWorkspaceId}`)
      .then((res) => setInvoices(res.data))
      .finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-text-primary">Invoices</h1>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl bg-surface" />
      ) : invoices.length === 0 ? (
        <Card className="flex flex-col items-center py-16 text-center">
          <FileText className="mb-4 text-text-secondary" size={32} />
          <p className="text-text-secondary">
            No invoices yet. Create one from the voice assistant or ledger.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {invoices.map((invoice) => (
            <Card key={invoice.id}>
              <p className="font-display font-semibold text-text-primary">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs text-text-secondary">
                {invoice.customer?.name ?? 'No customer'} · {formatDate(invoice.createdAt)}
              </p>
              <p className="mt-3 text-lg font-bold text-primary">
                {formatMinorAmount(invoice.totalMinor)}
              </p>
              <span className="mt-1 inline-block rounded-full bg-surface-light px-2 py-0.5 text-xs text-text-secondary">
                {invoice.status}
              </span>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
