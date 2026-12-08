import React from 'react';
import { Block, WaterStation } from '../types';
import { Building2, Droplet } from 'lucide-react';

interface SchematicCampusMapProps {
  blocks: Block[];
  stations: WaterStation[];
  selectedBlockId: string | null;
  onSelectBlock: (blockId: string) => void;
}

/**
 * Non-geographical schematic layout of all 57 campus blocks.
 * Used when verified GPS coordinates have not yet been collected, ensuring
 * we never plot fake pins or arbitrary block coordinates on a real map.
 */
export const SchematicCampusMap: React.FC<SchematicCampusMapProps> = ({
  blocks,
  stations,
  selectedBlockId,
  onSelectBlock,
}) => {
  const stationsByBlock = React.useMemo(() => {
    const map = new Map<string, WaterStation[]>();
    for (const s of stations) {
      const list = map.get(s.blockId) ?? [];
      list.push(s);
      map.set(s.blockId, list);
    }
    return map;
  }, [stations]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-slate-900">
              Schematic 57-Block Campus Grid (Non-Geographical)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Blocks 1–57 are arranged sequentially for easy lookup. This schematic
            layout does not represent physical GPS distances until verified campus
            coordinates are added.
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
            Working
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            Needs verification / Maint.
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
            Unavailable
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
            No data yet
          </span>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
        {blocks.map((block) => {
          const blockStations = stationsByBlock.get(block.id) ?? [];
          const count = blockStations.length;
          const isSelected = selectedBlockId === block.id;

          const hasWorking = blockStations.some(
            (s) => s.reportedStatus === 'Working'
          );
          const hasVerify = blockStations.some(
            (s) =>
              s.reportedStatus === 'Needs verification' ||
              s.reportedStatus === 'Under maintenance'
          );
          const hasUnavailable = blockStations.some(
            (s) => s.reportedStatus === 'Reported unavailable'
          );

          let dotClass = 'bg-slate-300';
          let tileStyle =
            'border-slate-200 bg-slate-50/70 text-slate-600 hover:border-slate-300 hover:bg-slate-100';

          if (count > 0) {
            if (hasWorking) {
              dotClass = 'bg-emerald-600';
              tileStyle =
                'border-emerald-200 bg-emerald-50/55 text-zinc-900 hover:border-[#EA580C]';
            } else if (hasVerify) {
              dotClass = 'bg-amber-500';
              tileStyle =
                'border-amber-200 bg-amber-50/70 text-slate-900 hover:border-amber-400';
            } else if (hasUnavailable) {
              dotClass = 'bg-red-600';
              tileStyle =
                'border-red-200 bg-red-50/70 text-slate-900 hover:border-red-400';
            } else {
              dotClass = 'bg-slate-500';
              tileStyle =
                'border-slate-300 bg-slate-100 text-slate-800 hover:border-slate-400';
            }
          }

          if (isSelected) {
            tileStyle =
              'border-[#141416] bg-[#141416] text-white ring-2 ring-[#EA580C]/60';
          }

          return (
            <button
              key={block.id}
              type="button"
              onClick={() => onSelectBlock(block.id)}
              title={
                count > 0
                  ? `${block.blockName}: ${count} registered water station(s)`
                  : `${block.blockName}: Water-point data not yet collected`
              }
              className={`flex flex-col items-start justify-between rounded-xl border p-2.5 text-left transition ${tileStyle}`}
            >
              <div className="flex w-full items-center justify-between gap-1">
                <span className="text-xs font-bold">B{block.blockNumber}</span>
                <span
                  className={`h-2 w-2 rounded-full ${
                    isSelected ? 'bg-[#F26522]' : dotClass
                  }`}
                />
              </div>
              <div className="mt-1.5 flex items-center gap-1 text-[10px] opacity-85">
                {count > 0 ? (
                  <>
                    <Droplet className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>
                      {count} {count === 1 ? 'pt' : 'pts'}
                    </span>
                  </>
                ) : (
                  <span className="text-[10px] opacity-70">—</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
