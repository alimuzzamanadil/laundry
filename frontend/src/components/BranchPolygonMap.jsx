import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Maximize2, Minimize2, Search, X } from 'lucide-react';

// Fix default Leaflet marker icon URLs in Vite bundles
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

/**
 * Interactive Leaflet map supporting:
 * - mode="view": renders branches & polygons + custom markers
 * - mode="draw": click to add polygon vertices ([lat, lng])
 * - mode="pin": click to place/move a single [lat, lng] marker
 * Includes quick location search (Nominatim) and fullscreen toggle.
 */
export const BranchPolygonMap = ({
  mode = 'view',
  center = [23.8103, 90.4125],
  zoom = 12,
  branches = [],
  polygonPoints = [],
  onPolygonChange,
  pinPosition = null,
  onPinChange,
  markers = [],
  height = '380px',
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);
  const tileLayerRef = useRef(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView(center, zoom);
    const tiles = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;
    tileLayerRef.current = tiles;

    const observer = new ResizeObserver(() => {
      if (mapRef.current) {
        mapRef.current.invalidateSize({ animate: false });
      }
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Recompute Leaflet viewport size and redraw tiles when toggling fullscreen
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const t1 = setTimeout(() => {
      map.invalidateSize({ animate: false });
      tileLayerRef.current?.redraw();
    }, 50);
    const t2 = setTimeout(() => {
      map.invalidateSize({ animate: false });
    }, 200);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isFullscreen]);

  // Allow Escape key to exit fullscreen
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setIsFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const handleClick = (e) => {
      const { lat, lng } = e.latlng;
      if (mode === 'draw' && onPolygonChange) {
        onPolygonChange([...polygonPoints, [Number(lat.toFixed(6)), Number(lng.toFixed(6))]]);
      } else if (mode === 'pin' && onPinChange) {
        onPinChange({ lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) });
      }
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [mode, polygonPoints, onPolygonChange, onPinChange]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    // Render existing branches
    branches.forEach((b) => {
      const ring = b.service_polygon?.coordinates?.[0];
      if (ring && ring.length >= 4) {
        const latLngs = ring.map(([lng, lat]) => [lat, lng]);
        L.polygon(latLngs, {
          color: b.status === 'ACTIVE' ? '#2563eb' : '#94a3b8',
          fillOpacity: b.status === 'ACTIVE' ? 0.14 : 0.08,
          weight: 2,
        })
          .bindPopup(`<strong>${b.name}</strong><br/>${b.address}<br/>Status: ${b.status}`)
          .addTo(group);
      }
      if (b.latitude != null && b.longitude != null) {
        L.circleMarker([Number(b.latitude), Number(b.longitude)], {
          radius: 6,
          color: '#1e3a8a',
          fillColor: '#3b82f6',
          fillOpacity: 1,
        })
          .bindPopup(`<strong>${b.name}</strong>`)
          .addTo(group);
      }
    });

    // Render active drawing polygon
    if (polygonPoints.length > 0) {
      polygonPoints.forEach((pt, idx) => {
        L.circleMarker(pt, {
          radius: 5,
          color: '#059669',
          fillColor: '#10b981',
          fillOpacity: 1,
        })
          .bindTooltip(`V${idx + 1}`, { permanent: false })
          .addTo(group);
      });
      if (polygonPoints.length >= 3) {
        L.polygon(polygonPoints, {
          color: '#059669',
          fillOpacity: 0.25,
          dashArray: '4 4',
        }).addTo(group);
      } else if (polygonPoints.length === 2) {
        L.polyline(polygonPoints, { color: '#059669', dashArray: '4 4' }).addTo(group);
      }
    }

    // Render single pin marker & pan map if pinPosition moved
    if (pinPosition && pinPosition.lat != null && pinPosition.lng != null) {
      L.marker([pinPosition.lat, pinPosition.lng]).addTo(group);
      if (mapRef.current && mode === 'pin') {
        mapRef.current.panTo([pinPosition.lat, pinPosition.lng]);
      }
    }

    // Render custom markers (e.g. pending pickup orders)
    markers.forEach((m) => {
      if (m.lat != null && m.lng != null) {
        const marker = L.marker([Number(m.lat), Number(m.lng)]).addTo(group);
        if (m.popup) marker.bindPopup(m.popup);
      }
    });
  }, [branches, polygonPoints, pinPosition, markers]);

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchError('');
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(q)}&limit=5`
      );
      if (!res.ok) throw new Error('Location search failed.');
      const data = await res.json();
      setSearchResults(data || []);
      if (!data || data.length === 0) {
        setSearchError('No matching locations found.');
      }
    } catch {
      setSearchError('Could not search location. Check your network connection.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectResult = (item) => {
    const lat = Number(parseFloat(item.lat).toFixed(6));
    const lng = Number(parseFloat(item.lon).toFixed(6));
    if (mapRef.current) {
      mapRef.current.setView([lat, lng], 15);
    }
    if (mode === 'pin' && onPinChange) {
      onPinChange({ lat, lng });
    }
    setSearchResults([]);
    setSearchQuery(item.display_name);
  };

  return (
    <div
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 bg-white p-4 flex flex-col gap-3'
          : 'relative space-y-2'
      }
    >
      {/* Quick Search & Fullscreen Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <div className="flex items-center gap-1.5">
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSearch();
                  }
                }}
                placeholder="Quick search location (e.g. Gulshan, Dhanmondi, Dhaka)..."
                className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-8 py-1.5 text-xs text-slate-800 focus:border-primary-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setSearchResults([]);
                    setSearchError('');
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label="Clear search"
                >
                  <X size={13} />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={handleSearch}
              disabled={searching}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {searching ? '...' : 'Find'}
            </button>
          </div>

          {searchError && (
            <p className="text-[11px] text-rose-600 mt-1">{searchError}</p>
          )}

          {searchResults.length > 0 && (
            <div className="absolute left-0 right-0 mt-1 max-h-48 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg z-[1000] divide-y divide-slate-100">
              {searchResults.map((item) => (
                <button
                  key={item.place_id}
                  type="button"
                  onClick={() => handleSelectResult(item)}
                  className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-primary-50 hover:text-primary-700 transition"
                >
                  {item.display_name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsFullscreen((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          title={isFullscreen ? 'Exit Fullscreen (Esc)' : 'Fullscreen Map'}
        >
          {isFullscreen ? (
            <>
              <Minimize2 size={14} />
              <span>Exit Fullscreen</span>
            </>
          ) : (
            <>
              <Maximize2 size={14} />
              <span>Fullscreen</span>
            </>
          )}
        </button>
      </div>

      {/* Leaflet Map Container */}
      <div
        ref={containerRef}
        style={{ height: isFullscreen ? 'calc(100vh - 88px)' : height, width: '100%' }}
        className="rounded-xl border border-slate-200 z-0 overflow-hidden"
      />
    </div>
  );
};
