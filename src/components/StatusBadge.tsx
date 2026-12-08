import React from 'react';
import { StationStatus } from '../types';
import { getStatusLabel, getStatusStyle } from '../utils/formatters';

interface StatusBadgeProps {
  status: StationStatus;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'sm',
}) => {
  const style = getStatusStyle(status);
  const label = getStatusLabel(status);
  const padding = size === 'sm' ? 'px-2.5 py-0.5 text-xs' : 'px-3 py-1 text-sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${style.badgeBg} ${style.badgeText} ${style.badgeBorder} ${padding}`}
    >
      <span className={`h-2 w-2 rounded-full ${style.dotColor}`} aria-hidden="true" />
      {label}
    </span>
  );
};

interface DemoBadgeProps {
  label?: string;
}

export const DemoBadge: React.FC<DemoBadgeProps> = ({ label = 'Demo Data' }) => {
  return (
    <span
      title="Sample demonstration record for prototype testing — not verified campus data"
      className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
    >
      {label}
    </span>
  );
};
