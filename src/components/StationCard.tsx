import React from 'react';
import {
  AlertTriangle,
  Building2,
  Clock,
  Droplet,
  MapPin,
  ChevronRight,
} from 'lucide-react';
import { Block, WaterStation } from '../types';
import { formatRelativeTime, hasCoordinates } from '../utils/formatters';
import { DemoBadge, StatusBadge } from './StatusBadge';

interface StationCardProps {
  station: WaterStation;
  block?: Block;
  onOpenDetails: (stationId: string) => void;
  onReportIssue?: (station: WaterStation) => void;
  compact?: boolean;
}

export const StationCard: React.FC<StationCardProps> = ({
  station,
  block,
  onOpenDetails,
  onReportIssue,
  compact = false,
}) => {
  const hasCoords = hasCoordinates(station.latitude, station.longitude);

  return (
    <div className="group flex flex-col justify-between rounded-2xl border border-zinc-200/90 bg-white p-4 shadow-xs transition hover:border-[#EA580C]/50 hover:shadow-sm">
      <div>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={station.reportedStatus} />
            {station.isDemo && <DemoBadge />}
          </div>
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatRelativeTime(station.lastVerifiedAt)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onOpenDetails(station.id)}
          className="mt-2.5 block w-full text-left"
        >
          <h3 className="text-base font-semibold text-zinc-900 group-hover:text-[#EA580C] transition-colors">
            {station.name}
          </h3>
        </button>

        <div className="mt-2 space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
            <span>
              {block
                ? block.isPlaceholderName
                  ? `Block ${block.blockNumber}`
                  : `Block ${block.blockNumber} — ${block.blockName}`
                : station.blockId}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="truncate">{station.floorOrLandmark || 'Landmark not specified'}</span>
          </div>
          {!compact && (
            <div className="flex items-center gap-2">
              <Droplet className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
              <span>{station.stationType}</span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500">
                {hasCoords ? 'GPS mapped' : 'GPS pending'}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          onClick={() => onOpenDetails(station.id)}
          className="inline-flex items-center gap-1 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
        >
          View details
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>

        {onReportIssue && (
          <button
            type="button"
            onClick={() => onReportIssue(station)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-900"
          >
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            Report issue
          </button>
        )}
      </div>
    </div>
  );
};
