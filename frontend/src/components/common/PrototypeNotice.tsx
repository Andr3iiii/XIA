import React from 'react';
import { Info } from 'lucide-react';

interface PrototypeNoticeProps {
  title?: string;
  message: string;
  compact?: boolean;
}

export const PrototypeNotice: React.FC<PrototypeNoticeProps> = ({
  title = 'Phase 1 Prototype Notice',
  message,
  compact = false,
}) => {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-lg border border-red-200/80 bg-red-50/60 text-neutral-800 ${
        compact ? 'px-3.5 py-2.5 text-xs' : 'px-4 py-3 text-xs sm:text-sm'
      }`}
    >
      <Info className="h-4 w-4 text-red-700 shrink-0 mt-0.5" />
      <div className="leading-relaxed">
        <span className="font-semibold text-red-600">{title}: </span>
        <span>{message}</span>
      </div>
    </div>
  );
};
