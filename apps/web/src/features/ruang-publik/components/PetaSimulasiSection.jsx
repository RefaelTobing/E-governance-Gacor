import React, { useEffect, useRef, useState } from 'react';
import { Button } from '../../../components';
import { DEMO_SPACES } from './RuangPilihanSection';
import { burstParticles } from '../utils/landingEffects';

const MAP_CATEGORIES = ['Semua', 'Taman Kota', 'RPTRA', 'Taman Lingkungan'];
const STATUS_LABEL = { ok: 'Baik', warn: 'Perlu Perhatian', bad: 'Rusak' };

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

export const PetaSimulasiSection = ({ focusedSpace, onOpenDetail, onOpenLapor, onToast }) => {
  const mapRef = useRef(null);
  const [filterCat, setFilterCat] = useState('Semua');
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [userSim, setUserSim] = useState(null);

  useEffect(() => {
    if (!focusedSpace) return;
    const idx = DEMO_SPACES.findIndex(
      (p) => p.id === focusedSpace.id || p.nama.toLowerCase() === (focusedSpace.nama || '').toLowerCase()
    );
    if (idx !== -1) {
      setFilterCat('Semua');
      setSelectedIdx(idx);
      if (mapRef.current) {
        const pin = DEMO_SPACES[idx];
        burstParticles(
          mapRef.current,
          (mapRef.current.offsetWidth * pin.mapX) / 100,
          (mapRef.current.offsetHeight * pin.mapY) / 100,
          14
        );
      }
    }
  }, [focusedSpace]);

  const selectedPlace = selectedIdx !== null ? DEMO_SPACES[selectedIdx] : null;

  const handleSimulateLocation = () => {
    // Titik simulasi warga ~50 meter dari Taman Menteng
    const simLat = -6.1968;
    const simLng = 106.8297;
    let bestIdx = 0;
    let minDist = Infinity;

    DEMO_SPACES.forEach((p, idx) => {
      const dist = hitungJarakHaversine(simLat, simLng, p.lat, p.lng);
      if (dist < minDist) {
        minDist = dist;
        bestIdx = idx;
      }
    });

    setFilterCat('Semua');
    setSelectedIdx(bestIdx);
    setUserSim({ x: 52, y: 58, dist: minDist, place: DEMO_SPACES[bestIdx] });
    if (mapRef.current) {
      burstParticles(
        mapRef.current,
        mapRef.current.offsetWidth * 0.52,
        mapRef.current.offsetHeight * 0.58,
        18
      );
    }
    onToast?.(
      `Lokasimu terdeteksi ${minDist} m dari ${DEMO_SPACES[bestIdx].nama} (${minDist <= 100 ? 'Lolos GPS ≤100m' : 'Di luar 100m'})`,
      '📍'
    );
  };

  return (
    <section className="lp-pad" id="peta">
      <div className="lp-wrap">
        <h2 className="lp-h2">Jelajahi peta ruang publik</h2>
        <p className="lp-lead">
          Pilih kategori, lalu klik penanda untuk melihat kondisi fasilitas atau simulasikan deteksi jarak Haversine.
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
                  setSelectedIdx(null);
                  setUserSim(null);
                }}
              >
                {cat}
              </button>
            ))}
          </div>
          <Button size="sm" variant="primary" onClick={handleSimulateLocation}>
            📍 Simulasikan Lokasi Saya
          </Button>
        </div>

        <div className="lp-mapwrap">
          <div ref={mapRef} className="lp-map" role="region" aria-label="Peta simulasi ruang publik DKI Jakarta">
            <svg viewBox="0 0 600 400" aria-hidden="true">
              <g fill="#10B981" opacity="0.22">
                <circle cx="290" cy="170" r="44" />
                <circle cx="120" cy="110" r="34" />
                <circle cx="500" cy="280" r="50" />
                <circle cx="200" cy="310" r="30" />
              </g>
              <path
                d="M0 300C120 280 200 335 320 305S520 250 600 285"
                stroke="#0284C7"
                strokeOpacity="0.35"
                strokeWidth="14"
                fill="none"
              />
              <g stroke="var(--lp-surface)" strokeWidth="5" opacity="0.85" fill="none">
                <path d="M0 140H600M0 220H600M150 0V400M300 0V400M450 0V400M0 40L600 360" />
              </g>
              <g fill="var(--lp-muted)" fontSize="12" fontWeight="600" opacity="0.8">
                <text x="30" y="30">Jakarta Utara</text>
                <text x="270" y="128">Jakarta Pusat</text>
                <text x="470" y="200">Jakarta Timur</text>
                <text x="60" y="380">Jakarta Selatan</text>
              </g>
            </svg>

            {DEMO_SPACES.map((p, idx) => {
              const visible = filterCat === 'Semua' || p.kategori === filterCat;
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`lp-pin ${p.status} ${selectedIdx === idx ? 'sel' : ''} ${visible ? '' : 'off'}`}
                  style={{ left: `${p.mapX}%`, top: `${p.mapY}%` }}
                  aria-label={`${p.nama}, ${STATUS_LABEL[p.status]}`}
                  onClick={() => setSelectedIdx(idx)}
                />
              );
            })}

            {userSim && (
              <div
                className="lp-pin-user"
                style={{ left: `${userSim.x}%`, top: `${userSim.y}%` }}
                title="Lokasi Saya"
                aria-label="Pin lokasi saya"
              />
            )}
          </div>

          <aside className="lp-info" aria-live="polite">
            {!selectedPlace ? (
              <>
                <h3 style={{ margin: 0, color: 'var(--lp-text)' }}>Pilih satu penanda</h3>
                <p className="lp-lead" style={{ margin: 0 }}>
                  Hijau berarti baik, kuning perlu perhatian, merah rusak.
                </p>
              </>
            ) : (
              <>
                <span className="lp-tag">{selectedPlace.kategori}</span>
                <h3 style={{ margin: 0, fontSize: '20px', color: 'var(--lp-text)' }}>{selectedPlace.nama}</h3>
                <p className="lp-lead" style={{ margin: '0 0 6px' }}>{selectedPlace.wilayah}</p>

                {selectedPlace.fasilitas.map((f) => (
                  <div key={f.nama} className="lp-mock-r" style={{ fontSize: '14px', fontWeight: 600 }}>
                    <span>{f.nama}</span>
                    <span className={`lp-badge ${f.status}`}>{STATUS_LABEL[f.status]}</span>
                  </div>
                ))}

                {userSim && userSim.place.id === selectedPlace.id && (
                  <div className="lp-prox-banner">
                    <b>📍 Lokasi Kamu Terdeteksi!</b>
                    <span>
                      Jarak Haversine ke <b>{selectedPlace.nama}</b>: <b>{userSim.dist} meter</b>
                    </span>
                    <span style={{ color: userSim.dist <= 100 ? '#047857' : '#92400E', fontWeight: 700 }}>
                      {userSim.dist <= 100
                        ? '✅ Memenuhi batas Haversine GPS (≤100m)'
                        : '⚠️ Melebihi 100m (Antrean verifikasi petugas)'}
                    </span>
                    <Button
                      size="sm"
                      variant="primary"
                      style={{ marginTop: '6px', alignSelf: 'flex-start' }}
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

