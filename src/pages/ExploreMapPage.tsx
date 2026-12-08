import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Grid,
  Info,
  Map as MapIcon,
  Maximize2,
  Search,
  ChevronRight,
} from 'lucide-react';
import { AppRoute, Block, StationStatus, WaterStation } from '../types';
import { STATION_STATUSES } from '../data/demoData';
import { LeafletMap } from '../components/LeafletMap';
import { SchematicCampusMap } from '../components/SchematicCampusMap';
import { DemoBadge, StatusBadge } from '../components/StatusBadge';
import {
  formatDateTime,
  getStatusLabel,
  hasCoordinates,
} from '../utils/formatters';

interface ExploreMapPageProps {
  blocks: Block[];
  stations: WaterStation[];
  initialStationId?: string;
  onNavigate: (route: AppRoute) => void;
}

export const ExploreMapPage: React.FC<ExploreMapPageProps> = ({
  blocks,
  stations,
  initialStationId,
  onNavigate,
}) => {
  const mappedStationsTotal = useMemo(
    () => stations.filter((s) => hasCoordinates(s.latitude, s.longitude)).length,
    [stations]
  );

  // If no stations have real GPS coordinates yet, default to schematic view
  // so we never pretend an empty map has fake pins. User can switch tabs anytime.
  const [mapMode, setMapMode] = useState<'leaflet' | 'schematic'>(
    mappedStationsTotal > 0 ? 'leaflet' : 'schematic'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StationStatus | 'All'>('All');
  const [selectedStationId, setSelectedStationId] = useState<string | null>(
    initialStationId ?? stations[0]?.id ?? null
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [fitAllSignal, setFitAllSignal] = useState(0);
  const [centerSelectedSignal, setCenterSelectedSignal] = useState(0);

  const blockMap = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks]
  );

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stations.filter((s) => {
      if (statusFilter !== 'All' && s.reportedStatus !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const blk = blockMap.get(s.blockId);
      return (
        s.name.toLowerCase().includes(q) ||
        s.floorOrLandmark.toLowerCase().includes(q) ||
        s.stationType.toLowerCase().includes(q) ||
        (blk &&
          (`block ${blk.blockNumber}`.includes(q) ||
            String(blk.blockNumber) === q ||
            blk.blockName.toLowerCase().includes(q)))
      );
    });
  }, [stations, statusFilter, searchQuery, blockMap]);

  const filteredMappedCount = useMemo(
    () =>
      filteredStations.filter((s) => hasCoordinates(s.latitude, s.longitude))
        .length,
    [filteredStations]
  );

  const selectedStation = useMemo(
    () => stations.find((s) => s.id === selectedStationId) ?? null,
    [stations, selectedStationId]
  );

  const selectedStationBlock = selectedStation
    ? blockMap.get(selectedStation.blockId)
    : undefined;

  const selectedHasCoords = selectedStation
    ? hasCoordinates(selectedStation.latitude, selectedStation.longitude)
    : false;

  const handleSelectBlockFromSchematic = (blockId: string) => {
    setSelectedBlockId(blockId);
    const firstInBlock = filteredStations.find((s) => s.blockId === blockId) ??
      stations.find((s) => s.blockId === blockId);
    if (firstInBlock) {
      setSelectedStationId(firstInBlock.id);
    } else {
      setSelectedStationId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Explore Water-Point Map
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Filter stations by reported status, search by block, or inspect the
            57-block schematic grid.
          </p>
        </div>

        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setMapMode('schematic')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mapMode === 'schematic'
                ? 'bg-[#141416] text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            Schematic Campus Map
          </button>
          <button
            type="button"
            onClick={() => setMapMode('leaflet')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              mapMode === 'leaflet'
                ? 'bg-[#141416] text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" aria-hidden="true" />
            OpenStreetMap ({mappedStationsTotal} pinned)
          </button>
        </div>
      </div>

      {/* Search & Status Filters Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search station name, block number, or floor..."
              aria-label="Search water stations on map"
              className="w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          {mapMode === 'leaflet' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setFitAllSignal((n) => n + 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Maximize2 className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                Show all registered stations
              </button>
              <button
                type="button"
                disabled={!selectedHasCoords}
                onClick={() => setCenterSelectedSignal((n) => n + 1)}
                title={
                  selectedHasCoords
                    ? 'Center map on selected station'
                    : 'Selected station does not have verified GPS coordinates yet'
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Crosshair className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                Center on selected
              </button>
            </div>
          )}
        </div>

        {/* Status Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('All')}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              statusFilter === 'All'
                ? 'bg-[#EA580C] text-white'
                : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
            }`}
          >
            All ({stations.length})
          </button>
          {STATION_STATUSES.map((st) => {
            const count = stations.filter((s) => s.reportedStatus === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  statusFilter === st
                    ? 'bg-[#EA580C] text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {getStatusLabel(st)} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Map + Station Info Card Split */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left/Main: Map Area */}
        <div className="lg:col-span-8 space-y-4">
          {mapMode === 'leaflet' ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
              {filteredMappedCount === 0 && (
                <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <div>
                      <span className="font-semibold">
                        No GPS-pinned stations to display on OpenStreetMap yet.
                      </span>{' '}
                      RefillMap does not show fake pins. Add verified latitude
                      and longitude coordinates in Admin Mode, or use the
                      Schematic Campus Map.
                    </div>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => setMapMode('schematic')}
                      className="rounded-lg bg-white px-2.5 py-1 font-semibold text-amber-900 border border-amber-200 hover:bg-amber-100"
                    >
                      Schematic View
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate({ page: 'admin' })}
                      className="rounded-lg bg-[#EA580C] px-2.5 py-1 font-semibold text-white hover:bg-[#C2410C]"
                    >
                      Add Coords in Admin
                    </button>
                  </div>
                </div>
              )}

              <LeafletMap
                stations={filteredStations}
                blocks={blocks}
                selectedStationId={selectedStationId}
                onSelectStation={(id) => setSelectedStationId(id)}
                fitAllSignal={fitAllSignal}
                centerSelectedSignal={centerSelectedSignal}
                heightClass="h-[440px]"
              />

              {/* Marker Colour Legend */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-1">
                <div className="flex flex-wrap items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#16A34A]" />
                    Reported working
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#EA580C]" />
                    Needs verification / Maint.
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#DC2626]" />
                    Reported unavailable
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#64748B]" />
                    Status unknown
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  Tiles: OpenStreetMap
                </span>
              </div>
            </div>
          ) : (
            <SchematicCampusMap
              blocks={blocks}
              stations={filteredStations}
              selectedBlockId={selectedBlockId}
              onSelectBlock={handleSelectBlockFromSchematic}
            />
          )}
        </div>

        {/* Right: Selected Station Information Card + Filtered Stations List */}
        <div className="lg:col-span-4 space-y-4">
          {/* Selected Station Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
              Selected Station Info
            </h2>

            {selectedStation ? (
              <div className="mt-3 space-y-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={selectedStation.reportedStatus} />
                  {selectedStation.isDemo && <DemoBadge />}
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {selectedStation.name}
                  </h3>
                  <p className="text-xs font-medium text-[#EA580C] mt-0.5">
                    {selectedStationBlock
                      ? selectedStationBlock.isPlaceholderName
                        ? `Block ${selectedStationBlock.blockNumber}`
                        : `Block ${selectedStationBlock.blockNumber} — ${selectedStationBlock.blockName}`
                      : selectedStation.blockId}
                  </p>
                </div>

                <div className="space-y-1 text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                  <p>
                    <span className="font-medium text-slate-700">Location:</span>{' '}
                    {selectedStation.floorOrLandmark}
                  </p>
                  <p>
                    <span className="font-medium text-slate-700">Type:</span>{' '}
                    {selectedStation.stationType}
                  </p>
                  <p>
                    <span className="font-medium text-slate-700">Last updated:</span>{' '}
                    {formatDateTime(selectedStation.lastVerifiedAt)}
                  </p>
                  <p>
                    <span className="font-medium text-slate-700">GPS:</span>{' '}
                    {selectedHasCoords
                      ? `${selectedStation.latitude}, ${selectedStation.longitude}`
                      : 'Coordinates pending audit'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'station',
                        stationId: selectedStation.id,
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-xl bg-[#EA580C] px-3 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                  >
                    Station Details
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({
                        page: 'report',
                        blockId: selectedStation.blockId,
                        stationId: selectedStation.id,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-amber-50 hover:text-amber-900"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Report
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">
                {selectedBlockId
                  ? `No registered stations match the current filters in ${
                      blockMap.get(selectedBlockId)?.blockName ?? selectedBlockId
                    }.`
                  : 'Select a map marker, schematic block, or station below to inspect details.'}
              </p>
            )}
          </div>

          {/* Matching Stations List */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">
                Matching Stations ({filteredStations.length})
              </span>
            </div>
            {filteredStations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No stations match your search or status filter.
              </div>
            ) : (
              <ul className="max-h-[300px] divide-y divide-slate-100 overflow-y-auto">
                {filteredStations.map((stn) => {
                  const blk = blockMap.get(stn.blockId);
                  const isSelected = stn.id === selectedStationId;
                  return (
                    <li key={stn.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStationId(stn.id);
                          setSelectedBlockId(stn.blockId);
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition ${
                          isSelected ? 'bg-[#FFF3EB]' : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-900">
                            {stn.name}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            Block {blk?.blockNumber ?? '?'} • {stn.stationType}
                          </p>
                        </div>
                        <StatusBadge status={stn.reportedStatus} size="sm" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
