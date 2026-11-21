import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'lime' | 'emerald' | 'cyan' | 'warning' | 'danger' | 'muted';

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const badgeVariants: Record<BadgeVariant, string> = {
  lime:    'bg-primary/15 text-primary border-primary/30',
  emerald: 'bg-emerald/15 text-emerald border-emerald/30',
  cyan:    'bg-cyan/15 text-cyan border-cyan/30',
  warning: 'bg-warning/15 text-warning border-warning/30',
  danger:  'bg-danger/15 text-danger border-danger/30',
  muted:   'bg-surface-3 text-text-secondary border-border',
};

export function Badge({ className, variant = 'muted', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border',
        badgeVariants[variant],
        className,
      )}
      {...props}
    />
  );
}
