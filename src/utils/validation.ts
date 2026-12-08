import {
  ISSUE_CATEGORIES,
  STATION_STATUSES,
  STATION_TYPES,
} from '../data/demoData';
import {
  IssueCategory,
  ReportReviewStatus,
  StationStatus,
  StationType,
} from '../types';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function validateCoordinatesPair(
  lat: number | null,
  lng: number | null
): ValidationResult {
  const hasLat = lat !== null;
  const hasLng = lng !== null;
  if (hasLat !== hasLng) {
    return {
      valid: false,
      error: 'Provide both latitude and longitude, or leave both blank.',
    };
  }
  if (lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) {
    return { valid: false, error: 'Latitude must be between -90 and 90.' };
  }
  if (lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) {
    return { valid: false, error: 'Longitude must be between -180 and 180.' };
  }
  return { valid: true };
}

export function validateBlockInput(input: {
  blockNumber: number;
  blockName: string;
  description: string;
  latitude: number | null;
  longitude: number | null;
}): ValidationResult {
  if (
    !Number.isInteger(input.blockNumber) ||
    input.blockNumber < 1 ||
    input.blockNumber > 999
  ) {
    return {
      valid: false,
      error: 'Block number must be a whole number between 1 and 999.',
    };
  }
  const trimmedName = input.blockName.trim();
  if (trimmedName.length < 1 || trimmedName.length > 120) {
    return {
      valid: false,
      error: 'Block name must be between 1 and 120 characters.',
    };
  }
  if (input.description.length > 500) {
    return {
      valid: false,
      error: 'Block description must be 500 characters or fewer.',
    };
  }
  return validateCoordinatesPair(input.latitude, input.longitude);
}

export function validateStationInput(input: {
  name: string;
  blockId: string;
  floorOrLandmark: string;
  stationType: StationType;
  reportedStatus: StationStatus;
  latitude: number | null;
  longitude: number | null;
  verificationSource: string;
  maintenanceStatus: string;
  maintenanceNotes: string;
  directions?: string;
}): ValidationResult {
  const trimmedName = input.name.trim();
  if (trimmedName.length < 2 || trimmedName.length > 120) {
    return {
      valid: false,
      error: 'Station name must be between 2 and 120 characters.',
    };
  }
  if (!input.blockId) {
    return { valid: false, error: 'Please select a campus block.' };
  }
  if (input.floorOrLandmark.length > 160) {
    return {
      valid: false,
      error: 'Floor / landmark must be 160 characters or fewer.',
    };
  }
  if (!STATION_TYPES.includes(input.stationType)) {
    return { valid: false, error: 'Invalid water station type.' };
  }
  if (!STATION_STATUSES.includes(input.reportedStatus)) {
    return { valid: false, error: 'Invalid station status.' };
  }
  if (input.verificationSource.length > 120) {
    return {
      valid: false,
      error: 'Verification source must be 120 characters or fewer.',
    };
  }
  if (input.maintenanceStatus.length > 120) {
    return {
      valid: false,
      error: 'Maintenance status must be 120 characters or fewer.',
    };
  }
  if (input.maintenanceNotes.length > 1000) {
    return {
      valid: false,
      error: 'Maintenance notes must be 1000 characters or fewer.',
    };
  }
  if ((input.directions ?? '').length > 500) {
    return {
      valid: false,
      error: 'Directions must be 500 characters or fewer.',
    };
  }
  return validateCoordinatesPair(input.latitude, input.longitude);
}

export function validateReportInput(input: {
  blockId: string;
  stationId: string;
  issueCategory: IssueCategory;
  description: string;
}): ValidationResult {
  if (!input.blockId) {
    return { valid: false, error: 'Please select a campus block.' };
  }
  if (!input.stationId) {
    return { valid: false, error: 'Please select a water station.' };
  }
  if (!ISSUE_CATEGORIES.includes(input.issueCategory)) {
    return { valid: false, error: 'Please choose a valid issue category.' };
  }
  if (input.description.trim().length > 1000) {
    return {
      valid: false,
      error: 'Description must be 1000 characters or fewer.',
    };
  }
  return { valid: true };
}

export function validateReviewInput(input: {
  reviewStatus: ReportReviewStatus;
  resolutionNotes: string;
}): ValidationResult {
  const validStatuses: ReportReviewStatus[] = [
    'Pending',
    'Approved',
    'Rejected',
    'Resolved',
  ];
  if (!validStatuses.includes(input.reviewStatus)) {
    return { valid: false, error: 'Invalid report review status.' };
  }
  if (input.resolutionNotes.trim().length > 1000) {
    return {
      valid: false,
      error: 'Resolution notes must be 1000 characters or fewer.',
    };
  }
  return { valid: true };
}
