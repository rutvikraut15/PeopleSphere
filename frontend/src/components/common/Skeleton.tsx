import React from 'react';

export const StatCardSkeleton: React.FC = () => (
  <div className="card-surface p-5 animate-pulse">
    <div className="flex items-center justify-between">
      <div className="h-3 w-24 rounded bg-slate-200/80" />
      <div className="h-10 w-10 rounded-xl bg-slate-100" />
    </div>
    <div className="mt-3.5 h-7 w-20 rounded bg-slate-200/80" />
    <div className="mt-3 h-3 w-36 rounded bg-slate-100" />
  </div>
);

export const ChartCardSkeleton: React.FC = () => (
  <div className="card-surface p-6 animate-pulse">
    <div className="flex items-center justify-between mb-6">
      <div className="space-y-2">
        <div className="h-4 w-44 rounded bg-slate-200/80" />
        <div className="h-3 w-60 rounded bg-slate-100" />
      </div>
      <div className="h-7 w-24 rounded-lg bg-slate-100" />
    </div>
    <div className="h-64 rounded-xl bg-slate-100/80" />
  </div>
);

export const TableSkeleton: React.FC<{ rows?: number; cols?: number }> = ({ rows = 6, cols = 6 }) => (
  <div className="card-surface overflow-hidden">
    <div className="border-b border-line bg-surface-muted/80 px-5 py-3.5 flex gap-4">
      {Array.from({ length: cols }).map((_, idx) => (
        <div key={idx} className="h-3 flex-1 rounded bg-slate-200/80 animate-pulse" />
      ))}
    </div>
    <div className="divide-y divide-line">
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div key={rIdx} className="px-5 py-4 flex items-center gap-4">
          {Array.from({ length: cols }).map((__, cIdx) => (
            <div key={cIdx} className="h-3.5 flex-1 rounded bg-slate-100 animate-pulse" />
          ))}
        </div>
      ))}
    </div>
  </div>
);
