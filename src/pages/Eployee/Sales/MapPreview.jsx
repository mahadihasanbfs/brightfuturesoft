import { ExternalLink, MapPin, MapPinOff } from 'lucide-react';
import { mapUrl } from './constants';
import { tilesAround } from './mapTiles';

// A picture of the visit spot that opens Google Maps. Plain tiles, so dozens of cards stay light.
export default function MapPreview({ gps, height = 140 }) {
      if (!gps) {
            return (
                  <div style={{ height }} className="flex w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-amber-500/30 text-xs text-amber-300">
                        <MapPinOff size={18} /> No location recorded
                  </div>
            );
      }
      return (
            <a href={mapUrl(gps)} target="_blank" rel="noreferrer" aria-label="Open this location in Google Maps" style={{ height, background: '#e8e4dc' }} className="group relative block w-full overflow-hidden rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
                  {tilesAround(gps).map((t) => (
                        <img key={t.url} src={t.url} alt="" loading="lazy" className="pointer-events-none absolute h-64 w-64 max-w-none" style={{ left: `calc(50% + ${t.left}px)`, top: `calc(50% + ${t.top}px)` }} />
                  ))}
                  {/* Inline colours: these sit on the map, which is light in both themes. */}
                  <MapPin size={30} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full drop-shadow" style={{ color: '#fff', fill: '#dc2626' }} />
                  <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold" style={{ background: 'rgba(0,0,0,.7)', color: '#fff' }}>
                        Open in Maps <ExternalLink size={11} />{gps.accuracy ? ` ±${Math.round(gps.accuracy)}m` : ''}
                  </span>
                  <span className="absolute bottom-0 right-0 px-1 text-[9px]" style={{ background: 'rgba(255,255,255,.8)', color: '#222' }}>© OpenStreetMap</span>
            </a>
      );
}
