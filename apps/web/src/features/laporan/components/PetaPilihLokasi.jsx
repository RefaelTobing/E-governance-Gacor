import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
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

const RecenterMap = ({ lat, lng }) => {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom());
  }, [lat, lng, map]);
  return null;
};

const PetaKlikHandler = ({ onPick }) => {
  useMapEvents({
    click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }),
  });
  return null;
};

/**
 * Peta titik lokasi pada form pelaporan (di-lazy-load bersama Leaflet).
 * Dalam mode `readOnly`, pin terkunci pada koordinat EXIF foto yang diunggah.
 */
const PetaPilihLokasi = ({ selectedLocation, onChangeLocation, readOnly = false }) => (
  <MapContainer
    center={[selectedLocation.lat, selectedLocation.lng]}
    zoom={17}
    style={{ height: '100%', width: '100%' }}
    scrollWheelZoom
  >
    <RecenterMap lat={selectedLocation.lat} lng={selectedLocation.lng} />
    <TileLayer
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
    />
    {!readOnly && onChangeLocation && <PetaKlikHandler onPick={onChangeLocation} />}
    <Marker
      position={[selectedLocation.lat, selectedLocation.lng]}
      icon={createPrecisionIcon()}
      draggable={!readOnly && Boolean(onChangeLocation)}
      eventHandlers={
        !readOnly && onChangeLocation
          ? {
              dragend: (event) => {
                const position = event.target.getLatLng();
                onChangeLocation({ lat: position.lat, lng: position.lng });
              },
            }
          : undefined
      }
    />
  </MapContainer>
);

export default PetaPilihLokasi;
