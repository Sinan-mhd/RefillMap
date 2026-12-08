import { Block, IssueReport, WaterStation } from '../types';

function escapeCsvField(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n') || str.includes('\r')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportStationsToCsv(stations: WaterStation[], blocks: Block[]): void {
  const blockMap = new Map(blocks.map((b) => [b.id, b]));
  const headers = [
    'Station ID',
    'Station Name',
    'Block ID',
    'Block Number',
    'Block Name',
    'Floor / Landmark',
    'Station Type',
    'Latitude',
    'Longitude',
    'Reported Status',
    'Last Verified At',
    'Verification Source',
    'Maintenance Status',
    'Maintenance Notes',
    'Directions',
    'Is Demo Data',
  ];

  const rows = stations.map((s) => {
    const block = blockMap.get(s.blockId);
    return [
      s.id,
      s.name,
      s.blockId,
      block?.blockNumber ?? '',
      block?.blockName ?? '',
      s.floorOrLandmark,
      s.stationType,
      s.latitude ?? '',
      s.longitude ?? '',
      s.reportedStatus,
      s.lastVerifiedAt,
      s.verificationSource,
      s.maintenanceStatus,
      s.maintenanceNotes,
      s.directions ?? '',
      s.isDemo ? 'Yes' : 'No',
    ]
      .map(escapeCsvField)
      .join(',');
  });

  const csv = [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`refillmap-stations-${dateTag}.csv`, csv);
}

export function exportReportsToCsv(
  reports: IssueReport[],
  stations: WaterStation[],
  blocks: Block[]
): void {
  const stationMap = new Map(stations.map((s) => [s.id, s]));
  const blockMap = new Map(blocks.map((b) => [b.id, b]));

  const headers = [
    'Report ID',
    'Station ID',
    'Station Name',
    'Block Number',
    'Block Name',
    'Issue Category',
    'Description',
    'Submitted At',
    'Review Status',
    'Resolution Notes',
    'Is Demo Data',
  ];

  const rows = reports.map((r) => {
    const station = stationMap.get(r.stationId);
    const block = blockMap.get(r.blockId);
    return [
      r.id,
      r.stationId,
      station?.name ?? 'Unknown / General Block Report',
      block?.blockNumber ?? '',
      block?.blockName ?? '',
      r.issueCategory,
      r.description,
      r.submittedAt,
      r.reviewStatus,
      r.resolutionNotes,
      r.isDemo ? 'Yes' : 'No',
    ]
      .map(escapeCsvField)
      .join(',');
  });

  const csv = [headers.map(escapeCsvField).join(','), ...rows].join('\r\n');
  const dateTag = new Date().toISOString().slice(0, 10);
  triggerCsvDownload(`refillmap-reports-${dateTag}.csv`, csv);
}
