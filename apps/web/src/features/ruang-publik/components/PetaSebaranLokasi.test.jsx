import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import PetaSebaranLokasi from './PetaSebaranLokasi';

vi.mock('leaflet', () => ({
  default: {
    Icon: {
      Default: {
        prototype: {},
        mergeOptions: vi.fn(),
      },
    },
    divIcon: vi.fn(() => ({})),
  },
}));

const mockMap = {
  getZoom: vi.fn(() => 13),
  setView: vi.fn(),
  getContainer: vi.fn(() => ({
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })),
};

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }) => <div data-testid="map-container">{children}</div>,
  TileLayer: () => <div data-testid="tile-layer" />,
  Polygon: () => <div data-testid="polygon" />,
  Marker: ({ children }) => <div data-testid="marker">{children}</div>,
  Popup: ({ children }) => <div data-testid="popup">{children}</div>,
  useMap: () => mockMap,
  useMapEvents: () => null,
}));

vi.mock('react-leaflet-cluster', () => ({
  default: ({ children }) => <div data-testid="marker-cluster">{children}</div>,
}));

describe('PetaSebaranLokasi - Load peta dulu, pinpoint menyusul', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('merender peta dasar langsung saat loading=true tanpa menunggu data titik', () => {
    render(
      <MemoryRouter>
        <PetaSebaranLokasi items={[]} loading={true} />
      </MemoryRouter>
    );

    expect(screen.getByTestId('map-container')).toBeInTheDocument();
    expect(screen.getByTestId('tile-layer')).toBeInTheDocument();
    expect(screen.getByText('Memuat titik lokasi...')).toBeInTheDocument();
    expect(screen.queryByText('Tidak ada lokasi untuk ditampilkan di peta')).not.toBeInTheDocument();
  });

  it('menampilkan pinpoint marker setelah data selesai dimuat', () => {
    const items = [
      { id: 'rp-1', nama: 'Taman Suropati', alamat: 'Menteng', latitude: '-6.1994', longitude: '106.8326', jarak_km: 1.2 },
      { id: 'rp-2', nama: 'Taman Menteng', alamat: 'Menteng', latitude: '-6.1964', longitude: '106.8295', jarak_km: 1.5 },
    ];

    render(
      <MemoryRouter>
        <PetaSebaranLokasi items={items} loading={false} />
      </MemoryRouter>
    );

    expect(screen.getByTestId('map-container')).toBeInTheDocument();
    expect(screen.queryByText('Memuat titik lokasi...')).not.toBeInTheDocument();
    expect(screen.getAllByTestId('marker')).toHaveLength(2);
    expect(screen.getByText('Taman Suropati')).toBeInTheDocument();
  });
});
