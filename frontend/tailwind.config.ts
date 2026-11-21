import type { Config } from 'tailwindcss';

/**
 * FinSphere Voice — cinematic dark, holographic green design language.
 * Master prompt colors: deep black bg, neon lime, emerald, electric cyan.
 */
const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}', './features/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        background:   '#050907',
        'bg-secondary': '#0A1510',
        surface:      '#101C17',
        'surface-2':  '#152118',
        'surface-3':  '#1A2920',

        // Primary neon lime
        primary:      '#C7F43A',
        'primary-dim': '#8FB82A',

        // Emerald
        emerald:      '#00D69B',
        'emerald-dim': '#009B70',

        // Electric cyan
        cyan:         '#26E6DB',
        'cyan-dim':   '#1AADA4',

        // Text
        'text-primary':   '#F4F7F3',
        'text-secondary': '#899A90',
        'text-muted':     '#4A5A50',

        // Semantic
        danger:   '#FF4D4D',
        warning:  '#FFB547',
        success:  '#00D69B',

        border:   'rgba(199,244,58,0.08)',
        'border-bright': 'rgba(199,244,58,0.2)',
      },
      fontFamily: {
        display: ['var(--font-display)', 'sans-serif'],
        body:    ['var(--font-body)', 'sans-serif'],
        mono:    ['var(--font-mono)', 'monospace'],
      },
      boxShadow: {
        'glow-lime':    '0 0 40px rgba(199,244,58,0.25), 0 0 80px rgba(199,244,58,0.08)',
        'glow-lime-sm': '0 0 20px rgba(199,244,58,0.2)',
        'glow-emerald': '0 0 40px rgba(0,214,155,0.3), 0 0 80px rgba(0,214,155,0.1)',
        'glow-cyan':    '0 0 40px rgba(38,230,219,0.3)',
        'glow-sm':      '0 0 20px rgba(199,244,58,0.15)',
        'glass':        'inset 0 1px 0 rgba(255,255,255,0.05), 0 4px 24px rgba(0,0,0,0.4)',
        'panel':        '0 8px 32px rgba(0,0,0,0.5), inset 0 1px 0 rgba(199,244,58,0.05)',
      },
      animation: {
        'pulse-slow':   'pulse 3s cubic-bezier(0.4,0,0.6,1) infinite',
        'pulse-fast':   'pulse 1s cubic-bezier(0.4,0,0.6,1) infinite',
        float:          'float 6s ease-in-out infinite',
        'float-slow':   'float 9s ease-in-out infinite',
        'spin-slow':    'spin 8s linear infinite',
        'spin-reverse': 'spinReverse 6s linear infinite',
        shimmer:        'shimmer 2s linear infinite',
        'fade-in':      'fadeIn 0.4s ease forwards',
        'slide-up':     'slideUp 0.4s ease forwards',
        'orb-idle':     'orbIdle 4s ease-in-out infinite',
        'orb-listen':   'orbListen 1.2s ease-in-out infinite',
        'ring-expand':  'ringExpand 2s ease-out infinite',
        'scan-line':    'scanLine 3s linear infinite',
        'number-tick':  'numberTick 0.3s ease-out forwards',
        'gradient-shift': 'gradientShift 8s ease infinite',
      },
      keyframes: {
        float: {
          '0%,100%': { transform: 'translateY(0px)' },
          '50%':     { transform: 'translateY(-14px)' },
        },
        spinReverse: {
          from: { transform: 'rotate(360deg)' },
          to:   { transform: 'rotate(0deg)' },
        },
        shimmer: {
          '0%':   { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to:   { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        orbIdle: {
          '0%,100%': { transform: 'scale(1)',    opacity: '0.8' },
          '50%':     { transform: 'scale(1.04)', opacity: '1'   },
        },
        orbListen: {
          '0%,100%': { transform: 'scale(1)' },
          '50%':     { transform: 'scale(1.12)' },
        },
        ringExpand: {
          '0%':   { transform: 'scale(1)',   opacity: '0.6' },
          '100%': { transform: 'scale(1.8)', opacity: '0'   },
        },
        scanLine: {
          '0%':   { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        numberTick: {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to:   { opacity: '1', transform: 'translateY(0)'   },
        },
        gradientShift: {
          '0%,100%': { backgroundPosition: '0% 50%'   },
          '50%':     { backgroundPosition: '100% 50%' },
        },
      },
      backgroundImage: {
        'grid-pattern': `linear-gradient(rgba(199,244,58,0.03) 1px, transparent 1px),
                         linear-gradient(90deg, rgba(199,244,58,0.03) 1px, transparent 1px)`,
        'radial-lime':    'radial-gradient(ellipse at center, rgba(199,244,58,0.15) 0%, transparent 70%)',
        'radial-emerald': 'radial-gradient(ellipse at center, rgba(0,214,155,0.15) 0%, transparent 70%)',
        'radial-cyan':    'radial-gradient(ellipse at center, rgba(38,230,219,0.15) 0%, transparent 70%)',
        'hero-gradient':  'radial-gradient(ellipse 80% 60% at 50% 40%, rgba(199,244,58,0.08) 0%, transparent 60%)',
        'card-gradient':  'linear-gradient(135deg, rgba(21,33,24,0.9) 0%, rgba(10,21,16,0.95) 100%)',
      },
      backgroundSize: {
        'grid': '40px 40px',
        '300%': '300%',
      },
      backdropBlur: {
        xs: '2px',
        '2xl': '40px',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
        '4xl': '2rem',
      },
    },
  },
  plugins: [],
};

export default config;
