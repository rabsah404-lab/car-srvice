import React, { useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Phone } from 'lucide-react';
import { formatClosedDaysLabel } from '../../lib/oman';
import { WorkshopLocation } from '../../types/autocare';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';

function LocationMarker({
  loc,
  selected,
  onSelect,
}: {
  loc: WorkshopLocation;
  selected: boolean;
  onSelect: () => void;
}) {
  const [markerRef, marker] = useAdvancedMarkerRef();

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: loc.lat, lng: loc.lng }}
        onClick={onSelect}
        title={loc.name}
      >
        <Pin
          background={selected ? '#39C6E8' : '#2878FF'}
          borderColor="#071426"
          glyphColor="#FFFFFF"
          scale={selected ? 1.2 : 1}
        />
      </AdvancedMarker>
      {selected && marker && (
        <InfoWindow anchor={marker} onCloseClick={onSelect} maxWidth={260}>
          <div className="p-1 text-slate-900">
            <p className="font-semibold text-sm mb-1">{loc.name}</p>
            <p className="text-xs text-slate-600 mb-1.5">{loc.address}</p>
            <p className="text-xs font-mono text-slate-700">
              Hours: {String(loc.openHour).padStart(2, '0')}:00–{String(loc.closeHour).padStart(2, '0')}:00
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Closed: {formatClosedDaysLabel(loc.closedDays)}
            </p>
          </div>
        </InfoWindow>
      )}
    </>
  );
}

export const WorkshopMap: React.FC<{
  locations: WorkshopLocation[];
  selectedLocationId?: string;
  onSelectLocation?: (id: string) => void;
}> = ({ locations, selectedLocationId, onSelectLocation }) => {
  const [activeId, setActiveId] = useState<string | null>(
    selectedLocationId || locations[0]?.id || null
  );

  const activeLoc =
    locations.find((l) => l.id === (selectedLocationId || activeId)) || locations[0];

  if (!activeLoc) return null;

  if (!MAPS_API_KEY) {
    return (
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D] p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              DreamonX Oman Workshop Locations
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Select a service center in Muscat, Sohar, or Salalah to view coordinates and directions.
            </p>
          </div>
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${activeLoc.lat},${activeLoc.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#2878FF] hover:bg-[#1E64DB] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            Open in Google Maps
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
        <div className="grid sm:grid-cols-3 gap-4">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => {
                setActiveId(loc.id);
                onSelectLocation?.(loc.id);
              }}
              className={`text-left p-4 rounded-lg border transition-colors ${
                loc.id === activeLoc.id
                  ? 'border-[#2878FF] bg-[#2878FF]/10'
                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#39C6E8] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{loc.name}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">{loc.address}</p>
                  <p className="text-xs font-mono text-slate-500 mt-2">
                    Closed {formatClosedDaysLabel(loc.closedDays)} · {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                  </p>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1B2D]">
      <div className="h-[400px] w-full relative">
        <APIProvider apiKey={MAPS_API_KEY} libraries={['marker']}>
          <GoogleMap
            mapId="DEMO_MAP_ID"
            defaultCenter={{ lat: activeLoc.lat, lng: activeLoc.lng }}
            center={{ lat: activeLoc.lat, lng: activeLoc.lng }}
            defaultZoom={11}
            gestureHandling="cooperative"
            internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
            style={{ width: '100%', height: '100%' }}
          >
            {locations.map((loc) => (
              <LocationMarker
                key={loc.id}
                loc={loc}
                selected={loc.id === activeLoc.id}
                onSelect={() => {
                  const next = activeId === loc.id ? null : loc.id;
                  setActiveId(next);
                  if (next) onSelectLocation?.(next);
                }}
              />
            ))}
          </GoogleMap>
        </APIProvider>
      </div>
      <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {locations.map((loc) => (
            <button
              key={loc.id}
              type="button"
              onClick={() => {
                setActiveId(loc.id);
                onSelectLocation?.(loc.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                loc.id === activeLoc.id
                  ? 'bg-[#2878FF] text-white'
                  : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              {loc.city || loc.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-300">
          {activeLoc.phone && (
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Phone className="w-3.5 h-3.5 text-[#39C6E8]" />
              {activeLoc.phone}
            </span>
          )}
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${activeLoc.lat},${activeLoc.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#2878FF] hover:text-[#39C6E8] font-medium"
          >
            Directions <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
};
