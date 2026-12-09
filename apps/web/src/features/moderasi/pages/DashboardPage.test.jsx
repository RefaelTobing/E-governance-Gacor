import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import DashboardPage from './DashboardPage';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('../components/PetaDashboardAdmin', () => ({
  default: () => <div data-testid="peta-dashboard" />,
}));

const limaHariLalu = new Date(Date.now() - 5 * 86400000).toISOString();
const satuHariLalu = new Date(Date.now() - 1 * 86400000).toISOString();

const MOCK_REPORTS = [
  {
    id: 'lap-1',
    status: 'menunggu_verifikasi',
    statusLabel: 'Menunggu Verifikasi',
    fasilitasNama: 'Lampu Taman',
    ruangPublikId: 'rp-1',
    ruangPublikNama: 'Taman Suropati',
    wilayah: 'Jakarta Pusat',
    jenisMasalah: 'Lampu Mati',
    tanggal: '4 Des 2026',
    createdAt: limaHariLalu,
  },
  {
    id: 'lap-2',
    status: 'selesai',
    statusLabel: 'Selesai',
    fasilitasNama: 'Bangku Taman',
    ruangPublikId: 'rp-2',
    ruangPublikNama: 'Taman Ayodia',
    wilayah: 'Jakarta Selatan',
    jenisMasalah: 'Bangku Rusak',
    tanggal: '8 Des 2026',
    createdAt: satuHariLalu,
  },
];

vi.mock('../../../services/laporanService', () => ({
  getAdminReports: vi.fn(() => Promise.resolve(MOCK_REPORTS)),
  getDashboardStats: vi.fn(() =>
    Promise.resolve({
      totalLaporan: 2,
      menungguVerifikasi: 1,
      dalamPenanganan: 0,
      selesai: 1,
    })
  ),
  getKategoriStats: vi.fn(() =>
    Promise.resolve([{ kategori: 'Lampu Mati', jumlah: 1 }])
  ),
  getFlaggedReports: vi.fn(() => Promise.resolve([{ id: 'lap-1', flagCount: 2 }])),
}));

vi.mock('../../../services/syncService', () => ({
  riwayatSync: vi.fn(() =>
    Promise.resolve([
      {
        id: 'sync-1',
        status: 'sukses',
        pemicu: 'manual',
        mulai: '2026-12-09T02:00:00Z',
        selesai: '2026-12-09T02:00:12Z',
        tahap: [{ nama: 'transform', status: 'sukses', detik: 12 }],
      },
    ])
  ),
  triggerSync: vi.fn(() => Promise.resolve({ status: 'sukses' })),
}));

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderPage = () =>
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );

  it('menampilkan banner laporan ditandai, prioritas lokasi, SLA antrian, dan rekap wilayah', async () => {
    renderPage();

    await waitFor(() => {
      expect(screen.getByText(/Ada 1 laporan ditandai warga/i)).toBeInTheDocument();
    });

    expect(screen.getByText(/Prioritas Lokasi & Antrian/i)).toBeInTheDocument();
    expect(screen.getByText(/1 laporan ≥ 3 hari/i)).toBeInTheDocument();
    expect(screen.getByText(/Rekap per Wilayah DKI/i)).toBeInTheDocument();
    expect(screen.getByText(/Tertahan 5 hari/i)).toBeInTheDocument();
  });

  it('menyaring tabel monitoring berdasarkan status dan wilayah', async () => {
    const user = userEvent.setup();
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Lampu Taman')).toBeInTheDocument();
      expect(screen.getByText('Bangku Taman')).toBeInTheDocument();
    });

    await user.selectOptions(screen.getByLabelText('Filter status laporan'), 'selesai');
    expect(screen.queryByText('Lampu Taman')).not.toBeInTheDocument();
    expect(screen.getByText('Bangku Taman')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filter wilayah laporan'), 'Jakarta Pusat');
    expect(screen.getByText('Tidak Ada Laporan Ditemukan')).toBeInTheDocument();
  });

  it('mengarahkan ke antrian moderasi terfilter saat kartu status diklik', async () => {
    const user = userEvent.setup();
    renderPage();

    const kartuMenunggu = await screen.findByRole('button', { name: /Lihat laporan menunggu verifikasi/i });
    await user.click(kartuMenunggu);

    expect(mockNavigate).toHaveBeenCalledWith('/dashboard/moderasi?status=menunggu_verifikasi');
  });

  it('membuka modal riwayat sinkronisasi ETL saat tombol pembaruan diklik', async () => {
    const user = userEvent.setup();
    renderPage();

    const tombolSync = await screen.findByRole('button', { name: /Pembaruan:/i });
    await user.click(tombolSync);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Riwayat Sinkronisasi Data (ETL)')).toBeInTheDocument();
    expect(screen.getByText('transform')).toBeInTheDocument();
  });
});
