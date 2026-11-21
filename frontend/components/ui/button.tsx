'use client';

import { forwardRef } from 'react';
import { motion, type HTMLMotionProps } from 'framer-motion';
import { cn } from '@/lib/utils';

type Variant = 'primary' | 'emerald' | 'cyan' | 'secondary' | 'ghost' | 'danger' | 'outline';
type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  children?: React.ReactNode;
  glow?: boolean;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-primary text-background font-bold hover:bg-[#d8ff50] shadow-glow-lime-sm',
  emerald:
    'bg-emerald text-background font-bold hover:bg-[#00ebb0] shadow-glow-emerald',
  cyan:
    'bg-cyan text-background font-bold hover:bg-[#40ffee] shadow-glow-cyan',
  secondary:
    'bg-surface-2 text-text-primary border border-border hover:border-border-bright hover:bg-surface-3',
  ghost:
    'bg-transparent text-text-secondary hover:text-text-primary hover:bg-surface/50',
  danger:
    'bg-danger/90 text-white hover:bg-danger border border-danger/30',
  outline:
    'bg-transparent border border-primary/40 text-primary hover:bg-primary/10 hover:border-primary/70',
};

const sizeClasses: Record<Size, string> = {
  xs: 'px-2.5 py-1    text-xs  rounded-lg  gap-1',
  sm: 'px-3.5 py-1.5  text-sm  rounded-xl  gap-1.5',
  md: 'px-5   py-2.5  text-sm  rounded-xl  gap-2',
  lg: 'px-7   py-3.5  text-base rounded-2xl gap-2',
  xl: 'px-9   py-4.5  text-lg  rounded-2xl gap-2.5',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      loading,
      children,
      disabled,
      glow,
      ...props
    },
    ref,
  ) => {
    return (
      <motion.button
        ref={ref}
        whileHover={{ scale: disabled || loading ? 1 : 1.02 }}
        whileTap={{ scale: disabled || loading ? 1 : 0.97 }}
        transition={{ duration: 0.12, type: 'spring', stiffness: 400, damping: 25 }}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center font-medium transition-all duration-150',
          'disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none',
          'relative overflow-hidden',
          variantClasses[variant],
          sizeClasses[size],
          glow && variant === 'primary' && 'shadow-glow-lime',
          glow && variant === 'emerald' && 'shadow-glow-emerald',
          className,
        )}
        {...props}
      >
        {loading && (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
        )}
        {children}
      </motion.button>
    );
  },
);

Button.displayName = 'Button';
