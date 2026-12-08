import {
  Block,
  IssueCategory,
  IssueReport,
  RefillMapDataset,
  StationStatus,
  StationType,
  WaterStation,
} from '../types';

export const STATION_TYPES: StationType[] = [
  'RO water station',
  'Water cooler',
  'Drinking water tap',
  'Other refill point',
];

export const STATION_STATUSES: StationStatus[] = [
  'Working',
  'Needs verification',
  'Reported unavailable',
  'Under maintenance',
  'Unknown',
];

export const ISSUE_CATEGORIES: IssueCategory[] = [
  'Water not flowing',
  'Water cooler not functioning',
  'Water point appears unclean',
  'Water availability problem',
  'Maintenance required',
  'Incorrect station information',
  'Other',
];

/**
 * General geographic center of the LPU campus region (Phagwara, Punjab)
 * used ONLY to frame the OpenStreetMap viewport when no station pins exist.
 * Individual blocks/stations do NOT have invented coordinates.
 */
export const LPU_CAMPUS_VIEWPORT_CENTER: [number, number] = [31.255, 75.705];
export const LPU_CAMPUS_VIEWPORT_ZOOM = 15;

const DEMO_BLOCK_NUMBERS = new Set([14, 25, 32, 34, 38, 55]);

/**
 * Creates all 57 initial campus blocks (Block 1 through Block 57).
 * Coordinates remain null until verified during campus audit.
 */
export function createInitialBlocks(): Block[] {
  return Array.from({ length: 57 }, (_, idx) => {
    const num = idx + 1;
    const isDemoBlock = DEMO_BLOCK_NUMBERS.has(num);
    return {
      id: `block-${num}`,
      blockNumber: num,
      blockName: `Block ${num}`,
      latitude: null,
      longitude: null,
      description: isDemoBlock
        ? `Sample demonstration entry for Block ${num}. Actual block title and verified GPS coordinates can be added in Admin Mode.`
        : '',
      isPlaceholderName: true,
      isDemo: isDemoBlock,
    };
  });
}

/**
 * Sample demonstration stations for prototype usability testing.
 * Clearly flagged with isDemo: true and null GPS coordinates so no fake
 * pins are placed on the geographical map.
 */
export const DEMO_STATIONS: WaterStation[] = [
  {
    id: 'STN-14-01',
    name: 'Demo RO Unit — Block 14 Ground',
    blockId: 'block-14',
    floorOrLandmark: 'Ground Floor, near main lobby (Sample record)',
    stationType: 'RO water station',
    latitude: null,
    longitude: null,
    reportedStatus: 'Working',
    lastVerifiedAt: '2026-12-02T09:30:00.000Z',
    verificationSource: 'Demo dataset (sample audit)',
    maintenanceStatus: 'Routine schedule (demo)',
    maintenanceNotes: 'Sample record for testing station status and reporting flow.',
    directions: 'Enter Block 14 main corridor and turn left past the notice board (sample placeholder).',
    isDemo: true,
  },
  {
    id: 'STN-14-02',
    name: 'Demo Water Cooler — Block 14 2nd Floor',
    blockId: 'block-14',
    floorOrLandmark: '2nd Floor, East staircase landing (Sample record)',
    stationType: 'Water cooler',
    latitude: null,
    longitude: null,
    reportedStatus: 'Needs verification',
    lastVerifiedAt: '2026-11-30T14:15:00.000Z',
    verificationSource: 'Demo student report',
    maintenanceStatus: 'Pending inspection',
    maintenanceNotes: 'Flagged in sample data for low cooling output; awaiting verification.',
    directions: 'Take East staircase to 2nd floor; located beside classroom corridor (sample placeholder).',
    isDemo: true,
  },
  {
    id: 'STN-25-01',
    name: 'Demo RO Station — Block 25 Atrium',
    blockId: 'block-25',
    floorOrLandmark: 'Ground Floor, central corridor (Sample record)',
    stationType: 'RO water station',
    latitude: null,
    longitude: null,
    reportedStatus: 'Working',
    lastVerifiedAt: '2026-12-03T04:45:00.000Z',
    verificationSource: 'Demo dataset (sample audit)',
    maintenanceStatus: 'Active (demo)',
    maintenanceNotes: 'Sample working RO station used in prototype walkthroughs.',
    directions: 'Located near the ground-floor central seating area (sample placeholder).',
    isDemo: true,
  },
  {
    id: 'STN-25-02',
    name: 'Demo Drinking Tap — Block 25 Courtyard',
    blockId: 'block-25',
    floorOrLandmark: 'Outer courtyard wall (Sample record)',
    stationType: 'Drinking water tap',
    latitude: null,
    longitude: null,
    reportedStatus: 'Reported unavailable',
    lastVerifiedAt: '2026-12-01T11:20:00.000Z',
    verificationSource: 'Demo admin review',
    maintenanceStatus: 'Valve issue reported (demo)',
    maintenanceNotes: 'Marked unavailable in demo dataset to illustrate red status indicator.',
    directions: 'Outside South exit beside bicycle parking (sample placeholder).',
    isDemo: true,
  },
  {
    id: 'STN-32-01',
    name: 'Demo Water Cooler — Block 32 1st Floor',
    blockId: 'block-32',
    floorOrLandmark: '1st Floor, North wing (Sample record)',
    stationType: 'Water cooler',
    latitude: null,
    longitude: null,
    reportedStatus: 'Working',
    lastVerifiedAt: '2026-12-02T16:00:00.000Z',
    verificationSource: 'Demo dataset (sample audit)',
    maintenanceStatus: 'Active (demo)',
    maintenanceNotes: 'Sample station for Block 32 navigation testing.',
    isDemo: true,
  },
  {
    id: 'STN-34-01',
    name: 'Demo RO Unit — Block 34 Ground',
    blockId: 'block-34',
    floorOrLandmark: 'Ground Floor, near lift lobby (Sample record)',
    stationType: 'RO water station',
    latitude: null,
    longitude: null,
    reportedStatus: 'Under maintenance',
    lastVerifiedAt: '2026-12-01T08:00:00.000Z',
    verificationSource: 'Demo maintenance log',
    maintenanceStatus: 'Filter servicing (demo)',
    maintenanceNotes: 'Sample maintenance record — replace with verified facility updates.',
    isDemo: true,
  },
  {
    id: 'STN-38-01',
    name: 'Demo Cooler — Block 38 Mezzanine',
    blockId: 'block-38',
    floorOrLandmark: 'Mezzanine landing (Sample record)',
    stationType: 'Water cooler',
    latitude: null,
    longitude: null,
    reportedStatus: 'Needs verification',
    lastVerifiedAt: '2026-11-29T10:10:00.000Z',
    verificationSource: 'Demo student report',
    maintenanceStatus: 'Verification requested',
    maintenanceNotes: 'Sample entry demonstrating status review queue.',
    isDemo: true,
  },
  {
    id: 'STN-55-01',
    name: 'Demo Refill Point — Block 55',
    blockId: 'block-55',
    floorOrLandmark: 'Ground Floor entrance (Sample record)',
    stationType: 'Other refill point',
    latitude: null,
    longitude: null,
    reportedStatus: 'Unknown',
    lastVerifiedAt: '2026-11-25T12:00:00.000Z',
    verificationSource: 'Demo placeholder',
    maintenanceStatus: 'Not yet audited',
    maintenanceNotes: 'Sample entry illustrating Unknown status.',
    isDemo: true,
  },
];

export const DEMO_REPORTS: IssueReport[] = [
  {
    id: 'REP-DEMO-101',
    stationId: 'STN-14-02',
    blockId: 'block-14',
    issueCategory: 'Water cooler not functioning',
    description: 'Sample report: Water flow works, but cooling unit seems warm during afternoon hours.',
    submittedAt: '2026-11-30T14:15:00.000Z',
    reviewStatus: 'Pending',
    resolutionNotes: '',
    isDemo: true,
  },
  {
    id: 'REP-DEMO-102',
    stationId: 'STN-25-02',
    blockId: 'block-25',
    issueCategory: 'Water not flowing',
    description: 'Sample report: Tap handle is loose and no water is coming out.',
    submittedAt: '2026-12-01T10:05:00.000Z',
    reviewStatus: 'Approved',
    resolutionNotes: 'Sample admin action: Confirmed outage and marked station Reported unavailable.',
    isDemo: true,
  },
  {
    id: 'REP-DEMO-103',
    stationId: 'STN-38-01',
    blockId: 'block-38',
    issueCategory: 'Water point appears unclean',
    description: 'Sample report: Drip tray needs cleaning around the drain grate.',
    submittedAt: '2026-11-29T10:10:00.000Z',
    reviewStatus: 'Pending',
    resolutionNotes: '',
    isDemo: true,
  },
];

export function createInitialDataset(): RefillMapDataset {
  return {
    blocks: createInitialBlocks(),
    stations: DEMO_STATIONS.map((s) => ({ ...s })),
    reports: DEMO_REPORTS.map((r) => ({ ...r })),
    lastUpdatedAt: new Date().toISOString(),
  };
}
