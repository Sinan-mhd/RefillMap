import React from 'react';
import { Droplets } from 'lucide-react';

interface BrandLogoProps {
  compact?: boolean;
  darkSurface?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  compact = false,
  darkSurface = false,
}) => {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F26522] text-white shadow-sm ring-1 ring-white/10">
        <Droplets className="h-5 w-5" aria-hidden="true" />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-base font-bold tracking-tight ${
                darkSurface ? 'text-white' : 'text-zinc-900'
              }`}
            >
              RefillMap
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                darkSurface
                  ? 'bg-[#F26522]/20 text-[#FF8C42] border border-[#F26522]/35'
                  : 'bg-[#FFF3EB] text-[#C2410C] border border-[#F26522]/25'
              }`}
            >
              LPU
            </span>
          </div>
          <p
            className={`text-[11px] font-medium ${
              darkSurface ? 'text-zinc-400' : 'text-zinc-500'
            }`}
          >
            Campus Water Finder
          </p>
        </div>
      )}
    </div>
  );
};
