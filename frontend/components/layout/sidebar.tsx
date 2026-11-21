'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  LayoutDashboard,
  Mic,
  BookOpen,
  Users,
  FileText,
  BarChart3,
  Bot,
  Home,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { Logo } from '@/components/ui/logo';

const navItems = [
  { href: '/voice',     label: 'Voice',       icon: Mic,             color: 'emerald' },
  { href: '/dashboard', label: 'Dashboard',   icon: LayoutDashboard, color: 'primary' },
  { href: '/ledger',    label: 'Ledger',      icon: BookOpen,        color: 'cyan'    },
  { href: '/customers', label: 'Customers',   icon: Users,           color: 'primary' },
  { href: '/invoices',  label: 'Invoices',    icon: FileText,        color: 'emerald' },
  { href: '/insights',  label: 'Insights',    icon: BarChart3,       color: 'cyan'    },
  { href: '/agent',     label: 'Agent',       icon: Bot,             color: 'primary' },
  { href: '/family',    label: 'Family',      icon: Home,            color: 'emerald' },
  { href: '/settings',  label: 'Settings',    icon: Settings,        color: 'cyan'    },
];

const colorClasses: Record<string, string> = {
  primary: 'text-primary',
  emerald: 'text-emerald',
  cyan:    'text-cyan',
};

const activeBgClasses: Record<string, string> = {
  primary: 'bg-primary/10 border-primary/20',
  emerald: 'bg-emerald/10 border-emerald/20',
  cyan:    'bg-cyan/10 border-cyan/20',
};

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <>
      {/* Desktop sidebar */}
      <motion.aside
        animate={{ width: collapsed ? 72 : 240 }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className="hidden lg:flex h-screen flex-col border-r border-border bg-background/80 backdrop-blur-xl flex-shrink-0 relative z-20"
      >
        {/* Logo */}
        <div className={cn('flex items-center gap-2 px-4 py-5 border-b border-border flex-shrink-0', collapsed && 'justify-center px-0')}>
          {!collapsed ? (
            <Logo variant="wordmark" size="sm" href="/dashboard" />
          ) : (
            <Logo variant="icon" size="sm" href="/dashboard" />
          )}
        </div>

        {/* Nav items */}
        <nav className="flex flex-1 flex-col gap-1 p-3 overflow-y-auto no-scrollbar">
          {navItems.map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                className={cn(
                  'relative flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-150 group',
                  active
                    ? `${activeBgClasses[item.color]} border-opacity-100`
                    : 'border-transparent hover:bg-surface/80 hover:border-border',
                  collapsed && 'justify-center px-0',
                )}
              >
                {active && (
                  <motion.div
                    layoutId="sidebar-active"
                    className={cn('absolute inset-0 rounded-xl', activeBgClasses[item.color])}
                    transition={{ type: 'spring', stiffness: 500, damping: 40 }}
                  />
                )}
                <item.icon
                  size={18}
                  className={cn(
                    'relative z-10 flex-shrink-0 transition-colors',
                    active ? colorClasses[item.color] : 'text-text-muted group-hover:text-text-secondary',
                  )}
                />
                {!collapsed && (
                  <span className={cn('relative z-10 transition-colors', active ? 'text-text-primary' : 'text-text-secondary group-hover:text-text-primary')}>
                    {item.label}
                  </span>
                )}
                {active && !collapsed && (
                  <div className={cn('absolute right-2 w-1.5 h-1.5 rounded-full flex-shrink-0', colorClasses[item.color].replace('text-', 'bg-'))} />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse toggle */}
        <div className="p-3 border-t border-border flex-shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={cn(
              'flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs text-text-muted hover:text-text-secondary hover:bg-surface/50 transition-colors',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? <ChevronRight size={15} /> : <><ChevronLeft size={15} /><span>Collapse</span></>}
          </button>
        </div>
      </motion.aside>

      {/* Mobile bottom nav */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-background/90 backdrop-blur-xl border-t border-border">
        <div className="flex items-center justify-around px-2 py-2">
          {navItems.slice(0, 5).map((item) => {
            const active = pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium transition-colors',
                  active ? colorClasses[item.color] : 'text-text-muted',
                )}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
