'use client';

import { useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

export interface DashboardOverview {
  hasAnyActivity: boolean;
  totalIncomeMinor: string;
  totalExpenseMinor: string;
  netCashMovementMinor: string;
  outstandingCustomerCreditMinor: string;
  paymentsReceivedMinor: string;
  pendingCollectionsMinor: string;
  message?: string;
}

/**
 * Fetches the dashboard overview strictly from the backend's computed
 * figures (PRD section 10: "Never display a figure without defining what
 * it represents" / "Do not show example graphs, sample balances"). No
 * client-side fabrication or placeholder numbers of any kind.
 */
export function useDashboard() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [data, setData] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    let cancelled = false;

    setLoading(true);
    apiClient
      .get<DashboardOverview>(`/insights/dashboard?workspaceId=${activeWorkspaceId}`)
      .then((res) => {
        if (!cancelled) setData(res.data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message ?? 'Unable to load dashboard.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeWorkspaceId]);

  return { data, loading, error };
}
