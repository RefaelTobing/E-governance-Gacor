import React, { lazy, useState, useEffect } from 'react';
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
  Droplets
} from 'lucide-react';
import { MOCK_DASHBOARD_STATS } from '../../../data/mockData';
import { Button, Card, CardBody, StatusBadge, SearchInput, EmptyState, Skeleton, LazyViewport } from '../../../components';
import { getAdminReports, getDashboardStats, getKategoriStats } from '../../../services/laporanService';
import { riwayatSync } from '../../../services/syncService';

const PetaDashboardAdmin = lazy(() => import('../components/PetaDashboardAdmin'));

const IKON_KATEGORI = {
  'Lampu Mati / Penerangan': Lightbulb,
  'Fasilitas Rusak / Patah': Wrench,
  'Toilet Tidak Berfungsi / Kotor': Droplets,
};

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

export const DashboardPage = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [laporanList, setLaporanList] = useState([]);
  const [stats, setStats] = useState(MOCK_DASHBOARD_STATS);
  const [kategoriStats, setKategoriStats] = useState([]);
  const [terakhirSync, setTerakhirSync] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const [reportsData, statsData, kategoriData, riwayat] = await Promise.all([
          getAdminReports(),
          getDashboardStats(),
          getKategoriStats().catch(() => []),
          riwayatSync(1).catch(() => []),
        ]);
        if (isMounted) {
          setLaporanList(reportsData);
          if (statsData) setStats(statsData);
          setKategoriStats(Array.isArray(kategoriData) ? kategoriData : []);
          setTerakhirSync(Array.isArray(riwayat) && riwayat.length > 0 ? riwayat[0] : null);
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

  const filteredLaporan = laporanList.filter((item) =>
    (item.fasilitasNama || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (item.ruangPublikNama || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Ekspor daftar laporan yang sedang tampil ke CSV (klien-side, tanpa backend).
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

        <div style={{ display: 'flex', gap: '8px' }}>
          <Button variant="outline" size="sm" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Calendar size={14} /> {isLoading ? 'Memuat pembaruan...' : labelPembaruan(terakhirSync)}
          </Button>
          <Button variant="primary" size="sm" onClick={handleUnduhCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <Download size={14} /> Unduh Laporan (CSV)
          </Button>
        </div>
      </div>

      {/* 4 SUMMARY STATISTIC CARDS */}
      {errorMsg && (
        <div role="alert" style={{ backgroundColor: 'var(--color-danger-light)', color: 'var(--color-danger-text)', padding: '12px 16px', borderRadius: 'var(--radius-md)', marginBottom: 'var(--space-lg)', fontSize: '13px' }}>
          {errorMsg}
        </div>
      )}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-lg)', marginBottom: 'var(--space-2xl)' }}>
        <Card>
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

        {/* Satu-satunya kartu berwarna: menunggu verifikasi adalah antrian yang
            menuntut tindakan, sisanya cuma angka pasif. */}
        <Card>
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

        <Card>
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

        <Card>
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

      {/* ROW 1: PETA SEBARAN & RINGKASAN KATEGORI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 'var(--space-xl)', marginBottom: 'var(--space-2xl)' }}>
        {/* Peta Sebaran Ruang Publik */}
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

        {/* Ringkasan Kategori */}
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

      {/* ROW 2: MONITORING LAPORAN TERKINI TABLE */}
      <Card>
        <CardBody>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)', flexWrap: 'wrap', gap: 'var(--space-md)' }}>
            <div>
              <h3 className="h3" style={{ fontSize: '18px' }}>
                Monitoring Laporan Terkini
              </h3>
              <p className="text-caption">Hubungan terpadu laporan warga, objek fasilitas, dan status penanganan dinas.</p>
            </div>
            <div style={{ width: '280px' }}>
              <SearchInput
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Cari fasilitas / lokasi..."
              />
            </div>
          </div>

          {/* DATA TABLE */}
          <div style={{ overflowX: 'auto' }}>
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
                  filteredLaporan.map((row) => (
                    <tr key={row.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                      <td style={{ padding: '12px', fontWeight: 600 }}>{row.fasilitasNama}</td>
                      <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <MapPin size={12} color="var(--color-text-muted)" /> {row.ruangPublikNama}
                      </td>
                      <td style={{ padding: '12px' }}>
                        <span className="text-caption">{(row.jenisMasalah || 'Umum').split('/')[0]}</span>
                      </td>
                      <td style={{ padding: '12px' }}>{row.tanggal}</td>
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
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ padding: '32px 12px', textAlign: 'center' }}>
                      <EmptyState
                        title="Tidak Ada Laporan Ditemukan"
                        description="Tidak ada laporan fasilitas yang sesuai dengan pencarian Anda."
                        actionLabel={searchTerm ? "Reset Pencarian" : undefined}
                        onAction={searchTerm ? () => setSearchTerm('') : undefined}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
};

export default DashboardPage;
