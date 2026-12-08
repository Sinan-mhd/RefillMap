import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Block, WaterStation } from '../types';
import {
  LPU_CAMPUS_VIEWPORT_CENTER,
  LPU_CAMPUS_VIEWPORT_ZOOM,
} from '../data/demoData';
import {
  formatRelativeTime,
  getStatusLabel,
  getStatusStyle,
  hasCoordinates,
} from '../utils/formatters';

interface LeafletMapProps {
  stations: WaterStation[];
  blocks: Block[];
  selectedStationId: string | null;
  onSelectStation: (stationId: string) => void;
  /** Incrementing counters allow parent buttons to trigger fit/center imperatively */
  fitAllSignal?: number;
  centerSelectedSignal?: number;
  heightClass?: string;
  /** Optional click-to-pick mode for Admin coordinate entry */
  pickerMode?: boolean;
  pickedCoords?: { lat: number; lng: number } | null;
  onPickCoords?: (lat: number, lng: number) => void;
}

function createPinIcon(hexColor: string, isSelected: boolean): L.DivIcon {
  const size = isSelected ? 34 : 28;
  const strokeWidth = isSelected ? 2.5 : 1.75;
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${hexColor}" stroke="#FFFFFF" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(0 2px 4px rgba(15,23,42,0.3));">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
      <circle cx="12" cy="10" r="3" fill="#FFFFFF"/>
    </svg>
  `;
  return L.divIcon({
    className: 'refill-custom-marker',
    html: svg,
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
  });
}

export const LeafletMap: React.FC<LeafletMapProps> = ({
  stations,
  blocks,
  selectedStationId,
  onSelectStation,
  fitAllSignal = 0,
  centerSelectedSignal = 0,
  heightClass = 'h-[420px]',
  pickerMode = false,
  pickedCoords = null,
  onPickCoords,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: LPU_CAMPUS_VIEWPORT_CENTER,
      zoom: LPU_CAMPUS_VIEWPORT_ZOOM,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = layer;

    // Ensure proper tile sizing after layout settle and on responsive resize
    const timer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            map.invalidateSize();
          })
        : null;
    if (observer && containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      window.clearTimeout(timer);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      pickerMarkerRef.current = null;
    };
  }, []);

  // Coordinate picker click listener
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onPickCoords) return;

    const handleClick = (e: L.LeafletMouseEvent) => {
      onPickCoords(
        Number(e.latlng.lat.toFixed(6)),
        Number(e.latlng.lng.toFixed(6))
      );
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onPickCoords]);

  // Render picked coordinate marker in Admin picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      pickerMarkerRef.current.remove();
      pickerMarkerRef.current = null;
    }

    if (pickerMode && pickedCoords) {
      const marker = L.marker([pickedCoords.lat, pickedCoords.lng], {
        icon: createPinIcon('#EA580C', true),
      }).addTo(map);
      pickerMarkerRef.current = marker;
    }
  }, [pickerMode, pickedCoords]);

  // Render station markers ONLY for stations with valid coordinates
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    if (pickerMode) return;

    const blockMap = new Map(blocks.map((b) => [b.id, b]));
    const mappedStations = stations.filter((s) =>
      hasCoordinates(s.latitude, s.longitude)
    );

    for (const station of mappedStations) {
      const lat = station.latitude as number;
      const lng = station.longitude as number;
      const isSelected = station.id === selectedStationId;
      const style = getStatusStyle(station.reportedStatus);
      const block = blockMap.get(station.blockId);
      const blockLabel = block
        ? block.isPlaceholderName
          ? `Block ${block.blockNumber}`
          : `Block ${block.blockNumber} — ${block.blockName}`
        : station.blockId;

      const marker = L.marker([lat, lng], {
        icon: createPinIcon(style.markerHex, isSelected),
      });

      const popupHtml = `
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-size:11px;font-weight:600;color:${style.markerHex};margin-bottom:2px;">
            ${getStatusLabel(station.reportedStatus)}
          </div>
          <div style="font-size:13px;font-weight:700;color:#0F172A;">
            ${station.name.replace(/</g, '&lt;')}
          </div>
          <div style="font-size:12px;color:#475569;margin-top:2px;">
            ${blockLabel.replace(/</g, '&lt;')}
          </div>
          <div style="font-size:11px;color:#64748B;margin-top:4px;">
            Updated ${formatRelativeTime(station.lastVerifiedAt)}
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml);
      marker.on('click', () => {
        onSelectStation(station.id);
      });

      marker.addTo(layer);
    }
  }, [stations, blocks, selectedStationId, onSelectStation, pickerMode]);

  // Fit all mapped stations when fitAllSignal increments
  useEffect(() => {
    const map = mapRef.current;
    if (!map || fitAllSignal === 0) return;

    const mapped = stations.filter((s) =>
      hasCoordinates(s.latitude, s.longitude)
    );
    if (mapped.length === 0) {
      map.setView(LPU_CAMPUS_VIEWPORT_CENTER, LPU_CAMPUS_VIEWPORT_ZOOM);
      return;
    }
    if (mapped.length === 1) {
      map.setView(
        [mapped[0].latitude as number, mapped[0].longitude as number],
        17
      );
      return;
    }
    const bounds = L.latLngBounds(
      mapped.map((s) => [s.latitude as number, s.longitude as number])
    );
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 18 });
  }, [fitAllSignal, stations]);

  // Center on selected station when centerSelectedSignal increments
  useEffect(() => {
    const map = mapRef.current;
    if (!map || centerSelectedSignal === 0 || !selectedStationId) return;
    const target = stations.find((s) => s.id === selectedStationId);
    if (target && hasCoordinates(target.latitude, target.longitude)) {
      map.flyTo([target.latitude as number, target.longitude as number], 18, {
        duration: 0.6,
      });
    }
  }, [centerSelectedSignal, selectedStationId, stations]);

  return (
    <div
      ref={containerRef}
      className={`w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-100 ${heightClass}`}
      aria-label="Interactive OpenStreetMap view"
    />
  );
};
