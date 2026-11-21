'use client';

import { useEffect, useState } from 'react';
import { Home, Plus } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

interface FamilyMember {
  id: string;
  displayName: string;
  role: string;
}

interface HouseholdSummary {
  hasAnyActivity: boolean;
  message?: string;
}

export default function FamilyPage() {
  const { activeWorkspaceId, workspaces } = useAuthStore();
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [summary, setSummary] = useState<HouseholdSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');

  const isFamilyWorkspace = activeWorkspace?.type === 'FAMILY';

  useEffect(() => {
    if (!activeWorkspaceId || !isFamilyWorkspace) {
      return;
    }
    Promise.all([
      apiClient.get<FamilyMember[]>(`/family/members?workspaceId=${activeWorkspaceId}`),
      apiClient.get<HouseholdSummary>(`/family/summary?workspaceId=${activeWorkspaceId}`),
    ])
      .then(([membersRes, summaryRes]) => {
        setMembers(membersRes.data);
        setSummary(summaryRes.data);
      })
      .finally(() => setLoading(false));
  }, [activeWorkspaceId, isFamilyWorkspace]);

  const addMember = async () => {
    if (!name.trim() || !activeWorkspaceId) return;
    await apiClient.post(`/family/members?workspaceId=${activeWorkspaceId}`, {
      displayName: name,
    });
    setName('');
    const res = await apiClient.get<FamilyMember[]>(
      `/family/members?workspaceId=${activeWorkspaceId}`,
    );
    setMembers(res.data);
  };

  if (!isFamilyWorkspace) {
    return (
      <Card className="flex flex-col items-center py-16 text-center">
        <Home className="mb-4 text-text-secondary" size={32} />
        <p className="text-text-secondary">
          Switch to a Family workspace (or create one) to manage household finances separately
          from your business.
        </p>
      </Card>
    );
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold text-text-primary">Family</h1>

      <Card>
        <div className="flex gap-3">
          <Input placeholder="Member name" value={name} onChange={(e) => setName(e.target.value)} />
          <Button onClick={addMember} disabled={!name.trim()}>
            <Plus size={16} /> Add
          </Button>
        </div>
      </Card>

      {members.length === 0 ? (
        <Card className="flex flex-col items-center py-12 text-center">
          <p className="text-text-secondary">No family members added yet.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {members.map((member) => (
            <Card key={member.id}>
              <p className="font-medium text-text-primary">{member.displayName}</p>
              <p className="text-xs text-text-secondary">{member.role}</p>
            </Card>
          ))}
        </div>
      )}

      {summary && !summary.hasAnyActivity && (
        <Card className="text-center text-sm text-text-secondary">{summary.message}</Card>
      )}
    </div>
  );
}
