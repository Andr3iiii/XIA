import React from 'react';

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'indigo';

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-neutral-100 text-neutral-700 border-neutral-200',
  primary: 'bg-red-50 text-red-600 border-red-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-800 border-rose-200',
  indigo: 'bg-neutral-100 text-neutral-800 border-neutral-300',
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  label,
  tone = 'neutral',
  dot = false,
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${TONE_CLASSES[tone]}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            tone === 'success'
              ? 'bg-emerald-500'
              : tone === 'warning'
              ? 'bg-amber-500'
              : tone === 'danger'
              ? 'bg-rose-500'
              : tone === 'primary'
              ? 'bg-red-600'
              : tone === 'indigo'
              ? 'bg-neutral-600'
              : 'bg-neutral-400'
          }`}
        />
      )}
      {label}
    </span>
  );
};

export function getAssessmentStatusBadge(status: 'completed' | 'in_progress' | 'not_started') {
  if (status === 'completed') {
    return <StatusBadge label="Completed" tone="success" dot />;
  }
  if (status === 'in_progress') {
    return <StatusBadge label="In Progress" tone="warning" dot />;
  }
  return <StatusBadge label="Not Started" tone="neutral" dot />;
}

export function getConsultationBadge(
  status: 'pending' | 'scheduled' | 'completed' | 'needs_followup'
) {
  switch (status) {
    case 'completed':
      return <StatusBadge label="Reviewed" tone="success" dot />;
    case 'scheduled':
      return <StatusBadge label="Scheduled" tone="primary" dot />;
    case 'needs_followup':
      return <StatusBadge label="Needs Follow-Up" tone="warning" dot />;
    default:
      return <StatusBadge label="Pending Review" tone="neutral" dot />;
  }
}
