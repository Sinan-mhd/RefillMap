import { ReportReviewStatus, StationStatus } from '../types';

/**
 * Returns user-facing phrasing for station availability.
 * IMPORTANT: Never claim water is "safe to drink" or certified;
 * always describe reported operational availability.
 */
export function getStatusLabel(status: StationStatus): string {
  switch (status) {
    case 'Working':
      return 'Reported working';
    case 'Needs verification':
      return 'Needs verification';
    case 'Reported unavailable':
      return 'Reported unavailable';
    case 'Under maintenance':
      return 'Under maintenance';
    case 'Unknown':
    default:
      return 'Status unknown';
  }
}

export interface StatusStyle {
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  dotColor: string;
  markerHex: string;
}

export function getStatusStyle(status: StationStatus): StatusStyle {
  switch (status) {
    case 'Working':
      return {
        badgeBg: 'bg-emerald-50',
        badgeText: 'text-emerald-800',
        badgeBorder: 'border-emerald-200',
        dotColor: 'bg-emerald-600',
        markerHex: '#16A34A', // Green
      };
    case 'Needs verification':
      return {
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-800',
        badgeBorder: 'border-amber-200',
        dotColor: 'bg-amber-500',
        markerHex: '#EA580C', // Orange
      };
    case 'Reported unavailable':
      return {
        badgeBg: 'bg-red-50',
        badgeText: 'text-red-800',
        badgeBorder: 'border-red-200',
        dotColor: 'bg-red-600',
        markerHex: '#DC2626', // Red
      };
    case 'Under maintenance':
      return {
        badgeBg: 'bg-amber-50',
        badgeText: 'text-amber-900',
        badgeBorder: 'border-amber-200',
        dotColor: 'bg-amber-600',
        markerHex: '#D97706', // Amber/Orange
      };
    case 'Unknown':
    default:
      return {
        badgeBg: 'bg-slate-100',
        badgeText: 'text-slate-700',
        badgeBorder: 'border-slate-200',
        dotColor: 'bg-slate-500',
        markerHex: '#64748B', // Grey
      };
  }
}

export function getReviewStatusStyle(status: ReportReviewStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Approved':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'Resolved':
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    case 'Rejected':
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

export function formatDateTime(isoString: string | null | undefined): string {
  if (!isoString) return 'Not recorded';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString: string | null | undefined): string {
  if (!isoString) return 'Unknown';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Unknown';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;
  return formatDateTime(isoString);
}

export function hasCoordinates(
  lat: number | null | undefined,
  lng: number | null | undefined
): boolean {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng)
  );
}
