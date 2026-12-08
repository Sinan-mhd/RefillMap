import React, { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Droplets,
  Filter,
  Grid,
  Info,
  List,
  MapPin,
  Search,
} from 'lucide-react';
import { AppRoute, Block, WaterStation } from '../types';
import { StationCard } from '../components/StationCard';
import { DemoBadge } from '../components/StatusBadge';
import { SchematicCampusMap } from '../components/SchematicCampusMap';
import { hasCoordinates } from '../utils/formatters';

interface CampusBlocksPageProps {
  blocks: Block[];
  stations: WaterStation[];
  initialBlockId?: string;
  onSelectBlockId: (blockId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

type BlockFilter = 'all' | 'with-stations' | 'no-data';

export const CampusBlocksPage: React.FC<CampusBlocksPageProps> = ({
  blocks,
  stations,
  initialBlockId,
  onSelectBlockId,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<BlockFilter>('all');
  const [viewMode, setViewMode] = useState<'directory' | 'schematic'>('directory');
  const [activeBlockId, setActiveBlockId] = useState<string>(
    initialBlockId || 'block-14'
  );

  useEffect(() => {
    if (initialBlockId) {
      setActiveBlockId(initialBlockId);
    }
  }, [initialBlockId]);

  const stationsByBlock = useMemo(() => {
    const map = new Map<string, WaterStation[]>();
    for (const s of stations) {
      const list = map.get(s.blockId) ?? [];
      list.push(s);
      map.set(s.blockId, list);
    }
    return map;
  }, [stations]);

  const filteredBlocks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blocks.filter((b) => {
      const count = (stationsByBlock.get(b.id) ?? []).length;
      if (filterMode === 'with-stations' && count === 0) return false;
      if (filterMode === 'no-data' && count > 0) return false;

      if (!q) return true;
      return (
        String(b.blockNumber) === q ||
        `block ${b.blockNumber}`.includes(q) ||
        `b${b.blockNumber}` === q ||
        b.blockName.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
      );
    });
  }, [blocks, stationsByBlock, filterMode, searchQuery]);

  const activeBlock =
    blocks.find((b) => b.id === activeBlockId) ?? filteredBlocks[0] ?? blocks[0];
  const activeBlockStations = activeBlock
    ? stationsByBlock.get(activeBlock.id) ?? []
    : [];

  const blocksWithStationsCount = useMemo(
    () => blocks.filter((b) => (stationsByBlock.get(b.id) ?? []).length > 0).length,
    [blocks, stationsByBlock]
  );

  const handleSelectBlock = (blockId: string) => {
    setActiveBlockId(blockId);
    onSelectBlockId(blockId);
  };

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Campus Blocks Directory ({blocks.length} Blocks)
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select any block from Block 1 to Block {blocks.length} to view
            registered water refill stations or audit status.
          </p>
        </div>

        {/* Toggle Directory vs Schematic Grid */}
        <div className="inline-flex self-start rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('directory')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'directory'
                ? 'bg-[#141416] text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <List className="h-3.5 w-3.5" aria-hidden="true" />
            Directory List
          </button>
          <button
            type="button"
            onClick={() => setViewMode('schematic')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              viewMode === 'schematic'
                ? 'bg-[#141416] text-white'
                : 'text-zinc-600 hover:bg-zinc-100'
            }`}
          >
            <Grid className="h-3.5 w-3.5" aria-hidden="true" />
            Schematic Grid
          </button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by block number (e.g., 14, 34) or block name..."
              aria-label="Search campus blocks"
              className="w-full rounded-xl border border-zinc-200 bg-[#F7F6F4] py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#EA580C] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#EA580C]/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Filter:
            </span>
            <button
              type="button"
              onClick={() => setFilterMode('all')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'all'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              All ({blocks.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('with-stations')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'with-stations'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              With Water Points ({blocksWithStationsCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterMode('no-data')}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filterMode === 'no-data'
                  ? 'bg-[#EA580C] text-white'
                  : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
              }`}
            >
              Pending Data ({blocks.length - blocksWithStationsCount})
            </button>
          </div>
        </div>
      </div>

      {/* Optional Schematic View */}
      {viewMode === 'schematic' && (
        <SchematicCampusMap
          blocks={blocks}
          stations={stations}
          selectedBlockId={activeBlock?.id ?? null}
          onSelectBlock={handleSelectBlock}
        />
      )}

      {/* Two-Column Directory + Selected Block Stations */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Pane: 57-Block List */}
        {viewMode === 'directory' && (
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
            <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Showing {filteredBlocks.length} of {blocks.length} blocks
              </span>
              <span className="text-[11px] text-slate-400">
                Placeholder directory
              </span>
            </div>

            {filteredBlocks.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  No blocks match your search or filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setFilterMode('all');
                  }}
                  className="mt-2 text-xs font-semibold text-[#EA580C] hover:underline"
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <ul className="max-h-[540px] divide-y divide-slate-100 overflow-y-auto">
                {filteredBlocks.map((block) => {
                  const blockStations = stationsByBlock.get(block.id) ?? [];
                  const isSelected = activeBlock?.id === block.id;
                  return (
                    <li key={block.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectBlock(block.id)}
                        className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition ${
                          isSelected
                            ? 'bg-[#FFF3EB] border-l-4 border-l-[#EA580C]'
                            : 'hover:bg-zinc-50'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                isSelected ? 'text-[#C2410C]' : 'text-zinc-900'
                              }`}
                            >
                              {block.isPlaceholderName
                                ? `Block ${block.blockNumber}`
                                : `Block ${block.blockNumber} — ${block.blockName}`}
                            </span>
                            {block.isDemo && <DemoBadge label="Demo" />}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            {blockStations.length > 0
                              ? `${blockStations.length} registered water ${
                                  blockStations.length === 1 ? 'point' : 'points'
                                }`
                              : 'Water-point info not yet collected'}
                          </p>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            blockStations.length > 0
                              ? 'bg-[#141416] text-[#FF8C42]'
                              : 'bg-zinc-100 text-zinc-500'
                          }`}
                        >
                          {blockStations.length}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {/* Right Pane: Selected Block Detail & Associated Water Stations */}
        <div
          className={
            viewMode === 'directory' ? 'lg:col-span-7 space-y-4' : 'lg:col-span-12 space-y-4'
          }
        >
          {activeBlock && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#141416] text-sm font-bold text-[#FF8C42]">
                      {activeBlock.blockNumber}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900">
                      {activeBlock.isPlaceholderName
                        ? `Block ${activeBlock.blockNumber}`
                        : `Block ${activeBlock.blockNumber} — ${activeBlock.blockName}`}
                    </h2>
                    {activeBlock.isPlaceholderName && (
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        Placeholder Name
                      </span>
                    )}
                    {activeBlock.isDemo && <DemoBadge />}
                  </div>

                  <p className="mt-2 text-sm text-slate-600">
                    {activeBlock.description ||
                      'Official block name, department details, and GPS coordinates have not yet been added.'}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate({ page: 'report', blockId: activeBlock.id })
                    }
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Report Issue in Block {activeBlock.blockNumber}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate({ page: 'admin' })}
                    className="rounded-xl bg-[#FFF3EB] px-3 py-1.5 text-xs font-semibold text-[#C2410C] hover:bg-[#FFE4D1]"
                  >
                    Edit in Admin
                  </button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  {hasCoordinates(activeBlock.latitude, activeBlock.longitude)
                    ? `Coordinates: ${activeBlock.latitude}, ${activeBlock.longitude}`
                    : 'GPS coordinates: Not yet collected'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Droplets className="h-3.5 w-3.5 text-[#EA580C]" aria-hidden="true" />
                  {activeBlockStations.length} registered water{' '}
                  {activeBlockStations.length === 1 ? 'station' : 'stations'}
                </span>
              </div>
            </div>
          )}

          {/* Stations list or Honest Empty State */}
          {activeBlockStations.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {activeBlockStations.map((station) => (
                <StationCard
                  key={station.id}
                  station={station}
                  block={activeBlock}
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
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F7F6F4] text-zinc-400">
                <Building2 className="h-6 w-6" aria-hidden="true" />
              </div>
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Water-Point Information Not Yet Collected
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
                No drinking water stations have been audited or registered for{' '}
                <span className="font-medium">
                  Block {activeBlock?.blockNumber}
                </span>{' '}
                yet. Rather than displaying guessed locations, RefillMap marks
                un-audited blocks as pending.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('with-stations')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  Show Blocks With Water Points
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate({ page: 'admin' })}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Add Station in Admin Mode
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
