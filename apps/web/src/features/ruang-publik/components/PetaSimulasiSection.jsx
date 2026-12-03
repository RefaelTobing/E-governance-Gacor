import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Polygon, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import 'leaflet.markercluster/dist/MarkerCluster.Default.css';
import { Navigation, MapPin, CheckCircle2, AlertTriangle, Route, Clock, Loader } from 'lucide-react';
import { Button } from '../../../components';
import { JAKARTA_CENTER } from '../../../config/constants';
import { getPublicSpaces } from '../../../services/ruangPublikService';
import { useRuteOsrm } from '../../../hooks/useRuteOsrm';
import { DEMO_SPACES, getKategoriLabel, normalizeStatusKey } from './RuangPilihanSection';
import { burstParticles } from '../utils/landingEffects';
import { JAKARTA_MASK_POSITIONS, JAKARTA_MASK_PATH_OPTIONS } from '../utils/jakartaMask';
import { createCustomIcon, createClusterCustomIcon } from '../utils/petaMarkers';

const MAP_CATEGORIES = ['Semua', 'Taman Kota', 'RPTRA', 'Taman Lingkungan'];
const STATUS_LABEL = { ok: 'Baik', warn: 'Perlu Perhatian', bad: 'Rusak' };
const STATUS_COLOR = { ok: '#0F766E', warn: '#EAB308', bad: '#EF4444' };

// Rumus Haversine menghitung jarak dua koordinat geografis dalam meter
export const hitungJarakHaversine = (lat1, lon1, lat2, lon2) => {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
};

const STATUS_PIN_ICONS = {
  ok: createCustomIcon(STATUS_COLOR.ok, false),
  warn: createCustomIcon(STATUS_COLOR.warn, false),
  bad: createCustomIcon(STATUS_COLOR.bad, false),
};
const STATUS_PIN_ICONS_SELECTED = {
  ok: createCustomIcon(STATUS_COLOR.ok, true),
  warn: createCustomIcon(STATUS_COLOR.warn, true),
  bad: createCustomIcon(STATUS_COLOR.bad, true),
};

const USER_PIN_ICON = L.divIcon({
  className: '',
  html: `<div style="
    width:18px;
    height:18px;
    border-radius:50%;
    background:#0284C7;
    border:3px solid #FFFFFF;
    box-shadow:0 0 0 6px rgba(2,132,199,0.28);
  "></div>`,
  iconSize: [18, 18],
  iconAnchor: [9, 9],
});

const MapFocusController = ({ center, zoom }) => {
  const map = useMap();
  useEffect(() => {
    if (center && Number.isFinite(center[0]) && Number.isFinite(center[1])) {
      map.setView(center, zoom || map.getZoom(), { animate: true });
    }
  }, [center, zoom, map]);
  return null;
};

const formatOsrmDistance = (meters) => {
  if (!Number.isFinite(meters)) return '';
  if (meters >= 1000) return `${(meters / 1000).toFixed(2)} km`;
  return `${Math.round(meters)} m`;
};

const formatOsrmDuration = (seconds) => {
  if (!Number.isFinite(seconds)) return '';
  const mins = Math.max(1, Math.round(seconds / 60));
  return `${mins} mnt`;
};

export const PetaSimulasiSection = ({ focusedSpace, onOpenDetail, onOpenLapor, onToast }) => {
  const mapBoxRef = useRef(null);
  const [spaces, setSpaces] = useState(DEMO_SPACES);
  const [filterCat, setFilterCat] = useState('Semua');
  const [selectedId, setSelectedId] = useState(null);
  const [userOrigin, setUserOrigin] = useState(null);
  const [mapCenter, setMapCenter] = useState([JAKARTA_CENTER.lat, JAKARTA_CENTER.lng]);
  const [mapZoom, setMapZoom] = useState(12);

  useEffect(() => {
    let mounted = true;
    const loadMapSpaces = async () => {
      try {
        const res = await getPublicSpaces({ limit: 80 });
        if (!mounted || !Array.isArray(res) || res.length === 0) return;
        const normalized = res
          .map((item) => {
            const lat = Number.parseFloat(item.latitude ?? item.lat);
            const lng = Number.parseFloat(item.longitude ?? item.lng);
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
            const stats = item.stats || {};
            const total = (stats.baik || 0) + (stats.perluPerhatian || 0) + (stats.rusak || 0);
            let status = 'ok';
            if (stats.rusak > 0 && stats.rusak >= (stats.baik || 0)) status = 'bad';
            else if (total > 0 && (stats.baik || 0) / total < 0.75) status = 'warn';

            return {
              ...item,
              lat,
              lng,
              kategoriLabel: getKategoriLabel(item),
              status: item.status ? normalizeStatusKey(item.status) : status,
            };
          })
          .filter(Boolean);

        if (normalized.length > 0) {
          setSpaces(normalized);
        }
      } catch {
        // Fallback ke DEMO_SPACES saat backend offline
      }
    };
    loadMapSpaces();
    return () => {
      mounted = false;
    };
  }, []);

  const visibleSpaces = useMemo(() => {
    return spaces.filter((p) => {
      if (filterCat === 'Semua') return true;
      const kat = p.kategoriLabel || getKategoriLabel(p);
      return kat.toLowerCase() === filterCat.toLowerCase();
    });
  }, [spaces, filterCat]);

  const selectedPlace = useMemo(
    () => spaces.find((p) => (p.id || p.nama) === selectedId) || null,
    [spaces, selectedId]
  );

  useEffect(() => {
    if (!focusedSpace) return;
    const match = spaces.find(
      (p) =>
        (focusedSpace.id && p.id === focusedSpace.id) ||
        p.nama.toLowerCase() === (focusedSpace.nama || '').toLowerCase()
    );
    if (match) {
      setFilterCat('Semua');
      setSelectedId(match.id || match.nama);
      setMapCenter([match.lat, match.lng]);
      setMapZoom(15);
      if (mapBoxRef.current) {
        burstParticles(
          mapBoxRef.current,
          mapBoxRef.current.offsetWidth / 2,
          mapBoxRef.current.offsetHeight / 2,
          14
        );
      }
    }
  }, [focusedSpace, spaces]);

  const targetCoord = useMemo(() => {
    if (!selectedPlace) return null;
    return { lat: selectedPlace.lat, lng: selectedPlace.lng };
  }, [selectedPlace]);

  const {
    rute,
    jarakMeter,
    durasiDetik,
    isLoading: osrmLoading,
    galat: osrmError,
  } = useRuteOsrm(userOrigin, targetCoord);

  const haversineDist = useMemo(() => {
    if (!userOrigin || !selectedPlace) return null;
    return hitungJarakHaversine(userOrigin.lat, userOrigin.lng, selectedPlace.lat, selectedPlace.lng);
  }, [userOrigin, selectedPlace]);

  const handleSimulateLocation = () => {
    const pool = visibleSpaces.length > 0 ? visibleSpaces : spaces;
    if (pool.length === 0) return;

    // Tempatkan titik simulasi ~50m di selatan taman pertama / Taman Menteng
    const anchor = pool.find((p) => p.nama.toLowerCase().includes('menteng')) || pool[0];
    const simOrigin = { lat: anchor.lat - 0.00045, lng: anchor.lng + 0.00015 };

    let nearest = pool[0];
    let minDist = Infinity;
    pool.forEach((p) => {
      const d = hitungJarakHaversine(simOrigin.lat, simOrigin.lng, p.lat, p.lng);
      if (d < minDist) {
        minDist = d;
        nearest = p;
      }
    });

    setUserOrigin(simOrigin);
    setSelectedId(nearest.id || nearest.nama);
    setMapCenter([nearest.lat, nearest.lng]);
    setMapZoom(16);

    if (mapBoxRef.current) {
      burstParticles(
        mapBoxRef.current,
        mapBoxRef.current.offsetWidth / 2,
        mapBoxRef.current.offsetHeight / 2,
        16
      );
    }

    onToast?.(`Lokasimu terdeteksi ${minDist} m dari ${nearest.nama}`);
  };

  return (
    <section className="lp-pad" id="peta">
      <div className="lp-wrap">
        <h2 className="lp-h2 lp-rv">Jelajahi peta ruang publik</h2>
        <p className="lp-lead lp-rv">
          Peta interaktif OpenStreetMap dengan rute OSRM dan validasi jarak Haversine.
        </p>

        <div className="lp-filters" style={{ justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {MAP_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`lp-chip ${filterCat === cat ? 'on' : ''}`}
                onClick={() => {
                  setFilterCat(cat);
                  setSelectedId(null);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={handleSimulateLocation}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Navigation size={14} /> Simulasikan Lokasi Saya
          </Button>
        </div>

        <div className="lp-mapwrap">
          <div
            ref={mapBoxRef}
            className="lp-map"
            style={{ minHeight: '380px' }}
            role="region"
            aria-label="Peta interaktif ruang publik DKI Jakarta"
          >
            <MapContainer
              center={mapCenter}
              zoom={mapZoom}
              minZoom={9.2}
              maxZoom={19}
              zoomSnap={0.2}
              scrollWheelZoom={false}
              style={{ width: '100%', height: '100%', zIndex: 1 }}
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <Polygon
                positions={JAKARTA_MASK_POSITIONS}
                interactive={false}
                pathOptions={JAKARTA_MASK_PATH_OPTIONS}
              />
              <MapFocusController center={mapCenter} zoom={mapZoom} />

              <MarkerClusterGroup
                chunkedLoading
                showCoverageOnHover={false}
                removeOutsideVisibleBounds
                animate={false}
                disableClusteringAtZoom={17}
                iconCreateFunction={createClusterCustomIcon}
              >
                {visibleSpaces.map((p) => {
                  const key = p.id || p.nama;
                  const isSelected = key === selectedId;
                  const statusKey = p.status || 'ok';
                  const pinIcon = isSelected
                    ? STATUS_PIN_ICONS_SELECTED[statusKey] || STATUS_PIN_ICONS_SELECTED.ok
                    : STATUS_PIN_ICONS[statusKey] || STATUS_PIN_ICONS.ok;
                  return (
                    <Marker
                      key={key}
                      position={[p.lat, p.lng]}
                      icon={pinIcon}
                      eventHandlers={{
                        click: () => {
                          setSelectedId(key);
                          setMapCenter([p.lat, p.lng]);
                        },
                      }}
                    >
                      <Popup>
                        <strong>{p.nama}</strong>
                        <div style={{ fontSize: '12px', marginTop: '2px' }}>
                          {p.kategoriLabel || getKategoriLabel(p)} · {STATUS_LABEL[statusKey] || 'Baik'}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MarkerClusterGroup>

              {userOrigin && (
                <Marker position={[userOrigin.lat, userOrigin.lng]} icon={USER_PIN_ICON}>
                  <Popup>Lokasi Anda</Popup>
                </Marker>
              )}

              {rute && rute.length > 1 && (
                <Polyline positions={rute} pathOptions={{ color: '#0F766E', weight: 4, opacity: 0.85 }} />
              )}
            </MapContainer>
          </div>

          <aside className="lp-info" aria-live="polite">
            {!selectedPlace ? (
              <>
                <h3 style={{ margin: 0, color: 'var(--lp-text)' }}>Pilih satu penanda</h3>
                <p className="lp-lead" style={{ margin: 0 }}>
                  Klik pin pada peta OpenStreetMap untuk melihat kondisi fasilitas atau hitung rute OSRM dari lokasi Anda.
                </p>
              </>
            ) : (
              <>
                <span className="lp-tag">{selectedPlace.kategoriLabel || getKategoriLabel(selectedPlace)}</span>
                <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--lp-text)' }}>{selectedPlace.nama}</h3>
                <p className="lp-lead" style={{ margin: '0 0 6px' }}>
                  {selectedPlace.wilayah || selectedPlace.alamat || 'DKI Jakarta'}
                </p>

                {(Array.isArray(selectedPlace.fasilitas) && selectedPlace.fasilitas.length > 0
                  ? selectedPlace.fasilitas.slice(0, 3)
                  : [
                      { nama: 'Penerangan', status: 'ok' },
                      { nama: 'Toilet', status: 'warn' },
                      { nama: 'Bangku', status: 'ok' },
                    ]
                ).map((f, idx) => {
                  const fSt = normalizeStatusKey(f.status || f.kondisi);
                  return (
                    <div key={f.id || `${f.nama}-${idx}`} className="lp-mock-r" style={{ fontSize: '14px', fontWeight: 600 }}>
                      <span>{f.nama}</span>
                      <span className={`lp-badge ${fSt}`}>{STATUS_LABEL[fSt]}</span>
                    </div>
                  );
                })}

                {userOrigin && haversineDist !== null && (
                  <div className="lp-prox-banner">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                      <MapPin size={14} color="#0284C7" />
                      <span>Jarak Haversine: {haversineDist} meter</span>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        color: haversineDist <= 100 ? '#047857' : '#92400E',
                        fontWeight: 700,
                      }}
                    >
                      {haversineDist <= 100 ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                      <span>
                        {haversineDist <= 100
                          ? 'Memenuhi batas Haversine GPS (≤100m)'
                          : 'Melebihi 100m (Antrean verifikasi petugas)'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '12px', color: 'var(--lp-muted)' }}>
                      {osrmLoading ? (
                        <>
                          <Loader size={13} /> Menghitung rute OSRM...
                        </>
                      ) : rute ? (
                        <>
                          <Route size={13} color="#0F766E" />
                          <span>Rute OSRM: {formatOsrmDistance(jarakMeter)}</span>
                          <span>·</span>
                          <Clock size={13} color="#0F766E" />
                          <span>{formatOsrmDuration(durasiDetik)}</span>
                        </>
                      ) : osrmError ? (
                        <span>Rute OSRM tidak tersedia saat ini</span>
                      ) : null}
                    </div>

                    <Button
                      size="sm"
                      variant="primary"
                      style={{ marginTop: '4px', alignSelf: 'flex-start' }}
                      onClick={() => onOpenLapor?.(selectedPlace)}
                    >
                      Laporkan Masalah di Sini
                    </Button>
                  </div>
                )}

                <div style={{ display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <Button size="sm" variant="primary" onClick={() => onOpenLapor?.(selectedPlace)}>
                    Lapor di sini
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => onOpenDetail?.(selectedPlace)}>
                    Detail Lengkap
                  </Button>
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
};

export default PetaSimulasiSection;
