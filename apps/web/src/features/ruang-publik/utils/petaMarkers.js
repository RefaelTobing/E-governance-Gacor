import L from 'leaflet';

/** Buat ikon pin lokasi berbentuk teardrop agar seragam di seluruh peta. */
export const createCustomIcon = (color = '#0F766E', selected = false) => {
  const size = selected ? 38 : 32;
  const anchor = size / 2;
  return L.divIcon({
    className: '',
    html: `
      <div style="
        background-color: ${color};
        width: ${size}px;
        height: ${size}px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        border: 3px solid white;
        box-shadow: ${selected ? '0 4px 14px rgba(15,23,42,0.45)' : '0 2px 8px rgba(0,0,0,0.3)'};
      "></div>
    `,
    iconSize: [size, size],
    iconAnchor: [anchor, size],
    popupAnchor: [0, -(size + 4)],
  });
};

/** Custom styling untuk bubble cluster marker agar konsisten dengan warna brand. */
export const createClusterCustomIcon = (cluster) => {
  const count = cluster.getChildCount();
  let size = 36;
  if (count >= 100) size = 48;
  else if (count >= 10) size = 42;

  return L.divIcon({
    html: `
      <div style="
        width: ${size}px;
        height: ${size}px;
        background: #0F766E;
        color: white;
        font-weight: 700;
        font-size: ${size >= 48 ? '14px' : '12px'};
        border: 3px solid white;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(15, 118, 110, 0.4);
      ">
        ${count}
      </div>
    `,
    className: 'custom-marker-cluster',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
};
