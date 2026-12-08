import { useCallback, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  applyBlockUpsert,
  applyReportReview,
  applyReportSubmission,
  applyStationUpsert,
  computeDashboardStats,
  dataAdapter,
  NewReportInput,
} from '../services/dataService';
import {
  AdminAuthState,
  checkAdminAuthState,
  fetchSupabaseDataset,
  insertSupabaseReport,
  reviewSupabaseReport,
  signInSupabaseAdmin,
  signOutSupabaseAdmin,
  upsertSupabaseBlock,
  upsertSupabaseStation,
} from '../services/supabaseService';
import {
  Block,
  IssueReport,
  RefillMapDataset,
  ReportReviewStatus,
  StationStatus,
  WaterStation,
} from '../types';
import {
  validateBlockInput,
  validateReportInput,
  validateReviewInput,
  validateStationInput,
} from '../utils/validation';

export function useRefillMapData() {
  const [dataset, setDataset] = useState<RefillMapDataset>(() =>
    isSupabaseConfigured
      ? {
          blocks: [],
          stations: [],
          reports: [],
          lastUpdatedAt: new Date().toISOString(),
        }
      : dataAdapter.loadDataset()
  );

  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [dataError, setDataError] = useState<string | null>(null);
  const [adminAuth, setAdminAuth] = useState<AdminAuthState>({
    checked: !isSupabaseConfigured,
    userId: null,
    email: null,
    isAdmin: !isSupabaseConfigured,
  });

  const refreshFromBackend = useCallback(async () => {
    if (!isSupabaseConfigured) {
      setDataset(dataAdapter.loadDataset());
      setIsLoading(false);
      setDataError(null);
      return;
    }

    try {
      const remote = await fetchSupabaseDataset();
      setDataset(remote);
      setDataError(null);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to load shared campus data from Supabase.';
      setDataError(message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial load + Supabase Realtime + window focus sync
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    refreshFromBackend();
    checkAdminAuthState().then(setAdminAuth).catch(() => {});

    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      checkAdminAuthState().then(setAdminAuth).catch(() => {});
    });

    const channel = supabase
      .channel('refillmap-live-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campus_blocks' },
        () => {
          refreshFromBackend();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'water_stations' },
        () => {
          refreshFromBackend();
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'issue_reports' },
        () => {
          refreshFromBackend();
        }
      )
      .subscribe();

    const handleFocus = () => {
      refreshFromBackend();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      authListener.subscription.unsubscribe();
      supabase?.removeChannel(channel);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshFromBackend]);

  const commitLocalDataset = useCallback((next: RefillMapDataset) => {
    dataAdapter.saveDataset(next);
    setDataset(next);
  }, []);

  const stats = useMemo(() => computeDashboardStats(dataset), [dataset]);

  const submitReport = useCallback(
    async (input: NewReportInput): Promise<IssueReport> => {
      const validation = validateReportInput(input);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      if (!isSupabaseConfigured) {
        const { nextDataset, createdReport } = applyReportSubmission(
          dataset,
          input
        );
        commitLocalDataset(nextDataset);
        return createdReport;
      }

      const created = await insertSupabaseReport(input);
      await refreshFromBackend();
      return created;
    },
    [dataset, commitLocalDataset, refreshFromBackend]
  );

  const upsertBlock = useCallback(
    async (blockInput: Omit<Block, 'id'> & { id?: string }): Promise<void> => {
      const validation = validateBlockInput(blockInput);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      if (!isSupabaseConfigured) {
        const next = applyBlockUpsert(dataset, blockInput);
        commitLocalDataset(next);
        return;
      }

      await upsertSupabaseBlock(blockInput);
      await refreshFromBackend();
    },
    [dataset, commitLocalDataset, refreshFromBackend]
  );

  const upsertStation = useCallback(
    async (
      stationInput: Omit<WaterStation, 'id'> & { id?: string }
    ): Promise<void> => {
      const validation = validateStationInput(stationInput);
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      if (!isSupabaseConfigured) {
        const next = applyStationUpsert(dataset, stationInput);
        commitLocalDataset(next);
        return;
      }

      const block = dataset.blocks.find((b) => b.id === stationInput.blockId);
      await upsertSupabaseStation(stationInput, block?.blockNumber);
      await refreshFromBackend();
    },
    [dataset, commitLocalDataset, refreshFromBackend]
  );

  const reviewReport = useCallback(
    async (
      reportId: string,
      reviewStatus: ReportReviewStatus,
      resolutionNotes: string,
      updatedStationStatus?: StationStatus
    ): Promise<void> => {
      const validation = validateReviewInput({ reviewStatus, resolutionNotes });
      if (!validation.valid) {
        throw new Error(validation.error);
      }

      if (!isSupabaseConfigured) {
        const next = applyReportReview(
          dataset,
          reportId,
          reviewStatus,
          resolutionNotes,
          updatedStationStatus
        );
        commitLocalDataset(next);
        return;
      }

      const target = dataset.reports.find((r) => r.id === reportId);
      if (!target) {
        throw new Error('Report record not found.');
      }

      await reviewSupabaseReport(
        reportId,
        target.stationId,
        reviewStatus,
        resolutionNotes,
        updatedStationStatus
      );
      await refreshFromBackend();
    },
    [dataset, commitLocalDataset, refreshFromBackend]
  );

  const resetDemoData = useCallback(() => {
    if (isSupabaseConfigured) return;
    const fresh = dataAdapter.resetToDemo();
    setDataset(fresh);
  }, []);

  const signInAdmin = useCallback(async (email: string, password: string) => {
    const nextAuth = await signInSupabaseAdmin(email, password);
    setAdminAuth(nextAuth);
    return nextAuth;
  }, []);

  const signOutAdmin = useCallback(async () => {
    await signOutSupabaseAdmin();
    setAdminAuth({
      checked: true,
      userId: null,
      email: null,
      isAdmin: false,
    });
  }, []);

  return {
    dataset,
    stats,
    isSupabaseMode: isSupabaseConfigured,
    isLoading,
    dataError,
    adminAuth,
    refreshFromBackend,
    submitReport,
    upsertBlock,
    upsertStation,
    reviewReport,
    resetDemoData,
    signInAdmin,
    signOutAdmin,
  };
}
