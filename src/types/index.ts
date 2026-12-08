export type StationType =
  | 'RO water station'
  | 'Water cooler'
  | 'Drinking water tap'
  | 'Other refill point';

export type StationStatus =
  | 'Working'
  | 'Needs verification'
  | 'Reported unavailable'
  | 'Under maintenance'
  | 'Unknown';

export type IssueCategory =
  | 'Water not flowing'
  | 'Water cooler not functioning'
  | 'Water point appears unclean'
  | 'Water availability problem'
  | 'Maintenance required'
  | 'Incorrect station information'
  | 'Other';

export type ReportReviewStatus =
  | 'Pending'
  | 'Approved'
  | 'Rejected'
  | 'Resolved';

export interface Block {
  id: string;
  blockNumber: number;
  blockName: string;
  latitude: number | null;
  longitude: number | null;
  description: string;
  isPlaceholderName: boolean;
  isDemo: boolean;
}

export interface WaterStation {
  id: string;
  name: string;
  blockId: string;
  floorOrLandmark: string;
  stationType: StationType;
  latitude: number | null;
  longitude: number | null;
  reportedStatus: StationStatus;
  lastVerifiedAt: string; // ISO timestamp
  verificationSource: string;
  maintenanceStatus: string;
  maintenanceNotes: string;
  directions?: string;
  isDemo: boolean;
}

export interface IssueReport {
  id: string;
  stationId: string;
  blockId: string;
  issueCategory: IssueCategory;
  description: string;
  submittedAt: string; // ISO timestamp
  reviewStatus: ReportReviewStatus;
  resolutionNotes: string;
  isDemo: boolean;
}

export interface RefillMapDataset {
  blocks: Block[];
  stations: WaterStation[];
  reports: IssueReport[];
  lastUpdatedAt: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'map'; stationId?: string }
  | { page: 'blocks'; blockId?: string }
  | { page: 'station'; stationId: string }
  | { page: 'report'; blockId?: string; stationId?: string }
  | { page: 'about' }
  | { page: 'admin' };
