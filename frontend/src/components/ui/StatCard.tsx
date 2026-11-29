import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: React.ReactNode;
  accent?: 'slate' | 'blue' | 'emerald' | 'amber' | 'indigo' | 'red';
}

const ACCENT_MAP: Record<NonNullable<StatCardProps['accent']>, string> = {
  slate: 'bg-neutral-100 text-neutral-700',
  red: 'bg-red-50 text-red-700',
  blue: 'bg-red-50 text-red-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  indigo: 'bg-neutral-100 text-neutral-800',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  subtext,
  icon,
  accent = 'slate',
}) => {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-neutral-500 truncate">
            {label}
          </p>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900 tabular-nums">
            {value}
          </p>
          {subtext && (
            <p className="mt-1 text-xs text-neutral-500 truncate">
              {subtext}
            </p>
          )}
        </div>
        {icon && (
          <div className={`rounded-md p-2 shrink-0 ${ACCENT_MAP[accent]}`}>
            {icon}
          </div>
        )}
      </div>
    </div>
  );
};
