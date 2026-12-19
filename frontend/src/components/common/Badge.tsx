import React from 'react';
import { formatEnumLabel } from '../../utils/formatters';

type BadgeTone = 'success' | 'warning' | 'danger' | 'cobalt' | 'teal' | 'neutral';

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  ACTIVE: 'success',
  PRESENT: 'success',
  APPROVED: 'success',
  PAID: 'success',
  ADMIN: 'cobalt',
  HR: 'teal',
  EMPLOYEE: 'neutral',
  ON_LEAVE: 'warning',
  PROBATION: 'warning',
  LATE: 'warning',
  HALF_DAY: 'warning',
  PENDING: 'warning',
  PROCESSED: 'cobalt',
  DRAFT: 'neutral',
  INACTIVE: 'danger',
  ABSENT: 'danger',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  FULL_TIME: 'cobalt',
  PART_TIME: 'teal',
  CONTRACT: 'warning',
  INTERN: 'neutral',
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-emerald-50/90 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50/90 text-amber-700 ring-amber-600/20',
  danger: 'bg-rose-50/90 text-rose-700 ring-rose-600/20',
  cobalt: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  teal: 'bg-teal-50 text-teal-800 ring-teal-600/20',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-500/20',
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
  cobalt: 'bg-indigo',
  teal: 'bg-teal-600',
  neutral: 'bg-ink-muted',
};

interface BadgeProps {
  value: string;
  tone?: BadgeTone;
  showDot?: boolean;
  label?: string;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  value,
  tone,
  showDot = true,
  label,
  className = '',
}) => {
  const resolvedTone = tone ?? STATUS_TONE_MAP[value] ?? 'neutral';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ring-1 ring-inset whitespace-nowrap ${TONE_CLASSES[resolvedTone]} ${className}`}
    >
      {showDot && <span className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[resolvedTone]}`} />}
      {label ?? formatEnumLabel(value)}
    </span>
  );
};
