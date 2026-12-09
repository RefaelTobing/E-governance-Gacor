import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { PetaZoomPinch } from '../../../components';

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

const FitBounds = ({ positions }) => {
  const map = useMap();
  useEffect(() => {
    if (!positions || positions.length < 2) return;
    map.fitBounds(L.latLngBounds(positions), { padding: [40, 40] });
  }, [positions, map]);
  return null;
};

/**
 * Peta akses & rute pada halaman detail ruang publik (di-lazy-load bersama Leaflet).
 */
const PetaDetailRuang = ({ centerCoords, rute, adaLokasiUser, lokasiUser, nama, alamat }) => (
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
          <strong style={{ fontSize: '14px', display: 'block', marginBottom: '4px' }}>{nama}</strong>
          <p style={{ fontSize: '12px', color: 'var(--color-text-muted)', margin: 0 }}>{alamat}</p>
        </div>
      </Popup>
    </Marker>
    {rute && <FitBounds positions={rute} />}
  </MapContainer>
);

export default PetaDetailRuang;
