import React, { Suspense, lazy, useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { RotateCcw, MapPin, Clock, ArrowRight, Navigation, Trees, CheckCircle2, AlertCircle } from 'lucide-react';
import { MOCK_WILAYAH, MOCK_CATEGORIES } from '../../../data/mockData';
import { Button, SearchInput, SelectDropdown, MultiSelectDropdown, CategoryChip, EmptyState, Skeleton } from '../../../components';
import { getAllPublicSpaces, getPublicSpacesStats } from '../../../services/ruangPublikService';
import { getFacilityOptions } from '../../../services/fasilitasService';
import { JAKARTA_CENTER, DEFAULT_RADIUS_KM } from '../../../config/constants';
import { getCategories } from '../../../services/categoryService';
import FotoRuangPlaceholder from '../components/FotoRuangPlaceholder';
import useGeolocation from '../../../hooks/useGeolocation';
import { burstParticles } from '../utils/landingEffects';
import '../styles/daftarRuangPublik.css';

const PetaSebaranLokasi = lazy(() => import('../components/PetaSebaranLokasi'));

const RADIUS_MIN = 1;
const RADIUS_MAX = 1000;
const RADIUS_BAWAAN = DEFAULT_RADIUS_KM;
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const ukuranHalamanAwal = () => {
  try {
    const tersimpan = Number(localStorage.getItem('ruka_page_size'));
    return PAGE_SIZE_OPTIONS.includes(tersimpan) ? tersimpan : PAGE_SIZE_OPTIONS[0];
  } catch {
    return PAGE_SIZE_OPTIONS[0];
  }
};
const SORT_OPTIONS = ['Rekomendasi', 'Jarak Terdekat', 'Kondisi Terbaik'];
const SORT_LABELS = {
  rekomendasi: 'Rekomendasi',
  terdekat: 'Jarak Terdekat',
  kondisi: 'Kondisi Terbaik'
};
const SORT_LABELS_TO_VALUE = Object.fromEntries(
  Object.entries(SORT_LABELS).map(([value, label]) => [label, value])
);
const radiusDariUrl = (nilai) => {
  const km = Number(nilai);
  if (!Number.isFinite(km) || km <= 0) return null;
  return Math.min(RADIUS_MAX, Math.max(RADIUS_MIN, Math.round(km)));
};

const fasilitasDariUrl = (nilai) =>
  (nilai ? nilai.split(',').map((potong) => potong.trim()).filter(Boolean) : []);
const namaOpsiFasilitas = (opsi) => (typeof opsi === 'string' ? opsi : opsi?.nama);

const hitungSkorKondisi = (stats) => {
  const baik = stats?.baik || 0;
  const perhatian = stats?.perluPerhatian || 0;
  const rusak = stats?.rusak || 0;
  const total = baik + perhatian + rusak;
  if (total === 0) return { pct: null, label: 'Belum Ada Data', badgeClass: 'badge-neutral', barColor: '#94A3B8' };
  const pct = Math.round(((baik + perhatian * 0.5) / total) * 100);
  if (pct >= 80 && rusak === 0) return { pct, label: 'Baik', badgeClass: 'badge-success', barColor: '#10B981' };
  if (pct >= 50) return { pct, label: 'Perlu Perhatian', badgeClass: 'badge-warning', barColor: '#EAB308' };
  return { pct, label: 'Rusak', badgeClass: 'badge-danger', barColor: '#EF4444' };
};

export const DaftarRuangPublikPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const queryParam = searchParams.get('q') || '';
  const categoryParam = searchParams.get('kategori') || 'semua';

  const [searchTerm, setSearchTerm] = useState(queryParam);
  const [selectedWilayah, setSelectedWilayah] = useState('Semua Wilayah');
  const [selectedKategori, setSelectedKategori] = useState(categoryParam);
  const [sortBy, setSortBy] = useState('rekomendasi');
  const [ukuranHalaman, setUkuranHalaman] = useState(ukuranHalamanAwal);
  const [selectedRadius, setSelectedRadius] = useState(() => {
    const radiusParam = searchParams.get('radius');
    return radiusDariUrl(radiusParam) ?? RADIUS_BAWAAN;
  });
  const [selectedFasilitas, setSelectedFasilitas] = useState(() =>
    fasilitasDariUrl(searchParams.get('fasilitas'))
  );
  const [facilityOptions, setFacilityOptions] = useState([]);

  const [spaces, setSpaces] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [categories, setCategories] = useState(MOCK_CATEGORIES);
  const [metrics, setMetrics] = useState(null);
  const heroRef = useRef(null);
  const heroBgRef = useRef(null);

  const {
    location,
    isManual,
    error: geoError,
    isLoading: isGeoLoading,
    requestLocation,
    setManualLocation,
    clearLocation,
  } = useGeolocation();

  const punyaLokasi = Number.isFinite(location.lat) && Number.isFinite(location.lng);
  const acuanLat = punyaLokasi ? location.lat : JAKARTA_CENTER.lat;
  const acuanLng = punyaLokasi ? location.lng : JAKARTA_CENTER.lng;

  useEffect(() => {
    let isMounted = true;
    getPublicSpacesStats()
      .then((data) => {
        if (isMounted) setMetrics(data);
      })
      .catch((err) => console.error('Error fetching public space stats:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const fetchSpaces = async () => {
      setIsLoading(true);
      try {
        const data = await getAllPublicSpaces({
          lat: acuanLat,
          lng: acuanLng
        });
        if (isMounted) {
          setSpaces(data);
        }
      } catch (err) {
        console.error('Error fetching public spaces:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchSpaces();

    return () => {
      isMounted = false;
    };
  }, [acuanLat, acuanLng]);

  useEffect(() => {
    let isMounted = true;

    getCategories()
      .then((data) => {
        if (isMounted) {
          setCategories([{ id: 'semua', label: 'Semua Kategori' }, ...data]);
        }
      })
      .catch((err) => console.error('Error fetching categories:', err));

    getFacilityOptions()
      .then((data) => {
        if (isMounted) setFacilityOptions(data);
      })
      .catch((err) => console.error('Error fetching facility options:', err));

    return () => {
      isMounted = false;
    };
  }, []);

  const angka = (nilai) => (typeof nilai === 'number' ? nilai.toLocaleString('id-ID') : '–');

  const filteredList = useMemo(() => {
    const kata = searchTerm.toLowerCase();

    const hasil = spaces
      .filter((item) => {
        if (!kata) return true;
        const nama = (item.nama || '').toLowerCase();
        const alamat = (item.alamat || '').toLowerCase();
        return nama.includes(kata) || alamat.includes(kata);
      })
      .filter((item) => selectedKategori === 'semua'
        || item.kategori_id === selectedKategori
        || item.kategori?.id === selectedKategori)
      .filter((item) => selectedWilayah === 'Semua Wilayah' || item.wilayah === selectedWilayah)
      .filter((item) => item.jarak_km != null && item.jarak_km <= selectedRadius)
      .filter((item) => {
        if (selectedFasilitas.length === 0) return true;
        return selectedFasilitas.every((syaratFasilitas) =>
          (item.fasilitas || []).some((f) => f.nama === syaratFasilitas)
        );
      });

    return hasil.sort((a, b) => {
      if (sortBy === 'rekomendasi') {
        const adaFotoA = Boolean(a.image);
        const adaFotoB = Boolean(b.image);
        if (adaFotoA !== adaFotoB) {
          return adaFotoB ? 1 : -1;
        }
        return (a.jarak_km ?? Number.POSITIVE_INFINITY) - (b.jarak_km ?? Number.POSITIVE_INFINITY);
      }
      if (sortBy === 'kondisi') {
        const scoreA = (a.stats?.baik || 0) - (a.stats?.rusak || 0);
        const scoreB = (b.stats?.baik || 0) - (b.stats?.rusak || 0);
        return scoreB - scoreA;
      }
      if (sortBy === 'terdekat') {
        if (a.jarak_km !== undefined && b.jarak_km !== undefined) {
          return a.jarak_km - b.jarak_km;
        }
      }
      return 0;
    });
  }, [spaces, searchTerm, selectedKategori, selectedWilayah, selectedRadius, sortBy, selectedFasilitas]);

  const totalHalaman = Math.max(1, Math.ceil(filteredList.length / ukuranHalaman));
  const halamanDariUrl = Number(searchParams.get('halaman')) || 1;
  const halamanAktif = Math.min(Math.max(1, halamanDariUrl), totalHalaman);
  const indexAwal = (halamanAktif - 1) * ukuranHalaman;
  const itemTerlihat = filteredList.slice(indexAwal, indexAwal + ukuranHalaman);

  const tulisHalaman = (params, nomor) => {
    const berikut = new URLSearchParams(params);
    if (nomor === 1) berikut.delete('halaman');
    else berikut.set('halaman', String(nomor));
    return berikut;
  };

  const keHalaman = (nomor) => {
    setSearchParams((prev) => {
      const tujuan = Math.min(Math.max(1, nomor), totalHalaman);
      return tulisHalaman(prev, tujuan);
    });
  };

  const filterSekarang = useRef([searchTerm, selectedKategori, selectedWilayah, sortBy, selectedRadius, selectedFasilitas.join(',')]);

  useEffect(() => {
    const nilai = [searchTerm, selectedKategori, selectedWilayah, sortBy, selectedRadius, selectedFasilitas.join(',')];
    const berubah = nilai.some((v, i) => v !== filterSekarang.current[i]);
    filterSekarang.current = nilai;

    if (!berubah || !searchParams.has('halaman')) return;

    setSearchParams((prev) => tulisHalaman(prev, 1), { replace: true });
  }, [searchTerm, selectedKategori, selectedWilayah, sortBy, selectedRadius, selectedFasilitas, searchParams, setSearchParams]);

  useEffect(() => {
    const kini = selectedFasilitas.join(',');
    if ((searchParams.get('fasilitas') || '') === kini) return;

    setSearchParams((prev) => {
      const berikut = new URLSearchParams(prev);
      if (kini) berikut.set('fasilitas', kini);
      else berikut.delete('fasilitas');
      return berikut;
    }, { replace: true });
  }, [selectedFasilitas, searchParams, setSearchParams]);

  useEffect(() => {
    if (facilityOptions.length === 0) return;
    const sah = new Set(facilityOptions.map(namaOpsiFasilitas));
    setSelectedFasilitas((sebelumnya) => {
      const bersih = sebelumnya.filter((nama) => sah.has(nama));
      return bersih.length === sebelumnya.length ? sebelumnya : bersih;
    });
  }, [facilityOptions]);

  useEffect(() => {
    if (isLoading || halamanDariUrl === halamanAktif) return;

    setSearchParams((prev) => tulisHalaman(prev, halamanAktif), { replace: true });
  }, [isLoading, halamanDariUrl, halamanAktif, setSearchParams]);

  const ukuranHalamanSebelumnya = useRef(ukuranHalaman);
  useEffect(() => {
    localStorage.setItem('ruka_page_size', String(ukuranHalaman));

    const berubah = ukuranHalamanSebelumnya.current !== ukuranHalaman;
    ukuranHalamanSebelumnya.current = ukuranHalaman;
    if (!berubah) return;

    setSearchParams((prev) => tulisHalaman(prev, 1), { replace: true });
  }, [ukuranHalaman, setSearchParams]);

  const nomorHalaman = (() => {
    const kandidat = [1, totalHalaman, halamanAktif - 1, halamanAktif, halamanAktif + 1]
      .filter((n) => n >= 1 && n <= totalHalaman);
    const unik = [...new Set(kandidat)].sort((a, b) => a - b);

    const hasil = [];
    let sebelumnya = 0;
    unik.forEach((n) => {
      if (n - sebelumnya > 1) hasil.push('…');
      hasil.push(n);
      sebelumnya = n;
    });
    return hasil;
  })();

  const handleHeroPointerMove = (e) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = heroRef.current;
    const bg = heroBgRef.current;
    if (!el || !bg) return;
    const rect = el.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    bg.style.transform = `translate(${(-rx * 16).toFixed(1)}px, ${(-ry * 8).toFixed(1)}px)`;
  };

  const handleHeroPointerLeave = () => {
    if (heroBgRef.current) {
      heroBgRef.current.style.transform = 'translate(0px, 0px)';
    }
  };

  const handleHeroClick = (e) => {
    if (e.target.closest('button,a,input')) return;
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    burstParticles(el, e.clientX - rect.left, e.clientY - rect.top, 10);
  };

  const handleReset = () => {
    setSearchTerm('');
    setSelectedWilayah('Semua Wilayah');
    setSelectedKategori('semua');
    setSelectedRadius(RADIUS_BAWAAN);
    setSelectedFasilitas([]);
    setSearchParams({});
  };

  return (
    <div className="container rp-page">
      <style>{`
        .tombol-radius:focus-visible,
        .tombol-nomor-halaman:focus-visible {
          outline: 2px solid var(--color-primary);
          outline-offset: 2px;
        }
      `}</style>

      {/* HEADER DIREKTORI (Selaras dengan HomePage: Sky Mint + Siluet Jakarta & Monas) */}
      <section
        ref={heroRef}
        className="rp-hero"
        aria-label="Ringkasan direktori ruang publik"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={handleHeroPointerLeave}
        onClick={handleHeroClick}
      >
        <svg
          ref={heroBgRef}
          className="rp-hero-bg"
          viewBox="0 0 1200 220"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          {/* Matahari Amber */}
          <circle cx="1040" cy="56" r="34" fill="#F59E0B" opacity="0.24" />
          {/* Siluet Jakarta & Monas */}
          <g fill="#0F766E" opacity="0.11">
            <rect x="440" y="128" width="42" height="92" rx="2" />
            <rect x="492" y="108" width="38" height="112" rx="2" />
            <rect x="540" y="142" width="54" height="78" rx="2" />
            <rect x="652" y="114" width="46" height="106" rx="2" />
            <rect x="708" y="96" width="36" height="124" rx="2" />
            <rect x="754" y="134" width="52" height="86" rx="2" />
            <rect x="860" y="118" width="48" height="102" rx="2" />
            <rect x="920" y="140" width="56" height="80" rx="2" />
            {/* Monas */}
            <rect x="615" y="74" width="10" height="146" />
            <rect x="608" y="156" width="24" height="64" />
          </g>
          <ellipse cx="620" cy="64" rx="7" ry="11" fill="#F59E0B" opacity="0.45" />
          {/* Bukit Taman */}
          <path d="M0 190 Q260 155 560 184 T1200 172 V220 H0 Z" fill="#14B8A6" opacity="0.16" />
        </svg>

        <div className="rp-hero-content">
          <h1 className="rp-hero-title">Ruang Publik di Jakarta</h1>
          <p className="rp-hero-desc">
            Temukan taman kota, ruang terbuka hijau, dan gelanggang olahraga di seluruh lima wilayah administrasi Jakarta lengkap dengan transparansi kondisi fasilitas.
          </p>
        </div>

        <div className="rp-metrics">
          <button
            type="button"
            className="rp-metric-card"
            onClick={handleReset}
            title="Tampilkan semua ruang publik"
          >
            <div className="rp-metric-label">
              <Trees size={13} aria-hidden="true" /> Total Terdata
            </div>
            <div className="rp-metric-val">{angka(metrics?.totalTerdata)}</div>
          </button>
          <button
            type="button"
            className="rp-metric-card"
            onClick={() => setSortBy('kondisi')}
            title="Urutkan berdasarkan kondisi terbaik"
          >
            <div className="rp-metric-label">
              <CheckCircle2 size={13} aria-hidden="true" /> Kondisi Baik
            </div>
            <div className="rp-metric-val">{angka(metrics?.statusPrima)}</div>
          </button>
          <button
            type="button"
            className="rp-metric-card"
            onClick={() => setSortBy('terdekat')}
            title="Urutkan berdasarkan jarak terdekat"
          >
            <div className="rp-metric-label">
              <AlertCircle size={13} aria-hidden="true" /> Perhatian
            </div>
            <div className="rp-metric-val rp-metric-val--accent">{angka(metrics?.perluPerhatian)}</div>
          </button>
        </div>
      </section>

      {/* SEARCH & FILTER BAR */}
      <div className="rp-filter-card ruang-publik-filter-card">
        <div className="rp-filter-row">
          <div style={{ flex: 1, minWidth: '280px' }}>
            <SearchInput
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari nama ruang publik, jalan, atau fasilitas..."
              style={{ borderRadius: 'var(--radius-md)' }}
            />
          </div>
          <SelectDropdown
            options={MOCK_WILAYAH}
            value={selectedWilayah}
            onChange={setSelectedWilayah}
            className="ruang-publik-filter-wrapper"
            ariaLabel="Pilih wilayah"
          />
          <MultiSelectDropdown
            options={facilityOptions}
            value={selectedFasilitas}
            onChange={setSelectedFasilitas}
            className="ruang-publik-filter-wrapper"
            placeholder="Fasilitas"
            ariaLabel="Filter fasilitas"
          />
          <Button
            variant="ghost"
            size="sm"
            className={`rp-locate-btn ${punyaLokasi ? 'is-active' : ''}`}
            onClick={requestLocation}
            disabled={isGeoLoading}
          >
            <Navigation size={14} />
            {isGeoLoading ? 'Mencari Lokasi...' : punyaLokasi ? 'Lokasi Aktif' : 'Gunakan Lokasi Saya'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="rp-reset-btn"
            onClick={handleReset}
          >
            <RotateCcw size={14} /> Reset Filter
          </Button>
        </div>

        {geoError && (
          <div style={{ color: 'var(--color-danger-text)', fontSize: '13px', marginBottom: '12px' }}>
            {geoError}{' '}
            <strong>Atau klik peta di bawah untuk menandai lokasi Anda secara manual.</strong>
          </div>
        )}

        {punyaLokasi && (
          <div
            style={{
              color: 'var(--color-success-text)',
              fontSize: '13px',
              marginBottom: '12px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '8px',
              flexWrap: 'wrap',
            }}
          >
            <span>
              {`Jarak dihitung dari lokasi Anda ${isManual ? '(ditandai manual di peta)' : '(perangkat GPS)'}.`}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearLocation}
              style={{ fontSize: '12px', padding: '2px 8px', color: 'var(--color-text-muted)' }}
            >
              Hapus Lokasi (Gunakan Pusat Jakarta)
            </Button>
          </div>
        )}

        {/* Radius Control (Kompak: Preset + Slider) */}
        <div className="rp-radius-box">
          <div className="rp-radius-slider-wrap">
            <label htmlFor="radius-slider" className="text-caption" style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>
              Radius:
            </label>
            <input
              id="radius-slider"
              type="range"
              min={RADIUS_MIN}
              max={RADIUS_MAX}
              step={1}
              value={selectedRadius}
              onChange={(e) => setSelectedRadius(Number(e.target.value))}
              style={{ flex: 1, accentColor: 'var(--color-primary)', cursor: 'pointer' }}
            />
            <span className="rp-cat-pill" style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>
              {selectedRadius >= RADIUS_MAX ? 'Semua' : `${selectedRadius} km`}
            </span>
          </div>
          <div className="rp-radius-presets" role="group" aria-label="Pilihan cepat radius">
            {[
              { label: '3 km', value: 3 },
              { label: '10 km', value: 10 },
              { label: '25 km', value: 25 },
              { label: '100 km', value: 100 },
              { label: 'Semua', value: RADIUS_MAX },
            ].map((preset) => (
              <button
                key={preset.value}
                type="button"
                className={`rp-radius-preset-btn tombol-radius ${selectedRadius === preset.value ? 'is-active' : ''}`}
                onClick={() => setSelectedRadius(preset.value)}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="text-caption" style={{ fontWeight: 700, marginRight: '4px' }}>Kategori:</span>
          {categories.map((cat) => (
            <CategoryChip
              key={cat.id}
              category={cat}
              isActive={selectedKategori === cat.id}
              onClick={() => setSelectedKategori(cat.id)}
            />
          ))}
        </div>
      </div>

      {/* MAP VIEW CONTAINER */}
      <div className="rp-map-card">
        <div className="rp-map-header">
          <span className="text-small" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <MapPin size={16} color="var(--color-primary)" /> Peta Sebaran Lokasi (Sesuai Radius & Filter)
          </span>
          <span className="rp-cat-pill">{filteredList.length} titik ditemukan</span>
        </div>
        <Suspense fallback={<Skeleton width="100%" height="420px" borderRadius="0" />}>
          <PetaSebaranLokasi
            items={filteredList}
            loading={isLoading}
            userLocation={location}
            onSetManualLocation={setManualLocation}
          />
        </Suspense>
      </div>

      {/* LIST CONTENT HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
        <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--color-text-main)' }}>
          Menampilkan {filteredList.length} Ruang Publik
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span className="text-small" style={{ color: 'var(--color-text-muted)' }}>Urutkan:</span>
          <SelectDropdown
            options={SORT_OPTIONS}
            value={SORT_LABELS[sortBy]}
            onChange={(label) => setSortBy(SORT_LABELS_TO_VALUE[label])}
            ariaLabel="Urutkan ruang publik"
            className="ruang-publik-filter-wrapper"
          />
        </div>
      </div>

      {/* GRID KARTU MODERN (Tanpa Parallax) */}
      {isLoading ? (
        <div className="rp-grid">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={`skeleton-space-${n}`} className="rp-place-card">
              <Skeleton height="185px" borderRadius="0" />
              <div className="rp-place-body">
                <Skeleton height="18px" width="90px" borderRadius="9999px" />
                <Skeleton height="22px" width="75%" />
                <Skeleton height="14px" width="90%" />
                <Skeleton height="8px" width="100%" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredList.length > 0 ? (
        <div className="rp-grid">
          {itemTerlihat.map((item) => {
            const kategoriLabel =
              typeof item.kategori === 'object'
                ? item.kategori?.label || 'Kategori'
                : item.kategori || item.kategori_id || 'Kategori';
            const kondisi = hitungSkorKondisi(item.stats);

            return (
              <article key={item.id} className="rp-place-card ruang-publik-list-card">
                <div className="rp-place-media">
                  {item.image ? (
                    <img src={item.image} alt={item.nama} loading="lazy" decoding="async" />
                  ) : (
                    <FotoRuangPlaceholder kategoriId={item.kategori_id} iconSize={36} />
                  )}
                  <span className={`badge ${kondisi.badgeClass} rp-place-status`}>
                    {kondisi.label}
                  </span>
                  {item.jarak_km !== undefined && item.jarak_km !== null && (
                    <span className="rp-place-dist">
                      {item.jarak_km.toFixed(2)} km
                    </span>
                  )}
                </div>

                <div className="rp-place-body">
                  <span className="rp-cat-pill">{kategoriLabel}</span>
                  <h3 className="rp-place-title">{item.nama}</h3>
                  <p className="rp-place-addr">
                    <MapPin size={14} style={{ flexShrink: 0, marginTop: '2px' }} />
                    <span>
                      {item.alamat || 'Alamat tidak tersedia'} · <b>{item.wilayah}</b>
                    </span>
                  </p>

                  {kondisi.pct !== null && (
                    <>
                      <div className="rp-score-row">
                        <span>Skor kondisi fasilitas</span>
                        <span>{kondisi.pct}%</span>
                      </div>
                      <div className="rp-score-bar">
                        <i style={{ width: `${kondisi.pct}%`, background: kondisi.barColor }} />
                      </div>
                    </>
                  )}

                  <div className="rp-stat-summary" aria-label="Ringkasan kondisi fasilitas">
                    <span className="rp-stat-item">
                      <span className="rp-stat-dot rp-stat-dot--ok" aria-hidden="true" />
                      {item.stats?.baik || 0} Baik
                    </span>
                    <span className="rp-stat-item">
                      <span className="rp-stat-dot rp-stat-dot--warn" aria-hidden="true" />
                      {item.stats?.perluPerhatian || 0} Perhatian
                    </span>
                    <span className="rp-stat-item">
                      <span className="rp-stat-dot rp-stat-dot--bad" aria-hidden="true" />
                      {item.stats?.rusak || 0} Rusak
                    </span>
                  </div>

                  {Array.isArray(item.fasilitas) && item.fasilitas.length > 0 && (
                    <div className="rp-fac-pills">
                      {item.fasilitas.slice(0, 3).map((f) => (
                        <span key={f.id || f.nama} className="rp-fac-pill">
                          {f.nama}
                        </span>
                      ))}
                      {item.fasilitas.length > 3 && (
                        <span className="rp-fac-pill">+{item.fasilitas.length - 3} lainnya</span>
                      )}
                    </div>
                  )}

                  <div className="rp-place-footer">
                    {item.jamOperasional ? (
                      <span className="text-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                        <Clock size={13} /> {item.jamOperasional}
                      </span>
                    ) : (
                      <span />
                    )}
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/ruang-publik/${item.id}`)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                    >
                      Lihat Detail <ArrowRight size={14} />
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          title="Ruang Publik Tidak Ditemukan"
          description="Coba ubah kata kunci, longgarkan radius, atau reset filter kategori & wilayah Anda."
          actionLabel="Reset Pencarian"
          onAction={handleReset}
        />
      )}

      {/* Paginasi */}
      {!isLoading && filteredList.length > 0 && (
        <nav
          aria-label="Navigasi halaman daftar ruang publik"
          style={{
            marginTop: 'var(--space-xl)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 'var(--space-md)',
            flexWrap: 'wrap'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span className="text-small" style={{ color: 'var(--color-text-muted)' }}>
              Halaman {halamanAktif} dari {totalHalaman}
            </span>
            <label className="text-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: 'var(--color-text-muted)' }}>
              Tampilkan
              <SelectDropdown
                options={PAGE_SIZE_OPTIONS.map(String)}
                value={String(ukuranHalaman)}
                onChange={(value) => setUkuranHalaman(Number(value))}
                ariaLabel="Jumlah ruang per halaman"
                className="select-dropdown-inline"
              />
              per halaman
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-xs)', flexWrap: 'wrap' }}>
            <Button
              variant="outline"
              onClick={() => keHalaman(halamanAktif - 1)}
              disabled={halamanAktif === 1}
              style={{ minHeight: '44px' }}
            >
              Sebelumnya
            </Button>

            <div className="navigasi-nomor">
              {nomorHalaman.map((nomor, i) => (
                nomor === '…' ? (
                  <span key={`titik-halaman-${i}`} aria-hidden="true" style={{ color: 'var(--color-text-muted)', padding: '0 4px' }}>
                    …
                  </span>
                ) : (
                  <button
                    key={`halaman-${nomor}`}
                    type="button"
                    className="tombol-nomor-halaman"
                    aria-current={nomor === halamanAktif ? 'page' : undefined}
                    aria-label={`Halaman ${nomor}`}
                    onClick={() => keHalaman(nomor)}
                    style={{
                      minWidth: '44px',
                      minHeight: '44px',
                      padding: '0 6px',
                      borderRadius: 'var(--radius-pill)',
                      border: nomor === halamanAktif ? '1px solid var(--color-primary)' : '1px solid var(--color-border)',
                      backgroundColor: nomor === halamanAktif ? 'var(--color-primary)' : 'var(--color-surface)',
                      color: nomor === halamanAktif ? 'var(--color-on-primary)' : 'var(--color-text-main)',
                      fontSize: '13px',
                      fontWeight: 600,
                      cursor: 'pointer'
                    }}
                  >
                    {nomor}
                  </button>
                )
              ))}
            </div>

            <Button
              variant="outline"
              onClick={() => keHalaman(halamanAktif + 1)}
              disabled={halamanAktif === totalHalaman}
              style={{ minHeight: '44px' }}
            >
              Berikutnya
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default DaftarRuangPublikPage;
