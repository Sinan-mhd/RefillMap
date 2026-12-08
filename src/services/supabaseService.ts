import { supabase } from '../lib/supabaseClient';
import {
  createBlockId,
  createReportId,
  createStationId,
  NewReportInput,
} from './dataService';
import {
  Block,
  IssueCategory,
  IssueReport,
  RefillMapDataset,
  ReportReviewStatus,
  StationStatus,
  StationType,
  WaterStation,
} from '../types';
import {
  validateBlockInput,
  validateReportInput,
  validateReviewInput,
  validateStationInput,
} from '../utils/validation';

interface DbBlockRow {
  id: string;
  block_number: number;
  block_name: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  is_placeholder_name: boolean;
  is_demo: boolean;
}

interface DbStationRow {
  id: string;
  name: string;
  block_id: string;
  floor_or_landmark: string;
  station_type: StationType;
  latitude: number | null;
  longitude: number | null;
  reported_status: StationStatus;
  last_verified_at: string;
  verification_source: string;
  maintenance_status: string;
  maintenance_notes: string;
  directions: string;
  is_demo: boolean;
}

interface DbReportRow {
  id: string;
  station_id: string;
  block_id: string;
  issue_category: IssueCategory;
  description: string;
  submitted_at: string;
  review_status: ReportReviewStatus;
  resolution_notes: string;
  is_demo: boolean;
}

function mapBlockFromDb(row: DbBlockRow): Block {
  return {
    id: row.id,
    blockNumber: row.block_number,
    blockName: row.block_name,
    latitude: row.latitude,
    longitude: row.longitude,
    description: row.description ?? '',
    isPlaceholderName: row.is_placeholder_name,
    isDemo: row.is_demo,
  };
}

function mapStationFromDb(row: DbStationRow): WaterStation {
  return {
    id: row.id,
    name: row.name,
    blockId: row.block_id,
    floorOrLandmark: row.floor_or_landmark ?? '',
    stationType: row.station_type,
    latitude: row.latitude,
    longitude: row.longitude,
    reportedStatus: row.reported_status,
    lastVerifiedAt: row.last_verified_at,
    verificationSource: row.verification_source ?? '',
    maintenanceStatus: row.maintenance_status ?? '',
    maintenanceNotes: row.maintenance_notes ?? '',
    directions: row.directions ?? '',
    isDemo: row.is_demo,
  };
}

function mapReportFromDb(row: DbReportRow): IssueReport {
  return {
    id: row.id,
    stationId: row.station_id,
    blockId: row.block_id,
    issueCategory: row.issue_category,
    description: row.description ?? '',
    submittedAt: row.submitted_at,
    reviewStatus: row.review_status,
    resolutionNotes: row.resolution_notes ?? '',
    isDemo: row.is_demo,
  };
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

export async function fetchSupabaseDataset(): Promise<RefillMapDataset> {
  const client = requireClient();

  const [blocksRes, stationsRes, reportsRes] = await Promise.all([
    client
      .from('campus_blocks')
      .select('*')
      .order('block_number', { ascending: true }),
    client
      .from('water_stations')
      .select('*')
      .order('last_verified_at', { ascending: false }),
    client
      .from('issue_reports')
      .select('*')
      .order('submitted_at', { ascending: false }),
  ]);

  if (blocksRes.error) throw new Error(blocksRes.error.message);
  if (stationsRes.error) throw new Error(stationsRes.error.message);
  if (reportsRes.error) throw new Error(reportsRes.error.message);

  return {
    blocks: ((blocksRes.data ?? []) as DbBlockRow[]).map(mapBlockFromDb),
    stations: ((stationsRes.data ?? []) as DbStationRow[]).map(mapStationFromDb),
    reports: ((reportsRes.data ?? []) as DbReportRow[]).map(mapReportFromDb),
    lastUpdatedAt: new Date().toISOString(),
  };
}

export async function insertSupabaseReport(
  input: NewReportInput
): Promise<IssueReport> {
  const validation = validateReportInput(input);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const client = requireClient();
  const now = new Date().toISOString();
  const payload: DbReportRow = {
    id: createReportId(),
    station_id: input.stationId,
    block_id: input.blockId,
    issue_category: input.issueCategory,
    description: input.description.trim(),
    submitted_at: now,
    review_status: 'Pending',
    resolution_notes: '',
    is_demo: false,
  };

  const { data, error } = await client
    .from('issue_reports')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapReportFromDb(data as DbReportRow);
}

export async function upsertSupabaseBlock(
  blockInput: Omit<Block, 'id'> & { id?: string }
): Promise<Block> {
  const validation = validateBlockInput(blockInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const client = requireClient();
  const id = blockInput.id || createBlockId(blockInput.blockNumber);
  const payload: DbBlockRow & { updated_at: string } = {
    id,
    block_number: blockInput.blockNumber,
    block_name: blockInput.blockName.trim(),
    latitude: blockInput.latitude,
    longitude: blockInput.longitude,
    description: blockInput.description.trim(),
    is_placeholder_name: blockInput.isPlaceholderName,
    is_demo: blockInput.isDemo,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await client
    .from('campus_blocks')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapBlockFromDb(data as DbBlockRow);
}

export async function upsertSupabaseStation(
  stationInput: Omit<WaterStation, 'id'> & { id?: string },
  blockNumber?: number
): Promise<WaterStation> {
  const validation = validateStationInput(stationInput);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const client = requireClient();
  const id = stationInput.id || createStationId(blockNumber);
  const payload: DbStationRow = {
    id,
    name: stationInput.name.trim(),
    block_id: stationInput.blockId,
    floor_or_landmark: stationInput.floorOrLandmark.trim(),
    station_type: stationInput.stationType,
    latitude: stationInput.latitude,
    longitude: stationInput.longitude,
    reported_status: stationInput.reportedStatus,
    last_verified_at: stationInput.lastVerifiedAt || new Date().toISOString(),
    verification_source:
      stationInput.verificationSource.trim() || 'Campus audit team',
    maintenance_status: stationInput.maintenanceStatus.trim(),
    maintenance_notes: stationInput.maintenanceNotes.trim(),
    directions: (stationInput.directions ?? '').trim(),
    is_demo: stationInput.isDemo,
  };

  const { data, error } = await client
    .from('water_stations')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    throw new Error(error.message);
  }

  return mapStationFromDb(data as DbStationRow);
}

export async function reviewSupabaseReport(
  reportId: string,
  stationId: string,
  reviewStatus: ReportReviewStatus,
  resolutionNotes: string,
  updatedStationStatus?: StationStatus
): Promise<void> {
  const validation = validateReviewInput({ reviewStatus, resolutionNotes });
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const client = requireClient();

  const { error: reportError } = await client
    .from('issue_reports')
    .update({
      review_status: reviewStatus,
      resolution_notes: resolutionNotes.trim(),
    })
    .eq('id', reportId);

  if (reportError) {
    throw new Error(reportError.message);
  }

  if (updatedStationStatus && stationId !== 'UNLISTED_BLOCK_STATION') {
    const { error: stationError } = await client
      .from('water_stations')
      .update({
        reported_status: updatedStationStatus,
        last_verified_at: new Date().toISOString(),
        verification_source: 'Admin review',
      })
      .eq('id', stationId);

    if (stationError) {
      throw new Error(stationError.message);
    }
  }
}

export interface AdminAuthState {
  checked: boolean;
  userId: string | null;
  email: string | null;
  isAdmin: boolean;
}

export async function checkAdminAuthState(): Promise<AdminAuthState> {
  if (!supabase) {
    return { checked: true, userId: null, email: null, isAdmin: false };
  }

  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return { checked: true, userId: null, email: null, isAdmin: false };
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', session.user.id)
    .maybeSingle();

  return {
    checked: true,
    userId: session.user.id,
    email: session.user.email ?? null,
    isAdmin: !adminErr && Boolean(adminRow),
  };
}

export async function signInSupabaseAdmin(
  email: string,
  password: string
): Promise<AdminAuthState> {
  const client = requireClient();
  const { error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) {
    throw new Error(error.message);
  }
  return checkAdminAuthState();
}

export async function signOutSupabaseAdmin(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(error.message);
  }
}
