'use client';

import { useRouter } from 'next/navigation';
import { LogOut, ChevronDown, Bell, Building2, Home } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuthStore } from '@/lib/stores/auth-store';
import { cn } from '@/lib/utils';

export function Topbar() {
  const router = useRouter();
  const { user, workspaces, activeWorkspaceId, setActiveWorkspace, logout } = useAuthStore();
  const [wsOpen, setWsOpen] = useState(false);
  const wsRef = useRef<HTMLDivElement>(null);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wsRef.current && !wsRef.current.contains(e.target as Node)) {
        setWsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const initials = user?.fullName
    ?.split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() ?? '?';

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl flex-shrink-0">
      {/* Workspace switcher */}
      <div className="relative" ref={wsRef}>
        <button
          type="button"
          onClick={() => setWsOpen((o) => !o)}
          className="flex items-center gap-2 rounded-xl border border-border px-3 py-1.5 text-sm font-medium text-text-primary hover:border-border-bright hover:bg-surface/50 transition-all"
        >
          {activeWorkspace?.type === 'BUSINESS'
            ? <Building2 size={14} className="text-primary" />
            : <Home size={14} className="text-emerald" />
          }
          <span className="max-w-32 truncate">{activeWorkspace?.name ?? 'Select workspace'}</span>
          <ChevronDown size={14} className={cn('text-text-muted transition-transform', wsOpen && 'rotate-180')} />
        </button>

        <AnimatePresence>
          {wsOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.15 }}
              className="absolute left-0 top-full z-50 mt-2 w-64 rounded-2xl border border-border bg-surface shadow-panel p-1.5"
            >
              {workspaces.map((ws) => (
                <button
                  key={ws.id}
                  onClick={() => { setActiveWorkspace(ws.id); setWsOpen(false); }}
                  className={cn(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors',
                    ws.id === activeWorkspaceId
                      ? 'bg-primary/10 text-text-primary'
                      : 'text-text-secondary hover:bg-surface-2 hover:text-text-primary',
                  )}
                >
                  {ws.type === 'BUSINESS'
                    ? <Building2 size={14} className="text-primary flex-shrink-0" />
                    : <Home size={14} className="text-emerald flex-shrink-0" />
                  }
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{ws.name}</p>
                    <p className="text-xs text-text-muted">{ws.role} · {ws.type}</p>
                  </div>
                  {ws.id === activeWorkspaceId && (
                    <div className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                  )}
                </button>
              ))}
              <div className="mt-1 border-t border-border pt-1">
                <button
                  onClick={() => { router.push('/onboarding'); setWsOpen(false); }}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-text-muted hover:text-text-secondary hover:bg-surface-2 transition-colors"
                >
                  + New workspace
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Right: notifications + user */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-xl text-text-muted hover:text-text-secondary hover:bg-surface/50 transition-colors"
        >
          <Bell size={16} />
        </button>

        <div className="h-5 w-px bg-border" />

        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary/10 border border-primary/20">
            <span className="text-xs font-bold text-primary">{initials}</span>
          </div>
          <span className="hidden sm:block text-sm text-text-secondary max-w-28 truncate">{user?.fullName}</span>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm text-text-muted hover:text-text-primary hover:bg-surface/50 transition-colors"
          title="Log out"
        >
          <LogOut size={15} />
        </button>
      </div>
    </header>
  );
}
