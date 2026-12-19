import React, { useState } from 'react';
import { Menu, Moon, Sun, X, Check, Circle, Minus, AlertTriangle } from 'lucide-react';
import { navigate } from '../lib/router';
import type { CheckStatus, ReviewOutcome } from '../lib/types';
import { useApp } from './AppContext';

export function BrandMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M4 9.5L12 16.5L20 9.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 5.5L12 10.5L17.5 5.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.6" />
    </svg>
  );
}

export function AppLink({
  href,
  children,
  className = '',
  onClick,
  ariaLabel,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
}) {
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    if (href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) return;
    e.preventDefault();
    onClick?.();
    navigate(href);
  };
  return (
    <a href={href} onClick={handleClick} className={className} aria-label={ariaLabel}>
      {children}
    </a>
  );
}

export function StatusLabel({ status, stale }: { status: CheckStatus; stale?: boolean }) {
  if (stale) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#92400E] dark:text-[#FBBF24] whitespace-nowrap">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Stale</span>
      </span>
    );
  }
  switch (status) {
    case 'verified':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] whitespace-nowrap">
          <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>Verified</span>
        </span>
      );
    case 'failed':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#3545E8] dark:text-[#8B96FF] whitespace-nowrap">
          <X className="w-3.5 h-3.5 shrink-0" strokeWidth={2.75} aria-hidden="true" />
          <span>Failed</span>
        </span>
      );
    case 'not_applicable':
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#46485E] dark:text-[#B6B9D1] whitespace-nowrap">
          <Minus className="w-3.5 h-3.5 shrink-0" strokeWidth={2.5} aria-hidden="true" />
          <span>N/A</span>
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[#46485E] dark:text-[#B6B9D1] whitespace-nowrap">
          <Circle className="w-3 h-3 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span>Pending</span>
        </span>
      );
  }
}

export function OutcomeLabel({ outcome, large = false }: { outcome: ReviewOutcome; large?: boolean }) {
  const size = large ? 'text-2xl sm:text-3xl font-bold font-display' : 'text-sm font-semibold';
  if (outcome === 'Blocked') {
    return (
      <span className={`inline-flex items-center gap-2 ${size} text-[#101128] dark:text-[#FAF9F5]`}>
        <X className={large ? 'w-6 h-6 text-[#3545E8] dark:text-[#8B96FF]' : 'w-4 h-4 text-[#3545E8] dark:text-[#8B96FF]'} strokeWidth={2.75} aria-hidden="true" />
        <span>Blocked</span>
      </span>
    );
  }
  if (outcome === 'Ready for human sign-off') {
    return (
      <span className={`inline-flex items-center gap-2 ${size} text-[#101128] dark:text-[#FAF9F5]`}>
        <Check className={large ? 'w-6 h-6 text-[#3545E8] dark:text-[#8B96FF]' : 'w-4 h-4 text-[#3545E8] dark:text-[#8B96FF]'} strokeWidth={2.5} aria-hidden="true" />
        <span>Ready for human sign-off</span>
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center gap-2 ${size} text-[#46485E] dark:text-[#B6B9D1]`}>
      <Circle className={large ? 'w-5 h-5' : 'w-3.5 h-3.5'} strokeWidth={2.2} aria-hidden="true" />
      <span>Incomplete</span>
    </span>
  );
}

export function Breadcrumbs({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-[#46485E] dark:text-[#B6B9D1] mb-6 no-print">
      <ol className="flex flex-wrap items-center gap-2">
        {items.map((item, idx) => (
          <li key={`${item.label}-${idx}`} className="flex items-center gap-2">
            {idx > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <AppLink href={item.href} className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">
                {item.label}
              </AppLink>
            ) : (
              <span className="text-[#101128] dark:text-[#FAF9F5] font-medium">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SiteHeader({ currentPath }: { currentPath: string }) {
  const { user, profile } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: 'Product', href: '/product' },
    { label: 'Features', href: '/features' },
    { label: 'How it works', href: '/how-it-works' },
    { label: 'Sample report', href: '/demo' },
    { label: 'Pricing', href: '/pricing' },
  ];

  const isActive = (href: string) => currentPath === href || currentPath.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F5]/95 dark:bg-[#0B0C1C]/95 backdrop-blur border-b border-[#DCDAD0] dark:border-[#262947] no-print">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <AppLink
          href="/"
          className="inline-flex items-center gap-2 font-display text-lg font-bold tracking-tight text-[#101128] dark:text-[#FAF9F5] whitespace-nowrap shrink-0"
        >
          <BrandMark className="w-5 h-5 text-[#3545E8] dark:text-[#7684FF]" />
          <span>ShipCheck</span>
        </AppLink>

        {/* Zone 2: 5 clean single-line nav links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-7">
          {navItems.map((item) => (
            <AppLink
              key={item.href}
              href={item.href}
              className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
                isActive(item.href)
                  ? 'text-[#3545E8] dark:text-[#8B96FF] underline'
                  : 'text-[#46485E] dark:text-[#B6B9D1] hover:text-[#101128] dark:hover:text-[#FAF9F5]'
              }`}
            >
              {item.label}
            </AppLink>
          ))}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <AppLink
              href="/projects"
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {profile?.displayName ? `Dashboard` : 'Projects'}
            </AppLink>
          ) : (
            <AppLink
              href="/auth?next=/projects/new"
              className="hidden sm:inline-flex items-center justify-center h-10 px-4 rounded-lg bg-[#3545E8] hover:bg-[#2836C9] text-[#FAF9F5] text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Connect GitHub
            </AppLink>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-[#101128] dark:text-[#FAF9F5]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#DCDAD0] dark:border-[#262947] bg-[#FAF9F5] dark:bg-[#0B0C1C] px-4 py-5">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {navItems.map((item) => (
              <AppLink
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`py-3 px-2 text-base font-medium rounded-lg ${
                  isActive(item.href)
                    ? 'text-[#3545E8] dark:text-[#8B96FF] bg-[#F2F1EB] dark:bg-[#181B36]'
                    : 'text-[#101128] dark:text-[#FAF9F5]'
                }`}
              >
                {item.label}
              </AppLink>
            ))}
            <div className="my-2 border-t border-[#DCDAD0] dark:border-[#262947]" />
            {[
              { label: 'Integrations', href: '/integrations' },
              { label: 'Documentation', href: '/docs' },
              { label: 'Help & setup', href: '/help' },
              { label: 'Security', href: '/security' },
              { label: 'About', href: '/about' },
              { label: 'FAQ', href: '/faq' },
              { label: 'Contact', href: '/contact' },
            ].map((item) => (
              <AppLink
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="py-2.5 px-2 text-sm text-[#46485E] dark:text-[#B6B9D1]"
              >
                {item.label}
              </AppLink>
            ))}
            <div className="pt-4">
              <AppLink
                href={user ? '/projects' : '/auth?next=/projects/new'}
                onClick={() => setMobileOpen(false)}
                className="w-full h-11 inline-flex items-center justify-center rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold"
              >
                {user ? 'Open dashboard' : 'Connect GitHub'}
              </AppLink>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

export function SiteFooter() {
  const { theme, toggleTheme } = useApp();

  return (
    <footer className="border-t border-[#DCDAD0] dark:border-[#262947] bg-[#F2F1EB] dark:bg-[#0B0C1C] mt-20 no-print">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-10">
          <div className="col-span-2 sm:col-span-4 lg:col-span-1">
            <AppLink
              href="/"
              className="inline-flex items-center gap-2 font-display text-lg font-bold text-[#101128] dark:text-[#FAF9F5]"
            >
              <BrandMark className="w-5 h-5 text-[#3545E8] dark:text-[#7684FF]" />
              <span>ShipCheck</span>
            </AppLink>
            <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1] max-w-[26ch]">
              Evidence-backed release review for teams shipping through GitHub.
            </p>
            <button
              type="button"
              onClick={toggleTheme}
              className="mt-5 inline-flex items-center gap-2 h-9 px-3 rounded-lg border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] text-xs font-medium text-[#101128] dark:text-[#FAF9F5] hover:border-[#3545E8]"
            >
              {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
              <span>{theme === 'light' ? 'Dark theme' : 'Light theme'}</span>
            </button>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-3">Product</h3>
            <ul className="space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              <li><AppLink href="/product" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Overview</AppLink></li>
              <li><AppLink href="/features" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Features</AppLink></li>
              <li><AppLink href="/how-it-works" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">How it works</AppLink></li>
              <li><AppLink href="/integrations" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Integrations</AppLink></li>
              <li><AppLink href="/integrations/github" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">GitHub integration</AppLink></li>
              <li><AppLink href="/demo" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Sample report</AppLink></li>
              <li><AppLink href="/pricing" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Pricing</AppLink></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-3">Resources</h3>
            <ul className="space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              <li><AppLink href="/docs" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Documentation</AppLink></li>
              <li><AppLink href="/help" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Help center</AppLink></li>
              <li><AppLink href="/faq" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">FAQ</AppLink></li>
              <li><AppLink href="/about" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">About ShipCheck</AppLink></li>
              <li><AppLink href="/contact" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Contact</AppLink></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-3">Account</h3>
            <ul className="space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              <li><AppLink href="/auth" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Sign in</AppLink></li>
              <li><AppLink href="/projects" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Projects dashboard</AppLink></li>
              <li><AppLink href="/settings/integrations" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Integration hub</AppLink></li>
              <li><AppLink href="/settings/billing" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Usage &amp; billing</AppLink></li>
              <li><AppLink href="/settings/account" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Account settings</AppLink></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-[#101128] dark:text-[#FAF9F5] mb-3">Trust &amp; Legal</h3>
            <ul className="space-y-2.5 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              <li><AppLink href="/security" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Security</AppLink></li>
              <li><AppLink href="/privacy" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Privacy notice</AppLink></li>
              <li><AppLink href="/terms" className="hover:text-[#101128] dark:hover:text-[#FAF9F5] hover:underline">Terms of service</AppLink></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#DCDAD0] dark:border-[#262947] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#46485E] dark:text-[#B6B9D1]">
          <p>© {new Date().getFullYear()} ShipCheck. Read-only release review platform. Catalog version 1.2.</p>
          <p>Static checks never replace executed runtime, security, or production tests.</p>
        </div>
      </div>
    </footer>
  );
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF9F5] dark:bg-[#0B0C1C] text-[#101128] dark:text-[#FAF9F5] flex items-center justify-center px-6">
          <div className="max-w-md w-full border border-[#DCDAD0] dark:border-[#262947] bg-[#FFFFFF] dark:bg-[#12142B] rounded-xl p-8">
            <h1 className="font-display text-2xl font-bold">Something went wrong</h1>
            <p className="mt-3 text-sm text-[#46485E] dark:text-[#B6B9D1]">
              The page hit a runtime error. Your saved reviews remain intact.
            </p>
            <p className="mt-3 font-mono text-xs text-[#46485E] dark:text-[#B6B9D1] break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="h-10 px-4 rounded-lg bg-[#3545E8] text-[#FAF9F5] text-sm font-semibold"
              >
                Reload page
              </button>
              <a
                href="/"
                className="h-10 px-4 inline-flex items-center rounded-lg border border-[#DCDAD0] dark:border-[#262947] text-sm font-medium"
              >
                Return home
              </a>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
