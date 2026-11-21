'use client';

import { motion } from 'framer-motion';
import { Bot, ShieldCheck, ShieldOff, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAgent } from '@/features/agent/use-agent';

export default function AgentPage() {
  const { permissions, suggestions, loading, grant, revoke, decide, permissionDescriptions } = useAgent();

  if (loading) {
    return (
      <div className="space-y-6 pb-20 lg:pb-0">
        <div className="h-10 w-48 skeleton rounded-xl" />
        <div className="h-48 skeleton rounded-2xl" />
        <div className="h-48 skeleton rounded-2xl" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className="font-display text-3xl font-bold">Agent</h1>
        <p className="mt-1 text-sm text-text-secondary">
          The AI assistant only acts within permissions you explicitly grant
        </p>
      </div>

      {/* Permissions */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
            <ShieldCheck size={15} className="text-primary" />
          </div>
          <h2 className="font-display font-semibold">Permissions</h2>
        </div>
        <div className="space-y-3">
          {permissions.map((permission, i) => (
            <motion.div
              key={permission.type}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className="flex items-center justify-between rounded-xl border border-border p-4 hover:border-border-bright transition-all"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg ${
                  permission.status === 'GRANTED' ? 'bg-emerald/10 border border-emerald/20' : 'bg-surface-3'
                }`}>
                  <ShieldCheck size={14} className={permission.status === 'GRANTED' ? 'text-emerald' : 'text-text-muted'} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-text-primary">
                      {permission.type.replace(/_/g, ' ').toLowerCase()}
                    </p>
                    <Badge variant={permission.status === 'GRANTED' ? 'emerald' : 'muted'} className="text-xs">
                      {permission.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-text-muted mt-0.5 truncate">
                    {permissionDescriptions[permission.type]}
                  </p>
                </div>
              </div>
              {permission.status === 'GRANTED' ? (
                <Button size="xs" variant="secondary" className="flex-shrink-0 ml-3" onClick={() => revoke(permission.type)}>
                  <ShieldOff size={12} /> Revoke
                </Button>
              ) : (
                <Button size="xs" className="flex-shrink-0 ml-3" onClick={() => grant(permission.type)}>
                  <ShieldCheck size={12} /> Grant
                </Button>
              )}
            </motion.div>
          ))}
        </div>
      </motion.div>

      {/* Suggestions */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald/10 border border-emerald/20">
            <Zap size={15} className="text-emerald" />
          </div>
          <h2 className="font-display font-semibold">Pending suggestions</h2>
          {suggestions.length > 0 && (
            <Badge variant="lime" className="ml-auto">{suggestions.length}</Badge>
          )}
        </div>
        {suggestions.length === 0 ? (
          <div className="flex flex-col items-center py-8 text-center">
            <Bot className="mb-3 text-text-muted" size={32} />
            <p className="text-sm text-text-secondary max-w-xs">
              No suggestions right now. The agent only suggests — it never acts automatically without your approval.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {suggestions.map((suggestion) => (
              <div key={suggestion.id} className="rounded-xl border border-border p-4 hover:border-border-bright transition-all">
                <p className="font-medium text-text-primary text-sm">{suggestion.title}</p>
                <p className="mt-1 text-xs text-text-secondary leading-relaxed">{suggestion.explanation}</p>
                <div className="mt-3 flex gap-2">
                  <Button size="xs" variant="emerald" onClick={() => decide(suggestion.id, 'APPROVE')}>
                    Approve
                  </Button>
                  <Button size="xs" variant="ghost" className="border border-border" onClick={() => decide(suggestion.id, 'REJECT')}>
                    Dismiss
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </motion.div>
    </div>
  );
}
