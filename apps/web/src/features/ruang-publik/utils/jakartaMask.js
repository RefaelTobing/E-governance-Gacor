import jakartaBoundary from '../../../data/jakartaBoundary.json';

const WORLD_RING = [
  [90, -180],
  [90, 180],
  [-90, 180],
  [-90, -180],
];

const JAKARTA_HOLE = jakartaBoundary.coordinates[0].map(([lng, lat]) => [lat, lng]);

/** Poligon terbalik (dunia minus DKI Jakarta) untuk meredupkan area di luar Jakarta. */
export const JAKARTA_MASK_POSITIONS = [WORLD_RING, JAKARTA_HOLE];

export const JAKARTA_MASK_PATH_OPTIONS = {
  color: '#0F766E',
  weight: 2,
  opacity: 0.7,
  fillColor: '#0B1120',
  fillOpacity: 0.55,
};
