import React, { useCallback, useEffect, useState } from 'react';
import { AppRoute } from './types';
import { useRefillMapData } from './hooks/useRefillMapData';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { ExploreMapPage } from './pages/ExploreMapPage';
import { CampusBlocksPage } from './pages/CampusBlocksPage';
import { StationDetailsPage } from './pages/StationDetailsPage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';

function parseLocationToRoute(loc: Location): AppRoute {
  // Support legacy hash links (#/blocks/...) seamlessly
  if (loc.hash && loc.hash.startsWith('#/')) {
    const clean = loc.hash.replace(/^#\/?/, '');
    const [pathPart, queryPart] = clean.split('?');
    return parsePathAndQuery(`/${pathPart}`, queryPart ? `?${queryPart}` : '');
  }
  return parsePathAndQuery(loc.pathname, loc.search);
}

function parsePathAndQuery(pathname: string, search: string): AppRoute {
  const segments = pathname.split('/').filter(Boolean);
  const params = new URLSearchParams(search || '');

  switch (segments[0]) {
    case 'map':
      return { page: 'map', stationId: params.get('station') || undefined };
    case 'blocks':
      return {
        page: 'blocks',
        blockId: segments[1]
          ? decodeURIComponent(segments[1])
          : params.get('block') || undefined,
      };
    case 'stations':
      if (segments[1]) {
        return { page: 'station', stationId: decodeURIComponent(segments[1]) };
      }
      return { page: 'blocks' };
    case 'report':
      return {
        page: 'report',
        blockId: params.get('block') || undefined,
        stationId: params.get('station') || undefined,
      };
    case 'about':
      return { page: 'about' };
    case 'admin':
      return { page: 'admin' };
    default:
      return { page: 'home' };
  }
}

export function routeToUrl(route: AppRoute): string {
  switch (route.page) {
    case 'home':
      return '/';
    case 'map':
      return route.stationId
        ? `/map?station=${encodeURIComponent(route.stationId)}`
        : '/map';
    case 'blocks':
      return route.blockId
        ? `/blocks/${encodeURIComponent(route.blockId)}`
        : '/blocks';
    case 'station':
      return `/stations/${encodeURIComponent(route.stationId)}`;
    case 'report': {
      const qs = new URLSearchParams();
      if (route.blockId) qs.set('block', route.blockId);
      if (route.stationId) qs.set('station', route.stationId);
      const q = qs.toString();
      return q ? `/report?${q}` : '/report';
    }
    case 'about':
      return '/about';
    case 'admin':
      return '/admin';
  }
}

export const App: React.FC = () => {
  const {
    dataset,
    stats,
    isSupabaseMode,
    isLoading,
    dataError,
    adminAuth,
    refreshFromBackend,
    submitReport,
    upsertBlock,
    upsertStation,
    reviewReport,
    resetDemoData,
    signInAdmin,
    signOutAdmin,
  } = useRefillMapData();

  const [route, setRoute] = useState<AppRoute>(() =>
    parseLocationToRoute(window.location)
  );
  const [selectedBlockId, setSelectedBlockId] = useState<string>('block-14');

  useEffect(() => {
    // Normalize legacy hash URLs to clean paths on initial load
    if (window.location.hash && window.location.hash.startsWith('#/')) {
      const parsed = parseLocationToRoute(window.location);
      window.history.replaceState(null, '', routeToUrl(parsed));
    }

    const handlePopState = () => {
      setRoute(parseLocationToRoute(window.location));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((nextRoute: AppRoute) => {
    const targetUrl = routeToUrl(nextRoute);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <Layout
      currentRoute={route}
      onNavigate={navigate}
      pendingReportsCount={stats.pendingReports}
      isSupabaseMode={isSupabaseMode}
      isAdminAuthenticated={adminAuth.isAdmin}
    >
      {dataError && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-900">
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
            <div>
              <span className="font-semibold">Database Sync Error:</span>{' '}
              {dataError}
            </div>
          </div>
          <button
            type="button"
            onClick={() => refreshFromBackend()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1 font-semibold text-red-800 hover:bg-red-100"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-zinc-200 bg-white p-8 text-center shadow-xs">
          <Loader2
            className="h-7 w-7 animate-spin text-[#EA580C]"
            aria-hidden="true"
          />
          <p className="mt-3 text-sm font-semibold text-zinc-900">
            Loading LPU campus water station data...
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Connecting to shared Supabase database
          </p>
        </div>
      ) : (
        <>
          {route.page === 'home' && (
            <HomePage
              blocks={dataset.blocks}
              stations={dataset.stations}
              stats={stats}
              selectedBlockId={selectedBlockId}
              onSelectBlockId={setSelectedBlockId}
              onNavigate={navigate}
              isSupabaseMode={isSupabaseMode}
            />
          )}

          {route.page === 'map' && (
            <ExploreMapPage
              blocks={dataset.blocks}
              stations={dataset.stations}
              initialStationId={route.stationId}
              onNavigate={navigate}
            />
          )}

          {route.page === 'blocks' && (
            <CampusBlocksPage
              blocks={dataset.blocks}
              stations={dataset.stations}
              initialBlockId={route.blockId}
              onSelectBlockId={setSelectedBlockId}
              onNavigate={navigate}
            />
          )}

          {route.page === 'station' && (
            <StationDetailsPage
              stationId={route.stationId}
              stations={dataset.stations}
              blocks={dataset.blocks}
              reports={dataset.reports}
              onNavigate={navigate}
            />
          )}

          {route.page === 'report' && (
            <ReportIssuePage
              blocks={dataset.blocks}
              stations={dataset.stations}
              reports={dataset.reports}
              initialBlockId={route.blockId}
              initialStationId={route.stationId}
              onSubmitReport={submitReport}
              onNavigate={navigate}
              isSupabaseMode={isSupabaseMode}
            />
          )}

          {route.page === 'about' && (
            <AboutPage onNavigate={navigate} isSupabaseMode={isSupabaseMode} />
          )}

          {route.page === 'admin' && (
            <AdminDashboardPage
              blocks={dataset.blocks}
              stations={dataset.stations}
              reports={dataset.reports}
              onUpsertBlock={upsertBlock}
              onUpsertStation={upsertStation}
              onReviewReport={reviewReport}
              onResetDemoData={resetDemoData}
              onNavigate={navigate}
              isSupabaseMode={isSupabaseMode}
              adminAuth={adminAuth}
              onSignInAdmin={signInAdmin}
              onSignOutAdmin={signOutAdmin}
            />
          )}
        </>
      )}
    </Layout>
  );
};

export default App;
