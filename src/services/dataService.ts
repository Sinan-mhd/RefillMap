import { createInitialDataset } from '../data/demoData';
import {
  Block,
  IssueCategory,
  IssueReport,
  RefillMapDataset,
  ReportReviewStatus,
  StationStatus,
  WaterStation,
} from '../types';

const STORAGE_KEY = 'refillmap_lpu_dataset_v1';

/**
 * Storage abstraction designed so LocalStorage can later be swapped
 * with a backend adapter (e.g., Supabase or Firebase) without rewriting UI components.
 */
export interface RefillMapDataAdapter {
  loadDataset(): RefillMapDataset;
  saveDataset(dataset: RefillMapDataset): void;
  resetToDemo(): RefillMapDataset;
}

class LocalStorageAdapter implements RefillMapDataAdapter {
  loadDataset(): RefillMapDataset {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createInitialDataset();
        this.saveDataset(initial);
        return initial;
      }
      const parsed = JSON.parse(raw) as Partial<RefillMapDataset>;
      if (
        !Array.isArray(parsed.blocks) ||
        !Array.isArray(parsed.stations) ||
        !Array.isArray(parsed.reports)
      ) {
        const fallback = createInitialDataset();
        this.saveDataset(fallback);
        return fallback;
      }
      return {
        blocks: parsed.blocks,
        stations: parsed.stations,
        reports: parsed.reports,
        lastUpdatedAt: parsed.lastUpdatedAt || new Date().toISOString(),
      };
    } catch {
      return createInitialDataset();
    }
  }

  saveDataset(dataset: RefillMapDataset): void {
    try {
      const payload: RefillMapDataset = {
        ...dataset,
        lastUpdatedAt: new Date().toISOString(),
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      console.error('Failed to persist RefillMap dataset to LocalStorage:', err);
    }
  }

  resetToDemo(): RefillMapDataset {
    const fresh = createInitialDataset();
    this.saveDataset(fresh);
    return fresh;
  }
}

export const dataAdapter: RefillMapDataAdapter = new LocalStorageAdapter();

export function createBlockId(blockNumber: number): string {
  return `block-${blockNumber}-${Date.now().toString(36).slice(-4)}`;
}

export function createStationId(blockNumber?: number): string {
  const prefix = blockNumber ? `STN-${blockNumber}` : 'STN';
  return `${prefix}-${Date.now().toString(36).toUpperCase().slice(-5)}`;
}

export function createReportId(): string {
  return `REP-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

/**
 * Helper to compute dashboard statistics strictly from stored data.
 */
export function computeDashboardStats(dataset: RefillMapDataset) {
  const totalBlocks = dataset.blocks.length;
  const totalStations = dataset.stations.length;
  const workingStations = dataset.stations.filter(
    (s) => s.reportedStatus === 'Working'
  ).length;
  const needsVerificationStations = dataset.stations.filter(
    (s) => s.reportedStatus === 'Needs verification'
  ).length;
  const unavailableStations = dataset.stations.filter(
    (s) => s.reportedStatus === 'Reported unavailable'
  ).length;
  const maintenanceStations = dataset.stations.filter(
    (s) => s.reportedStatus === 'Under maintenance'
  ).length;
  const stationsWithCoordinates = dataset.stations.filter(
    (s) => typeof s.latitude === 'number' && typeof s.longitude === 'number'
  ).length;
  const blocksWithStations = new Set(dataset.stations.map((s) => s.blockId)).size;
  const pendingReports = dataset.reports.filter(
    (r) => r.reviewStatus === 'Pending'
  ).length;

  return {
    totalBlocks,
    totalStations,
    workingStations,
    needsVerificationStations,
    unavailableStations,
    maintenanceStations,
    stationsWithCoordinates,
    blocksWithStations,
    pendingReports,
  };
}

export interface NewReportInput {
  blockId: string;
  stationId: string;
  issueCategory: IssueCategory;
  description: string;
}

/**
 * Pure state transition for submitting an issue report:
 * - Saves the report
 * - Marks the station as "Needs verification" only if it was Working or Unknown
 *   (Never automatically marks a station "Reported unavailable" from 1 user report)
 */
export function applyReportSubmission(
  dataset: RefillMapDataset,
  input: NewReportInput
): { nextDataset: RefillMapDataset; createdReport: IssueReport } {
  const now = new Date().toISOString();
  const createdReport: IssueReport = {
    id: createReportId(),
    stationId: input.stationId,
    blockId: input.blockId,
    issueCategory: input.issueCategory,
    description: input.description.trim(),
    submittedAt: now,
    reviewStatus: 'Pending',
    resolutionNotes: '',
    isDemo: false,
  };

  const nextStations = dataset.stations.map((station) => {
    if (station.id !== input.stationId) return station;
    const shouldFlagVerification =
      station.reportedStatus === 'Working' || station.reportedStatus === 'Unknown';
    if (!shouldFlagVerification) return station;
    return {
      ...station,
      reportedStatus: 'Needs verification' as StationStatus,
      lastVerifiedAt: now,
      verificationSource: 'Student issue report (needs verification)',
    };
  });

  const nextDataset: RefillMapDataset = {
    ...dataset,
    stations: nextStations,
    reports: [createdReport, ...dataset.reports],
    lastUpdatedAt: now,
  };

  return { nextDataset, createdReport };
}

export function applyBlockUpsert(
  dataset: RefillMapDataset,
  blockInput: Omit<Block, 'id'> & { id?: string }
): RefillMapDataset {
  const now = new Date().toISOString();
  if (blockInput.id) {
    const exists = dataset.blocks.some((b) => b.id === blockInput.id);
    if (exists) {
      return {
        ...dataset,
        blocks: dataset.blocks.map((b) =>
          b.id === blockInput.id ? { ...b, ...blockInput, id: b.id } : b
        ),
        lastUpdatedAt: now,
      };
    }
  }
  const newBlock: Block = {
    ...blockInput,
    id: blockInput.id || createBlockId(blockInput.blockNumber),
  };
  return {
    ...dataset,
    blocks: [...dataset.blocks, newBlock].sort((a, b) => a.blockNumber - b.blockNumber),
    lastUpdatedAt: now,
  };
}

export function applyStationUpsert(
  dataset: RefillMapDataset,
  stationInput: Omit<WaterStation, 'id'> & { id?: string }
): RefillMapDataset {
  const now = new Date().toISOString();
  const block = dataset.blocks.find((b) => b.id === stationInput.blockId);
  if (stationInput.id) {
    const exists = dataset.stations.some((s) => s.id === stationInput.id);
    if (exists) {
      return {
        ...dataset,
        stations: dataset.stations.map((s) =>
          s.id === stationInput.id ? { ...s, ...stationInput, id: s.id } : s
        ),
        lastUpdatedAt: now,
      };
    }
  }
  const newStation: WaterStation = {
    ...stationInput,
    id: stationInput.id || createStationId(block?.blockNumber),
  };
  return {
    ...dataset,
    stations: [newStation, ...dataset.stations],
    lastUpdatedAt: now,
  };
}

export function applyReportReview(
  dataset: RefillMapDataset,
  reportId: string,
  reviewStatus: ReportReviewStatus,
  resolutionNotes: string,
  updatedStationStatus?: StationStatus
): RefillMapDataset {
  const now = new Date().toISOString();
  const targetReport = dataset.reports.find((r) => r.id === reportId);
  if (!targetReport) return dataset;

  const nextReports = dataset.reports.map((r) =>
    r.id === reportId
      ? {
          ...r,
          reviewStatus,
          resolutionNotes: resolutionNotes.trim(),
        }
      : r
  );

  const nextStations = updatedStationStatus
    ? dataset.stations.map((s) =>
        s.id === targetReport.stationId
          ? {
              ...s,
              reportedStatus: updatedStationStatus,
              lastVerifiedAt: now,
              verificationSource: 'Admin review (prototype)',
            }
          : s
      )
    : dataset.stations;

  return {
    ...dataset,
    reports: nextReports,
    stations: nextStations,
    lastUpdatedAt: now,
  };
}
