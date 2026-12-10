import React, { lazy, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Download,
  ClipboardList,
  Inbox,
  Wrench,
  CheckCircle2,
  MapPin,
  Lightbulb,
  Droplets,
  Flag,
  Clock,
  RefreshCw,
  RotateCcw,
  AlertTriangle,
} from 'lucide-react';
import { MOCK_DASHBOARD_STATS, MOCK_WILAYAH } from '../../../data/mockData';
import { Button, Card, CardBody, StatusBadge, SearchInput, EmptyState, Skeleton, LazyViewport, Modal } from '../../../components';
import { getAdminReports, getDashboardStats, getFlaggedReports, getKategoriStats } from '../../../services/laporanService';
import { riwayatSync, triggerSync } from '../../../services/syncService';

const PetaDashboardAdmin = lazy(() => import('../components/PetaDashboardAdmin'));

const IKON_KATEGORI = {
  'Lampu Mati / Penerangan': Lightbulb,
  'Fasilitas Rusak / Patah': Wrench,
  'Toilet Tidak Berfungsi / Kotor': Droplets,
};

const STATUS_AKTIF = ['menunggu_verifikasi', 'diverifikasi', 'dalam_penanganan'];
const STATUS_SLA = ['menunggu_verifikasi', 'dalam_penanganan'];
const BATAS_SLA_HARI = 3;

const formatWaktu = (iso) => {
  if (!iso) return null;
  return new Date(iso).toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const labelPembaruan = (run) => {
  if (!run) return 'Belum ada sinkronisasi';
  const waktu = formatWaktu(run.selesai || run.mulai);
  if (!waktu) return 'Belum ada sinkronisasi';
  return `Pembaruan: ${waktu} WIB${run.status === 'berjalan' ? ' (berjalan)' : ''}`;
};

const hitungUsiaHari = (iso) => {
  if (!iso) return null;
  const tgl = new Date(iso);
  if (Number.isNaN(tgl.getTime())) return null;
  return Math.max(0, Math.floor((Date.now() - tgl.getTime()) / 86400000));
};

export const DashboardPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('semua');
  const [filterWilayah, setFilterWilayah] = useState('Semua Wilayah');
  const [filterPeriode, setFilterPeriode] = useState('semua');

  const [laporanList, setLaporanList] = useState([]);
  const [stats, setStats] = useState(MOCK_DASHBOARD_STATS);
  const [kategoriStats, setKategoriStats] = useState([]);
  const [flaggedCount, setFlaggedCount] = useState(0);
  const [terakhirSync, setTerakhirSync] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const [reportsData, statsData, kategoriData, riwayat, flaggedData] = await Promise.all([
          getAdminReports(),
          getDashboardStats(),
          getKategoriStats().catch(() => []),
          riwayatSync(1).catch(() => []),
          getFlaggedReports({ limit: 50 }).catch(() => []),
        ]);
        if (isMounted) {
          setLaporanList(reportsData);
          if (statsData) setStats(statsData);
          setKategoriStats(Array.isArray(kategoriData) ? kategoriData : []);
          setTerakhirSync(Array.isArray(riwayat) && riwayat.length > 0 ? riwayat[0] : null);
          setFlaggedCount(Array.isArray(flaggedData) ? flaggedData.length : 0);
        }
      } catch (err) {
        if (isMounted) {
          setErrorMsg(err.message || 'Data dashboard gagal dimuat.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDashboard();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredLaporan = useMemo(() => {
    const kata = searchTerm.trim().toLowerCase();
    const batasHari = filterPeriode === '7' ? 7 : filterPeriode === '30' ? 30 : null;

    return laporanList.filter((item) => {
      if (kata) {
        const cocokTeks =
          (item.fasilitasNama || '').toLowerCase().includes(kata) ||
          (item.ruangPublikNama || '').toLowerCase().includes(kata) ||
          (item.jenisMasalah || '').toLowerCase().includes(kata);
        if (!cocokTeks) return false;
      }
      if (filterStatus !== 'semua' && item.status !== filterStatus) {
        return false;
      }
      if (filterWilayah !== 'Semua Wilayah' && item.wilayah !== filterWilayah) {
        return false;
      }
      if (batasHari !== null) {
        const usia = hitungUsiaHari(item.createdAt);
        if (usia !== null && usia > batasHari) return false;
      }
      return true;
    });
  }, [laporanList, searchTerm, filterStatus, filterWilayah, filterPeriode]);

  const adaFilterAktif =
    Boolean(searchTerm.trim()) ||
    filterStatus !== 'semua' ||
    filterWilayah !== 'Semua Wilayah' ||
    filterPeriode !== 'semua';

  const resetFilterTabel = () => {
    setSearchTerm('');
    setFilterStatus('semua');
    setFilterWilayah('Semua Wilayah');
    setFilterPeriode('semua');
  };

  // Top 5 ruang publik dengan laporan aktif / total terbanyak
  const topLokasiBermasalah = useMemo(() => {
    const peta = new Map();
    laporanList.forEach((item) => {
      const nama = item.ruangPublikNama || 'Ruang Publik';
      const kunci = item.ruangPublikId || nama;
      const saatIni = peta.get(kunci) || {
        kunci,
        nama,
        wilayah: item.wilayah || '',
        aktif: 0,
        total: 0,
      };
      saatIni.total += 1;
      if (STATUS_AKTIF.includes(item.status)) saatIni.aktif += 1;
      peta.set(kunci, saatIni);
    });
    return Array.from(peta.values())
      .sort((a, b) => b.aktif - a.aktif || b.total - a.total)
      .slice(0, 5);
  }, [laporanList]);

  // Jumlah laporan berstatus menunggu/dalam penanganan >= BATAS_SLA_HARI
  const jumlahMengendap = useMemo(
    () =>
      laporanList.filter((item) => {
        if (!STATUS_SLA.includes(item.status)) return false;
        const usia = hitungUsiaHari(item.createdAt);
        return usia !== null && usia >= BATAS_SLA_HARI;
      }).length,
    [laporanList]
  );

  // Rekap jumlah laporan per wilayah administrasi DKI
  const rekapWilayah = useMemo(() => {
    const wilayahResmi = MOCK_WILAYAH.filter((w) => w !== 'Semua Wilayah');
    const peta = Object.fromEntries(
      wilayahResmi.map((w) => [w, { wilayah: w, aktif: 0, total: 0 }])
    );
    laporanList.forEach((item) => {
      const w = item.wilayah;
      if (!w) return;
      if (!peta[w]) peta[w] = { wilayah: w, aktif: 0, total: 0 };
      peta[w].total += 1;
      if (STATUS_AKTIF.includes(item.status)) peta[w].aktif += 1;
    });
    return Object.values(peta).sort((a, b) => b.aktif - a.aktif || b.total - a.total);
  }, [laporanList]);

  const maxTotalWilayah = useMemo(
    () => Math.max(1, ...rekapWilayah.map((r) => r.total)),
    [rekapWilayah]
  );

  // Ekspor daftar laporan yang sedang tampil (mengikuti filter aktif) ke CSV.
  const handleUnduhCsv = () => {
    const header = ['ID', 'Fasilitas', 'Ruang Publik', 'Wilayah', 'Jenis Masalah', 'Status', 'Tanggal'];
    const baris = filteredLaporan.map((item) => [
      item.id,
      item.fasilitasNama || '',
      item.ruangPublikNama || '',
      item.wilayah || '',
      item.jenisMasalah || '',
      item.statusLabel || item.status || '',
      item.tanggal || '',
    ]);
    const escape = (nilai) => `"${String(nilai ?? '').replace(/"/g, '""')}"`;
    const csv = [header, ...baris].map((row) => row.map(escape).join(',')).join('\r\n');

    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `laporan-ruangterbuka-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleJalankanSync = async () => {
    setSyncError('');
    setIsSyncing(true);
    try {
      await triggerSync();
      const riwayat = await riwayatSync(1).catch(() => []);
      if (Array.isArray(riwayat) && riwayat.length > 0) {
        setTerakhirSync(riwayat[0]);
      }
    } catch (err) {
      setSyncError(err.message || 'Gagal menjalankan sinkronisasi data.');
    } finally {
      setIsSyncing(false);
    }
  };

  const cardInteraktifProps = (tujuan, label) => ({
    role: 'button',
    tabIndex: 0,
    onClick: () => navigate(tujuan),
    onKeyDown: (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        navigate(tujuan);
      }
    },
    'aria-label': label,
    style: { cursor: 'pointer', transition: 'transform 150ms ease, box-shadow 150ms ease' },
  });

  return (
    <div>
      {/* HEADER PAGE */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-md)', marginBottom: 'var(--space-2xl)' }}>
        <div>
          <h1 className="text-display">Dashboard Pengelola Ruang Publik</h1>
          <p className="text-small" style={{ color: 'var(--color-text-muted)' }}>
            Ringkasan verifikasi dan status pemeliharaan fasilitas ruang terbuka hijau Jakarta.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSyncModalOpen(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            title="Lihat detail riwayat sinkronisasi ETL"
          >
            <Calendar size={14} /> {isLoading ? 'Memuat pembaruan...' : labelPembaruan(terakhirSync)}
          </Button>
          <Button variant="primary" size="sm" onClick={handleUnduhCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Download size={14} /> Unduh Laporan (CSV)
          </Button>
        </div>
      </div>

      {/* 4 SUMMARY STATISTIC CARDS (klik untuk lompat ke daftar moderasi terfilter) */}
      {errorMsg && (
        <div role="alert" style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger-text)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-lg)', fontSize: '13px' }}>
          {errorMsg}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-lg)', marginBottom: flaggedCount > 0 ? 'var(--space-md)' : 'var(--space-2xl)' }}>
        <Card {...cardInteraktifProps('/dashboard/moderasi', 'Lihat semua laporan di antrian moderasi')}>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span className="text-caption" style={{ fontWeight: 700 }}>TOTAL LAPORAN</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-neutral-light)', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ClipboardList size={18} />
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--color-text-main)', marginBottom: '4px' }}>
              {isLoading ? '...' : (stats?.totalLaporan ?? laporanList.length)}
            </div>
            <span className="text-caption">Laporan Terdata</span>
          </CardBody>
        </Card>

        <Card {...cardInteraktifProps('/dashboard/moderasi?status=menunggu_verifikasi', 'Lihat laporan menunggu verifikasi')}>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span className="text-caption" style={{ fontWeight: 700, color: 'var(--color-info-text)' }}>MENUNGGU VERIFIKASI</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-info-light)', color: 'var(--color-info-text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Inbox size={18} />
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--color-info-text)', marginBottom: '4px' }}>
              {isLoading ? '...' : (stats?.menungguVerifikasi ?? laporanList.filter(l => l.status === 'menunggu_verifikasi').length)}
            </div>
            <span className="text-caption">Laporan Baru</span>
          </CardBody>
        </Card>

        <Card {...cardInteraktifProps('/dashboard/moderasi?status=dalam_penanganan', 'Lihat laporan dalam penanganan')}>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span className="text-caption" style={{ fontWeight: 700 }}>DALAM PENANGANAN</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-neutral-light)', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Wrench size={18} />
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--color-text-main)', marginBottom: '4px' }}>
              {isLoading ? '...' : (stats?.dalamPenanganan ?? laporanList.filter(l => l.status === 'dalam_penanganan').length)}
            </div>
            <span className="text-caption">Fasilitas Sedang Dikerjakan</span>
          </CardBody>
        </Card>

        <Card {...cardInteraktifProps('/dashboard/moderasi?status=selesai', 'Lihat laporan selesai')}>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
              <span className="text-caption" style={{ fontWeight: 700 }}>SELESAI</span>
              <div style={{ width: '32px', height: '32px', borderRadius: '50%', backgroundColor: 'var(--color-neutral-light)', color: 'var(--color-text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle2 size={18} />
              </div>
            </div>
            <div style={{ fontSize: '32px', fontWeight: 800, color: 'var(--color-text-main)', marginBottom: '4px' }}>
              {isLoading ? '...' : (stats?.selesai ?? laporanList.filter(l => l.status === 'selesai').length)}
            </div>
            <span className="text-caption">Fasilitas Normal Kembali</span>
          </CardBody>
        </Card>
      </div>

      {/* PINTASAN LAPORAN DITANDAI WARGA */}
      {flaggedCount > 0 && (
        <div
          role="status"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            backgroundColor: 'var(--color-warning-light)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: '10px 16px',
            marginBottom: 'var(--space-2xl)',
          }}
        >
          <span className="text-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: 'var(--color-warning-text)', fontWeight: 600 }}>
            <Flag size={16} /> Ada {flaggedCount} laporan ditandai warga yang perlu ditinjau.
          </span>
          <Button variant="outline" size="sm" onClick={() => navigate('/dashboard/laporan-terflag')}>
            Tinjau Sekarang
          </Button>
        </div>
      )}

      {/* ROW 1: PETA SEBARAN & RINGKASAN KATEGORI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 'var(--space-xl)', marginBottom: 'var(--space-2xl)' }}>
        <Card>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)', gap: '8px', flexWrap: 'wrap' }}>
              <div>
                <h3 className="h3" style={{ fontSize: '18px' }}>Peta Sebaran Ruang Publik</h3>
                <p className="text-caption">Seluruh ruang terbuka terdata di Jakarta beserta lokasinya.</p>
              </div>
            </div>

            <LazyViewport height="320px">
              <PetaDashboardAdmin />
            </LazyViewport>
          </CardBody>
        </Card>

        <Card>
          <CardBody>
            <h3 className="h3" style={{ fontSize: '18px', marginBottom: '4px' }}>Ringkasan Kategori</h3>
            <p className="text-caption" style={{ marginBottom: 'var(--space-md)' }}>Distribusi masalah fasilitas terlapor.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {isLoading ? (
                [1, 2, 3].map((n) => (
                  <Skeleton key={`kategori-skeleton-${n}`} height="40px" borderRadius="var(--radius-md)" />
                ))
              ) : kategoriStats.length > 0 ? (
                kategoriStats.map((item) => {
                  const Icon = IKON_KATEGORI[item.kategori] || ClipboardList;
                  return (
                    <div
                      key={item.kategori}
                      style={{ backgroundColor: 'var(--color-bg-main)', padding: '10px 14px', borderRadius: 'var(--radius-md)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}
                    >
                      <span className="text-small" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                        <Icon size={14} color="var(--color-primary)" style={{ flexShrink: 0 }} />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.kategori}</span>
                      </span>
                      <strong style={{ color: 'var(--color-primary)', whiteSpace: 'nowrap' }}>{item.jumlah} Kasus</strong>
                    </div>
                  );
                })
              ) : (
                <p className="text-small" style={{ color: 'var(--color-text-muted)', margin: 0 }}>
                  Belum ada data kategori laporan.
                </p>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ROW 2: PRIORITAS LOKASI & REKAP WILAYAH */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 'var(--space-xl)', marginBottom: 'var(--space-2xl)' }}>
        {/* Prioritas Lokasi Bermasalah + SLA */}
        <Card>
          <CardBody>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: 'var(--space-md)', flexWrap: 'wrap' }}>
              <div>
                <h3 className="h3" style={{ fontSize: '18px', marginBottom: '4px' }}>Prioritas Lokasi & Antrian</h3>
                <p className="text-caption" style={{ margin: 0 }}>Ruang publik dengan laporan aktif terbanyak.</p>
              </div>
              {!isLoading && jumlahMengendap > 0 && (
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    backgroundColor: 'var(--color-warning-light)',
                    color: 'var(--color-warning-text)',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: 'var(--radius-pill)',
                  }}
                >
                  <Clock size={12} /> {jumlahMengendap} laporan &ge; {BATAS_SLA_HARI} hari
                </span>
              )}
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {isLoading ? (
                [1, 2, 3].map((n) => (
                  <Skeleton key={`prio-skeleton-${n}`} height="46px" borderRadius="var(--radius-md)" />
                ))
              ) : topLokasiBermasalah.length > 0 ? (
                topLokasiBermasalah.map((loc) => (
                  <button
                    key={loc.kunci}
                    type="button"
                    onClick={() => setSearchTerm(loc.nama)}
                    style={{
                      backgroundColor: 'var(--color-bg-main)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 'var(--radius-md)',
                      padding: '10px 14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                    }}
                    title="Klik untuk menyaring tabel laporan berdasarkan lokasi ini"
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-main)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {loc.nama}
                      </div>
                      {loc.wilayah && (
                        <div className="text-caption" style={{ color: 'var(--color-text-muted)' }}>{loc.wilayah}</div>
                      )}
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <strong style={{ fontSize: '13px', color: loc.aktif > 0 ? 'var(--color-warning-text)' : 'var(--color-text-main)' }}>
                        {loc.aktif} aktif
                      </strong>
                      <div className="text-caption">{loc.total} total</div>
                    </div>
                  </button>
                ))
              ) : (
                <p className="text-small" style={{ color: 'var(--color-text-muted)', margin: 0 }}>
                  Belum ada laporan lokasi yang tercatat.
                </p>
              )}
            </div>
          </CardBody>
        </Card>

        {/* Rekap Wilayah DKI */}
        <Card>
          <CardBody>
            <h3 className="h3" style={{ fontSize: '18px', marginBottom: '4px' }}>Rekap per Wilayah DKI</h3>
            <p className="text-caption" style={{ marginBottom: 'var(--space-md)' }}>Distribusi total dan laporan aktif di tiap wilayah.</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {isLoading ? (
                [1, 2, 3, 4].map((n) => (
                  <Skeleton key={`wilayah-skeleton-${n}`} height="32px" borderRadius="var(--radius-md)" />
                ))
              ) : (
                rekapWilayah.map((item) => {
                  const pct = Math.round((item.total / maxTotalWilayah) * 100);
                  return (
                    <div key={item.wilayah} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '13px' }}>
                        <span style={{ fontWeight: 600, color: 'var(--color-text-main)' }}>{item.wilayah}</span>
                        <span className="text-caption">
                          <strong style={{ color: item.aktif > 0 ? 'var(--color-warning-text)' : 'var(--color-text-main)' }}>{item.aktif} aktif</strong>
                          {' · '}
                          {item.total} total
                        </span>
                      </div>
                      <div style={{ height: '6px', backgroundColor: 'var(--color-neutral-light)', borderRadius: 'var(--radius-pill)', overflow: 'hidden' }}>
                        <div
                          style={{
                            width: `${item.total > 0 ? Math.max(pct, 6) : 0}%`,
                            height: '100%',
                            backgroundColor: item.aktif > 0 ? 'var(--color-accent)' : 'var(--color-primary)',
                            borderRadius: 'var(--radius-pill)',
                            transition: 'width 250ms ease',
                          }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* ROW 3: MONITORING LAPORAN TERKINI TABLE */}
      <Card>
        <CardBody>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 'var(--space-md)', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
            <div>
              <h3 className="h3" style={{ fontSize: '18px' }}>
                Monitoring Laporan Terkini
              </h3>
              <p className="text-caption" style={{ margin: 0 }}>
                Menampilkan {filteredLaporan.length} dari {laporanList.length} laporan (termasuk untuk ekspor CSV).
              </p>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <div style={{ width: '220px' }}>
                <SearchInput
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari fasilitas / lokasi..."
                />
              </div>
              <select
                className="form-select"
                aria-label="Filter status laporan"
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                style={{ width: '165px' }}
              >
                <option value="semua">Semua Status</option>
                <option value="menunggu_verifikasi">Menunggu Verifikasi</option>
                <option value="diverifikasi">Diverifikasi</option>
                <option value="dalam_penanganan">Dalam Penanganan</option>
                <option value="selesai">Selesai</option>
                <option value="ditolak">Ditolak</option>
              </select>
              <select
                className="form-select"
                aria-label="Filter wilayah laporan"
                value={filterWilayah}
                onChange={(e) => setFilterWilayah(e.target.value)}
                style={{ width: '165px' }}
              >
                {MOCK_WILAYAH.map((w) => (
                  <option key={w} value={w}>{w}</option>
                ))}
              </select>
              <select
                className="form-select"
                aria-label="Filter periode laporan"
                value={filterPeriode}
                onChange={(e) => setFilterPeriode(e.target.value)}
                style={{ width: '150px' }}
              >
                <option value="semua">Semua Waktu</option>
                <option value="7">7 Hari Terakhir</option>
                <option value="30">30 Hari Terakhir</option>
              </select>
              {adaFilterAktif && (
                <Button variant="ghost" size="sm" onClick={resetFilterTabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <RotateCcw size={13} /> Reset
                </Button>
              )}
            </div>
          </div>

          {/* DATA TABLE */}
          <p className="table-scroll-hint">Geser tabel ke samping untuk melihat kolom lainnya.</p>
          <div className="table-scroll" style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead>
                <tr style={{ backgroundColor: 'var(--color-bg-main)', borderBottom: '2px solid var(--color-border)', textAlign: 'left' }}>
                  <th style={{ padding: '12px' }}>LAPORAN</th>
                  <th style={{ padding: '12px' }}>LOKASI</th>
                  <th style={{ padding: '12px' }}>FASILITAS</th>
                  <th style={{ padding: '12px' }}>TANGGAL</th>
                  <th style={{ padding: '12px' }}>STATUS</th>
                  <th style={{ padding: '12px', textAlign: 'right' }}>AKSI</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  [1, 2, 3].map((n) => (
                    <tr key={`skeleton-row-${n}`} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px' }}><Skeleton height="18px" width="140px" /></td>
                      <td style={{ padding: '12px' }}><Skeleton height="18px" width="120px" /></td>
                      <td style={{ padding: '12px' }}><Skeleton height="20px" width="100px" borderRadius="var(--radius-pill)" /></td>
                      <td style={{ padding: '12px' }}><Skeleton height="18px" width="80px" /></td>
                      <td style={{ padding: '12px' }}><Skeleton height="20px" width="90px" borderRadius="var(--radius-pill)" /></td>
                      <td style={{ padding: '12px', textAlign: 'right' }}><Skeleton height="28px" width="60px" borderRadius="var(--radius-md)" /></td>
                    </tr>
                  ))
                ) : filteredLaporan.length > 0 ? (
                  filteredLaporan.map((row) => {
                    const usia = hitungUsiaHari(row.createdAt);
                    const tertahan = STATUS_SLA.includes(row.status) && usia !== null && usia >= BATAS_SLA_HARI;
                    return (
                      <tr key={row.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '12px', fontWeight: 600 }}>{row.fasilitasNama}</td>
                        <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                          <MapPin size={12} color="var(--color-text-muted)" /> {row.ruangPublikNama}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span className="text-caption">{(row.jenisMasalah || 'Umum').split('/')[0]}</span>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div>{row.tanggal}</div>
                          {tertahan && (
                            <span className="text-caption" style={{ color: 'var(--color-warning-text)', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                              <Clock size={11} /> Tertahan {usia} hari
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <StatusBadge status={row.status} />
                        </td>
                        <td style={{ padding: '12px', textAlign: 'right' }}>
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => navigate(`/dashboard/moderasi/${row.id}`)}
                          >
                            Detail
                          </Button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="6" style={{ padding: '32px 12px', textAlign: 'center' }}>
                      <EmptyState
                        title="Tidak Ada Laporan Ditemukan"
                        description="Tidak ada laporan fasilitas yang sesuai dengan filter Anda."
                        actionLabel={adaFilterAktif ? 'Reset Filter' : undefined}
                        onAction={adaFilterAktif ? resetFilterTabel : undefined}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>

      {/* MODAL DETAIL SINKRONISASI ETL */}
      <Modal
        open={syncModalOpen}
        onClose={() => !isSyncing && setSyncModalOpen(false)}
        title="Riwayat Sinkronisasi Data (ETL)"
        maxWidth="520px"
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setSyncModalOpen(false)} disabled={isSyncing}>
              Tutup
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleJalankanSync}
              disabled={isSyncing}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <RefreshCw size={14} /> {isSyncing ? 'Menjalankan...' : 'Jalankan Sinkronisasi'}
            </Button>
          </>
        }
      >
        {syncError && (
          <div role="alert" style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger-text)', padding: '10px 12px', borderRadius: 'var(--radius-md)', marginBottom: '12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={14} /> {syncError}
          </div>
        )}
        {terakhirSync ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--color-bg-main)', borderRadius: 'var(--radius-md)' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Status Terakhir</span>
              <strong style={{ textTransform: 'capitalize' }}>{terakhirSync.status || '—'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--color-bg-main)', borderRadius: 'var(--radius-md)' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Pemicu</span>
              <strong style={{ textTransform: 'capitalize' }}>{terakhirSync.pemicu || '—'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 12px', backgroundColor: 'var(--color-bg-main)', borderRadius: 'var(--radius-md)' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Waktu Selesai</span>
              <strong>{formatWaktu(terakhirSync.selesai || terakhirSync.mulai) || '—'} WIB</strong>
            </div>
            {Array.isArray(terakhirSync.tahap) && terakhirSync.tahap.length > 0 && (
              <div style={{ marginTop: '4px' }}>
                <strong style={{ display: 'block', marginBottom: '6px' }}>Rincian Tahap</strong>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {terakhirSync.tahap.map((t, idx) => (
                    <div key={`${t.nama}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-sm)' }}>
                      <span>{t.nama}</span>
                      <span className="text-caption">{t.status} · {t.detik ?? 0}s</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-small" style={{ color: 'var(--color-text-muted)', margin: 0 }}>
            Belum ada riwayat sinkronisasi data yang tercatat.
          </p>
        )}
      </Modal>
    </div>
  );
};

export default DashboardPage;
