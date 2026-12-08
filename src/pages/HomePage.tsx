import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Droplets,
  HelpCircle,
  Info,
  MapPin,
  Search,
  XCircle,
} from 'lucide-react';
import { AppRoute, Block, WaterStation } from '../types';
import { StationCard } from '../components/StationCard';
import { LeafletMap } from '../components/LeafletMap';
import { hasCoordinates } from '../utils/formatters';

interface HomePageProps {
  blocks: Block[];
  stations: WaterStation[];
  stats: {
    totalBlocks: number;
    totalStations: number;
    workingStations: number;
    needsVerificationStations: number;
    unavailableStations: number;
    stationsWithCoordinates: number;
    blocksWithStations: number;
  };
  selectedBlockId: string;
  onSelectBlockId: (blockId: string) => void;
  onNavigate: (route: AppRoute) => void;
  isSupabaseMode?: boolean;
}

export const HomePage: React.FC<HomePageProps> = ({
  blocks,
  stations,
  stats,
  selectedBlockId,
  onSelectBlockId,
  onNavigate,
  isSupabaseMode = false,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const blockMap = useMemo(
    () => new Map(blocks.map((b) => [b.id, b])),
    [blocks]
  );

  const selectedBlock = blockMap.get(selectedBlockId) ?? blocks[0];
  const selectedBlockStations = useMemo(
    () => stations.filter((s) => s.blockId === selectedBlock?.id),
    [stations, selectedBlock]
  );

  const recentlyUpdatedStations = useMemo(() => {
    return [...stations]
      .sort(
        (a, b) =>
          new Date(b.lastVerifiedAt).getTime() -
          new Date(a.lastVerifiedAt).getTime()
      )
      .slice(0, 6);
  }, [stations]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { blocks: [] as Block[], stations: [] as WaterStation[] };

    const matchingBlocks = blocks
      .filter(
        (b) =>
          `block ${b.blockNumber}`.includes(q) ||
          String(b.blockNumber) === q ||
          b.blockName.toLowerCase().includes(q)
      )
      .slice(0, 5);

    const matchingStations = stations
      .filter((s) => {
        const blk = blockMap.get(s.blockId);
        return (
          s.name.toLowerCase().includes(q) ||
          s.floorOrLandmark.toLowerCase().includes(q) ||
          s.stationType.toLowerCase().includes(q) ||
          (blk && `block ${blk.blockNumber}`.includes(q))
        );
      })
      .slice(0, 5);

    return { blocks: matchingBlocks, stations: matchingStations };
  }, [searchQuery, blocks, stations, blockMap]);

  const mappedStations = useMemo(
    () =>
      stations.filter((s) => hasCoordinates(s.latitude, s.longitude)),
    [stations]
  );

  const demoStationsCount = useMemo(
    () => stations.filter((s) => s.isDemo).length,
    [stations]
  );

  return (
    <div className="space-y-6">
      {/* Prototype & Data Transparency Banner */}
      <div className="flex flex-col gap-2 rounded-2xl border border-[#EA580C]/25 bg-[#FFF3EB] px-4 py-3 text-sm text-zinc-900 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
          <div>
            <span className="font-semibold text-[#C2410C]">
              {isSupabaseMode
                ? 'INT335 (P16) • Shared Campus Database:'
                : 'INT335 Prototype (P16) • Local Demo Mode:'}
            </span>{' '}
            <span>
              {demoStationsCount > 0
                ? `${demoStationsCount} of ${stats.totalStations} water points are sample demonstration records. Blocks without collected data show empty states.`
                : isSupabaseMode
                  ? 'Showing live campus water station records synchronized across devices.'
                  : 'Showing stored campus records from local browser storage.'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate({ page: 'about' })}
          className="shrink-0 self-start rounded-lg border border-[#EA580C]/25 bg-white px-3 py-1 text-xs font-semibold text-[#C2410C] hover:bg-[#FFE5D3] sm:self-center"
        >
          About Data Accuracy
        </button>
      </div>

      {/* Hero Search & Quick Area Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Find Drinking Water Refill Points Across LPU
            </h1>
            <p className="mt-1.5 text-sm text-slate-600">
              Search any of the 57 campus blocks, inspect reported station
              availability, and report maintenance or flow issues in seconds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'blocks' })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#EA580C] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#C2410C]"
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              Browse 57 Blocks
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'report' })}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <AlertTriangle className="h-4 w-4 text-amber-600" aria-hidden="true" />
              Report an Issue
            </button>
          </div>
        </div>

        {/* Search + Block Selector Row */}
        <div className="mt-5 grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-7">
            <Search
              className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by block number (e.g. Block 14), station name, or type..."
              aria-label="Search campus blocks or water stations"
              className="w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />

            {/* Quick Search Dropdown */}
            {searchQuery.trim().length > 0 && (
              <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                {searchResults.blocks.length === 0 &&
                searchResults.stations.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-slate-500">
                    No blocks or water stations matched "{searchQuery}".
                  </p>
                ) : (
                  <div className="space-y-2">
                    {searchResults.blocks.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Campus Blocks
                        </p>
                        {searchResults.blocks.map((blk) => {
                          const count = stations.filter(
                            (s) => s.blockId === blk.id
                          ).length;
                          return (
                            <button
                              key={blk.id}
                              type="button"
                              onClick={() => {
                                onSelectBlockId(blk.id);
                                setSearchQuery('');
                                onNavigate({ page: 'blocks', blockId: blk.id });
                              }}
                              className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#FFF3EB]"
                            >
                              <span className="font-medium text-slate-800">
                                {blk.isPlaceholderName
                                  ? `Block ${blk.blockNumber}`
                                  : `Block ${blk.blockNumber} — ${blk.blockName}`}
                              </span>
                              <span className="text-xs text-slate-500">
                                {count} {count === 1 ? 'station' : 'stations'}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {searchResults.stations.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          Water Stations
                        </p>
                        {searchResults.stations.map((stn) => (
                          <button
                            key={stn.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              onNavigate({ page: 'station', stationId: stn.id });
                            }}
                            className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-[#FFF3EB]"
                          >
                            <span className="font-medium text-slate-800">
                              {stn.name}
                            </span>
                            <span className="text-xs font-semibold text-[#EA580C]">
                              View details
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Current Campus Area / Selected Block */}
          <div className="md:col-span-5 flex items-center gap-2">
            <div className="relative flex-1">
              <MapPin
                className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-[#EA580C]"
                aria-hidden="true"
              />
              <select
                value={selectedBlock?.id ?? ''}
                onChange={(e) => onSelectBlockId(e.target.value)}
                aria-label="Current campus block"
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-zinc-800 focus:border-[#EA580C] focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
              >
                {blocks.map((b) => {
                  const count = stations.filter((s) => s.blockId === b.id).length;
                  return (
                    <option key={b.id} value={b.id}>
                      {b.isPlaceholderName
                        ? `Block ${b.blockNumber}`
                        : `Block ${b.blockNumber} — ${b.blockName}`}{' '}
                      ({count > 0 ? `${count} pts` : 'No data'})
                    </option>
                  );
                })}
              </select>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigate({ page: 'blocks', blockId: selectedBlock?.id })
              }
              className="shrink-0 rounded-xl border border-zinc-200 bg-[#141416] px-3.5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              Open Block
            </button>
          </div>
        </div>

        {/* Selected Block Summary Strip */}
        {selectedBlock && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-100 bg-[#F7F6F4] px-4 py-2.5 text-xs text-zinc-600">
            <div>
              <span className="font-semibold text-slate-800">
                Selected area: Block {selectedBlock.blockNumber}
                {!selectedBlock.isPlaceholderName && ` (${selectedBlock.blockName})`}
              </span>
              <span className="mx-2 text-slate-300">|</span>
              {selectedBlockStations.length > 0 ? (
                <span>
                  {selectedBlockStations.length} registered water{' '}
                  {selectedBlockStations.length === 1 ? 'point' : 'points'}
                </span>
              ) : (
                <span>Water-point data not yet collected for this block</span>
              )}
            </div>
            {selectedBlockStations.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onNavigate({ page: 'station', stationId: selectedBlockStations[0].id })
                }
                className="inline-flex items-center gap-1 font-semibold text-[#EA580C] hover:underline"
              >
                Inspect {selectedBlockStations[0].name}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </section>

      {/* Live Calculated Statistics */}
      <section aria-label="Campus water station statistics">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Campus Blocks</span>
              <Building2 className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.totalBlocks}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {stats.blocksWithStations} with registered points
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Registered Points</span>
              <Droplets className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {stats.totalStations}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Calculated from stored data
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Reported Working</span>
              <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-emerald-700">
              {stats.workingStations}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Operational reports
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Needs Verification</span>
              <HelpCircle className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {stats.needsVerificationStations}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Awaiting review/check
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-medium">Unavailable</span>
              <XCircle className="h-4 w-4 text-red-600" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold text-red-700">
              {stats.unavailableStations}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Reported non-functional
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Map Preview + Recently Updated */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Map Preview Card */}
        <section className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
                <h2 className="text-base font-semibold text-zinc-900">
                  Interactive Map Preview
                </h2>
              </div>
              <span className="rounded-md bg-[#F7F6F4] px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                {stats.stationsWithCoordinates} GPS-mapped
              </span>
            </div>

            {mappedStations.length > 0 ? (
              <div className="mt-3">
                <LeafletMap
                  stations={mappedStations}
                  blocks={blocks}
                  selectedStationId={null}
                  onSelectStation={(stationId) =>
                    onNavigate({ page: 'station', stationId })
                  }
                  fitAllSignal={1}
                  heightClass="h-60"
                />
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-dashed border-zinc-200 bg-[#F7F6F4] p-4">
                <p className="text-xs font-semibold text-slate-800">
                  Schematic Campus Mode Active
                </p>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Verified GPS coordinates have not yet been added for LPU
                  blocks. To avoid displaying inaccurate map pins, RefillMap
                  uses the 57-block schematic directory until campus audit
                  coordinates are entered in Admin Mode.
                </p>

                {/* Compact 57-block mini status grid */}
                <div className="mt-3 grid grid-cols-10 gap-1">
                  {blocks.slice(0, 57).map((b) => {
                    const count = stations.filter(
                      (s) => s.blockId === b.id
                    ).length;
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() =>
                          onNavigate({ page: 'blocks', blockId: b.id })
                        }
                        title={`Block ${b.blockNumber}: ${count} registered station(s)`}
                        className={`h-5 rounded text-[9px] font-semibold transition ${
                          count > 0
                            ? 'bg-[#141416] text-[#FF8C42] hover:bg-[#EA580C] hover:text-white'
                            : 'bg-white border border-zinc-200 text-zinc-400 hover:border-zinc-300'
                        }`}
                      >
                        {b.blockNumber}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
            <span className="text-xs text-slate-500">
              OpenStreetMap + Schematic Grid
            </span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'map' })}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#EA580C] hover:text-[#C2410C]"
            >
              Open Explore Map
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* Recently Updated Water Points */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Recently Updated Water Points
              </h2>
              <p className="text-xs text-slate-500">
                Sorted by latest verification or student report timestamp
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'blocks' })}
              className="text-xs font-semibold text-[#EA580C] hover:underline"
            >
              View all blocks
            </button>
          </div>

          {recentlyUpdatedStations.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
              <p className="text-sm font-medium text-slate-700">
                No water stations registered yet.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Add verified water stations in Admin Mode to display them here.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {recentlyUpdatedStations.map((station) => (
                <StationCard
                  key={station.id}
                  station={station}
                  block={blockMap.get(station.blockId)}
                  compact
                  onOpenDetails={(stationId) =>
                    onNavigate({ page: 'station', stationId })
                  }
                  onReportIssue={(stn) =>
                    onNavigate({
                      page: 'report',
                      blockId: stn.blockId,
                      stationId: stn.id,
                    })
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
