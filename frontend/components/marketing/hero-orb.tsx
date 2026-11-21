'use client';

import { motion } from 'framer-motion';

export function HeroOrb() {
  return (
    <div className="relative flex items-center justify-center" style={{ width: 320, height: 320 }}>
      {/* Outermost ambient glow */}
      <div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(199,244,58,0.08) 0%, transparent 70%)',
          transform: 'scale(1.8)',
        }}
      />

      {/* Rotating outer ring */}
      <motion.div
        className="absolute rounded-full border border-primary/10"
        style={{ width: 280, height: 280 }}
        animate={{ rotate: 360 }}
        transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
      >
        {/* Ring dot markers */}
        {[0, 60, 120, 180, 240, 300].map((deg) => (
          <div
            key={deg}
            className="absolute w-1.5 h-1.5 rounded-full bg-primary/40"
            style={{
              top: '50%',
              left: '50%',
              transform: `rotate(${deg}deg) translateX(138px) translateY(-50%)`,
            }}
          />
        ))}
      </motion.div>

      {/* Counter-rotating middle ring */}
      <motion.div
        className="absolute rounded-full border border-emerald/10"
        style={{ width: 220, height: 220 }}
        animate={{ rotate: -360 }}
        transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      >
        {[0, 90, 180, 270].map((deg) => (
          <div
            key={deg}
            className="absolute w-1 h-1 rounded-full bg-emerald/50"
            style={{
              top: '50%',
              left: '50%',
              transform: `rotate(${deg}deg) translateX(108px) translateY(-50%)`,
            }}
          />
        ))}
      </motion.div>

      {/* Pulsing rings */}
      {[0, 0.6, 1.2].map((delay) => (
        <motion.div
          key={delay}
          className="absolute rounded-full border border-primary/15"
          style={{ width: 160, height: 160 }}
          animate={{ scale: [1, 1.5, 1.5], opacity: [0.4, 0, 0] }}
          transition={{ duration: 2.5, delay, repeat: Infinity, ease: 'easeOut' }}
        />
      ))}

      {/* Inner glow core */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: 130,
          height: 130,
          background: 'radial-gradient(ellipse at 40% 40%, rgba(0,214,155,0.4) 0%, rgba(199,244,58,0.2) 40%, transparent 70%)',
          filter: 'blur(8px)',
        }}
        animate={{ scale: [1, 1.08, 1], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      />

      {/* Core orb */}
      <motion.div
        className="relative z-10 flex items-center justify-center rounded-full"
        style={{
          width: 100,
          height: 100,
          background: 'radial-gradient(ellipse at 35% 35%, rgba(199,244,58,0.9) 0%, rgba(0,214,155,0.7) 40%, rgba(38,230,219,0.5) 70%, transparent 100%)',
          boxShadow: '0 0 40px rgba(199,244,58,0.5), 0 0 80px rgba(0,214,155,0.2), inset 0 1px 0 rgba(255,255,255,0.3)',
        }}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
      >
        {/* Inner reflection */}
        <div
          className="absolute rounded-full"
          style={{
            width: 40,
            height: 40,
            top: 10,
            left: 15,
            background: 'radial-gradient(ellipse, rgba(255,255,255,0.4) 0%, transparent 70%)',
            filter: 'blur(6px)',
          }}
        />
        {/* Mic icon */}
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="rgba(5,9,7,0.9)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
          <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
          <line x1="12" y1="19" x2="12" y2="23"/>
          <line x1="8" y1="23" x2="16" y2="23"/>
        </svg>
      </motion.div>

      {/* Scan line effect */}
      <div
        className="absolute rounded-full overflow-hidden pointer-events-none"
        style={{ width: 100, height: 100 }}
      >
        <motion.div
          className="absolute inset-x-0 h-px"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)' }}
          animate={{ top: ['0%', '100%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    </div>
  );
}
