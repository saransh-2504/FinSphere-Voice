import Link from 'next/link';
import { Mic, ShieldCheck, TrendingUp, Users, FileText, Home, ArrowRight, Zap, Lock, BarChart3 } from 'lucide-react';
import { ParticleBackground } from '@/components/marketing/particle-background';
import { HeroOrb } from '@/components/marketing/hero-orb';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/ui/logo';

const features = [
  {
    icon: Mic,
    color: 'primary',
    title: 'Voice-first recording',
    desc: 'Speak naturally in Hindi, English or Hinglish. "Ramesh ko 500 udhaar diye" — recorded in seconds.',
  },
  {
    icon: Users,
    color: 'emerald',
    title: 'Smart Udhari',
    desc: 'Know exactly who owes you, how much, and for how long. Never lose track of a single rupee.',
  },
  {
    icon: TrendingUp,
    color: 'cyan',
    title: 'Real financial insights',
    desc: 'Income, expenses and cash flow computed directly from your ledger. No estimates, no guesses.',
  },
  {
    icon: FileText,
    color: 'primary',
    title: 'Invoice intelligence',
    desc: 'Capture receipts and generate invoices without re-typing every field.',
  },
  {
    icon: ShieldCheck,
    color: 'emerald',
    title: 'Permission-controlled agent',
    desc: 'An assistant that always asks before it acts. It never moves money on its own.',
  },
  {
    icon: Home,
    color: 'cyan',
    title: 'Family workspace',
    desc: 'Track household spending separately from your business, with its own workspace and members.',
  },
];

const steps = [
  { step: '01', title: 'Speak', desc: 'Say what happened — a sale, a credit, a repayment.', color: 'primary' },
  { step: '02', title: 'Review', desc: 'FinSphere shows you exactly what it understood.', color: 'emerald' },
  { step: '03', title: 'Confirm', desc: 'You approve before anything is saved. Always.', color: 'cyan' },
  { step: '04', title: 'Done', desc: 'Your ledger updates. Insights follow instantly.', color: 'primary' },
];

const colorMap: Record<string, string> = {
  primary: 'text-primary bg-primary/10 border-primary/20',
  emerald: 'text-emerald bg-emerald/10 border-emerald/20',
  cyan:    'text-cyan bg-cyan/10 border-cyan/20',
};

const glowMap: Record<string, string> = {
  primary: 'rgba(199,244,58,0.15)',
  emerald: 'rgba(0,214,155,0.15)',
  cyan:    'rgba(38,230,219,0.15)',
};

export default function LandingPage() {
  return (
    <main className="relative overflow-hidden bg-background text-text-primary">

      {/* ── Navigation ───────────────────────────────── */}
      <nav className="relative z-20 mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <Logo variant="wordmark" size="sm" href="/" />
        <div className="hidden sm:flex items-center gap-6 text-sm text-text-secondary">
          <a href="#how-it-works" className="hover:text-text-primary transition-colors">How it works</a>
          <a href="#features" className="hover:text-text-primary transition-colors">Features</a>
          <a href="#security" className="hover:text-text-primary transition-colors">Security</a>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button variant="ghost" size="sm">Log in</Button>
          </Link>
          <Link href="/signup">
            <Button variant="primary" size="sm">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* ── Hero ─────────────────────────────────────── */}
      <section className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 pb-20 pt-10 text-center overflow-hidden">
        {/* Background elements */}
        <div className="absolute inset-0 bg-grid opacity-50" />
        <div className="absolute inset-0 pointer-events-none">
          <ParticleBackground count={50} />
        </div>
        {/* Radial glow behind orb */}
        <div
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
          style={{
            width: 600,
            height: 600,
            background: 'radial-gradient(ellipse at center, rgba(199,244,58,0.07) 0%, rgba(0,214,155,0.04) 40%, transparent 70%)',
          }}
        />

        {/* Badge */}
        <div className="relative z-10 mb-8 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
          <Zap size={12} className="fill-primary" />
          Voice-first financial OS for Indian businesses
        </div>

        {/* Headline */}
        <h1 className="relative z-10 max-w-4xl font-display text-5xl font-extrabold leading-tight tracking-tight sm:text-7xl">
          Your Business.
          <br />
          <span className="gradient-text">Your Money. Your Voice.</span>
        </h1>

        <p className="relative z-10 mt-6 max-w-2xl text-lg text-text-secondary leading-relaxed">
          Manage finances, track every transaction and understand your business —
          simply by speaking. Built for kirana shops, traders and families across India.
        </p>

        {/* CTAs */}
        <div className="relative z-10 mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link href="/signup">
            <Button variant="primary" size="lg" glow>
              <Mic size={18} /> Start Talking
              <ArrowRight size={16} className="ml-1" />
            </Button>
          </Link>
          <a href="#how-it-works">
            <Button variant="secondary" size="lg">
              Explore FinSphere
            </Button>
          </a>
        </div>

        {/* Hero orb */}
        <div className="relative z-10 mt-16">
          <HeroOrb />
        </div>

        {/* Stats strip */}
        <div className="relative z-10 mt-16 flex flex-wrap items-center justify-center gap-10 text-center">
          {[
            { value: '< 2s', label: 'Transaction recorded' },
            { value: '100%', label: 'User confirms first' },
            { value: '₹0', label: 'Hidden fees' },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-display text-3xl font-bold text-primary">{stat.value}</p>
              <p className="mt-1 text-sm text-text-secondary">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Problem ──────────────────────────────────── */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-28">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-primary">The Problem</p>
            <h2 className="font-display text-4xl font-bold leading-tight">
              Financial tracking is{' '}
              <span className="text-text-secondary line-through">complicated.</span>
              <br />
              It doesn&apos;t have to be.
            </h2>
            <p className="mt-6 text-text-secondary leading-relaxed">
              Most small business owners track udhaar in notebooks, lose receipts, forget
              who paid and who didn&apos;t. Spreadsheets are too slow. Accounting software is
              too complex. There has to be a better way.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-4">
            {[
              { text: 'Lost notebooks with customer balances', strike: true },
              { text: 'Forgotten udhaar after months', strike: true },
              { text: 'Manual spreadsheet entries', strike: true },
              { text: 'Voice-recorded in 2 seconds ✓', strike: false, highlight: true },
            ].map((item) => (
              <div
                key={item.text}
                className={`flex items-center gap-3 rounded-xl border p-4 ${
                  item.highlight
                    ? 'border-primary/30 bg-primary/5'
                    : 'border-border bg-surface/50'
                }`}
              >
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${item.highlight ? 'bg-primary' : 'bg-text-muted'}`} />
                <span className={`text-sm ${item.strike ? 'line-through text-text-muted' : item.highlight ? 'text-primary font-medium' : 'text-text-secondary'}`}>
                  {item.text}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────── */}
      <section id="how-it-works" className="relative z-10 py-28 overflow-hidden">
        <div className="absolute inset-0 bg-bg-secondary" />
        <div className="absolute inset-0 bg-grid opacity-30" />
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="text-center mb-16">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-emerald">How It Works</p>
            <h2 className="font-display text-4xl font-bold">Speak. Understand. Confirm. Record.</h2>
            <p className="mt-4 text-text-secondary max-w-xl mx-auto">
              Every voice transaction follows this exact flow — no shortcuts, no auto-commits.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, i) => (
              <div key={step.step} className="relative">
                {i < steps.length - 1 && (
                  <div className="hidden lg:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-border-bright to-transparent z-0" />
                )}
                <div className="relative z-10 glass-panel rounded-2xl p-6 h-full">
                  <div className={`inline-flex items-center justify-center w-12 h-12 rounded-xl border ${colorMap[step.color]} mb-4`}>
                    <span className="font-mono text-sm font-bold">{step.step}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold mb-2">{step.title}</h3>
                  <p className="text-sm text-text-secondary">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ─────────────────────────────────── */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl px-6 py-28">
        <div className="text-center mb-16">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-cyan">Features</p>
          <h2 className="font-display text-4xl font-bold">Built for real businesses, not demos</h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="group glass-panel rounded-2xl p-6 transition-all duration-300 hover:border-border-bright cursor-default"
              style={{ '--glow-color': glowMap[feature.color] } as React.CSSProperties}
            >
              <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl border mb-4 ${colorMap[feature.color]}`}>
                <feature.icon size={20} />
              </div>
              <h3 className="font-display text-base font-bold mb-2 group-hover:text-primary transition-colors">
                {feature.title}
              </h3>
              <p className="text-sm text-text-secondary leading-relaxed">{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Smart Udhari ─────────────────────────────── */}
      <section className="relative z-10 py-28 overflow-hidden">
        <div className="absolute inset-0 bg-bg-secondary" />
        <div className="absolute right-0 top-0 w-1/2 h-full pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at right top, rgba(0,214,155,0.06) 0%, transparent 60%)' }} />
        <div className="relative mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 items-center">
            <div>
              <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-emerald">Smart Udhari</p>
              <h2 className="font-display text-4xl font-bold leading-tight">
                Know exactly who owes you,<br />
                <span className="text-neon-emerald">before they forget.</span>
              </h2>
              <p className="mt-6 text-text-secondary leading-relaxed">
                Every credit entry, every repayment, every outstanding balance — tracked
                automatically. See risk levels, overdue amounts and repayment patterns at a glance.
              </p>
              <div className="mt-8 space-y-3">
                {['Customer-wise outstanding balances', 'Repayment history & timelines', 'Overdue alerts', 'Risk indicators based on real data'].map((item) => (
                  <div key={item} className="flex items-center gap-3 text-sm text-text-secondary">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald flex-shrink-0" />
                    {item}
                  </div>
                ))}
              </div>
            </div>
            {/* Mock Udhari card */}
            <div className="glass-panel rounded-2xl p-6 border-emerald/20 shadow-glow-emerald">
              <div className="flex items-center justify-between mb-5">
                <span className="text-sm font-medium text-text-secondary">Outstanding Udhari</span>
                <span className="text-xs text-emerald bg-emerald/10 px-2 py-0.5 rounded-full border border-emerald/20">Live data</span>
              </div>
              {[
                { name: 'Ramesh Kumar', amount: '₹4,500', days: '12 days', risk: 'low' },
                { name: 'Priya Sharma', amount: '₹12,000', days: '45 days', risk: 'med' },
                { name: 'Suresh Patel', amount: '₹2,200', days: '5 days', risk: 'low' },
              ].map((row) => (
                <div key={row.name} className="flex items-center justify-between py-3 border-b border-border last:border-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-surface-3 flex items-center justify-center text-xs font-bold text-primary">
                      {row.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-text-primary">{row.name}</p>
                      <p className="text-xs text-text-muted">{row.days} ago</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-text-primary">{row.amount}</p>
                    <div className={`text-xs ${row.risk === 'low' ? 'text-emerald' : 'text-warning'}`}>
                      {row.risk === 'low' ? '● Low risk' : '● Medium risk'}
                    </div>
                  </div>
                </div>
              ))}
              <p className="mt-3 text-center text-xs text-text-muted">Your actual data appears here after signup</p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Security ─────────────────────────────────── */}
      <section id="security" className="relative z-10 mx-auto max-w-6xl px-6 py-28">
        <div className="text-center mb-16">
          <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-primary">Privacy & Security</p>
          <h2 className="font-display text-4xl font-bold">Your data stays yours.</h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Lock, title: 'No auto-commits', desc: 'Every financial action requires your explicit confirmation. The AI never acts alone.' },
            { icon: ShieldCheck, title: 'Permission-scoped agent', desc: 'The AI assistant only has access to what you have explicitly granted.' },
            { icon: BarChart3, title: 'No fabricated data', desc: 'Every number comes from your actual ledger. We never show estimated or demo figures.' },
          ].map((item) => (
            <div key={item.title} className="glass-panel rounded-2xl p-6 border-primary/10">
              <div className="mb-4 inline-flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 text-primary">
                <item.icon size={20} />
              </div>
              <h3 className="font-display text-base font-bold mb-2">{item.title}</h3>
              <p className="text-sm text-text-secondary leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Final CTA ────────────────────────────────── */}
      <section className="relative z-10 py-28 overflow-hidden">
        <div className="absolute inset-0 bg-bg-secondary" />
        <div className="absolute inset-0 bg-grid opacity-20" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{ background: 'radial-gradient(ellipse 60% 60% at 50% 50%, rgba(199,244,58,0.07) 0%, transparent 70%)' }}
        />
        <div className="relative mx-auto max-w-3xl px-6 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
            <Zap size={12} className="fill-primary" /> Ready in under 60 seconds
          </div>
          <h2 className="font-display text-5xl font-extrabold leading-tight">
            Start managing your<br />
            <span className="gradient-text">finances by voice.</span>
          </h2>
          <p className="mt-6 text-text-secondary text-lg">
            No credit card. No complex setup. Just speak.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <Link href="/signup">
              <Button variant="primary" size="xl" glow>
                <Mic size={20} /> Create Free Account
                <ArrowRight size={18} />
              </Button>
            </Link>
            <Link href="/login">
              <Button variant="secondary" size="xl">Already have an account?</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────── */}
      <footer className="relative z-10 border-t border-border bg-background">
        <div className="mx-auto max-w-7xl px-6 py-10">
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <Logo variant="wordmark" size="sm" href="/" />
            <div className="flex gap-6 text-sm text-text-secondary">
              <Link href="/privacy" className="hover:text-text-primary transition-colors">Privacy</Link>
              <Link href="/terms" className="hover:text-text-primary transition-colors">Terms</Link>
              <Link href="/contact" className="hover:text-text-primary transition-colors">Contact</Link>
            </div>
            <p className="text-sm text-text-muted">© {new Date().getFullYear()} FinSphere. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </main>
  );
}
