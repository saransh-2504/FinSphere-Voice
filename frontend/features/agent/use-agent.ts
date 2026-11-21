'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

export type PermissionType =
  | 'MICROPHONE'
  | 'NOTIFICATIONS'
  | 'CONTACTS'
  | 'DOCUMENT_ACCESS'
  | 'BACKGROUND_MONITORING'
  | 'MESSAGING'
  | 'EXPORT';

export interface AgentPermission {
  type: PermissionType;
  status: 'GRANTED' | 'DENIED' | 'REVOKED' | 'NOT_REQUESTED';
}

export interface AgentSuggestion {
  id: string;
  type: string;
  status: string;
  title: string;
  explanation: string;
  createdAt: string;
}

const permissionDescriptions: Record<PermissionType, string> = {
  MICROPHONE: 'Voice interaction - off until you activate it.',
  NOTIFICATIONS: 'Reminders and alerts.',
  CONTACTS: 'Contact selection where needed for messaging.',
  DOCUMENT_ACCESS: 'Receipt and invoice capture.',
  BACKGROUND_MONITORING: 'Authorized ledger monitoring for overdue payments and suggestions.',
  MESSAGING: 'External customer communication - drafts only until you authorize sending.',
  EXPORT: 'Download your financial information.',
};

export function useAgent() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const [permissions, setPermissions] = useState<AgentPermission[]>([]);
  const [suggestions, setSuggestions] = useState<AgentSuggestion[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    if (!activeWorkspaceId) return;
    setLoading(true);
    Promise.all([
      apiClient.get<AgentPermission[]>(`/agent/permissions?workspaceId=${activeWorkspaceId}`),
      apiClient.get<AgentSuggestion[]>(
        `/agent/suggestions?workspaceId=${activeWorkspaceId}&status=PENDING`,
      ),
    ])
      .then(([permRes, suggRes]) => {
        setPermissions(permRes.data);
        setSuggestions(suggRes.data);
      })
      .finally(() => setLoading(false));
  }, [activeWorkspaceId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const grant = useCallback(
    async (type: PermissionType) => {
      if (!activeWorkspaceId) return;
      await apiClient.post(`/agent/permissions/grant?workspaceId=${activeWorkspaceId}`, { type });
      refresh();
    },
    [activeWorkspaceId, refresh],
  );

  const revoke = useCallback(
    async (type: PermissionType) => {
      if (!activeWorkspaceId) return;
      await apiClient.post(`/agent/permissions/revoke?workspaceId=${activeWorkspaceId}`, { type });
      refresh();
    },
    [activeWorkspaceId, refresh],
  );

  const decide = useCallback(
    async (suggestionId: string, decision: 'APPROVE' | 'REJECT') => {
      if (!activeWorkspaceId) return;
      await apiClient.post(
        `/agent/suggestions/${suggestionId}/decide?workspaceId=${activeWorkspaceId}`,
        { decision },
      );
      refresh();
    },
    [activeWorkspaceId, refresh],
  );

  return { permissions, suggestions, loading, grant, revoke, decide, permissionDescriptions };
}
