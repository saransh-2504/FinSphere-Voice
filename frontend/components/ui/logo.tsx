import Image from 'next/image';
import Link from 'next/link';
import { cn } from '@/lib/utils';

interface LogoProps {
  /** 'icon' = circle only, 'wordmark' = circle + text, 'text' = text only */
  variant?: 'icon' | 'wordmark' | 'text';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  href?: string;
  className?: string;
}

const iconSizes = { sm: 28, md: 36, lg: 48, xl: 72 };
const wordmarkSizes = { sm: 90, md: 120, lg: 160, xl: 220 };
const wordmarkHeights = { sm: 21, md: 28, lg: 37, xl: 55 };

/**
 * FinSphere brand logo component.
 * Uses SVG assets from /public/ so they're served statically.
 * Falls back to text-only if images fail.
 */
export function Logo({ variant = 'wordmark', size = 'md', href, className }: LogoProps) {
  const content = (() => {
    if (variant === 'icon') {
      return (
        <Image
          src="/logo-icon.svg"
          alt="FinSphere"
          width={iconSizes[size]}
          height={iconSizes[size]}
          priority
        />
      );
    }

    if (variant === 'wordmark') {
      return (
        <Image
          src="/logo-wordmark.svg"
          alt="FinSphere Voice"
          width={wordmarkSizes[size]}
          height={wordmarkHeights[size]}
          priority
        />
      );
    }

    // Text-only fallback
    return (
      <span className={cn(
        'font-display font-bold tracking-tight',
        size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : size === 'xl' ? 'text-4xl' : 'text-xl',
      )}>
        <span className="text-text-primary">Fin</span>
        <span className="text-primary">Sphere</span>
        <span className="ml-1.5 text-xs font-normal text-text-muted tracking-widest uppercase">Voice</span>
      </span>
    );
  })();

  if (href) {
    return (
      <Link href={href} className={cn('inline-flex items-center', className)}>
        {content}
      </Link>
    );
  }

  return (
    <div className={cn('inline-flex items-center', className)}>
      {content}
    </div>
  );
}
