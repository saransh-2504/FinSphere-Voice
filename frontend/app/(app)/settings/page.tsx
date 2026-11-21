'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Download, Trash2, User, Shield, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';

export default function SettingsPage() {
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [exporting, setExporting] = useState(false);

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await apiClient.get('/settings/export');
      const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'finsphere-data-export.json';
      a.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async () => {
    await apiClient.delete('/settings/account');
    await logout();
    router.push('/');
  };

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <div className="max-w-2xl space-y-6 pb-20 lg:pb-0">
      <div>
        <h1 className="font-display text-3xl font-bold">Settings</h1>
        <p className="mt-1 text-sm text-text-secondary">Manage your account and preferences</p>
      </div>

      {/* Profile */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-4 mb-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 border border-primary/20">
            <User size={15} className="text-primary" />
          </div>
          <h2 className="font-display font-semibold">Profile</h2>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 border border-primary/20">
            <span className="font-display text-lg font-bold text-primary">
              {user?.fullName?.split(' ').map((n) => n[0]).slice(0, 2).join('').toUpperCase() ?? '?'}
            </span>
          </div>
          <div>
            <p className="font-display font-semibold text-text-primary">{user?.fullName}</p>
            <p className="text-sm text-text-secondary">{user?.email}</p>
          </div>
        </div>
      </motion.div>

      {/* Export */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-4 mb-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan/10 border border-cyan/20">
            <Shield size={15} className="text-cyan" />
          </div>
          <h2 className="font-display font-semibold">Export your data</h2>
        </div>
        <p className="text-sm text-text-secondary mb-5 leading-relaxed">
          Download all your workspaces, customers, transactions and invoices as a JSON file.
          Your data always belongs to you.
        </p>
        <Button variant="secondary" onClick={handleExport} loading={exporting}>
          <Download size={16} /> Export data
        </Button>
      </motion.div>

      {/* Sign out */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="glass-panel rounded-2xl p-6">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-3">
            <LogOut size={15} className="text-text-muted" />
          </div>
          <h2 className="font-display font-semibold">Sign out</h2>
        </div>
        <Button variant="secondary" onClick={handleLogout}>
          <LogOut size={15} /> Log out
        </Button>
      </motion.div>

      {/* Delete account */}
      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className="glass-panel rounded-2xl p-6 border-danger/20">
        <div className="flex items-center gap-4 mb-4">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-danger/10 border border-danger/20">
            <Trash2 size={15} className="text-danger" />
          </div>
          <h2 className="font-display font-semibold text-danger">Delete account</h2>
        </div>
        <p className="text-sm text-text-secondary mb-5 leading-relaxed">
          This deactivates your account and revokes all sessions. Financial history is preserved
          for audit integrity as required by record-keeping standards.
        </p>
        {confirmingDelete ? (
          <div className="flex gap-3">
            <Button variant="danger" onClick={handleDelete}>
              Confirm deletion
            </Button>
            <Button variant="ghost" className="border border-border" onClick={() => setConfirmingDelete(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="danger" onClick={() => setConfirmingDelete(true)}>
            <Trash2 size={15} /> Delete account
          </Button>
        )}
      </motion.div>
    </div>
  );
}
