import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Download, Menu, Search, X } from 'lucide-react';
import { useAnalystState } from '../hooks/useAnalystState';
import { getExtractionAudit, getOutbreakById } from '../services/surveillanceApi';
import { Breadcrumbs, TrustNotice, type BreadcrumbItem } from '../components/EditorialPrimitives';
import { ModelHealthModal } from '../components/ModelHealthModal';
import { GlobalSearchModal } from '../components/GlobalSearchModal';
import { ExportBriefModal } from '../components/ExportBriefModal';
import { OfflineBanner } from '../components/OfflineBanner';

interface NavEntry {
  to: string;
  label: string;
  end?: boolean;
  matchPrefixes?: string[];
}

const PRIMARY_NAV: NavEntry[] = [
  { to: '/', label: 'Overview', end: true },
  { to: '/atlas', label: 'Map', matchPrefixes: ['/atlas', '/map'] },
  { to: '/timeline', label: 'Timeline', matchPrefixes: ['/timeline'] },
  { to: '/forecast', label: 'Forecast', matchPrefixes: ['/forecast'] },
  { to: '/data-quality', label: 'Data Sources', matchPrefixes: ['/data-quality'] },
];

const ROUTE_LABELS: Record<string, string> = {
  '/map': 'India Outbreak Map',
  '/atlas': 'India Outbreak Map',
  '/timeline': 'Outbreak Surveillance Timeline',
  '/graph': 'Cluster Analysis',
  '/forecast': 'Forecast & Resource Demand',
  '/scenarios': 'Preparedness Scenarios',
  '/environment': 'Environment & Maharashtra Pilot',
  '/history': 'Historical Intelligence',
  '/reports': 'Public Health Story Engine',
  '/stories': 'Public Health Story Engine',
  '/evidence': 'Evidence-Based Solution Engine',
  '/palette': 'Palette Explorer',
  '/data-quality': 'Data Sources & Quality',
  '/investigation': 'Investigation Brief',
  '/print-brief': 'Printable Brief',
  '/copilot': 'Outbreak Intelligence Copilot',
  '/rrt-pack': 'Multilingual RRT Action Pack',
};

function isNavActive(entry: NavEntry, pathname: string): boolean {
  if (entry.end) return pathname === entry.to;
  if (entry.matchPrefixes) {
    return entry.matchPrefixes.some(p => pathname === p || pathname.startsWith(`${p}/`));
  }
  return pathname === entry.to || pathname.startsWith(`${entry.to}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modelHealthOpen, setModelHealthOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const { toasts, dismissToast } = useAnalystState();
  const audit = getExtractionAudit();
  const location = useLocation();

  const activeBriefMatch = location.pathname.match(/^\/investigation\/(.+)$/);
  const activeRecord = activeBriefMatch
    ? getOutbreakById(decodeURIComponent(activeBriefMatch[1]))
    : undefined;

  const breadcrumbs = useMemo<BreadcrumbItem[]>(() => {
    const p = location.pathname;
    if (p === '/') return [];
    if (p.startsWith('/investigation/') && activeRecord) {
      return [
        { label: 'Overview', to: '/' },
        { label: 'Investigation Brief', to: '/investigation' },
        { label: activeRecord.id },
      ];
    }
    const base = `/${p.split('/')[1]}`;
    const label = ROUTE_LABELS[base];
    if (!label) return [{ label: 'Overview', to: '/' }];
    return [{ label: 'Overview', to: '/' }, { label }];
  }, [location.pathname, activeRecord]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--an-canvas)] text-[var(--an-ink)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-[var(--an-brand)] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Clean Single-Row Header */}
      <header className="no-print sticky top-0 z-40 border-b border-[var(--an-border-ink)] bg-[var(--an-surface)]">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 lg:gap-6 lg:px-6">
          {/* Brand */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(v => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[10px] text-[var(--an-ink)] transition-colors hover:bg-[var(--an-sidebar)] lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <Link
              to="/"
              className="whitespace-nowrap shrink-0 font-editorial text-xl font-bold tracking-[-0.03em] text-[var(--an-brand)] transition-colors hover:text-[var(--an-brand-hover)]"
            >
              AarogyNet
            </Link>
          </div>

          {/* Primary navigation (5 clear tabs) */}
          <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
            {PRIMARY_NAV.map(item => {
              const active = isNavActive(item, location.pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`whitespace-nowrap shrink-0 border-b-2 py-[17px] font-display text-[13px] font-semibold transition-colors ${
                    active
                      ? 'border-[var(--an-brand)] text-[var(--an-brand)]'
                      : 'border-transparent text-[var(--an-ink-muted)] hover:border-[var(--an-divider)] hover:text-[var(--an-ink)]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search (Ctrl+K)"
              title="Search records & locations (Ctrl+K)"
              className="inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-2.5 text-[var(--an-ink-muted)] transition-colors hover:border-[var(--an-brand)] hover:text-[var(--an-brand)]"
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden font-mono text-[11px] text-[var(--an-ink-subtle)] xl:inline">
                ⌘K
              </span>
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="an-btn-primary h-9 px-3.5 py-0"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="max-h-[75vh] overflow-y-auto border-t border-[var(--an-border-ink)] bg-[var(--an-surface)] px-4 py-3 lg:hidden"
          >
            <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
              {PRIMARY_NAV.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={() =>
                    `flex min-h-[44px] items-center rounded-[10px] px-3 py-2 text-sm font-semibold transition-colors ${
                      isNavActive(item, location.pathname)
                        ? 'bg-[var(--an-brand-tint)] text-[var(--an-brand)]'
                        : 'text-[var(--an-ink)] hover:bg-[var(--an-sidebar)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* Nested Route Breadcrumbs */}
      <Breadcrumbs items={breadcrumbs} />

      {/* Subtle offline cached-data banner */}
      <OfflineBanner />

      {/* Main Content */}
      <main id="main-content" className="flex-1">
        {children}
      </main>

      {/* Simplified Footer */}
      <footer className="no-print mt-14 border-t border-[#14283A] bg-[#1E4D6B] px-4 py-6 text-[#F7F6F2] lg:px-6">
        <div className="mx-auto max-w-[1440px]">
          <div className="flex flex-col gap-4 border-b border-white/15 pb-5 md:flex-row md:items-center md:justify-between">
            <div>
              <Link
                to="/"
                className="font-editorial text-lg font-bold tracking-[-0.025em] text-white"
              >
                AarogyNet
              </Link>
              <p className="mt-1 max-w-md text-[13px] text-[#E6EFF4]">
                Simple outbreak surveillance dashboard based on IDSP weekly bulletins.
              </p>
            </div>

            <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#E6EFF4]">
              {PRIMARY_NAV.map(item => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="underline-offset-2 hover:text-white hover:underline"
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="mt-4 flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
            <div className="max-w-2xl">
              <TrustNotice compact inverted />
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#E6EFF4]">
              <span className="font-mono text-[12px] tabular-nums text-white">
                IDSP Wk 1–8 · {audit.recordsExtracted} records
              </span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <button
                type="button"
                onClick={() => setModelHealthOpen(true)}
                className="font-display font-semibold text-white underline-offset-2 hover:underline"
              >
                Audit
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Essential Global Modals */}
      <ModelHealthModal open={modelHealthOpen} onClose={() => setModelHealthOpen(false)} />
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
      <ExportBriefModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        activeRecord={activeRecord}
      />

      {/* Toast stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-[60] flex max-w-sm flex-col gap-2"
        >
          {toasts.map(t => (
            <div
              key={t.id}
              className={`flex items-start justify-between gap-3 rounded border px-4 py-2.5 text-xs font-medium shadow-md ${
                t.tone === 'error'
                  ? 'border-[#D9AEB2] bg-[#F9E7E9] text-[#881C24]'
                  : t.tone === 'success'
                    ? 'border-[#B5D4CE] bg-[#E6F1ED] text-[#1C635C]'
                    : 'border-[var(--an-divider)] bg-[var(--an-surface)] text-[var(--an-ink)]'
              }`}
            >
              <span>{t.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                aria-label="Dismiss message"
                className="opacity-70 transition-opacity hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
