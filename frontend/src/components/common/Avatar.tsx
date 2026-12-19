import React from 'react';
import { getInitials } from '../../utils/formatters';

const AVATAR_PALETTES = [
  'bg-indigo-50 text-indigo-700 ring-indigo-200/70',
  'bg-teal-soft text-teal-800 ring-teal/25',
  'bg-slate-100 text-midnight ring-slate-200/90',
  'bg-sky-50 text-sky-700 ring-sky-200/70',
  'bg-emerald-50 text-emerald-700 ring-emerald-200/70',
];

interface AvatarProps {
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  statusDot?: 'online' | 'away' | 'offline';
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
  xl: 'h-16 w-16 text-lg',
};

const DOT_COLOR: Record<NonNullable<AvatarProps['statusDot']>, string> = {
  online: 'bg-status-success',
  away: 'bg-status-warning',
  offline: 'bg-ink-subtle',
};

export const Avatar: React.FC<AvatarProps> = ({ name, size = 'md', statusDot }) => {
  const hash = name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const palette = AVATAR_PALETTES[hash % AVATAR_PALETTES.length];
  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`inline-flex items-center justify-center rounded-full ring-1 ring-inset font-display font-semibold select-none ${SIZE_CLASSES[size]} ${palette}`}
        aria-hidden="true"
      >
        {getInitials(name)}
      </div>
      {statusDot && (
        <span
          className={`absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white ${DOT_COLOR[statusDot]}`}
        />
      )}
    </div>
  );
};
