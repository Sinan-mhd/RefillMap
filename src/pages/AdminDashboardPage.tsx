import React, { useMemo, useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Download,
  Droplets,
  Edit3,
  FileText,
  Lock,
  LogOut,
  MapPin,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  AppRoute,
  Block,
  IssueReport,
  ReportReviewStatus,
  StationStatus,
  StationType,
  WaterStation,
} from '../types';
import { AdminAuthState } from '../services/supabaseService';
import { STATION_STATUSES, STATION_TYPES } from '../data/demoData';
import { DemoBadge, StatusBadge } from '../components/StatusBadge';
import { LeafletMap } from '../components/LeafletMap';
import { exportReportsToCsv, exportStationsToCsv } from '../utils/csvExport';
import {
  formatDateTime,
  getReviewStatusStyle,
  getStatusLabel,
  hasCoordinates,
} from '../utils/formatters';

interface AdminDashboardPageProps {
  blocks: Block[];
  stations: WaterStation[];
  reports: IssueReport[];
  onUpsertBlock: (block: Omit<Block, 'id'> & { id?: string }) => Promise<void>;
  onUpsertStation: (
    station: Omit<WaterStation, 'id'> & { id?: string }
  ) => Promise<void>;
  onReviewReport: (
    reportId: string,
    reviewStatus: ReportReviewStatus,
    resolutionNotes: string,
    updatedStationStatus?: StationStatus
  ) => Promise<void>;
  onResetDemoData: () => void;
  onNavigate: (route: AppRoute) => void;
  isSupabaseMode: boolean;
  adminAuth: AdminAuthState;
  onSignInAdmin: (email: string, password: string) => Promise<AdminAuthState>;
  onSignOutAdmin: () => Promise<void>;
}

type AdminTab = 'reports' | 'stations' | 'blocks';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  blocks,
  stations,
  reports,
  onUpsertBlock,
  onUpsertStation,
  onReviewReport,
  onResetDemoData,
  onNavigate,
  isSupabaseMode,
  adminAuth,
  onSignInAdmin,
  onSignOutAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('reports');
  const [toastMsg, setToastMsg] = useState<{ text: string; isError?: boolean } | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Reports filter & per-report draft state
  const [reportFilter, setReportFilter] = useState<ReportReviewStatus | 'All'>(
    'All'
  );
  const [notesDrafts, setNotesDrafts] = useState<Record<string, string>>({});
  const [stationStatusDrafts, setStationStatusDrafts] = useState<
    Record<string, StationStatus | ''>
  >({});

  // Block editor state
  const [editingBlock, setEditingBlock] = useState<{
    id?: string;
    blockNumber: string;
    blockName: string;
    description: string;
    latitude: string;
    longitude: string;
    isDemo: boolean;
  } | null>(null);
  const [blockSearch, setBlockSearch] = useState('');

  // Station editor state
  const [editingStation, setEditingStation] = useState<{
    id?: string;
    name: string;
    blockId: string;
    floorOrLandmark: string;
    stationType: StationType;
    reportedStatus: StationStatus;
    latitude: string;
    longitude: string;
    verificationSource: string;
    maintenanceStatus: string;
    maintenanceNotes: string;
    directions: string;
    isDemo: boolean;
  } | null>(null);
  const [showCoordPicker, setShowCoordPicker] = useState(false);

  const blockMap = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks]
  );
  const stationMap = useMemo(
    () => new Map(stations.map((s) => [s.id, s])),
    [stations]
  );

  const notify = (text: string, isError = false) => {
    setToastMsg({ text, isError });
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  const pendingReportsCount = useMemo(
    () => reports.filter((r) => r.reviewStatus === 'Pending').length,
    [reports]
  );
  const mappedStationsCount = useMemo(
    () => stations.filter((s) => hasCoordinates(s.latitude, s.longitude)).length,
    [stations]
  );

  const filteredReports = useMemo(() => {
    return reports
      .filter((r) =>
        reportFilter === 'All' ? true : r.reviewStatus === reportFilter
      )
      .sort(
        (a, b) =>
          new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );
  }, [reports, reportFilter]);

  const filteredBlocks = useMemo(() => {
    const q = blockSearch.trim().toLowerCase();
    if (!q) return blocks;
    return blocks.filter(
      (b) =>
        String(b.blockNumber) === q ||
        `block ${b.blockNumber}`.includes(q) ||
        b.blockName.toLowerCase().includes(q)
    );
  }, [blocks, blockSearch]);

  const openNewBlockForm = () => {
    const nextNum =
      blocks.length > 0
        ? Math.max(...blocks.map((b) => b.blockNumber)) + 1
        : 1;
    setEditingBlock({
      blockNumber: String(nextNum),
      blockName: `Block ${nextNum}`,
      description: '',
      latitude: '',
      longitude: '',
      isDemo: false,
    });
  };

  const openEditBlockForm = (b: Block) => {
    setEditingBlock({
      id: b.id,
      blockNumber: String(b.blockNumber),
      blockName: b.blockName,
      description: b.description,
      latitude: b.latitude !== null ? String(b.latitude) : '',
      longitude: b.longitude !== null ? String(b.longitude) : '',
      isDemo: b.isDemo,
    });
  };

  const handleSaveBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBlock) return;
    const num = Number(editingBlock.blockNumber);
    if (!Number.isInteger(num) || num <= 0) {
      notify('Please enter a valid whole block number.', true);
      return;
    }
    const trimmedName = editingBlock.blockName.trim() || `Block ${num}`;
    const lat =
      editingBlock.latitude.trim() !== '' ? Number(editingBlock.latitude) : null;
    const lng =
      editingBlock.longitude.trim() !== ''
        ? Number(editingBlock.longitude)
        : null;

    if ((lat !== null && !Number.isFinite(lat)) || (lng !== null && !Number.isFinite(lng))) {
      notify('Latitude and longitude must be valid numbers or left blank.', true);
      return;
    }

    try {
      await onUpsertBlock({
        id: editingBlock.id,
        blockNumber: num,
        blockName: trimmedName,
        description: editingBlock.description.trim(),
        latitude: lat,
        longitude: lng,
        isPlaceholderName: trimmedName === `Block ${num}`,
        isDemo: editingBlock.isDemo,
      });
      setEditingBlock(null);
      notify(`Saved Block ${num}.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save block.', true);
    }
  };

  const openNewStationForm = () => {
    setShowCoordPicker(false);
    setEditingStation({
      name: '',
      blockId: blocks[0]?.id ?? 'block-1',
      floorOrLandmark: '',
      stationType: 'RO water station',
      reportedStatus: 'Working',
      latitude: '',
      longitude: '',
      verificationSource: 'Campus audit team',
      maintenanceStatus: 'Verified active',
      maintenanceNotes: '',
      directions: '',
      isDemo: false,
    });
  };

  const openEditStationForm = (s: WaterStation) => {
    setShowCoordPicker(false);
    setEditingStation({
      id: s.id,
      name: s.name,
      blockId: s.blockId,
      floorOrLandmark: s.floorOrLandmark,
      stationType: s.stationType,
      reportedStatus: s.reportedStatus,
      latitude: s.latitude !== null ? String(s.latitude) : '',
      longitude: s.longitude !== null ? String(s.longitude) : '',
      verificationSource: s.verificationSource,
      maintenanceStatus: s.maintenanceStatus,
      maintenanceNotes: s.maintenanceNotes,
      directions: s.directions ?? '',
      isDemo: s.isDemo,
    });
  };

  const handleSaveStation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStation) return;
    if (!editingStation.name.trim()) {
      notify('Please enter a station name.', true);
      return;
    }

    const lat =
      editingStation.latitude.trim() !== ''
        ? Number(editingStation.latitude)
        : null;
    const lng =
      editingStation.longitude.trim() !== ''
        ? Number(editingStation.longitude)
        : null;

    if (
      (lat !== null && !Number.isFinite(lat)) ||
      (lng !== null && !Number.isFinite(lng))
    ) {
      notify('Latitude and longitude must be valid numbers or left blank.', true);
      return;
    }

    try {
      await onUpsertStation({
        id: editingStation.id,
        name: editingStation.name.trim(),
        blockId: editingStation.blockId,
        floorOrLandmark: editingStation.floorOrLandmark.trim(),
        stationType: editingStation.stationType,
        reportedStatus: editingStation.reportedStatus,
        latitude: lat,
        longitude: lng,
        lastVerifiedAt: new Date().toISOString(),
        verificationSource:
          editingStation.verificationSource.trim() || 'Admin update',
        maintenanceStatus: editingStation.maintenanceStatus.trim(),
        maintenanceNotes: editingStation.maintenanceNotes.trim(),
        directions: editingStation.directions.trim(),
        isDemo: editingStation.isDemo,
      });
      setEditingStation(null);
      setShowCoordPicker(false);
      notify('Water station record saved.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save station.', true);
    }
  };

  const handleQuickStationStatus = async (
    station: WaterStation,
    newStatus: StationStatus
  ) => {
    try {
      await onUpsertStation({
        ...station,
        reportedStatus: newStatus,
        lastVerifiedAt: new Date().toISOString(),
        verificationSource: 'Admin dashboard update',
      });
      notify(`Updated "${station.name}" to ${getStatusLabel(newStatus)}.`);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Failed to update station status.',
        true
      );
    }
  };

  const handleReportAction = async (
    reportId: string,
    reviewStatus: ReportReviewStatus,
    resolutionNotes: string,
    updatedStationStatus?: StationStatus
  ) => {
    try {
      await onReviewReport(
        reportId,
        reviewStatus,
        resolutionNotes,
        updatedStationStatus
      );
      notify(`Report ${reportId} marked ${reviewStatus.toLowerCase()}.`);
    } catch (err) {
      notify(
        err instanceof Error ? err.message : 'Failed to update report.',
        true
      );
    }
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);
    try {
      const state = await onSignInAdmin(loginEmail, loginPassword);
      setLoginPassword('');
      if (!state.isAdmin) {
        setLoginError(
          'Signed in, but this account is not registered in the Supabase admin_users table.'
        );
      }
    } catch (err) {
      setLoginError(
        err instanceof Error ? err.message : 'Sign-in failed. Check your credentials.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (isSupabaseMode && !adminAuth.userId) {
    return (
      <div className="mx-auto max-w-md space-y-5 py-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#141416] text-[#F26522]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-zinc-900">
                Campus Admin Sign In
              </h1>
              <p className="text-xs text-zinc-500">
                Protected by Supabase Auth &amp; Row Level Security
              </p>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-zinc-600">
            Sign in with an authorized campus administrator account to edit
            blocks, register water stations, add GPS coordinates, or review
            student reports.
          </p>

          {loginError && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminSignIn} className="mt-4 space-y-3.5">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-zinc-700"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@lpu.example"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-zinc-700"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password"
                className="mt-1 w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#C2410C] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoggingIn ? 'Signing in...' : 'Sign In to Admin Dashboard'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (isSupabaseMode && adminAuth.userId && !adminAuth.isAdmin) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-red-200 bg-white p-6 text-center shadow-xs">
        <ShieldAlert
          className="mx-auto h-8 w-8 text-red-600"
          aria-hidden="true"
        />
        <h1 className="mt-3 text-lg font-bold text-zinc-900">
          Admin Authorization Required
        </h1>
        <p className="mt-1.5 text-sm text-zinc-600">
          Signed in as <span className="font-semibold">{adminAuth.email}</span>,
          but this user ID is not listed in{' '}
          <code className="rounded bg-zinc-100 px-1.5 py-0.5 text-xs">
            public.admin_users
          </code>
          . Database write policies will reject unauthorized edits.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={() => onSignOutAdmin()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#141416] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Admin Mode Status Banner */}
      {isSupabaseMode ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#EA580C]/30 bg-[#141416] px-4 py-3 text-xs text-zinc-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldCheck
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
              aria-hidden="true"
            />
            <div>
              <span className="font-bold text-white">
                Authenticated Admin ({adminAuth.email}):
              </span>{' '}
              Changes are verified server-side via Supabase Auth &amp; Row Level
              Security and sync across all devices.
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSignOutAdmin()}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-200 hover:border-[#F26522] hover:text-[#FF8C42] sm:self-center"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sign Out
          </button>
        </div>
      ) : (
        <div className="flex flex-col gap-2 rounded-2xl border border-[#EA580C]/30 bg-[#141416] px-4 py-3 text-xs text-zinc-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F26522]" aria-hidden="true" />
            <div>
              <span className="font-bold text-[#FF8C42]">Local Demo Admin Mode:</span>{' '}
              Supabase environment variables are not configured, so edits persist
              only in this browser&apos;s LocalStorage. Configure Supabase for
              authenticated multi-device administration.
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Reset all blocks, stations, and reports in LocalStorage back to the initial demonstration dataset?'
                )
              ) {
                onResetDemoData();
                notify('Dataset reset to initial demonstration records.');
              }
            }}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-1.5 font-semibold text-zinc-200 hover:border-[#F26522] hover:text-[#FF8C42] sm:self-center"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Demo Data
          </button>
        </div>
      )}

      {/* Toast Notification */}
      {toastMsg && (
        <div
          role="status"
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-semibold ${
            toastMsg.isError
              ? 'border-red-200 bg-red-50 text-red-900'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <CheckCircle2
              className={`h-4 w-4 ${
                toastMsg.isError ? 'text-red-700' : 'text-emerald-700'
              }`}
              aria-hidden="true"
            />
            {toastMsg.text}
          </span>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Header + CSV Export */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Manage campus blocks, water stations, verified coordinates, and
            submitted student reports.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              exportStationsToCsv(stations, blocks);
              notify('Exported stations CSV.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            Export Stations CSV
          </button>
          <button
            type="button"
            onClick={() => {
              exportReportsToCsv(reports, stations, blocks);
              notify('Exported reports CSV.');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
            Export Reports CSV
          </button>
        </div>
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Registered Blocks</p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {blocks.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            Registered Water Points
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {stations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">
            GPS-Pinned Stations
          </p>
          <p className="mt-1 text-2xl font-bold text-[#EA580C]">
            {mappedStationsCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-medium text-slate-500">Pending Reports</p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {pendingReportsCount}
          </p>
        </div>
      </div>

      {/* Section Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'reports'
              ? 'bg-[#141416] text-white'
              : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
          }`}
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Reports Queue ({reports.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stations')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'stations'
              ? 'bg-[#141416] text-white'
              : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
          }`}
        >
          <Droplets className="h-4 w-4" aria-hidden="true" />
          Water Stations ({stations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('blocks')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
            activeTab === 'blocks'
              ? 'bg-[#141416] text-white'
              : 'bg-white text-zinc-700 border border-zinc-200 hover:bg-zinc-50'
          }`}
        >
          <Building2 className="h-4 w-4" aria-hidden="true" />
          Campus Blocks ({blocks.length})
        </button>
      </div>

      {/* TAB 1: REPORTS QUEUE */}
      {activeTab === 'reports' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Pending', 'Approved', 'Resolved', 'Rejected'] as const).map(
              (status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setReportFilter(status)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    reportFilter === status
                      ? 'bg-[#EA580C] text-white'
                      : 'bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50'
                  }`}
                >
                  {status}
                </button>
              )
            )}
          </div>

          {filteredReports.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No reports in this filter category.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredReports.map((rep) => {
                const stn = stationMap.get(rep.stationId);
                const blk = blockMap.get(rep.blockId);
                const noteDraft =
                  notesDrafts[rep.id] ?? rep.resolutionNotes ?? '';
                const statusDraft = stationStatusDrafts[rep.id] ?? '';

                return (
                  <div
                    key={rep.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs text-slate-500">
                            {rep.id}
                          </span>
                          <span
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${getReviewStatusStyle(
                              rep.reviewStatus
                            )}`}
                          >
                            {rep.reviewStatus}
                          </span>
                          {rep.isDemo && <DemoBadge label="Demo" />}
                        </div>
                        <h3 className="mt-1 text-base font-semibold text-slate-900">
                          {rep.issueCategory}
                        </h3>
                        <p className="text-xs font-medium text-[#EA580C]">
                          {blk ? `Block ${blk.blockNumber}` : rep.blockId} •{' '}
                          {stn ? (
                            <button
                              type="button"
                              onClick={() =>
                                onNavigate({ page: 'station', stationId: stn.id })
                              }
                              className="hover:underline"
                            >
                              {stn.name}
                            </button>
                          ) : (
                            'Unlisted water point'
                          )}
                        </p>
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDateTime(rep.submittedAt)}
                      </span>
                    </div>

                    {rep.description && (
                      <p className="mt-2 rounded-xl bg-[#F7F6F4] px-3 py-2 text-xs text-zinc-700">
                        {rep.description}
                      </p>
                    )}

                    {/* Review Controls */}
                    <div className="mt-3 grid gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-12 sm:items-end">
                      <div className="sm:col-span-5">
                        <label className="block text-[11px] font-medium text-slate-500">
                          Resolution Notes
                        </label>
                        <input
                          type="text"
                          value={noteDraft}
                          onChange={(e) =>
                            setNotesDrafts((prev) => ({
                              ...prev,
                              [rep.id]: e.target.value,
                            }))
                          }
                          placeholder="Add verification or maintenance note..."
                          className="mt-1 w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs focus:border-[#EA580C] focus:outline-none"
                        />
                      </div>

                      {stn && (
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-slate-500">
                            Update Station Status (Optional)
                          </label>
                          <select
                            value={statusDraft}
                            onChange={(e) =>
                              setStationStatusDrafts((prev) => ({
                                ...prev,
                                [rep.id]: e.target.value as StationStatus | '',
                              }))
                            }
                            className="mt-1 w-full rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs focus:border-[#EA580C] focus:outline-none"
                          >
                            <option value="">Keep current ({stn.reportedStatus})</option>
                            {STATION_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                Set: {getStatusLabel(st)}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div
                        className={`${
                          stn ? 'sm:col-span-4' : 'sm:col-span-7'
                        } flex flex-wrap gap-1.5 sm:justify-end`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            handleReportAction(
                              rep.id,
                              'Approved',
                              noteDraft,
                              statusDraft || undefined
                            )
                          }
                          className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReportAction(
                              rep.id,
                              'Resolved',
                              noteDraft,
                              statusDraft || undefined
                            )
                          }
                          className="rounded-lg bg-[#EA580C] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#C2410C]"
                        >
                          Resolve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleReportAction(rep.id, 'Rejected', noteDraft)
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: WATER STATIONS */}
      {activeTab === 'stations' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Add verified water refill stations, update availability, or add
              GPS coordinates.
            </p>
            <button
              type="button"
              onClick={openNewStationForm}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Water Station
            </button>
          </div>

          {/* Station Editor Drawer/Card */}
          {editingStation && (
            <form
              onSubmit={handleSaveStation}
              className="rounded-2xl border border-[#EA580C]/35 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {editingStation.id ? 'Edit Water Station' : 'Add Water Station'}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingStation(null);
                    setShowCoordPicker(false);
                  }}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Station Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingStation.name}
                    onChange={(e) =>
                      setEditingStation({ ...editingStation, name: e.target.value })
                    }
                    placeholder="e.g., RO Station — Block 14 Ground"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Campus Block *
                  </label>
                  <select
                    value={editingStation.blockId}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        blockId: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  >
                    {blocks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.isPlaceholderName
                          ? `Block ${b.blockNumber}`
                          : `Block ${b.blockNumber} — ${b.blockName}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Floor / Nearby Landmark
                  </label>
                  <input
                    type="text"
                    value={editingStation.floorOrLandmark}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        floorOrLandmark: e.target.value,
                      })
                    }
                    placeholder="e.g., Ground Floor, near main staircase"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Station Type
                  </label>
                  <select
                    value={editingStation.stationType}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        stationType: e.target.value as StationType,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  >
                    {STATION_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Reported Availability
                  </label>
                  <select
                    value={editingStation.reportedStatus}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        reportedStatus: e.target.value as StationStatus,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  >
                    {STATION_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {getStatusLabel(st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Verification Source
                  </label>
                  <input
                    type="text"
                    value={editingStation.verificationSource}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        verificationSource: e.target.value,
                      })
                    }
                    placeholder="e.g., Field audit by INT335 team"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                {/* Coordinates Row */}
                <div className="sm:col-span-2 rounded-xl border border-zinc-200 bg-[#F7F6F4] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-slate-800">
                        Geographical Coordinates (Optional)
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Leave blank if GPS coordinates are not yet verified.
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCoordPicker((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-semibold text-[#C2410C] border border-zinc-200 hover:bg-[#FFF3EB]"
                      >
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {showCoordPicker ? 'Hide Map Picker' : 'Pick on Map'}
                      </button>
                      {(editingStation.latitude || editingStation.longitude) && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStation({
                              ...editingStation,
                              latitude: '',
                              longitude: '',
                            })
                          }
                          className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 border border-slate-200 hover:bg-slate-100"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">
                        Latitude
                      </label>
                      <input
                        type="text"
                        value={editingStation.latitude}
                        onChange={(e) =>
                          setEditingStation({
                            ...editingStation,
                            latitude: e.target.value,
                          })
                        }
                        placeholder="e.g., 31.255120"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#EA580C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-600">
                        Longitude
                      </label>
                      <input
                        type="text"
                        value={editingStation.longitude}
                        onChange={(e) =>
                          setEditingStation({
                            ...editingStation,
                            longitude: e.target.value,
                          })
                        }
                        placeholder="e.g., 75.704890"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs focus:border-[#EA580C] focus:outline-none"
                      />
                    </div>
                  </div>

                  {showCoordPicker && (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-medium text-[#EA580C]">
                        Click anywhere on the OpenStreetMap below to populate
                        latitude & longitude:
                      </p>
                      <LeafletMap
                        stations={[]}
                        blocks={blocks}
                        selectedStationId={null}
                        onSelectStation={() => {}}
                        heightClass="h-56"
                        pickerMode
                        pickedCoords={
                          editingStation.latitude.trim() !== '' &&
                          editingStation.longitude.trim() !== '' &&
                          Number.isFinite(Number(editingStation.latitude)) &&
                          Number.isFinite(Number(editingStation.longitude))
                            ? {
                                lat: Number(editingStation.latitude),
                                lng: Number(editingStation.longitude),
                              }
                            : null
                        }
                        onPickCoords={(lat, lng) =>
                          setEditingStation((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  latitude: String(lat),
                                  longitude: String(lng),
                                }
                              : null
                          )
                        }
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Maintenance Status
                  </label>
                  <input
                    type="text"
                    value={editingStation.maintenanceStatus}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        maintenanceStatus: e.target.value,
                      })
                    }
                    placeholder="e.g., Operational / Filter due"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Directions
                  </label>
                  <input
                    type="text"
                    value={editingStation.directions}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        directions: e.target.value,
                      })
                    }
                    placeholder="Indoor walking directions..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Maintenance Notes
                  </label>
                  <textarea
                    rows={2}
                    value={editingStation.maintenanceNotes}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        maintenanceNotes: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center gap-2">
                  <input
                    id="station-is-demo"
                    type="checkbox"
                    checked={editingStation.isDemo}
                    onChange={(e) =>
                      setEditingStation({
                        ...editingStation,
                        isDemo: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-zinc-300 text-[#EA580C]"
                  />
                  <label
                    htmlFor="station-is-demo"
                    className="text-xs text-slate-700"
                  >
                    Mark as Demo Data (uncheck once verified by campus audit)
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingStation(null);
                    setShowCoordPicker(false);
                  }}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Save Station
                </button>
              </div>
            </form>
          )}

          {/* Stations Table/List */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Station</th>
                    <th className="px-4 py-3">Block</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">GPS</th>
                    <th className="px-4 py-3">Reported Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {stations.map((stn) => {
                    const blk = blockMap.get(stn.blockId);
                    const mapped = hasCoordinates(stn.latitude, stn.longitude);
                    return (
                      <tr key={stn.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-slate-900">
                              {stn.name}
                            </span>
                            {stn.isDemo && <DemoBadge label="Demo" />}
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {stn.floorOrLandmark}
                          </p>
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-700">
                          {blk ? `Block ${blk.blockNumber}` : stn.blockId}
                        </td>
                        <td className="px-4 py-3 text-slate-600">
                          {stn.stationType}
                        </td>
                        <td className="px-4 py-3">
                          {mapped ? (
                            <span className="text-emerald-700 font-medium">
                              Pinned
                            </span>
                          ) : (
                            <span className="text-slate-400">Pending</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <StatusBadge status={stn.reportedStatus} />
                            <select
                              aria-label={`Change status for ${stn.name}`}
                              value={stn.reportedStatus}
                              onChange={(e) =>
                                handleQuickStationStatus(
                                  stn,
                                  e.target.value as StationStatus
                                )
                              }
                              className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700 focus:border-[#EA580C] focus:outline-none"
                            >
                              {STATION_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {getStatusLabel(st)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openEditStationForm(stn)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CAMPUS BLOCKS */}
      {activeTab === 'blocks' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <input
              type="text"
              value={blockSearch}
              onChange={(e) => setBlockSearch(e.target.value)}
              placeholder="Filter 57 blocks by number or name..."
              className="w-full sm:max-w-xs rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
            />
            <button
              type="button"
              onClick={openNewBlockForm}
              className="inline-flex items-center gap-1.5 self-start rounded-xl bg-[#EA580C] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add New Block
            </button>
          </div>

          {editingBlock && (
            <form
              onSubmit={handleSaveBlock}
              className="rounded-2xl border border-[#EA580C]/35 bg-white p-5 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  {editingBlock.id
                    ? `Edit Block ${editingBlock.blockNumber}`
                    : 'Add Campus Block'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingBlock(null)}
                  className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Block Number *
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={editingBlock.blockNumber}
                    onChange={(e) =>
                      setEditingBlock({
                        ...editingBlock,
                        blockNumber: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Block Name / Department
                  </label>
                  <input
                    type="text"
                    value={editingBlock.blockName}
                    onChange={(e) =>
                      setEditingBlock({
                        ...editingBlock,
                        blockName: e.target.value,
                      })
                    }
                    placeholder="e.g., School of Computer Science"
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Description
                  </label>
                  <input
                    type="text"
                    value={editingBlock.description}
                    onChange={(e) =>
                      setEditingBlock({
                        ...editingBlock,
                        description: e.target.value,
                      })
                    }
                    placeholder="Notes about block access or landmarks..."
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Block Latitude (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingBlock.latitude}
                    onChange={(e) =>
                      setEditingBlock({
                        ...editingBlock,
                        latitude: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Block Longitude (Optional)
                  </label>
                  <input
                    type="text"
                    value={editingBlock.longitude}
                    onChange={(e) =>
                      setEditingBlock({
                        ...editingBlock,
                        longitude: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-[#EA580C] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBlock(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  Save Block
                </button>
              </div>
            </form>
          )}

          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="max-h-[480px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-3">No.</th>
                    <th className="px-4 py-3">Block Name</th>
                    <th className="px-4 py-3">Stations</th>
                    <th className="px-4 py-3">Coordinates</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredBlocks.map((b) => {
                    const count = stations.filter(
                      (s) => s.blockId === b.id
                    ).length;
                    const coords = hasCoordinates(b.latitude, b.longitude);
                    return (
                      <tr key={b.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-bold text-slate-900">
                          {b.blockNumber}
                        </td>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-medium text-slate-800">
                              {b.blockName}
                            </span>
                            {b.isPlaceholderName && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
                                Placeholder
                              </span>
                            )}
                            {b.isDemo && <DemoBadge label="Demo" />}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{count}</td>
                        <td className="px-4 py-2.5 text-slate-500">
                          {coords ? `${b.latitude}, ${b.longitude}` : 'Not set'}
                        </td>
                        <td className="px-4 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => openEditBlockForm(b)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
