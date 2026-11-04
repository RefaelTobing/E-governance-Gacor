import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate, useLocation, useSearchParams, Link } from 'react-router-dom';
import {
  Trees,
  MapPin,
  ShieldCheck,
  Share2,
  Bookmark,
  Map,
  Navigation,
  Clock,
  Ticket,
  Accessibility,
  PawPrint,
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  X,
  ChevronLeft,
  ChevronRight,
  Flag,
  Clock3,
  Camera,
  Heart,
  Check
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Button, Card, CardBody, StatusBadge, EmptyState, Skeleton, Modal, PetaZoomPinch, SelectDropdown } from '../../../components';
import { getPublicSpaceDetail, likeFotoGaleri, unlikeFotoGaleri } from '../../../services/ruangPublikService';
import FotoRuangPlaceholder from '../components/FotoRuangPlaceholder';
import { getSpaceReports, flagReport } from '../../../services/laporanService';
import { useAuth } from '../../../context/AuthContext';
import { useProfil } from '../../../context/ProfilContext';
import { useGeolocation } from '../../../hooks/useGeolocation';
import { useRuteOsrm } from '../../../hooks/useRuteOsrm';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

// Tombol panah galeri (FE-47). Dipakai di baris kontrol galeri.
const GAYA_TOMBOL_PANAH = {
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '34px',
  height: '34px',
  padding: 0,
  borderRadius: 'var(--radius-pill)',
  border: '1px solid var(--color-border)',
  backgroundColor: 'var(--color-surface)',
  color: 'var(--color-text-main)',
};

// Tombol like foto laporan warga di galeri (FE-44/BE-58). Tampil hanya pada
// foto "Dokumentasi Warga"; keadaan aktif ditandai hati terisi + warna primer.
// `ukuran="besar"` dipakai di lightbox agar pil tetap sebanding dengan gambar
// besar di atasnya.
const TombolLikeFoto = ({ likeCount = 0, likedByMe = false, onClick, ukuran = 'kecil' }) => {
  const besar = ukuran === 'besar';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={likedByMe}
      aria-label={likedByMe ? 'Batal menyukai foto ini' : 'Sukai foto ini'}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: besar ? '6px' : '4px',
        padding: besar ? '6px 14px' : '2px 8px',
        borderRadius: 'var(--radius-pill)',
        border: `1px solid ${likedByMe ? 'var(--color-primary)' : 'var(--color-border)'}`,
        backgroundColor: likedByMe ? 'var(--color-primary-light)' : 'var(--color-surface)',
        color: likedByMe ? 'var(--color-primary)' : 'var(--color-text-muted)',
        fontSize: besar ? '13px' : '11px',
        lineHeight: 1.4,
        cursor: 'pointer',
      }}
    >
      <Heart size={besar ? 16 : 12} fill={likedByMe ? 'currentColor' : 'none'} />
      {likeCount}
    </button>
  );
};

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const createCustomIcon = (color = '#0F766E') =>
  L.divIcon({
    className: '',
    html: `
      <div style="
        background-color: ${color};
        width: 32px;
        height: 32px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: 0 2px 8px rgba(0,0,0,0.3);
      "></div>
    `,
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -36],
  });

// Section "Pembaruan Partisipasi Warga": hanya laporan tayang (STATUS_TAYANG backend).
const FILTER_STATUS_LAPORAN = ['diverifikasi', 'dalam_penanganan', 'selesai'];
// FE-62: daftar fasilitas & laporan menampilkan 3 item dulu, sisanya lewat
// tombol "Tampilkan Semua" agar section tidak memanjang.
const AWAL_FASILITAS = 3;
const AWAL_LAPORAN = 3;

// Bungkus peta agar menampilkan seluruh rute (asal + tujuan) setelah rute dihitung.
const FitBounds = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    if (!positions || positions.length < 2) return;
    map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
  }, [positions, map]);
  return null;
};

const OPSI_STATUS_LAPORAN = [
  ['semua', 'Semua'],
  ['diverifikasi', 'Diverifikasi'],
  ['dalam_penanganan', 'Dalam Penanganan'],
  ['selesai', 'Selesai'],
];

const OPSI_KONDISI_FASILITAS = [
  ['semua', 'Semua'],
  ['baik', 'Baik'],
  ['perlu_perhatian', 'Perlu Perhatian'],
  ['rusak', 'Rusak'],
];

export const DetailRuangPublikPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, token } = useAuth();
  const { toggleSaveSpace, isSpaceSaved } = useProfil();
  const mapSectionRef = useRef(null);

  // Lokasi pengguna untuk rute (FE-15). Alias `lokasiUser` agar tidak bentrok
  // dengan `location` milik react-router di atas.
  const {
    location: lokasiUser,
    requestLocation,
    error: lokasiError,
  } = useGeolocation();
  const adaLokasiUser = Number.isFinite(lokasiUser?.lat) && Number.isFinite(lokasiUser?.lng);

  const [detail, setDetail] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [facilityFilter, setFacilityFilter] = useState('semua');
  const [showMap, setShowMap] = useState(false);

  // Section "Pembaruan Partisipasi Warga" (laporan tayang) + aksi flag (FE-21).
  const [semuaLaporan, setSemuaLaporan] = useState([]);
  const [isLoadingLaporan, setIsLoadingLaporan] = useState(false);
  const [visibleCount, setVisibleCount] = useState(AWAL_LAPORAN);
  const [tampilSemuaFasilitas, setTampilSemuaFasilitas] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState([]);
  const [flagError, setFlagError] = useState('');
  // FE-44: galat like foto galeri (mis. sesi berakhir saat mau like).
  const [likeError, setLikeError] = useState('');

  // Filter status section partisipasi, tersinkron ke query string (CONVENTIONS §1.2).
  const [searchParams, setSearchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const statusFilter = FILTER_STATUS_LAPORAN.includes(statusParam) ? statusParam : 'semua';

  const gantiStatusFilter = (nilai) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (nilai === 'semua') next.delete('status');
      else next.set('status', nilai);
      return next;
    }, { replace: true });
    setVisibleCount(AWAL_LAPORAN);
  };

  // Galeri foto (FE-14). `fotoTerpilih` adalah indeks foto yang sedang dipilih,
  // dipakai bersama oleh galeri di halaman dan lightbox supaya posisinya selalu
  // sinkron (FE-47). `lightboxTerbuka` hanya mengatur buka-tutup.
  const [fotoTerpilih, setFotoTerpilih] = useState(0);
  const [lightboxTerbuka, setLightboxTerbuka] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchDetail = async () => {
      setIsLoading(true);
      try {
        const data = await getPublicSpaceDetail(id);
        if (isMounted) {
          setDetail(data);
        }
      } catch (err) {
        console.error('Error fetching detail ruang publik:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    if (id) {
      fetchDetail();
    }

    return () => {
      isMounted = false;
    };
  }, [id]);

  // Muat laporan tayang ruang publik ini setelah detail tersedia.
  // Satu request (limit maksimum backend) dipakai ganda: sumber daftar section
  // (load-more di sisi klien) + set foto untuk label galeri "Dokumentasi Warga".
  useEffect(() => {
    let isMounted = true;
    if (!detail?.id) return undefined;

    const muatLaporan = async () => {
      setIsLoadingLaporan(true);
      try {
        const data = await getSpaceReports(detail.id, { limit: 500 });
        if (isMounted) setSemuaLaporan(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching laporan ruang publik:', err);
        if (isMounted) setSemuaLaporan([]);
      } finally {
        if (isMounted) setIsLoadingLaporan(false);
      }
    };

    muatLaporan();
    return () => {
      isMounted = false;
    };
  }, [detail?.id]);

  // Laporan setelah difilter status (klien-side) dan yang sedang terlihat (load-more).
  const laporanTerfilter = useMemo(
    () => (statusFilter === 'semua'
      ? semuaLaporan
      : semuaLaporan.filter((lap) => lap.status === statusFilter)),
    [semuaLaporan, statusFilter]
  );
  const laporanTampil = laporanTerfilter.slice(0, visibleCount);
  const adaLagi = visibleCount < laporanTerfilter.length;

  // Dropdown memakai label berhitungan; simpan peta dua arah agar nilai filter
  // tetap berupa kode status, bukan teks label.
  const opsiKondisi = useMemo(() => {
    const hitung = {
      semua: detail?.fasilitas?.length ?? 0,
      baik: detail?.stats?.baik ?? 0,
      perlu_perhatian: detail?.stats?.perluPerhatian ?? 0,
      rusak: detail?.stats?.rusak ?? 0,
    };
    const pasangan = OPSI_KONDISI_FASILITAS.map(([nilai, label]) => ({ nilai, label: `${label} (${hitung[nilai]})` }));
    return {
      labels: pasangan.map((pasanganItem) => pasanganItem.label),
      nilaiDariLabel: Object.fromEntries(pasangan.map((pasanganItem) => [pasanganItem.label, pasanganItem.nilai])),
      labelDariNilai: Object.fromEntries(pasangan.map((pasanganItem) => [pasanganItem.nilai, pasanganItem.label])),
    };
  }, [detail]);

  const opsiStatus = useMemo(() => {
    const hitung = Object.fromEntries(OPSI_STATUS_LAPORAN.map(([nilai]) => [nilai, 0]));
    hitung.semua = semuaLaporan.length;
    semuaLaporan.forEach((lap) => {
      if (hitung[lap.status] !== undefined) hitung[lap.status] += 1;
    });
    const pasangan = OPSI_STATUS_LAPORAN.map(([nilai, label]) => ({ nilai, label: `${label} (${hitung[nilai]})` }));
    return {
      labels: pasangan.map((pasanganItem) => pasanganItem.label),
      nilaiDariLabel: Object.fromEntries(pasangan.map((pasanganItem) => [pasanganItem.label, pasanganItem.nilai])),
      labelDariNilai: Object.fromEntries(pasangan.map((pasanganItem) => [pasanganItem.nilai, pasanganItem.label])),
    };
  }, [semuaLaporan]);

  // FE-44 revisi: metadata galeri dari backend (url + sumber + jumlah like).
  // Tombol hati muncul di semua foto; label "Dokumentasi Warga" hanya untuk
  // foto yang sumbernya laporan warga. Catatan: pakai objek biasa, bukan
  // `new Map()` — `Map` di file ini sudah dipakai nama ikon lucide-react.
  const metaFoto = useMemo(() => {
    const peta = {};
    (detail?.fotoMeta ?? []).forEach((item) => {
      if (item?.url) peta[item.url] = item;
    });
    return peta;
  }, [detail]);

  const galeriFoto = detail?.foto ?? [];
  const tampilkanGaleri = galeriFoto.length > 1;

  // FE-47: geser pilihan foto satu langkah dan berhenti di ujung galeri.
  const geserFoto = (arah) => {
    setFotoTerpilih((i) => Math.min(galeriFoto.length - 1, Math.max(0, i + arah)));
  };

  // FE-47: kembali ke foto pertama setiap kali pindah ruang publik.
  useEffect(() => {
    setFotoTerpilih(0);
    setLightboxTerbuka(false);
  }, [detail?.id]);

  // FE-47: panah kiri dan kanan saat lightbox terbuka. Escape tetap ditangani Modal.
  useEffect(() => {
    if (!lightboxTerbuka) return undefined;

    const onKey = (e) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setFotoTerpilih((i) => Math.max(0, i - 1));
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setFotoTerpilih((i) => Math.min(galeriFoto.length - 1, i + 1));
      }
    };

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxTerbuka, galeriFoto.length]);

  // Tandai laporan warga sebagai tidak pantas (FE-21 / BE-25).
  const handleFlag = async (laporanId) => {
    setFlagError('');
    if (!user || !token) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    try {
      const hasil = await flagReport(laporanId);
      setFlaggedIds((prev) => (prev.includes(laporanId) ? prev : [...prev, laporanId]));
      if (hasil?.flag_count != null) {
        setSemuaLaporan((prev) =>
          prev.map((l) => (l.id === laporanId ? { ...l, flagCount: hasil.flag_count } : l))
        );
      }
    } catch (err) {
      // 409 = sudah pernah ditandai; perlakukan sebagai "sudah ditandai".
      if (err.status === 409) {
        setFlaggedIds((prev) => (prev.includes(laporanId) ? prev : [...prev, laporanId]));
        return;
      }
      setFlagError(err.message || 'Gagal menandai laporan.');
    }
  };

  // FE-44 revisi: like/batal like satu foto galeri (BE-58).
  // Update optimistis (angka berubah tanpa reload), lalu disinkronkan dengan
  // jawaban server; kalau gagal, keadaan detail dikembalikan.
  const handleLike = async (url) => {
    const meta = metaFoto[url];
    if (!meta || !detail?.id) return;
    setLikeError('');
    if (!user || !token) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }

    const sudahMenyukai = Boolean(meta.likedByMe);
    const ubahSatu = (prev, nilai) => ({
      ...prev,
      fotoMeta: (prev.fotoMeta ?? []).map((item) => (item.url === url ? { ...item, ...nilai } : item)),
    });

    const sebelum = detail;
    setDetail((prev) => ubahSatu(prev, {
      likedByMe: !sudahMenyukai,
      likeCount: Math.max(0, (meta.likeCount ?? 0) + (sudahMenyukai ? -1 : 1)),
    }));

    try {
      const hasil = sudahMenyukai
        ? await unlikeFotoGaleri(detail.id, url)
        : await likeFotoGaleri(detail.id, url);
      setDetail((prev) => ubahSatu(prev, {
        likeCount: hasil.like_count ?? meta.likeCount,
        likedByMe: hasil.liked_by_me ?? !sudahMenyukai,
      }));
    } catch (err) {
      setDetail(sebelum);
      setLikeError(err.message || 'Gagal menyukai foto.');
    }
  };

  const handleToggleMap = () => {
    setShowMap((prev) => {
      const nextState = !prev;
      if (nextState) {
        setTimeout(() => {
          mapSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      }
      return nextState;
    });
  };

  const filteredFacilities = detail?.fasilitas?.filter((facility) => (
    facilityFilter === 'semua' || facility.status === facilityFilter
  )) || [];
  const fasilitasTerlihat = tampilSemuaFasilitas
    ? filteredFacilities
    : filteredFacilities.slice(0, AWAL_FASILITAS);

  const centerCoords = detail?.koordinat
    ? [detail.koordinat.lat, detail.koordinat.lng]
    : null;

  const urlPetunjukArah = centerCoords
    ? `https://www.google.com/maps/dir/?api=1&destination=${centerCoords[0]},${centerCoords[1]}`
    : null;
  const isSaved = detail ? isSpaceSaved(detail.id) : false;

  // Rute OSRM (FE-15): dihitung hanya saat peta terbuka, ada koordinat tujuan,
  // dan lokasi pengguna tersedia.
  const tujuanRute = centerCoords ? { lat: centerCoords[0], lng: centerCoords[1] } : null;
  const {
    rute,
    jarakMeter: ruteJarakMeter,
    durasiDetik: ruteDurasiDetik,
    isLoading: ruteLoading,
    galat: ruteGalat,
    tidakDitemukan: ruteTidakDitemukan,
  } = useRuteOsrm(
    showMap && adaLokasiUser ? { lat: lokasiUser.lat, lng: lokasiUser.lng } : null,
    showMap ? tujuanRute : null
  );

  // Ringkasan perjalanan untuk teks rute (FE-15). Dibulatkan supaya tidak
  // menampilkan angka desimal yang tidak berguna bagi warga.
  const ringkasanRute = (() => {
    if (ruteJarakMeter == null || ruteDurasiDetik == null) return '';
    const km = ruteJarakMeter / 1000;
    const jarak = km < 1 ? `${Math.round(ruteJarakMeter)} m` : `${km.toFixed(1)} km`;
    const menit = Math.max(1, Math.round(ruteDurasiDetik / 60));
    return `${jarak} · sekitar ${menit} menit berkendara`;
  })();

  const handleSaveSpace = () => {
    if (!user || !token) {
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    toggleSaveSpace(detail.id);
  };

  // Salin tautan halaman: umpan balik lewat label tombol, bukan alert().
  // Clipboard bisa ditolak (non-secure context / izin), jadi kegagalannya
  // ditampilkan apa adanya dan tombol kembali normal setelah 2 detik.
  const [tautanTersalin, setTautanTersalin] = useState(false);
  const [salinGagal, setSalinGagal] = useState(false);

  const handleSalinTautan = async () => {
    const url = window.location.href;
    try {
      if (!navigator.clipboard) throw new Error('Clipboard tidak tersedia');
      await navigator.clipboard.writeText(url);
      setSalinGagal(false);
      setTautanTersalin(true);
      window.setTimeout(() => setTautanTersalin(false), 2000);
    } catch {
      setTautanTersalin(false);
      setSalinGagal(true);
      window.setTimeout(() => setSalinGagal(false), 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="container" style={{ paddingTop: 'var(--space-2xl)', paddingBottom: 'var(--space-4xl)' }}>
        <Skeleton height="20px" width="320px" style={{ marginBottom: 'var(--space-md)' }} />
        <div style={{ marginBottom: 'var(--space-2xl)' }}>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
            <Skeleton height="24px" width="100px" />
            <Skeleton height="24px" width="160px" />
            <Skeleton height="24px" width="140px" />
          </div>
          <Skeleton height="40px" width="50%" style={{ marginBottom: '8px' }} />
          <Skeleton height="20px" width="70%" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 'var(--space-xl)', marginBottom: 'var(--space-3xl)' }}>
          <Card><CardBody><Skeleton height="260px" /></CardBody></Card>
          <Card><CardBody><Skeleton height="260px" /></CardBody></Card>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="container" style={{ paddingTop: 'var(--space-2xl)', paddingBottom: 'var(--space-4xl)' }}>
        <EmptyState
          title="Ruang Publik Tidak Ditemukan"
          description="Data detail ruang publik yang Anda cari tidak tersedia atau ID tidak valid."
          actionLabel="Kembali ke Direktori Ruang Publik"
          onAction={() => navigate('/ruang-publik')}
        />
      </div>
    );
  }

  return (
    <div className="container" style={{ paddingTop: 'var(--space-2xl)', paddingBottom: 'var(--space-4xl)' }}>
      {/* BREADCRUMB */}
      <nav style={{ marginBottom: 'var(--space-md)', fontSize: '14px', color: 'var(--color-text-muted)' }}>
        <Link to="/home" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Beranda</Link>
        {' > '}
        <Link to="/ruang-publik" style={{ color: 'var(--color-text-muted)', textDecoration: 'none' }}>Ruang Publik</Link>
        {' > '}
        <span>{detail.wilayah}</span>
        {' > '}
        <strong style={{ color: 'var(--color-text-main)' }}>{detail.nama}</strong>
      </nav>

      {/* PAGE HEADER */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 'var(--space-lg)', marginBottom: 'var(--space-2xl)' }}>
        <div>
          <div style={{ display: 'flex', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <Trees size={14} /> {detail.kategori}
            </span>
            <span className="badge badge-neutral" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <MapPin size={14} /> {detail.alamat}
            </span>
            <span className="badge badge-success" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
              <ShieldCheck size={14} /> {detail.verified ? 'Aset Terverifikasi Pemprov DKI' : 'Terdaftar'}
            </span>
          </div>
          <h1 className="text-display">{detail.nama}</h1>
          <p className="text-body" style={{ color: 'var(--color-text-muted)', maxWidth: '800px', marginTop: '4px' }}>
            {detail.deskripsi}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px' }}>
          <Button
            variant="outline"
            size="sm"
            onClick={handleSalinTautan}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {tautanTersalin ? <Check size={14} /> : <Share2 size={14} />}
            {tautanTersalin ? 'Tautan tersalin' : salinGagal ? 'Gagal menyalin' : 'Bagikan'}
          </Button>
          <Button variant="outline" size="sm" onClick={handleSaveSpace} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Bookmark size={14} /> {isSaved ? 'Tersimpan' : 'Simpan Ruang'}
          </Button>
        </div>
      </div>

      {/* INTERACTIVE LEAFLET MAP TOGGLE CONTAINER */}
      <div ref={mapSectionRef}>
        {showMap && (
          <div style={{ marginBottom: 'var(--space-2xl)', animation: 'fadeIn 0.3s ease-in-out' }}>
            <Card style={{ border: '2px solid var(--color-primary)' }}>
              <CardBody style={{ padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Map size={20} color="var(--color-primary)" />
                    <h3 className="h3" style={{ fontSize: '18px', margin: 0 }}>Peta Interaktif & Rute Kawasan</h3>
                  </div>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    {urlPetunjukArah && (
                      <a
                        className="btn btn-outline btn-sm"
                        href={urlPetunjukArah}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <ExternalLink size={14} /> Petunjuk Arah (Google Maps)
                      </a>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowMap(false)}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                    >
                      <X size={16} /> Tutup Peta
                    </Button>
                  </div>
                </div>
                {!centerCoords ? (
                  <div style={{ height: '160px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: 'var(--color-bg-main)', borderRadius: 'var(--radius-md)', color: 'var(--color-text-muted)' }}>
                    <MapPin size={24} />
                    <p className="text-small" style={{ margin: 0 }}>Koordinat belum tersedia untuk lokasi ini.</p>
                  </div>
                ) : (
                <>
                  {/* Baris status rute + aksi ambil lokasi (FE-15). Degradasi aman:
                      tanpa lokasi/rute, peta & tombol Google Maps tetap berfungsi. */}
                  <div role="status" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-sm)', flexWrap: 'wrap', marginBottom: 'var(--space-sm)', fontSize: '13px', color: 'var(--color-text-muted)' }}>
                    <span>
                      {ruteLoading && 'Menghitung rute dari lokasi Anda...'}
                      {!ruteLoading && rute && (ringkasanRute || 'Rute dari lokasi Anda ditampilkan pada peta.')}
                      {!ruteLoading && ruteGalat && `Rute gagal dihitung. ${ruteGalat} Gunakan tombol Petunjuk Arah (Google Maps).`}
                      {!ruteLoading && !ruteGalat && ruteTidakDitemukan && 'Rute ke lokasi ini belum ditemukan. Gunakan tombol Petunjuk Arah (Google Maps).'}
                      {!ruteLoading && lokasiError && `Lokasi Anda belum bisa dibaca. ${lokasiError}`}
                      {!ruteLoading && !adaLokasiUser && !lokasiError && !rute && 'Aktifkan lokasi Anda untuk melihat garis rute di peta.'}
                    </span>
                    {!adaLokasiUser && (
                      <Button variant="outline" size="sm" onClick={requestLocation} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <Navigation size={14} /> Gunakan Lokasi Saya untuk Rute
                      </Button>
                    )}
                  </div>
                  <div style={{ height: '400px', width: '100%', borderRadius: 'var(--radius-md)', overflow: 'hidden', zIndex: 1, position: 'relative' }}>
                    <MapContainer
                      center={centerCoords}
                      zoom={15}
                      style={{ height: '100%', width: '100%', filter: 'grayscale(20%) contrast(1.05)' }}
                      scrollWheelZoom={false}
                    >
                      <TileLayer
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                      />
                      {/* FE-45: pinch trackpad (wheel + ctrlKey) mengezoom peta, bukan halaman. */}
                      <PetaZoomPinch />
                      {rute && (
                        <Polyline positions={rute} pathOptions={{ color: '#0F766E', weight: 4, opacity: 0.85 }} />
                      )}
                      {adaLokasiUser && (
                        <Marker position={[lokasiUser.lat, lokasiUser.lng]} icon={createCustomIcon('#2563EB')}>
                          <Popup>
                            <div style={{ padding: '4px' }}>
                              <strong style={{ fontSize: '14px' }}>Lokasi Anda</strong>
                            </div>
                          </Popup>
                        </Marker>
                      )}
                      <Marker position={centerCoords} icon={createCustomIcon()}>
                        <Popup>
                          <div style={{ padding: '4px' }}>
                            <strong style={{ fontSize: '14px', display: 'block', marginBottom: '4px' }}>{detail.nama}</strong>
                            <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: 0 }}>{detail.alamat}</p>
                          </div>
                        </Popup>
                      </Marker>
                      {rute && <FitBounds positions={rute} />}
                    </MapContainer>
                  </div>
                </>
                )}
              </CardBody>
            </Card>
          </div>
        )}
      </div>

      {/* TOP ROW: PETA AKSES & JAM AKSESIBILITAS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 'var(--space-xl)', marginBottom: 'var(--space-3xl)' }}>
        {/* Peta Akses & Batas Kawasan */}
        <Card>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)', gap: '8px', flexWrap: 'wrap' }}>
              <div>
                <h3 className="h3" style={{ fontSize: '18px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Map size={18} color="var(--color-primary)" /> Peta Akses & Batas Kawasan
                </h3>
                <p className="text-caption">{detail.alamat}</p>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button
                  variant={showMap ? 'outline' : 'primary'}
                  size="sm"
                  onClick={handleToggleMap}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                >
                  <Navigation size={14} /> {showMap ? 'Sembunyikan Peta' : 'Tampilkan Peta'}
                </Button>
                {urlPetunjukArah && (
                  <a
                    className="btn btn-primary btn-sm"
                    href={urlPetunjukArah}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  >
                    <ExternalLink size={14} /> Petunjuk Arah (Google Maps)
                  </a>
                )}
              </div>
            </div>

            <div style={{ position: 'relative', aspectRatio: '1 / 1', width: '100%', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
              {(galeriFoto[fotoTerpilih] || detail.image) ? (
                <img
                  src={galeriFoto[fotoTerpilih] || detail.image}
                  alt={galeriFoto.length > 1
                    ? `Foto ${fotoTerpilih + 1} dari ${galeriFoto.length}: ${detail.nama}`
                    : `Foto ${detail.nama}`}
                  loading="eager"
                  decoding="async"
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <FotoRuangPlaceholder kategoriId={detail.kategori_id} iconSize={44} />
              )}

              {/* FE-61: pratinjau peta memakai foto galeri yang sedang dipilih, dengan
                  panah yang menggeser `fotoTerpilih` supaya sinkron dua arah. */}
              {galeriFoto.length > 1 && (
                <div
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '8px',
                    padding: '8px',
                    backgroundColor: 'rgba(15, 23, 42, 0.55)'
                  }}
                >
                  <button
                    type="button"
                    onClick={() => geserFoto(-1)}
                    disabled={fotoTerpilih <= 0}
                    aria-label="Foto sebelumnya pada pratinjau peta"
                    style={{ ...GAYA_TOMBOL_PANAH, opacity: fotoTerpilih <= 0 ? 0.45 : 1, cursor: fotoTerpilih <= 0 ? 'not-allowed' : 'pointer' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-caption" aria-live="polite" style={{ color: '#FFFFFF', minWidth: '108px', textAlign: 'center' }}>
                    Foto {fotoTerpilih + 1} dari {galeriFoto.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => geserFoto(1)}
                    disabled={fotoTerpilih >= galeriFoto.length - 1}
                    aria-label="Foto berikutnya pada pratinjau peta"
                    style={{ ...GAYA_TOMBOL_PANAH, opacity: fotoTerpilih >= galeriFoto.length - 1 ? 0.45 : 1, cursor: fotoTerpilih >= galeriFoto.length - 1 ? 'not-allowed' : 'pointer' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Jam & Aksesibilitas Warga */}
        <Card>
          <CardBody style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 className="h3" style={{ fontSize: '18px', marginBottom: 'var(--space-md)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Clock size={18} color="var(--color-primary)" /> Jam & Aksesibilitas Warga
              </h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-md)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '8px' }}>
                  <span className="text-small" style={{ color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Clock size={14} /> Jam Buka
                  </span>
                  <strong className="text-small">{detail.jamOperasional}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '8px' }}>
                  <span className="text-small" style={{ color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Ticket size={14} /> Tiket Masuk
                  </span>
                  <strong className="text-small" style={{ color: 'var(--color-success)' }}>{detail.tiketMasuk}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid var(--color-border)', paddingBottom: '8px' }}>
                  <span className="text-small" style={{ color: 'var(--color-text-muted)', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <Accessibility size={14} /> Akses Disabilitas
                  </span>
                  <strong className="text-small">{detail.aksesDisabilitas}</strong>
                </div>
              </div>
            </div>

            {detail.ramahHewan && (
              <div style={{ backgroundColor: 'var(--color-primary-light)', padding: 'var(--space-md)', borderRadius: 'var(--radius-md)', marginTop: 'var(--space-lg)' }}>
                <p className="text-caption" style={{ color: 'var(--color-primary)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <PawPrint size={14} /> {detail.ramahHewan}
                </p>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* SECOND ROW: KONDISI FASILITAS PUBLIK */}
      <section style={{ marginBottom: 'var(--space-3xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <span className="text-caption" style={{ fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-primary)' }}>
              Transparansi prasarana
            </span>
            <h2 className="h2">Kondisi Fasilitas Publik</h2>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span className="badge badge-neutral">{detail.fasilitas.length} Fasilitas Terdata</span>
            <span className="badge badge-success">{detail.stats.baik} Baik</span>
            <span className="badge badge-warning">{detail.stats.perluPerhatian} Perlu Perhatian</span>
            <span className="badge badge-danger">{detail.stats.rusak} Rusak</span>
          </div>
        </div>

        <Card className="facility-list-panel">
          <CardBody style={{ padding: 0 }}>
            <div className="facility-list-toolbar">
              <p className="text-small" style={{ color: 'var(--color-text-muted)' }}>
                Pilih fasilitas untuk melihat rincian atau mengirim laporan.
              </p>
              <SelectDropdown
                options={opsiKondisi.labels}
                value={opsiKondisi.labelDariNilai[facilityFilter]}
                onChange={(label) => {
                  setFacilityFilter(opsiKondisi.nilaiDariLabel[label] ?? 'semua');
                  setTampilSemuaFasilitas(false);
                }}
                ariaLabel="Filter kondisi fasilitas"
                className="facility-filter-select"
              />
            </div>
            {filteredFacilities.length === 0 ? (
              <div className="facility-list-empty">
                <p className="text-body">Tidak ada fasilitas dengan kondisi tersebut.</p>
                <button type="button" className="facility-reset-filter" onClick={() => setFacilityFilter('semua')}>
                  Tampilkan semua fasilitas
                </button>
              </div>
            ) : (
              <div className="facility-list" role="list">
                {fasilitasTerlihat.map((fas) => (
                  <div className="facility-list-row" key={fas.id} role="listitem">
                    <div className="facility-list-info">
                      <div className="facility-list-title-row">
                        <h4 className="h3" style={{ fontSize: '16px' }}>{fas.nama}</h4>
                        <StatusBadge status={fas.status} />
                      </div>
                      <p className="text-small facility-list-description">{fas.deskripsi}</p>
                      <span className="text-caption facility-list-location">
                        <MapPin size={12} /> {fas.lokasiSpesifik}
                      </span>
                    </div>
                    <div className="facility-list-actions">
                      <Button variant="outline" size="sm" onClick={() => navigate(`/ruang-publik/${detail.id}/fasilitas/${fas.id}`)}>
                        Rincian
                      </Button>
                      <Button
                        variant={fas.status === 'rusak' ? 'danger' : 'primary'}
                        size="sm"
                        onClick={() => navigate(`/ruang-publik/${detail.id}/lapor?fasilitas=${fas.id}`)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                      >
                        <AlertCircle size={14} /> Lapor
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {filteredFacilities.length > AWAL_FASILITAS && (
              <div style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-md) 0' }}>
                <Button variant="outline" size="sm" onClick={() => setTampilSemuaFasilitas((v) => !v)}>
                  {tampilSemuaFasilitas
                    ? 'Tampilkan Lebih Sedikit'
                    : `Tampilkan Semua (${filteredFacilities.length})`}
                </Button>
              </div>
            )}
          </CardBody>
        </Card>
      </section>

      {/* SECTION: GALERI FOTO (FE-14): foto resmi + dokumentasi warga */}
      {tampilkanGaleri && (
        <section style={{ marginBottom: 'var(--space-3xl)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
            <div>
              <span className="text-caption" style={{ fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-primary)' }}>
                DOKUMENTASI
              </span>
              <h2 className="h2">Galeri Foto</h2>
              <p className="text-small" style={{ color: 'var(--color-text-muted)' }}>
                Foto resmi pengelola dan dokumentasi warga untuk ruang publik ini.
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
              {galeriFoto.length > 1 && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => geserFoto(-1)}
                    disabled={fotoTerpilih <= 0}
                    aria-label="Tampilkan foto sebelumnya"
                    style={{ ...GAYA_TOMBOL_PANAH, opacity: fotoTerpilih <= 0 ? 0.45 : 1, cursor: fotoTerpilih <= 0 ? 'not-allowed' : 'pointer' }}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span className="text-caption" aria-live="polite" style={{ minWidth: '108px', textAlign: 'center' }}>
                    Foto {fotoTerpilih + 1} dari {galeriFoto.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => geserFoto(1)}
                    disabled={fotoTerpilih >= galeriFoto.length - 1}
                    aria-label="Tampilkan foto berikutnya"
                    style={{ ...GAYA_TOMBOL_PANAH, opacity: fotoTerpilih >= galeriFoto.length - 1 ? 0.45 : 1, cursor: fotoTerpilih >= galeriFoto.length - 1 ? 'not-allowed' : 'pointer' }}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              )}
              <span className="badge badge-neutral">{galeriFoto.length} Foto</span>
              {/* FE-44: like tidak lagi di baris kontrol galeri. Aksi like menempel
                  pada fotonya (pil di bawah thumbnail + pil di dalam lightbox),
                  supaya jelas foto mana yang disukai. */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setLightboxTerbuka(true)}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                Lihat Semua <ChevronRight size={14} aria-hidden="true" />
              </Button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 'var(--space-md)' }}>
            {galeriFoto.map((url, idx) => {
              const meta = metaFoto[url];
              const dariWarga = meta?.sumber === 'laporan';
              return (
                <div key={`${url}-${idx}`} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setFotoTerpilih(idx);
                      setLightboxTerbuka(true);
                    }}
                    aria-label={`Perbesar foto ${idx + 1} dari ${galeriFoto.length}`}
                    aria-current={idx === fotoTerpilih ? 'true' : undefined}
                    style={{ position: 'relative', padding: 0, border: 'none', background: 'none', cursor: 'zoom-in', borderRadius: 'var(--radius-md)', overflow: 'hidden', aspectRatio: '1 / 1', width: '100%', outline: idx === fotoTerpilih ? '3px solid var(--color-primary)' : 'none', outlineOffset: '2px' }}
                  >
                    <img
                      src={url}
                      alt={`Foto ${detail.nama} ke-${idx + 1}`}
                      loading="lazy"
                      decoding="async"
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </button>
                  {meta && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: dariWarga ? 'space-between' : 'flex-end', gap: '6px' }}>
                      {dariWarga && (
                        <span className="text-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: 'var(--color-text-muted)' }}>
                          <Camera size={11} /> Dokumentasi Warga
                        </span>
                      )}
                      <TombolLikeFoto
                        likeCount={meta.likeCount}
                        likedByMe={Boolean(meta.likedByMe)}
                        onClick={() => handleLike(url)}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SECTION: PEMBARUAN PARTISIPASI WARGA (laporan tayang) */}
      <section style={{ marginBottom: 'var(--space-3xl)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-lg)', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
          <div>
            <span className="text-caption" style={{ fontWeight: 700, letterSpacing: '0.05em', color: 'var(--color-primary)' }}>
              PARTISIPASI WARGA
            </span>
            <h2 className="h2">Pembaruan Partisipasi Warga</h2>
            <p className="text-small" style={{ color: 'var(--color-text-muted)' }}>
              Laporan kondisi fasilitas yang sudah tayang dan dipantau bersama.
            </p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-md)', flexWrap: 'wrap' }}>
            <span className="badge badge-neutral">{semuaLaporan.length} Laporan Tayang</span>
            {semuaLaporan.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/laporan-saya')}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
              >
                Lihat Semua <ChevronRight size={14} aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {flagError && (
          <div role="alert" style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger-text)', padding: '10px 14px', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-md)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={14} /> {flagError}
          </div>
        )}

        {!isLoadingLaporan && semuaLaporan.length > 0 && (
          <div style={{ marginBottom: 'var(--space-lg)' }}>
            <SelectDropdown
              options={opsiStatus.labels}
              value={opsiStatus.labelDariNilai[statusFilter]}
              onChange={(label) => gantiStatusFilter(opsiStatus.nilaiDariLabel[label] ?? 'semua')}
              ariaLabel="Filter status laporan"
              className="facility-filter-select"
            />
          </div>
        )}

        {isLoadingLaporan ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-lg)' }}>
            {[1, 2].map((n) => (
              <Card key={`sk-lap-${n}`}><CardBody><Skeleton height="80px" /></CardBody></Card>
            ))}
          </div>
        ) : laporanTerfilter.length === 0 ? (
          <Card>
            <CardBody>
              <p className="text-small" style={{ color: 'var(--color-text-muted)', textAlign: 'center', margin: 0 }}>
                {semuaLaporan.length === 0
                  ? 'Belum ada laporan warga yang tayang untuk ruang publik ini.'
                  : 'Belum ada laporan dengan status ini.'}
              </p>
            </CardBody>
          </Card>
        ) : (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--space-lg)' }}>
              {laporanTampil.map((lap) => {
                const sudahDitandai = flaggedIds.includes(lap.id);
                const laporanSendiri = user?.id && lap.userId && user.id === lap.userId;
                return (
                  <Card key={lap.id}>
                    <CardBody>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                        <h4 className="h3" style={{ fontSize: '16px' }}>{lap.fasilitasNama || 'Fasilitas'}</h4>
                        <StatusBadge status={lap.status} />
                      </div>
                      <div className="text-caption" style={{ color: 'var(--color-text-muted)', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <Clock3 size={12} /> {lap.tanggal || 'Baru'} · {lap.jenisMasalah}
                      </div>
                      {lap.deskripsi && (
                        <p className="text-small" style={{ color: 'var(--color-text-muted)', marginBottom: '12px' }}>
                          {lap.deskripsi}
                        </p>
                      )}
                      {!laporanSendiri && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={sudahDitandai}
                          onClick={() => handleFlag(lap.id)}
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: sudahDitandai ? 'var(--color-text-muted)' : 'var(--color-danger)' }}
                        >
                          <Flag size={14} /> {sudahDitandai ? 'Sudah Ditandai' : 'Tandai Tidak Pantas'}
                        </Button>
                      )}
                    </CardBody>
                  </Card>
                );
              })}
            </div>

            {laporanTerfilter.length > AWAL_LAPORAN && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 'var(--space-lg)' }}>
                <Button
                  variant="outline"
                  onClick={() => setVisibleCount(adaLagi ? laporanTerfilter.length : AWAL_LAPORAN)}
                >
                  {adaLagi
                    ? `Tampilkan Semua (${laporanTerfilter.length})`
                    : 'Tampilkan Lebih Sedikit'}
                </Button>
              </div>
            )}
          </>
        )}
      </section>

      {/* BANNER CTA LAPORKAN MASALAH */}
      <Card style={{ backgroundColor: 'var(--color-primary-light)', border: '1px solid var(--color-primary)' }}>
        <CardBody style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--space-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: 'var(--color-primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <AlertTriangle size={24} color="var(--color-on-primary)" />
            </div>
            <div>
              <h3 className="h3" style={{ color: 'var(--color-text-main)' }}>Ada fasilitas yang bermasalah?</h3>
              <p className="text-small" style={{ color: 'var(--color-text-muted)' }}>
                Bantu informasikan masalah fasilitas kepada pengelola kota demi kenyamanan bersama.
              </p>
            </div>
          </div>
          <Button variant="primary" size="lg" onClick={() => navigate(`/ruang-publik/${detail.id}/lapor`)} style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} /> Laporkan Masalah Fasilitas
          </Button>
        </CardBody>
      </Card>

      {/* LIGHTBOX GALERI FOTO (FE-14) */}
      <Modal
        open={lightboxTerbuka}
        onClose={() => setLightboxTerbuka(false)}
        maxWidth="760px"
        panelStyle={{ height: 'auto', maxHeight: '90vh', overflowY: 'auto' }}
        title={lightboxTerbuka ? `Foto ${fotoTerpilih + 1} dari ${galeriFoto.length} · ${detail.nama}` : ''}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={fotoTerpilih <= 0}
              onClick={() => geserFoto(-1)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              <ChevronLeft size={14} /> Sebelumnya
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={fotoTerpilih >= galeriFoto.length - 1}
              onClick={() => geserFoto(1)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}
            >
              Berikutnya <ChevronRight size={14} />
            </Button>
            <Button variant="primary" size="sm" onClick={() => setLightboxTerbuka(false)}>
              Tutup
            </Button>
          </>
        }
      >
        {lightboxTerbuka && galeriFoto[fotoTerpilih] && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-sm)' }}>
            <img
              src={galeriFoto[fotoTerpilih]}
              alt={`Foto ${detail.nama} ke-${fotoTerpilih + 1}`}
              decoding="async"
              style={{ maxWidth: '100%', maxHeight: '70vh', objectFit: 'contain', borderRadius: 'var(--radius-md)' }}
            />
            {metaFoto[galeriFoto[fotoTerpilih]] && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', gap: 'var(--space-sm)' }}>
                {metaFoto[galeriFoto[fotoTerpilih]].sumber === 'laporan' && (
                  <span className="badge badge-info" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <Camera size={12} /> Dokumentasi Warga
                  </span>
                )}
                {/* FE-44: like tepat di bawah foto yang sedang dibuka, sebaris
                    dengan badge sumbernya. Semua foto galeri bisa disukai. */}
                <TombolLikeFoto
                  likeCount={metaFoto[galeriFoto[fotoTerpilih]].likeCount}
                  likedByMe={Boolean(metaFoto[galeriFoto[fotoTerpilih]].likedByMe)}
                  onClick={() => handleLike(galeriFoto[fotoTerpilih])}
                  ukuran="besar"
                />
              </div>
            )}
            {likeError && (
              <span className="text-caption" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', color: 'var(--color-danger-text)' }}>
                <AlertTriangle size={12} /> {likeError}
              </span>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default DetailRuangPublikPage;
