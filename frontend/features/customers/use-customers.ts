'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

export interface Customer {
  id: string;
  name: string;
  phone?: string;
  outstandingBalanceMinor: string;
  dueDate?: string;
}

export function useCustomers() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    apiClient
      .get<Customer[]>(`/customers?workspaceId=${activeWorkspaceId}`)
      .then((res) => setCustomers(res.data))
      .finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createCustomer = useCallback(
    async (input: { name: string; phone?: string }) => {
      if (!activeWorkspaceId) return;
      await apiClient.post(`/customers?workspaceId=${activeWorkspaceId}`, input);
      refresh();
    },
    [activeWorkspaceId, refresh],
  );

  return { customers, loading, refresh, createCustomer };
}
