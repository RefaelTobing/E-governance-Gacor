import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import PetaDashboardAdmin from './PetaDashboardAdmin';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const MOCK_SPACES = [
  {
    id: 'rp-1',
    nama: 'Taman Suropati',
    latitude: '-6.1994',
    longitude: '106.8326',
    wilayah: 'Jakarta Pusat',
    alamat: 'Jl. Taman Suropati No. 5',
    kategori: { id: 'taman-kota', label: 'Taman Kota' },
    verified: true,
  },
  {
    id: 'rp-2',
    nama: 'RPTRA Ceria',
    latitude: '-6.2500',
    longitude: '106.8000',
    wilayah: 'Jakarta Selatan',
    alamat: 'Jl. Kebayoran Baru',
    kategori: { id: 'rptra', label: 'RPTRA' },
    verified: false,
  },
];

const MOCK_REPORTS = [
  {
    id: 'lap-1',
    status: 'menunggu_verifikasi',
    ruangPublikId: 'rp-1',
    jenisMasalah: 'Lampu Rusak',
    fasilitasNama: 'Lampu Taman',
  },
  {
    id: 'lap-2',
    status: 'dalam_penanganan',
    ruangPublikId: 'rp-1',
    jenisMasalah: 'Bangku Rusak',
    fasilitasNama: 'Bangku Taman',
  },
  {
    id: 'lap-3',
    status: 'selesai',
    ruangPublikId: 'rp-2',
    jenisMasalah: 'Sampah Menumpuk',
    fasilitasNama: 'Tempat Sampah',
  },
];

vi.mock('../../../services/ruangPublikService', () => ({
  getAllPublicSpaces: vi.fn(() => Promise.resolve(MOCK_SPACES)),
}));

vi.mock('../../../services/laporanService', () => ({
  getAdminReports: vi.fn(() => Promise.resolve(MOCK_REPORTS)),
}));

vi.mock('leaflet', () => ({
  default: {
    Icon: {
      Default: {
        prototype: {},
        mergeOptions: vi.fn(),
      },
    },
    divIcon: vi.fn(() => ({})),
    latLngBounds: vi.fn(() => ({})),
  },
}));

const mockContainer = {
  dataset: {},
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

const mockMap = {
  getZoom: vi.fn(() => 11),
  getCenter: vi.fn(() => ({ lat: -6.2, lng: 106.8, toFixed: () => '-6.20000' })),
  on: vi.fn(),
  off: vi.fn(),
  setView: vi.fn(),
  flyTo: vi.fn(),
  fitBounds: vi.fn(),
  stop: vi.fn(),
  invalidateSize: vi.fn(),
  getContainer: vi.fn(() => mockContainer),
};

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  Marker: React.forwardRef(({ children }, ref) => (
    <div data-testid="marker" ref={ref}>
      {children}
    </div>
  )),
  Popup: ({ children }) => <div data-testid="popup">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  useMap: () => mockMap,
}));

vi.mock('react-leaflet-cluster', () => ({
  default: React.forwardRef(({ children }, ref) => (
    <div data-testid="marker-cluster" ref={ref}>
      {children}
    </div>
  )),
}));

describe('PetaDashboardAdmin - Sidebar Laporan Aktif', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderComponent = () =>
    render(
      <MemoryRouter>
        <PetaDashboardAdmin />
      </MemoryRouter>
    );

  it('merender legenda status laporan aktif dan tanpa laporan aktif', async () => {
    renderComponent();

    await waitFor(() => {
      expect(screen.getByText(/Tanpa laporan aktif \(1\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Ada laporan aktif \(1\)/i)).toBeInTheDocument();
    });
  });

  it('membuka sidebar saat tombol "Ada laporan aktif" di legenda diklik', async () => {
    const user = userEvent.setup();
    renderComponent();

    const tombolLegenda = await screen.findByRole('button', { name: /Ada laporan aktif/i });
    expect(screen.queryByRole('complementary', { name: /Daftar Ruang Publik dengan Laporan Aktif/i })).not.toBeInTheDocument();

    await user.click(tombolLegenda);

    const sidebar = await screen.findByRole('complementary', { name: /Daftar Ruang Publik dengan Laporan Aktif/i });
    expect(sidebar).toBeInTheDocument();
    expect(within(sidebar).getByText('Ruang Publik Laporan Aktif')).toBeInTheDocument();
    expect(within(sidebar).getByText('Taman Suropati')).toBeInTheDocument();
    expect(within(sidebar).queryByText('2 aktif')).not.toBeInTheDocument();
    expect(within(sidebar).getByText('Lampu Rusak')).toBeInTheDocument();
    expect(within(sidebar).getByText('Bangku Rusak')).toBeInTheDocument();

    // Verifikasi kategori ditampilkan dengan label dan BUKAN [object Object]
    expect(within(sidebar).getByText(/Taman Kota • Jakarta Pusat/i)).toBeInTheDocument();
    expect(screen.queryByText(/\[object Object\]/i)).not.toBeInTheDocument();
  });

  it('mengarahkan ke verifikasi & pembaruan laporan fasilitas saat tombol Lihat Detail diklik', async () => {
    const user = userEvent.setup();
    renderComponent();

    const tombolLegenda = await screen.findByRole('button', { name: /Ada laporan aktif/i });
    await user.click(tombolLegenda);

    const tombolDetail = screen.getByRole('button', { name: /Lihat Detail/i });
    await user.click(tombolDetail);

    expect(mockNavigate).toHaveBeenCalledWith('/dashboard/moderasi/lap-1');
  });

  it('menutup sidebar saat tombol X ditekan', async () => {
    const user = userEvent.setup();
    renderComponent();

    const tombolLegenda = await screen.findByRole('button', { name: /Ada laporan aktif/i });
    await user.click(tombolLegenda);

    const tombolTutup = screen.getByRole('button', { name: /Tutup panel laporan aktif/i });
    await user.click(tombolTutup);

    expect(screen.queryByRole('complementary', { name: /Daftar Ruang Publik dengan Laporan Aktif/i })).not.toBeInTheDocument();
  });

  it('menutup sidebar saat tombol Escape ditekan', async () => {
    const user = userEvent.setup();
    renderComponent();

    const tombolLegenda = await screen.findByRole('button', { name: /Ada laporan aktif/i });
    await user.click(tombolLegenda);
    expect(screen.getByRole('complementary', { name: /Daftar Ruang Publik dengan Laporan Aktif/i })).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('complementary', { name: /Daftar Ruang Publik dengan Laporan Aktif/i })).not.toBeInTheDocument();
  });

  it('memanggil flyTo peta saat tombol "Pusatkan di Peta" diklik', async () => {
    const user = userEvent.setup();
    renderComponent();

    const tombolLegenda = await screen.findByRole('button', { name: /Ada laporan aktif/i });
    await user.click(tombolLegenda);

    const tombolPusatkan = screen.getByRole('button', { name: /Pusatkan di Peta/i });
    await user.click(tombolPusatkan);

    expect(mockMap.flyTo).toHaveBeenCalledWith([-6.1994, 106.8326], 17, { duration: 0.8 });
  });
});
