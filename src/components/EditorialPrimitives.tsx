import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShieldAlert } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  if (items.length === 0) return null;
  return (
    <nav
      aria-label="Breadcrumb"
      className="no-print border-b border-[var(--an-border-ink)] bg-[var(--an-canvas)]"
    >
      <ol className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-1.5 px-4 py-2 text-[13px] text-[var(--an-ink-muted)] lg:px-6">
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          return (
            <li key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight className="h-3.5 w-3.5 text-[var(--an-ink-subtle)]" aria-hidden="true" />
              )}
              {item.to && !isLast ? (
                <Link
                  to={item.to}
                  className="font-medium text-[var(--an-ink-muted)] transition-colors hover:text-[var(--an-brand)] hover:underline underline-offset-2"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={isLast ? 'font-semibold text-[var(--an-ink)]' : 'font-medium'}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface EditorialPageHeaderProps {
  index?: string;
  kicker: string;
  title: string;
  description: string;
  meta?: ReactNode;
  actions?: ReactNode;
  accent?: 'brand' | 'research' | 'teal';
}

export function EditorialPageHeader({
  index,
  kicker,
  title,
  description,
  meta,
  actions,
  accent = 'brand',
}: EditorialPageHeaderProps) {
  const accentColor =
    accent === 'research'
      ? 'text-[var(--an-research-ink)]'
      : accent === 'teal'
        ? 'text-[var(--an-teal-ink)]'
        : 'text-[var(--an-brand)]';

  return (
    <header className="border-b border-[var(--an-ink)] pb-6 pt-2">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px]">
            {index && (
              <span className={`font-mono font-semibold tabular-nums ${accentColor}`}>
                {index}
              </span>
            )}
            {index && (
              <span aria-hidden="true" className="text-[var(--an-ink-subtle)]">
                /
              </span>
            )}
            <span className={`font-display font-semibold ${accentColor}`}>{kicker}</span>
            {meta && (
              <>
                <span aria-hidden="true" className="hidden text-[var(--an-divider)] sm:inline">
                  ·
                </span>
                <span className="font-mono text-[var(--an-ink-muted)]">{meta}</span>
              </>
            )}
          </div>
          <h1 className="mt-2 font-editorial text-[clamp(32px,4vw,50px)] font-bold leading-[1.08] tracking-[-0.025em] text-[var(--an-ink)]">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-[17px] leading-[1.55] text-[var(--an-ink-muted)]">
            {description}
          </p>
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5 lg:justify-end">
            {actions}
          </div>
        )}
      </div>
    </header>
  );
}

interface SectionHeadingProps {
  index?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  accent?: 'brand' | 'research' | 'teal';
}

export function SectionHeading({
  index,
  title,
  description,
  action,
  accent = 'brand',
}: SectionHeadingProps) {
  const accentColor =
    accent === 'research'
      ? 'text-[var(--an-research-ink)]'
      : accent === 'teal'
        ? 'text-[var(--an-teal-ink)]'
        : 'text-[var(--an-brand)]';

  return (
    <div className="flex flex-col gap-2 border-t border-[var(--an-border-ink)] pt-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-baseline gap-2.5">
          {index && (
            <span className={`font-mono text-[13px] font-semibold tabular-nums ${accentColor}`}>
              {index}
            </span>
          )}
          <h2 className="font-editorial text-[clamp(22px,2.5vw,28px)] font-bold tracking-[-0.02em] text-[var(--an-ink)]">
            {title}
          </h2>
        </div>
        {description && (
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
            {description}
          </p>
        )}
      </div>
      {action && <div className="flex shrink-0 flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}

/**
 * Tactile Level 1 or interactive Level 2 card container (16px radius, 1px ink border).
 */
export function EditorialCard({
  children,
  interactive = false,
  className = '',
}: {
  children: ReactNode;
  interactive?: boolean;
  className?: string;
}) {
  return (
    <div className={`${interactive ? 'an-depth-2' : 'an-depth-1'} p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

/**
 * Compact editorial metric block with large mono numerals and source framing.
 */
export function MetricCard({
  label,
  value,
  sublabel,
  tone = 'default',
  className = '',
}: {
  label: string;
  value: ReactNode;
  sublabel?: string;
  tone?: 'default' | 'brand' | 'teal' | 'amber';
  className?: string;
}) {
  const valueColor =
    tone === 'brand'
      ? 'text-[var(--an-brand)]'
      : tone === 'teal'
        ? 'text-[var(--an-teal-ink)]'
        : tone === 'amber'
          ? 'text-[var(--an-amber-ink)]'
          : 'text-[var(--an-ink)]';

  return (
    <div className={`an-depth-1 px-4 py-4 sm:px-5 ${className}`}>
      <div className="font-sans text-[13px] font-semibold text-[var(--an-ink-muted)]">{label}</div>
      <div className={`mt-1.5 font-mono text-[clamp(24px,2.5vw,32px)] font-bold tabular-nums leading-none tracking-[-0.02em] ${valueColor}`}>
        {value}
      </div>
      {sublabel && (
        <div className="mt-1.5 font-mono text-[12px] text-[var(--an-ink-subtle)]">{sublabel}</div>
      )}
    </div>
  );
}

/**
 * Flat, un-distorted container frame for live SVG / Recharts / D3 visualizations.
 */
export function ChartFrame({
  title,
  subtitle,
  meta,
  actions,
  children,
  footer,
  className = '',
}: {
  title: string;
  subtitle?: string;
  meta?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={`an-depth-1 overflow-hidden ${className}`}
    >
      <div className="flex flex-col gap-2 border-b border-[var(--an-border-ink)] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h3 className="font-editorial text-[20px] font-bold tracking-[-0.015em] text-[var(--an-ink)]">
              {title}
            </h3>
            {meta && <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">{meta}</span>}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[14px] text-[var(--an-ink-muted)]">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
      <div className="p-5">{children}</div>
      {footer && (
        <div className="border-t border-[var(--an-border-ink)] bg-[var(--an-canvas)] px-5 py-3 text-[13px] text-[var(--an-ink-muted)]">
          {footer}
        </div>
      )}
    </section>
  );
}

export function LegendItem({
  swatchColor,
  patternClassName,
  label,
  detail,
}: {
  swatchColor?: string;
  patternClassName?: string;
  label: string;
  detail?: string;
}) {
  return (
    <div className="inline-flex items-center gap-2 text-[13px] text-[var(--an-ink)]">
      <span
        aria-hidden="true"
        className={`h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[var(--an-border-ink)] ${patternClassName ?? ''}`}
        style={swatchColor ? { backgroundColor: swatchColor } : undefined}
      />
      <span className="font-medium">{label}</span>
      {detail && <span className="font-mono text-[12px] text-[var(--an-ink-subtle)]">{detail}</span>}
    </div>
  );
}

export function EmptyStateCard({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="an-depth-1 flex flex-col items-start gap-3 p-6 text-left">
      <h3 className="font-editorial text-[20px] font-bold text-[var(--an-ink)]">{title}</h3>
      <p className="max-w-xl text-[15px] leading-relaxed text-[var(--an-ink-muted)]">
        {description}
      </p>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}

export function TrustNotice({
  compact = false,
  inverted = false,
}: {
  compact?: boolean;
  inverted?: boolean;
}) {
  return (
    <div
      className={`no-print flex items-start gap-2.5 ${
        inverted ? 'text-[#E6EFF4]' : 'text-[var(--an-ink-muted)]'
      } ${compact ? 'text-[13px] leading-snug' : 'text-[14px] leading-relaxed'}`}
    >
      <ShieldAlert
        className={`mt-0.5 h-4 w-4 shrink-0 ${
          inverted ? 'text-[#F5B95B]' : 'text-[var(--an-amber-ink)]'
        }`}
        aria-hidden="true"
      />
      <p>
        Public-health decision-support platform. Data completeness, reporting delays, and evidence
        limitations should be considered when interpreting results.
      </p>
    </div>
  );
}

export function RouteLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="mx-auto max-w-[1440px] px-4 py-10 lg:px-6"
    >
      <span className="sr-only">Loading section…</span>
      <div className="space-y-6">
        <div className="border-b border-[var(--an-border-ink)] pb-6">
          <div className="h-3.5 w-36 rounded-md bg-[var(--an-stone)]" />
          <div className="mt-3 h-9 w-80 max-w-full rounded-md bg-[var(--an-stone)]" />
          <div className="mt-2.5 h-4 w-[520px] max-w-full rounded-md bg-[var(--an-sidebar)]" />
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[0, 1, 2, 3].map(i => (
            <div
              key={i}
              className="an-depth-1 h-24 bg-[var(--an-surface)]"
            />
          ))}
        </div>
        <div className="an-depth-1 h-72 bg-[var(--an-surface)]" />
      </div>
    </div>
  );
}
