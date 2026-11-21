import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  glow?: 'lime' | 'emerald' | 'cyan' | 'none';
  variant?: 'default' | 'elevated' | 'bordered';
}

export function Card({ className, glow = 'none', variant = 'default', ...props }: CardProps) {
  return (
    <div
      className={cn(
        'rounded-2xl p-5 transition-all duration-200',
        variant === 'default' && 'glass-panel',
        variant === 'elevated' && 'bg-surface-2 border border-border-bright shadow-panel',
        variant === 'bordered' && 'bg-transparent border border-border hover:border-border-bright',
        glow === 'lime' && 'shadow-glow-lime',
        glow === 'emerald' && 'shadow-glow-emerald',
        glow === 'cyan' && 'shadow-glow-cyan',
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('flex items-center justify-between mb-1', className)} {...props} />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3 className={cn('font-display text-sm font-semibold text-text-secondary', className)} {...props} />
  );
}

export function CardValue({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={cn('font-display text-2xl font-bold text-text-primary tracking-tight', className)} {...props} />
  );
}
