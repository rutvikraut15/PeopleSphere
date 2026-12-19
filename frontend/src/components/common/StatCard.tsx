import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'cobalt' | 'teal' | 'success' | 'warning' | 'midnight';
  featured?: boolean;
  trend?: string;
  onClick?: () => void;
}

const ACCENT_MAP: Record<NonNullable<StatCardProps['accent']>, string> = {
  cobalt: 'bg-indigo-50 text-indigo ring-1 ring-indigo-200/60',
  teal: 'bg-teal-soft text-teal-700 ring-1 ring-teal/20',
  success: 'bg-emerald-50 text-status-success ring-1 ring-emerald-200/70',
  warning: 'bg-amber-50 text-status-warning ring-1 ring-amber-200/70',
  midnight: 'bg-slate-100 text-midnight ring-1 ring-slate-200/80',
};

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'cobalt',
  featured = false,
  trend,
  onClick,
}) => {
  const Tag = onClick ? 'button' : 'div';

  if (featured) {
    return (
      <Tag
        type={onClick ? 'button' : undefined}
        onClick={onClick}
        className={`relative overflow-hidden rounded-xl bg-midnight p-5 text-left text-white shadow-card ring-1 ring-white/10 transition-all duration-200 ${
          onClick ? 'hover:bg-midnight-soft hover:shadow-elevated cursor-pointer' : ''
        }`}
      >
        <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-indigo/20 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-slate-300 truncate">
              {title}
            </p>
            <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
              <p className="font-display text-3xl font-bold tracking-tight text-white tabular-nums">
                {value}
              </p>
              {trend && (
                <span className="inline-flex items-center rounded-full bg-teal/20 px-2 py-0.5 text-[11px] font-semibold text-teal-bright whitespace-nowrap">
                  {trend}
                </span>
              )}
            </div>
          </div>
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-teal-bright ring-1 ring-white/10">
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
          </div>
        </div>
        {subtitle && <p className="relative mt-3 text-xs text-slate-300/90">{subtitle}</p>}
      </Tag>
    );
  }

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`card-surface p-5 text-left transition-all duration-200 ${
        onClick ? 'hover:border-line-strong hover:shadow-elevated cursor-pointer' : 'hover:border-line-strong/80'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted truncate">
            {title}
          </p>
          <div className="mt-2.5 flex flex-wrap items-baseline gap-2">
            <p className="font-display text-[28px] font-bold leading-none tracking-tight text-ink tabular-nums">
              {value}
            </p>
            {trend && (
              <span className="inline-flex items-center rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-semibold text-ink-secondary ring-1 ring-line whitespace-nowrap">
                {trend}
              </span>
            )}
          </div>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${ACCENT_MAP[accent]}`}
        >
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.85} />
        </div>
      </div>
      {subtitle && <p className="mt-3 text-xs text-ink-muted leading-relaxed">{subtitle}</p>}
    </Tag>
  );
};
