import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Building2,
  Clock,
  Compass,
  Droplet,
  Info,
  MapPin,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import { AppRoute, Block, IssueReport, WaterStation } from '../types';
import { DemoBadge, StatusBadge } from '../components/StatusBadge';
import { LeafletMap } from '../components/LeafletMap';
import {
  formatDateTime,
  getReviewStatusStyle,
  hasCoordinates,
} from '../utils/formatters';

interface StationDetailsPageProps {
  stationId: string;
  stations: WaterStation[];
  blocks: Block[];
  reports: IssueReport[];
  onNavigate: (route: AppRoute) => void;
}

export const StationDetailsPage: React.FC<StationDetailsPageProps> = ({
  stationId,
  stations,
  blocks,
  reports,
  onNavigate,
}) => {
  const station = useMemo(
    () => stations.find((s) => s.id === stationId) ?? null,
    [stations, stationId]
  );

  const block = useMemo(
    () => (station ? blocks.find((b) => b.id === station.blockId) ?? null : null),
    [blocks, station]
  );

  const stationReports = useMemo(
    () =>
      reports
        .filter((r) => r.stationId === stationId)
        .sort(
          (a, b) =>
            new Date(b.submittedAt).getTime() -
            new Date(a.submittedAt).getTime()
        ),
    [reports, stationId]
  );

  if (!station) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-lg font-bold text-slate-900">
          Water Station Not Found
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          The requested station ID ({stationId}) could not be found in stored
          campus records.
        </p>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'blocks' })}
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#C2410C]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Campus Blocks
        </button>
      </div>
    );
  }

  const coordsExist = hasCoordinates(station.latitude, station.longitude);

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Back */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() =>
            onNavigate({ page: 'blocks', blockId: station.blockId })
          }
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to {block ? `Block ${block.blockNumber}` : 'Campus Blocks'}
        </button>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              onNavigate({
                page: 'report',
                blockId: station.blockId,
                stationId: station.id,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-sm font-semibold text-white shadow-xs hover:bg-[#C2410C]"
          >
            <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            Report a Problem
          </button>
        </div>
      </div>

      {/* Main Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={station.reportedStatus} size="md" />
          {station.isDemo && <DemoBadge label="Demo Data" />}
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
            ID: {station.id}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
          {station.name}
        </h1>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-zinc-100 bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <Building2 className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              Campus Block
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {block
                ? block.isPlaceholderName
                  ? `Block ${block.blockNumber}`
                  : `Block ${block.blockNumber} — ${block.blockName}`
                : station.blockId}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <MapPin className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              Floor / Landmark
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {station.floorOrLandmark || 'Not specified'}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <Droplet className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              Water-Point Type
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {station.stationType}
            </p>
          </div>

          <div className="rounded-xl border border-zinc-100 bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-500">
              <Clock className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
              Last Verified / Updated
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-900">
              {formatDateTime(station.lastVerifiedAt)}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Source: {station.verificationSource}
            </p>
          </div>
        </div>

        {/* Important Water Quality Disclaimer */}
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          <p>
            <span className="font-semibold text-slate-800">
              Operational status only:
            </span>{' '}
            &ldquo;Reported working&rdquo; indicates community or audit reports
            that water is flowing/dispensing. RefillMap does not certify
            laboratory drinking-water quality or microbiological standards.
          </p>
        </div>
      </section>

      {/* Maintenance, Directions & Location Map */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-6 space-y-4">
          {/* Maintenance Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Wrench className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Maintenance & Verification Notes
              </h2>
            </div>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">
                  Maintenance Status
                </dt>
                <dd className="mt-0.5 font-medium text-slate-800">
                  {station.maintenanceStatus || 'No status recorded'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Notes</dt>
                <dd className="mt-0.5 text-slate-600">
                  {station.maintenanceNotes || 'No maintenance notes added.'}
                </dd>
              </div>
            </dl>
          </section>

          {/* Directions & Location Card */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <Compass className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900">
                Directions & Location Details
              </h2>
            </div>
            <p className="mt-2.5 text-sm text-slate-600">
              {station.directions ||
                'Step-by-step indoor directions have not yet been added for this station.'}
            </p>
            <div className="mt-4">
              {coordsExist ? (
                <div className="space-y-2">
                  <p className="text-xs text-slate-500">
                    Coordinates: {station.latitude}, {station.longitude}
                  </p>
                  <LeafletMap
                    stations={[station]}
                    blocks={blocks}
                    selectedStationId={station.id}
                    onSelectStation={() => {}}
                    centerSelectedSignal={1}
                    heightClass="h-52"
                  />
                </div>
              ) : (
                <div className="flex items-start gap-2 rounded-xl border border-dashed border-zinc-200 bg-[#F7F6F4] p-3.5 text-xs text-zinc-600">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span>
                    Verified GPS coordinates have not yet been recorded for this
                    station. You can add actual coordinates in Admin Mode.
                  </span>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* User-Submitted Reports */}
        <section className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Submitted Issue Reports ({stationReports.length})
              </h2>
              <p className="text-xs text-slate-500">
                Community reports and admin resolution log
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate({
                  page: 'report',
                  blockId: station.blockId,
                  stationId: station.id,
                })
              }
              className="rounded-xl bg-[#FFF3EB] px-3 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#FFE4D1]"
            >
              + Submit Report
            </button>
          </div>

          {stationReports.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No issue reports submitted for this station.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                If you visit this station and notice a problem, submit a quick
                report to help other students.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {stationReports.map((rep) => (
                <li key={rep.id} className="py-3.5 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {rep.issueCategory}
                      </span>
                      {rep.isDemo && <DemoBadge label="Demo" />}
                    </div>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getReviewStatusStyle(
                        rep.reviewStatus
                      )}`}
                    >
                      {rep.reviewStatus}
                    </span>
                  </div>

                  {rep.description && (
                    <p className="mt-1.5 text-sm text-slate-600">
                      {rep.description}
                    </p>
                  )}

                  <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    <span>ID: {rep.id}</span>
                    <span>•</span>
                    <span>Submitted {formatDateTime(rep.submittedAt)}</span>
                  </div>

                  {rep.resolutionNotes && (
                    <div className="mt-2 rounded-lg bg-[#F7F6F4] px-3 py-2 text-xs text-zinc-700">
                      <span className="font-semibold">Admin note:</span>{' '}
                      {rep.resolutionNotes}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
