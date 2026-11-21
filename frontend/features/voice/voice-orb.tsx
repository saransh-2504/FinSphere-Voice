'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Loader2, CheckCircle2, AlertCircle, Volume2 } from 'lucide-react';

export type VoiceOrbStatus = 'idle' | 'listening' | 'processing' | 'speaking' | 'success' | 'error';

interface VoiceOrbProps {
  status: VoiceOrbStatus;
  level: number; // 0..1 real microphone amplitude
  onActivate?: () => void;
  size?: 'sm' | 'lg';
}

const statusConfig: Record<VoiceOrbStatus, {
  label: string;
  primaryColor: string;
  glowColor: string;
  coreGradient: string;
}> = {
  idle: {
    label: 'Tap to speak',
    primaryColor: 'rgba(199,244,58,',
    glowColor: 'rgba(199,244,58,0.3)',
    coreGradient: 'radial-gradient(ellipse at 35% 35%, rgba(199,244,58,0.9) 0%, rgba(0,214,155,0.6) 50%, rgba(38,230,219,0.4) 100%)',
  },
  listening: {
    label: 'Listening…',
    primaryColor: 'rgba(0,214,155,',
    glowColor: 'rgba(0,214,155,0.4)',
    coreGradient: 'radial-gradient(ellipse at 35% 35%, rgba(0,214,155,1) 0%, rgba(38,230,219,0.7) 50%, rgba(199,244,58,0.4) 100%)',
  },
  processing: {
    label: 'Understanding…',
    primaryColor: 'rgba(38,230,219,',
    glowColor: 'rgba(38,230,219,0.4)',
    coreGradient: 'radial-gradient(ellipse at 35% 35%, rgba(38,230,219,1) 0%, rgba(0,214,155,0.6) 50%, transparent 100%)',
  },
  speaking: {
    label: 'Responding…',
    primaryColor: 'rgba(199,244,58,',
    glowColor: 'rgba(199,244,58,0.3)',
    coreGradient: 'radial-gradient(ellipse at 35% 35%, rgba(199,244,58,0.9) 0%, rgba(0,214,155,0.5) 100%)',
  },
  success: {
    label: 'Saved!',
    primaryColor: 'rgba(0,214,155,',
    glowColor: 'rgba(0,214,155,0.5)',
    coreGradient: 'radial-gradient(ellipse at center, rgba(0,214,155,1) 0%, rgba(0,214,155,0.5) 100%)',
  },
  error: {
    label: 'Something went wrong',
    primaryColor: 'rgba(255,77,77,',
    glowColor: 'rgba(255,77,77,0.3)',
    coreGradient: 'radial-gradient(ellipse at center, rgba(255,77,77,0.9) 0%, rgba(255,77,77,0.4) 100%)',
  },
};

/**
 * Premium holographic voice orb — 7 distinct visual states, real microphone
 * amplitude reactivity, no randomized animation. PRD section 14.4 compliant.
 */

function OrbIcon({ status, dim }: { status: VoiceOrbStatus; dim: number }) {
  if (status === 'processing') return <Loader2 className="animate-spin" size={dim * 0.26} style={{ color: '#26E6DB' }} />;
  if (status === 'error')     return <AlertCircle size={dim * 0.26} style={{ color: '#FF4D4D' }} />;
  if (status === 'success')   return <CheckCircle2 size={dim * 0.26} style={{ color: '#00D69B' }} />;
  if (status === 'speaking')  return <Volume2 size={dim * 0.26} style={{ color: '#C7F43A' }} />;
  if (status === 'listening') return <Mic size={dim * 0.26} style={{ color: '#050907' }} />;
  if (status === 'idle')      return <Mic size={dim * 0.26} style={{ color: '#050907' }} />;
  return <MicOff size={dim * 0.26} style={{ color: '#050907' }} />;
}

export function VoiceOrb({ status, level, onActivate, size = 'lg' }: VoiceOrbProps) {
  const dim = size === 'lg' ? 200 : 64;
  const config = statusConfig[status];
  const scale = status === 'listening' ? 1 + level * 0.2 : 1;
  const glowIntensity = status === 'idle' ? 0.5 : 0.7 + level * 0.3;

  return (
    <div className="flex flex-col items-center gap-5">
      <button
        type="button"
        onClick={onActivate}
        aria-label={config.label}
        className="relative flex items-center justify-center rounded-full outline-none cursor-pointer"
        style={{ width: dim, height: dim }}
      >
        {/* Ambient glow layer */}
        <motion.div
          className="absolute rounded-full"
          style={{
            inset: -dim * 0.3,
            background: `radial-gradient(ellipse at center, ${config.glowColor} 0%, transparent 70%)`,
          }}
          animate={{ opacity: glowIntensity, scale: status === 'listening' ? 1 + level * 0.15 : 1 }}
          transition={{ duration: 0.15 }}
        />

        {/* Listening pulse rings */}
        <AnimatePresence>
          {status === 'listening' && [0, 0.5, 1.0].map((delay) => (
            <motion.div
              key={delay}
              className="absolute rounded-full border"
              style={{
                width: dim,
                height: dim,
                borderColor: `rgba(0,214,155,0.4)`,
              }}
              initial={{ scale: 1, opacity: 0.5 }}
              animate={{ scale: 1.8 + level * 0.4, opacity: 0 }}
              transition={{ duration: 1.8, delay, repeat: Infinity, ease: 'easeOut' }}
            />
          ))}
        </AnimatePresence>

        {/* Rotating outer ring */}
        <motion.div
          className="absolute rounded-full"
          style={{
            width: dim * 0.95,
            height: dim * 0.95,
            border: `1px solid ${config.primaryColor}0.15)`,
          }}
          animate={{ rotate: status === 'processing' ? 360 : 0 }}
          transition={{ duration: 3, repeat: status === 'processing' ? Infinity : 0, ease: 'linear' }}
        >
          {/* Ring dots */}
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <div
              key={deg}
              className="absolute rounded-full"
              style={{
                width: 4,
                height: 4,
                top: '50%',
                left: '50%',
                background: `${config.primaryColor}${status === 'idle' ? '0.3' : '0.6'})`,
                transform: `rotate(${deg}deg) translateX(${dim * 0.47}px) translateY(-50%)`,
              }}
            />
          ))}
        </motion.div>

        {/* Core orb */}
        <motion.div
          className="relative z-10 flex items-center justify-center rounded-full overflow-hidden"
          style={{
            width: dim * 0.68,
            height: dim * 0.68,
            background: config.coreGradient,
            boxShadow: `0 0 ${dim * 0.3}px ${config.glowColor}, inset 0 1px 0 rgba(255,255,255,0.3)`,
          }}
          animate={{
            scale: status === 'idle' ? [1, 1.03, 1] : scale,
          }}
          transition={
            status === 'idle'
              ? { duration: 3, repeat: Infinity, ease: 'easeInOut' }
              : { type: 'spring', stiffness: 300, damping: 20 }
          }
        >
          {/* Inner highlight */}
          <div
            className="absolute rounded-full"
            style={{
              width: '45%',
              height: '45%',
              top: '8%',
              left: '12%',
              background: 'radial-gradient(ellipse, rgba(255,255,255,0.35) 0%, transparent 70%)',
              filter: 'blur(4px)',
            }}
          />
          {/* Scan line */}
          <motion.div
            className="absolute inset-x-0 h-px"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }}
            animate={{ top: status === 'processing' ? ['0%', '100%'] : '50%' }}
            transition={{ duration: 1.5, repeat: status === 'processing' ? Infinity : 0, ease: 'linear' }}
          />
          {/* Icon */}
          <OrbIcon status={status} dim={dim} />
        </motion.div>

        {/* Processing concentric arcs */}
        <AnimatePresence>
          {status === 'processing' && (
            <>
              <motion.div
                className="absolute rounded-full"
                style={{ width: dim * 0.85, height: dim * 0.85, border: '1px solid rgba(38,230,219,0.3)' }}
                animate={{ rotate: 360 }}
                transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
              />
              <motion.div
                className="absolute rounded-full"
                style={{ width: dim * 0.75, height: dim * 0.75, border: '1px solid rgba(0,214,155,0.2)' }}
                animate={{ rotate: -360 }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'linear' }}
              />
            </>
          )}
        </AnimatePresence>
      </button>

      {/* Status label */}
      <AnimatePresence mode="wait">
        <motion.div
          key={status}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="text-center"
        >
          <span
            className="text-sm font-medium"
            style={{ color: status === 'error' ? '#FF4D4D' : status === 'success' ? '#00D69B' : '#899A90' }}
          >
            {config.label}
          </span>
          {status === 'idle' && (
            <p className="mt-0.5 text-xs text-text-muted">or type below</p>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
