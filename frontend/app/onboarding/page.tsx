'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, Home, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiClient, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { Logo } from '@/components/ui/logo';

type WorkspaceType = 'BUSINESS' | 'FAMILY';

export default function OnboardingPage() {
  const router = useRouter();
  const refreshWorkspaces = useAuthStore((s) => s.refreshWorkspaces);
  const [type, setType] = useState<WorkspaceType | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCreate = async () => {
    if (!type || !name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await apiClient.post('/workspaces', { type, name: name.trim() });
      await refreshWorkspaces();
      router.push('/voice');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create workspace. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="relative min-h-screen flex items-center justify-center bg-background overflow-hidden px-6 py-12">
      <div className="absolute inset-0 bg-grid opacity-40" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 50% 50% at 50% 50%, rgba(199,244,58,0.05) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 w-full max-w-lg">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8 text-center"
        >
          <Logo variant="wordmark" size="md" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.05 }}
          className="glass-panel rounded-3xl p-8 border-border-bright"
        >
          {/* Step indicator */}
          <div className="flex items-center gap-2 mb-8">
            <div className="h-1 flex-1 rounded-full bg-primary" />
            <div className="h-1 flex-1 rounded-full bg-surface-3" />
          </div>

          <h1 className="font-display text-2xl font-bold">Set up your workspace</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Choose how you&apos;d like to use FinSphere. You can create more workspaces later.
          </p>

          {/* Workspace type selector */}
          <div className="mt-8 grid grid-cols-2 gap-4">
            {[
              {
                value: 'BUSINESS' as const,
                icon: Briefcase,
                label: 'Business',
                desc: 'Kirana, shop, trader',
                color: 'primary',
              },
              {
                value: 'FAMILY' as const,
                icon: Home,
                label: 'Family',
                desc: 'Household expenses',
                color: 'emerald',
              },
            ].map((option) => {
              const isSelected = type === option.value;
              return (
                <motion.button
                  key={option.value}
                  type="button"
                  onClick={() => setType(option.value)}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative flex flex-col items-center gap-2 rounded-2xl border p-6 transition-all duration-200 text-left ${
                    isSelected
                      ? option.color === 'primary'
                        ? 'border-primary/60 bg-primary/8 shadow-glow-lime-sm'
                        : 'border-emerald/60 bg-emerald/8 shadow-glow-emerald'
                      : 'border-border hover:border-border-bright bg-surface/50'
                  }`}
                >
                  {isSelected && (
                    <motion.div
                      layoutId="workspace-selected"
                      className={`absolute inset-0 rounded-2xl ${option.color === 'primary' ? 'bg-primary/5' : 'bg-emerald/5'}`}
                    />
                  )}
                  <option.icon
                    size={28}
                    className={isSelected
                      ? option.color === 'primary' ? 'text-primary' : 'text-emerald'
                      : 'text-text-muted'}
                  />
                  <div className="text-center">
                    <p className={`text-sm font-semibold ${isSelected ? 'text-text-primary' : 'text-text-secondary'}`}>
                      {option.label}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5">{option.desc}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Name input */}
          <AnimatePresence>
            {type && (
              <motion.div
                initial={{ opacity: 0, height: 0, marginTop: 0 }}
                animate={{ opacity: 1, height: 'auto', marginTop: 24 }}
                exit={{ opacity: 0, height: 0, marginTop: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-text-secondary">
                  {type === 'BUSINESS' ? 'Business name' : 'Family workspace name'}
                </label>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={type === 'BUSINESS' ? 'Ramesh General Store' : 'Our Family'}
                  autoFocus
                  className="w-full rounded-xl bg-surface border border-border px-4 py-3 text-sm text-text-primary placeholder:text-text-muted transition-all outline-none hover:border-border-bright focus:border-primary/50 focus:ring-1 focus:ring-primary/20"
                />
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-4 text-sm text-danger"
            >
              {error}
            </motion.p>
          )}

          <Button
            className="mt-8 w-full"
            size="lg"
            disabled={!type || !name.trim()}
            loading={loading}
            onClick={handleCreate}
          >
            Continue <ArrowRight size={16} />
          </Button>
        </motion.div>
      </div>
    </main>
  );
}
