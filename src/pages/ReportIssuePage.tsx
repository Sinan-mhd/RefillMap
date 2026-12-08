import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Info,
  Send,
} from 'lucide-react';
import {
  AppRoute,
  Block,
  IssueCategory,
  IssueReport,
  WaterStation,
} from '../types';
import { ISSUE_CATEGORIES } from '../data/demoData';
import { NewReportInput } from '../services/dataService';
import { DemoBadge } from '../components/StatusBadge';
import { formatDateTime, getReviewStatusStyle } from '../utils/formatters';

interface ReportIssuePageProps {
  blocks: Block[];
  stations: WaterStation[];
  reports: IssueReport[];
  initialBlockId?: string;
  initialStationId?: string;
  onSubmitReport: (input: NewReportInput) => Promise<IssueReport>;
  onNavigate: (route: AppRoute) => void;
  isSupabaseMode?: boolean;
}

const UNLISTED_STATION_VALUE = 'UNLISTED_BLOCK_STATION';

export const ReportIssuePage: React.FC<ReportIssuePageProps> = ({
  blocks,
  stations,
  reports,
  initialBlockId,
  initialStationId,
  onSubmitReport,
  onNavigate,
  isSupabaseMode = false,
}) => {
  const defaultBlockId = useMemo(() => {
    if (initialBlockId) return initialBlockId;
    if (initialStationId) {
      const stn = stations.find((s) => s.id === initialStationId);
      if (stn) return stn.blockId;
    }
    return stations[0]?.blockId ?? blocks[0]?.id ?? 'block-1';
  }, [initialBlockId, initialStationId, stations, blocks]);

  const [selectedBlockId, setSelectedBlockId] = useState(defaultBlockId);
  const [selectedStationId, setSelectedStationId] = useState(
    initialStationId ?? ''
  );
  const [issueCategory, setIssueCategory] = useState<IssueCategory>(
    ISSUE_CATEGORIES[0]
  );
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedReport, setSubmittedReport] = useState<IssueReport | null>(
    null
  );

  const blockMap = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks]
  );
  const stationMap = useMemo(
    () => new Map(stations.map((s) => [s.id, s])),
    [stations]
  );

  const stationsInBlock = useMemo(
    () => stations.filter((s) => s.blockId === selectedBlockId),
    [stations, selectedBlockId]
  );

  useEffect(() => {
    if (initialBlockId) setSelectedBlockId(initialBlockId);
  }, [initialBlockId]);

  useEffect(() => {
    if (initialStationId) {
      const match = stations.find((s) => s.id === initialStationId);
      if (match) {
        setSelectedBlockId(match.blockId);
        setSelectedStationId(match.id);
        return;
      }
    }
    if (stationsInBlock.length > 0) {
      if (!stationsInBlock.some((s) => s.id === selectedStationId)) {
        setSelectedStationId(stationsInBlock[0].id);
      }
    } else {
      setSelectedStationId(UNLISTED_STATION_VALUE);
    }
  }, [selectedBlockId, stationsInBlock, initialStationId, stations, selectedStationId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedBlockId) {
      setErrorMsg('Please select a campus block.');
      return;
    }
    if (!selectedStationId) {
      setErrorMsg('Please select a water station or choose unlisted point.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await onSubmitReport({
        blockId: selectedBlockId,
        stationId: selectedStationId,
        issueCategory,
        description,
      });

      setSubmittedReport(created);
      setDescription('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit report. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Report a Water Station Issue
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Help keep LPU drinking water information accurate.{' '}
          {isSupabaseMode
            ? 'Reports are saved to the shared campus database and queued for admin verification.'
            : 'Reports are saved locally in demo mode and queued for verification.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Column */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          {submittedReport && (
            <div className="mb-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                  aria-hidden="true"
                />
                <div className="flex-1 text-sm">
                  <p className="font-semibold text-emerald-900">
                    Report Submitted Successfully ({submittedReport.id})
                  </p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Recorded on {formatDateTime(submittedReport.submittedAt)}.
                    If the station was previously marked working, its status has
                    been flagged as <strong>Needs verification</strong> pending
                    admin review.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {stationMap.has(submittedReport.stationId) && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate({
                            page: 'station',
                            stationId: submittedReport.stationId,
                          })
                        }
                        className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                      >
                        View Station Details
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSubmittedReport(null)}
                      className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Select Block */}
            <div>
              <label
                htmlFor="report-block"
                className="block text-sm font-semibold text-slate-800"
              >
                1. Select Campus Block
              </label>
              <select
                id="report-block"
                value={selectedBlockId}
                onChange={(e) => setSelectedBlockId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              >
                {blocks.map((blk) => {
                  const count = stations.filter(
                    (s) => s.blockId === blk.id
                  ).length;
                  return (
                    <option key={blk.id} value={blk.id}>
                      {blk.isPlaceholderName
                        ? `Block ${blk.blockNumber}`
                        : `Block ${blk.blockNumber} — ${blk.blockName}`}{' '}
                      ({count > 0 ? `${count} registered` : 'No stations yet'})
                    </option>
                  );
                })}
              </select>
            </div>

            {/* Select Water Station */}
            <div>
              <label
                htmlFor="report-station"
                className="block text-sm font-semibold text-slate-800"
              >
                2. Select Water Station
              </label>
              <select
                id="report-station"
                value={selectedStationId}
                onChange={(e) => setSelectedStationId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              >
                {stationsInBlock.length > 0 ? (
                  <>
                    {stationsInBlock.map((stn) => (
                      <option key={stn.id} value={stn.id}>
                        {stn.name} ({stn.stationType})
                      </option>
                    ))}
                    <option value={UNLISTED_STATION_VALUE}>
                      Other / Unlisted water point in this block
                    </option>
                  </>
                ) : (
                  <option value={UNLISTED_STATION_VALUE}>
                    Unlisted water point (No stations registered in this block
                    yet)
                  </option>
                )}
              </select>
              {stationsInBlock.length === 0 && (
                <p className="mt-1.5 text-xs text-amber-700">
                  Note: This block currently has no registered water points.
                  Your report will be logged for the campus audit team.
                </p>
              )}
            </div>

            {/* Issue Type */}
            <div>
              <label
                htmlFor="report-category"
                className="block text-sm font-semibold text-slate-800"
              >
                3. Issue Category
              </label>
              <select
                id="report-category"
                value={issueCategory}
                onChange={(e) =>
                  setIssueCategory(e.target.value as IssueCategory)
                }
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              >
                {ISSUE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Optional Description */}
            <div>
              <label
                htmlFor="report-description"
                className="block text-sm font-semibold text-slate-800"
              >
                4. Description (Optional)
              </label>
              <textarea
                id="report-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add helpful context such as floor, exact tap/unit affected, or observed issue..."
                className="mt-1.5 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            {/* Auto Timestamp Notice & Moderation Rule */}
            <div className="rounded-xl border border-zinc-100 bg-[#F7F6F4] p-3.5 text-xs text-zinc-600 space-y-1.5">
              <div className="flex items-center gap-2 font-medium text-zinc-700">
                <Clock className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                Submission timestamp recorded automatically upon submit
              </div>
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span>
                  To prevent accidental false outages, a single student report
                  flags a working station as &ldquo;Needs verification&rdquo;
                  rather than marking it unavailable immediately.
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#EA580C] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {isSubmitting ? 'Submitting Report...' : 'Submit Issue Report'}
            </button>
          </form>
        </section>

        {/* Recent Reports Column */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recent Reports ({reports.length})
              </h2>
              <p className="text-xs text-slate-500">
                {isSupabaseMode
                  ? 'Shared across all devices via Supabase'
                  : 'Persisted locally in your browser'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="text-xs font-semibold text-[#EA580C] hover:underline"
            >
              Review in Admin
            </button>
          </div>

          {reports.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              No reports submitted yet.
            </p>
          ) : (
            <ul className="mt-3 max-h-[520px] divide-y divide-slate-100 overflow-y-auto">
              {reports.map((rep) => {
                const stn = stationMap.get(rep.stationId);
                const blk = blockMap.get(rep.blockId);
                return (
                  <li key={rep.id} className="py-3 first:pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        {rep.issueCategory}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {rep.isDemo && <DemoBadge label="Demo" />}
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${getReviewStatusStyle(
                            rep.reviewStatus
                          )}`}
                        >
                          {rep.reviewStatus}
                        </span>
                      </div>
                    </div>

                    <p className="mt-1 text-xs font-medium text-[#EA580C]">
                      {blk ? `Block ${blk.blockNumber}` : rep.blockId} •{' '}
                      {stn ? stn.name : 'Unlisted water point'}
                    </p>

                    {rep.description && (
                      <p className="mt-1 text-xs text-slate-600">
                        {rep.description}
                      </p>
                    )}

                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {rep.id} • {formatDateTime(rep.submittedAt)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
