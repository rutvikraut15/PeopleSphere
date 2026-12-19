import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon: Icon, title, description, action }) => {
  return (
    <div className="card-surface flex flex-col items-center justify-center px-6 py-16 text-center">
      <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-muted border border-line text-ink-muted shadow-xs">
        <Icon className="h-6 w-6" strokeWidth={1.6} />
        <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-indigo-100 ring-2 ring-white" />
      </div>
      <h3 className="mt-4 font-display text-base font-bold text-ink">{title}</h3>
      <p className="mt-1.5 max-w-sm text-xs text-ink-muted leading-relaxed">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
};
