'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

export interface LedgerTransaction {
  id: string;
  type: string;
  status: string;
  amountMinor: string;
  currency: string;
  transactionDate: string;
  source: string;
  customer?: { name: string } | null;
  note?: string | null;
}

export function useLedger() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [transactions, setTransactions] = useState<LedgerTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    apiClient
      .get<LedgerTransaction[]>(`/ledger/transactions?workspaceId=${activeWorkspaceId}`)
      .then((res) => setTransactions(res.data))
      .finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  return { transactions, loading };
}
