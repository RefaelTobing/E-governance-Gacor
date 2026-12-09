import React from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const createPrecisionIcon = () =>
  L.divIcon({
    className: '',
    html: `
      <div style="
        background-color: #0F766E;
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
  });

const PetaKlikHandler = ({ onPick }) => {
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
};

/**
 * Peta pilih titik presisi fasilitas pada form pelaporan (di-lazy-load bersama Leaflet).
 */
const PetaPilihLokasi = ({ selectedLocation, onChangeLocation }) => (
  <MapContainer
    center={[selectedLocation.lat, selectedLocation.lng]}
    zoom={17}
    style={{ height: '100%', width: '100%' }}
    scrollWheelZoom
  >
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    <PetaKlikHandler onPick={onChangeLocation} />
    <Marker
      position={[selectedLocation.lat, selectedLocation.lng]}
      icon={createPrecisionIcon()}
      draggable
      eventHandlers={{
        dragend: (event) => {
          const position = event.target.getLatLng();
          onChangeLocation({ lat: position.lat, lng: position.lng });
        },
      }}
    />
  </MapContainer>
);

export default PetaPilihLokasi;
