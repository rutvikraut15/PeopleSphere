import React from 'react';

interface BrandMarkProps {
  variant?: 'dark' | 'light';
  compact?: boolean;
  subtitle?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  variant = 'dark',
  compact = false,
  subtitle = 'Workforce OS',
}) => {
  const isDark = variant === 'dark';

  return (
    <div className="flex items-center gap-2.5 select-none overflow-hidden">
      <div
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          isDark
            ? 'bg-gradient-to-br from-indigo-500 to-indigo-700 ring-1 ring-white/15 shadow-sm'
            : 'bg-midnight ring-1 ring-midnight/10 shadow-sm'
        }`}
      >
        <svg
          viewBox="0 0 28 28"
          fill="none"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <circle
            cx="14"
            cy="14"
            r="9.5"
            stroke="white"
            strokeOpacity="0.28"
            strokeWidth="1.5"
          />
          <ellipse
            cx="14"
            cy="14"
            rx="9.5"
            ry="4.2"
            transform="rotate(-28 14 14)"
            stroke="white"
            strokeWidth="1.6"
          />
          <circle cx="14" cy="14" r="3" fill="white" />
          <circle cx="21" cy="9.5" r="2.2" fill="#14B8A6" />
        </svg>
      </div>

      {!compact && (
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className={`font-display text-[17px] font-bold tracking-tight leading-none ${
                isDark ? 'text-white' : 'text-ink'
              }`}
            >
              People<span className={isDark ? 'text-teal-bright' : 'text-indigo'}>Sphere</span>
            </span>
          </div>
          {subtitle && (
            <p
              className={`mt-1 text-[10px] font-medium uppercase tracking-[0.12em] leading-none ${
                isDark ? 'text-slate-400' : 'text-ink-muted'
              }`}
            >
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
