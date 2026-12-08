import React from 'react';
import {
  AlertCircle,
  Building2,
  Home,
  Info,
  Map as MapIcon,
  ShieldCheck,
} from 'lucide-react';
import { AppRoute } from '../types';
import { BrandLogo } from './BrandLogo';

interface LayoutProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  pendingReportsCount: number;
  isSupabaseMode?: boolean;
  isAdminAuthenticated?: boolean;
  children: React.ReactNode;
}

interface NavItem {
  id: 'home' | 'map' | 'blocks' | 'report' | 'about';
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  route: AppRoute;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home, route: { page: 'home' } },
  {
    id: 'map',
    label: 'Explore Map',
    shortLabel: 'Map',
    icon: MapIcon,
    route: { page: 'map' },
  },
  {
    id: 'blocks',
    label: 'Campus Blocks',
    shortLabel: 'Blocks',
    icon: Building2,
    route: { page: 'blocks' },
  },
  {
    id: 'report',
    label: 'Report an Issue',
    shortLabel: 'Report',
    icon: AlertCircle,
    route: { page: 'report' },
  },
  { id: 'about', label: 'About', shortLabel: 'About', icon: Info, route: { page: 'about' } },
];

export const Layout: React.FC<LayoutProps> = ({
  currentRoute,
  onNavigate,
  pendingReportsCount,
  isSupabaseMode = false,
  isAdminAuthenticated = false,
  children,
}) => {
  const activeTab =
    currentRoute.page === 'station' ? 'blocks' : currentRoute.page;

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F6F4] text-zinc-900">
      {/* Top Navigation Header — LPU Black & Orange */}
      <header className="sticky top-0 z-30 border-b border-zinc-800 bg-[#141416]/98 text-white backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => onNavigate({ page: 'home' })}
            className="text-left focus:outline-none"
          >
            <BrandLogo darkSurface />
          </button>

          {/* Desktop Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-zinc-300 hover:bg-zinc-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Prototype Admin Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigate({ page: 'admin' })}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                currentRoute.page === 'admin'
                  ? 'border-[#F26522] bg-[#EA580C] text-white'
                  : 'border-zinc-700 bg-zinc-900 text-zinc-200 hover:border-[#F26522]/70 hover:bg-zinc-800 hover:text-[#FF8C42]'
              }`}
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{isSupabaseMode && !isAdminAuthenticated ? 'Admin Login' : 'Admin'}</span>
              {pendingReportsCount > 0 && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    currentRoute.page === 'admin'
                      ? 'bg-white text-[#C2410C]'
                      : 'bg-[#F26522] text-white'
                  }`}
                >
                  {pendingReportsCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-10">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </div>
      </main>

      {/* Desktop Footer */}
      <footer className="hidden md:block border-t border-zinc-800 bg-[#141416] text-zinc-400">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 text-xs sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white">RefillMap</span>
            <span className="text-zinc-600">•</span>
            <span>
              Lovely Professional University (LPU) • INT335 Design Thinking (P16)
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  isSupabaseMode ? 'bg-emerald-500' : 'bg-[#F26522]'
                }`}
                aria-hidden="true"
              />
              {isSupabaseMode
                ? 'Shared DB: Supabase • Demo records labelled'
                : 'Local Demo Mode • LocalStorage persistence'}
            </span>
            <button
              type="button"
              onClick={() => onNavigate({ page: 'about' })}
              className="font-semibold text-[#FF8C42] hover:text-[#FFA366] hover:underline"
            >
              Project & Data Disclaimer
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-800 bg-[#141416]/98 backdrop-blur-sm md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.route)}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-1 py-2 text-[11px] font-medium transition ${
                  isActive ? 'text-[#FF8C42]' : 'text-zinc-400'
                }`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? 'text-[#F26522]' : 'text-zinc-500'}`}
                  aria-hidden="true"
                />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
