'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Mic, Shield, RefreshCw, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { Button } from './button';

export type PermissionType = 'microphone' | 'camera' | 'location' | 'notifications';

interface PermissionModalProps {
  open: boolean;
  type: PermissionType;
  /** 'request' = first-time ask, 'denied' = already blocked */
  state: 'request' | 'denied';
  onAllow: () => void;      // called after permission is granted
  onDeny: () => void;       // user clicked "not now"
  onClose: () => void;
}

const permissionConfig: Record<PermissionType, {
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  accentVar: string;
  title: string;
  subtitle: string;
  why: string;
  deniedTitle: string;
}> = {
  microphone: {
    icon: Mic,
    color: 'text-primary',
    bg: 'bg-primary/10',
    border: 'border-primary/25',
    accentVar: 'primary',
    title: 'Allow microphone access',
    subtitle: 'FinSphere needs your mic to record voice transactions',
    why: 'Your voice is processed by your browser\'s built-in speech engine. Only the resulting text is sent to our servers — audio is never recorded or stored.',
    deniedTitle: 'Microphone access is blocked',
  },
  camera: {
    icon: Mic,
    color: 'text-cyan',
    bg: 'bg-cyan/10',
    border: 'border-cyan/25',
    accentVar: 'cyan',
    title: 'Allow camera access',
    subtitle: 'Required to scan receipts and documents',
    why: 'Camera is used only to capture receipt images for OCR. Photos are not stored without your explicit action.',
    deniedTitle: 'Camera access is blocked',
  },
  location: {
    icon: Mic,
    color: 'text-emerald',
    bg: 'bg-emerald/10',
    border: 'border-emerald/25',
    accentVar: 'emerald',
    title: 'Allow location access',
    subtitle: 'Used to auto-fill business address in invoices',
    why: 'Location is only used once to populate your business address and is never stored continuously.',
    deniedTitle: 'Location access is blocked',
  },
  notifications: {
    icon: Mic,
    color: 'text-warning',
    bg: 'bg-warning/10',
    border: 'border-warning/25',
    accentVar: 'warning',
    title: 'Allow notifications',
    subtitle: 'Get alerts for overdue payments and reminders',
    why: 'Notifications are only sent for payment reminders you configure. Turn them off any time.',
    deniedTitle: 'Notifications are blocked',
  },
};

type InnerState = 'idle' | 'requesting' | 'granted' | 'hard-blocked';

export function PermissionModal({ open, type, state, onAllow, onDeny, onClose }: PermissionModalProps) {
  const cfg = permissionConfig[type];
  const Icon = cfg.icon;
  const [innerState, setInnerState] = useState<InnerState>('idle');

  /* ── Request permission directly from the popup ─────────────────── */
  const handleRequestNow = async () => {
    setInnerState('requesting');
    try {
      if (type === 'microphone') {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
        // Immediately release — the actual mic capture happens in the hook
        stream.getTracks().forEach((t) => t.stop());
      } else if (type === 'notifications') {
        const result = await Notification.requestPermission();
        if (result !== 'granted') throw new Error('denied');
      } else if (type === 'camera') {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        stream.getTracks().forEach((t) => t.stop());
      } else if (type === 'location') {
        await new Promise<GeolocationPosition>((res, rej) =>
          navigator.geolocation.getCurrentPosition(res, rej, { timeout: 5000 }),
        );
      }
      setInnerState('granted');
      // Small delay so user sees the success state before the modal closes
      setTimeout(() => onAllow(), 800);
    } catch {
      // If browser returns NotAllowedError the permission is hard-blocked
      setInnerState('hard-blocked');
    }
  };

  const handleRetry = () => {
    setInnerState('idle');
    handleRequestNow();
  };

  const isInitialDenied = state === 'denied' && innerState === 'idle';
  const showHardBlocked = innerState === 'hard-blocked' || isInitialDenied;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 24 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className={`pointer-events-auto w-full max-w-md rounded-3xl border ${cfg.border} bg-surface shadow-panel overflow-hidden`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Accent bar */}
              <div className={`h-1 w-full ${cfg.bg}`}
                style={{ background: `linear-gradient(90deg, transparent, var(--${cfg.accentVar === 'primary' ? 'primary' : cfg.accentVar === 'emerald' ? 'emerald' : cfg.accentVar === 'cyan' ? 'cyan' : 'warning'}), transparent)` }}
              />

              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-5">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${cfg.bg} border ${cfg.border}`}>
                      {innerState === 'granted'
                        ? <CheckCircle2 size={22} className="text-emerald" />
                        : innerState === 'requesting'
                        ? <div className="h-5 w-5 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                        : <Icon size={22} className={cfg.color} />
                      }
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold text-text-primary leading-tight">
                        {innerState === 'granted'
                          ? 'Access granted!'
                          : showHardBlocked
                          ? cfg.deniedTitle
                          : cfg.title}
                      </h2>
                      <p className="text-xs text-text-secondary mt-0.5">
                        {innerState === 'requesting' ? 'Waiting for browser prompt…'
                          : innerState === 'granted' ? 'You\'re all set'
                          : showHardBlocked ? 'Blocked by browser'
                          : cfg.subtitle}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={onClose}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-text-muted hover:text-text-secondary hover:bg-surface-2 transition-colors flex-shrink-0">
                    <X size={16} />
                  </button>
                </div>

                <AnimatePresence mode="wait">

                  {/* ── Granted ───────────────────────────────────────── */}
                  {innerState === 'granted' && (
                    <motion.div key="granted"
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="rounded-2xl bg-emerald/10 border border-emerald/20 p-4 text-center">
                      <p className="text-sm text-emerald font-medium">Microphone access allowed ✓</p>
                      <p className="text-xs text-text-secondary mt-1">Starting voice recording…</p>
                    </motion.div>
                  )}

                  {/* ── Requesting (waiting for browser) ──────────────── */}
                  {innerState === 'requesting' && (
                    <motion.div key="requesting"
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="rounded-2xl bg-primary/5 border border-primary/20 p-5 text-center">
                      <div className="mx-auto mb-3 h-8 w-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
                      <p className="text-sm font-medium text-primary">Check your browser</p>
                      <p className="text-xs text-text-secondary mt-1.5 leading-relaxed">
                        Your browser is showing a permission prompt at the top of the screen.
                        Click <strong className="text-text-primary">Allow</strong> to continue.
                      </p>
                    </motion.div>
                  )}

                  {/* ── Hard blocked — show recovery steps ────────────── */}
                  {showHardBlocked && (innerState as string) !== 'requesting' && (innerState as string) !== 'granted' && (
                    <motion.div key="blocked"
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="space-y-4">
                      <div className="rounded-2xl bg-danger/5 border border-danger/20 p-4">
                        <div className="flex items-start gap-2">
                          <AlertTriangle size={15} className="text-danger flex-shrink-0 mt-0.5" />
                          <p className="text-sm text-text-secondary leading-relaxed">
                            Your browser has permanently blocked microphone access for this site.
                            You need to unblock it using the <strong className="text-text-primary">lock icon</strong> in your browser&apos;s address bar.
                          </p>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-surface-2 border border-border p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3 flex items-center gap-1.5">
                          <Info size={11} /> How to unblock
                        </p>
                        <ol className="space-y-2.5">
                          {[
                            <>Click the <strong className="text-text-primary">🔒 lock icon</strong> in the address bar (top of your browser)</>,
                            <>Find <strong className="text-text-primary">&ldquo;Microphone&rdquo;</strong> in the permissions list</>,
                            <>Change it from <strong className="text-danger">Block</strong> to <strong className="text-emerald">Allow</strong></>,
                            <>Click the <strong className="text-text-primary">Reload</strong> button below</>,
                          ].map((step, i) => (
                            <li key={i} className="flex items-start gap-3 text-sm text-text-secondary">
                              <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-xs font-bold ${cfg.bg} ${cfg.color}`}>
                                {i + 1}
                              </span>
                              <span className="leading-relaxed">{step}</span>
                            </li>
                          ))}
                        </ol>
                      </div>

                      <div className="flex gap-3">
                        <Button variant="primary" size="md" className="flex-1" onClick={handleRetry}>
                          <RefreshCw size={15} /> Try Again
                        </Button>
                        <Button variant="secondary" size="md" onClick={() => window.location.reload()}>
                          <RefreshCw size={15} /> Reload Page
                        </Button>
                      </div>
                    </motion.div>
                  )}

                  {/* ── First-time request ─────────────────────────────── */}
                  {!showHardBlocked && innerState === 'idle' && (
                    <motion.div key="request"
                      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                      className="space-y-4">
                      {/* Why we need it */}
                      <div className={`rounded-2xl ${cfg.bg} border ${cfg.border} p-4`}>
                        <div className="flex items-center gap-2 mb-2">
                          <Shield size={13} className={cfg.color} />
                          <span className={`text-xs font-semibold uppercase tracking-wider ${cfg.color}`}>
                            Why we need this
                          </span>
                        </div>
                        <p className="text-sm text-text-secondary leading-relaxed">{cfg.why}</p>
                      </div>

                      {/* What happens */}
                      <div className="rounded-2xl bg-surface-2 border border-border p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-text-muted mb-2">What happens next</p>
                        <p className="text-sm text-text-secondary leading-relaxed">
                          Your browser will show a small prompt at the top of the screen.
                          Click <strong className="text-text-primary">&ldquo;Allow&rdquo;</strong> — you can revoke this any time.
                        </p>
                      </div>

                      {/* Buttons */}
                      <div className="flex gap-3">
                        <Button
                          variant="primary"
                          size="lg"
                          className="flex-1"
                          onClick={handleRequestNow}
                          glow
                        >
                          <Mic size={16} />
                          Allow & Enable Mic
                        </Button>
                        <Button variant="ghost" size="lg"
                          className="border border-border hover:border-border-bright"
                          onClick={onDeny}>
                          Not now
                        </Button>
                      </div>
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
