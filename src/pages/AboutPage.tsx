import React from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  Database,
  Droplets,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { AppRoute } from '../types';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
  isSupabaseMode?: boolean;
}

export const AboutPage: React.FC<AboutPageProps> = ({
  onNavigate,
  isSupabaseMode = false,
}) => {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#141416] px-3 py-1 text-xs font-semibold text-[#FF8C42]">
            INT335 Design Thinking • Project ID: P16
          </span>
          <span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600">
            Lovely Professional University (LPU), Punjab
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          About RefillMap — The Empty Bottle Problem
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          RefillMap is a campus utility web application built for INT335
          (Project P16: <em>The Empty Bottle Problem: Drinking Water Access and
          Refill Behaviour</em>). Across LPU&apos;s 57 campus blocks, students
          carrying reusable bottles often struggle to locate nearby working
          refill points or avoid non-functional coolers—leading to wasted walks
          and single-use plastic bottle purchases.
        </p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Data Accuracy & Ethics */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Data Accuracy & Water-Safety Principles
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
              <span>
                <strong>No fake GPS pins:</strong> Placeholder blocks (1–57) and
                sample demo stations do not have invented coordinates. Until a
                campus audit collects verified coordinates, RefillMap uses a
                schematic block grid and directory.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
              <span>
                <strong>Operational status only:</strong> RefillMap displays
                phrases such as <em>&ldquo;Reported working&rdquo;</em> rather
                than claiming water meets laboratory drinking-water quality
                standards.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#EA580C]" aria-hidden="true" />
              <span>
                <strong>Demo data labelling:</strong> Sample records used for
                usability testing are visibly tagged with a{' '}
                <em>Demo Data</em> badge and can be edited or exported via Admin
                Mode.
              </span>
            </li>
          </ul>
        </section>

        {/* How to Add Verified Campus Data */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              Adding Verified LPU Campus Audit Data
            </h2>
          </div>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-slate-600">
            <li>
              Open <strong>Admin Mode</strong> from the top navigation bar.
            </li>
            <li>
              In the <strong>Campus Blocks</strong> tab, update placeholder
              names (e.g., Block 14) with official department names, notes, and
              optional block coordinates.
            </li>
            <li>
              In the <strong>Water Stations</strong> tab, register verified RO
              units, water coolers, or drinking taps with exact floor/landmark
              instructions and click the OpenStreetMap coordinate picker to save
              real GPS coordinates.
            </li>
            <li>
              Use <strong>Export Stations CSV</strong> or{' '}
              <strong>Export Reports CSV</strong> anytime to back up audit
              records.
            </li>
          </ol>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className="rounded-xl bg-[#EA580C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#C2410C]"
            >
              Open Admin Dashboard
            </button>
          </div>
        </section>
      </div>

      {/* Architecture Note */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-[#EA580C]" aria-hidden="true" />
          <h2 className="text-base font-semibold text-slate-900">
            Architecture & Backend Readiness
          </h2>
        </div>
        <div className="mt-3 grid gap-4 sm:grid-cols-3 text-xs text-slate-600">
          <div className="rounded-xl bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-800">
              <Building2 className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              Normalized Schema
            </div>
            <p className="mt-1">
              Blocks, Water Stations, and Issue Reports are stored in separate
              collections linked by IDs (`blockId`, `stationId`).
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-800">
              <Droplets className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              Adapter Service Layer
            </div>
            <p className="mt-1">
              Data persistence uses{' '}
              {isSupabaseMode
                ? 'Supabase (PostgreSQL + Realtime + Row Level Security) for cross-device sync, with LocalStorage preserved as offline fallback.'
                : 'LocalStorage fallback/demo mode right now. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to connect the shared Supabase backend.'}
            </p>
          </div>
          <div className="rounded-xl bg-[#F7F6F4] p-3.5">
            <div className="flex items-center gap-1.5 font-semibold text-zinc-800">
              <BookOpen className="h-4 w-4 text-[#EA580C]" aria-hidden="true" />
              Usability Testing Flow
            </div>
            <p className="mt-1">
              Students can test finding any of 57 blocks, checking station
              status, inspecting details, and submitting a sample report with
              full persistence across refreshes.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
