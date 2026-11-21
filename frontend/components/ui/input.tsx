import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  label?: string;
  error?: string;
  prefix?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, prefix, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-text-secondary">
            {label}
          </label>
        )}
        <div className="relative">
          {prefix && (
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full rounded-xl bg-surface border border-border',
              'px-4 py-3 text-sm text-text-primary placeholder:text-text-muted',
              'transition-all duration-150 outline-none',
              'hover:border-border-bright',
              'focus:border-primary/50 focus:bg-surface-2 focus:ring-1 focus:ring-primary/20',
              prefix && 'pl-10',
              error && 'border-danger/50 focus:border-danger/70 focus:ring-danger/20',
              className,
            )}
            {...props}
          />
        </div>
        {error && <p className="mt-1.5 text-xs text-danger">{error}</p>}
      </div>
    );
  },
);

Input.displayName = 'Input';
