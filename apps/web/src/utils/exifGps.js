const GPS_INFO_TAG = 0x8825;

const readAscii = (view, offset, length) => {
  let out = '';
  for (let i = 0; i < length; i += 1) {
    if (offset + i >= view.byteLength) break;
    const code = view.getUint8(offset + i);
    if (code === 0) break;
    out += String.fromCharCode(code);
  }
  return out.trim();
};

const readDmsRationals = (view, offset, littleEndian) => {
  if (offset < 0 || offset + 24 > view.byteLength) return null;
  const values = [];
  for (let i = 0; i < 3; i += 1) {
    const num = view.getUint32(offset + i * 8, littleEndian);
    const den = view.getUint32(offset + i * 8 + 4, littleEndian);
    if (!den) return null;
    values.push(num / den);
  }
  return values;
};

const dmsToDecimal = (dms, ref) => {
  if (!dms || dms.length !== 3) return null;
  const decimal = Math.abs(dms[0]) + dms[1] / 60 + dms[2] / 3600;
  if (!Number.isFinite(decimal)) return null;
  const upperRef = (ref || '').toUpperCase();
  return upperRef === 'S' || upperRef === 'W' ? -decimal : decimal;
};

const parseTiffForGps = (view, tiffStart) => {
  if (tiffStart + 8 > view.byteLength) return null;
  const byteOrder = readAscii(view, tiffStart, 2);
  let littleEndian;
  if (byteOrder === 'II') littleEndian = true;
  else if (byteOrder === 'MM') littleEndian = false;
  else return null;

  if (view.getUint16(tiffStart + 2, littleEndian) !== 0x002a) return null;
  const ifd0Offset = tiffStart + view.getUint32(tiffStart + 4, littleEndian);
  if (ifd0Offset + 2 > view.byteLength) return null;

  const ifd0Count = view.getUint16(ifd0Offset, littleEndian);
  let gpsIfdRelOffset = null;
  for (let i = 0; i < ifd0Count; i += 1) {
    const entry = ifd0Offset + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    if (view.getUint16(entry, littleEndian) === GPS_INFO_TAG) {
      gpsIfdRelOffset = view.getUint32(entry + 8, littleEndian);
      break;
    }
  }
  if (gpsIfdRelOffset === null) return null;

  const gpsIfdOffset = tiffStart + gpsIfdRelOffset;
  if (gpsIfdOffset + 2 > view.byteLength) return null;

  const gpsCount = view.getUint16(gpsIfdOffset, littleEndian);
  let latRef = null;
  let lonRef = null;
  let latDms = null;
  let lonDms = null;

  for (let i = 0; i < gpsCount; i += 1) {
    const entry = gpsIfdOffset + 2 + i * 12;
    if (entry + 12 > view.byteLength) break;
    const tag = view.getUint16(entry, littleEndian);
    const count = view.getUint32(entry + 4, littleEndian);

    if (tag === 1) {
      latRef = readAscii(view, entry + 8, Math.min(count, 4));
    } else if (tag === 3) {
      lonRef = readAscii(view, entry + 8, Math.min(count, 4));
    } else if (tag === 2) {
      const valOffset = tiffStart + view.getUint32(entry + 8, littleEndian);
      latDms = readDmsRationals(view, valOffset, littleEndian);
    } else if (tag === 4) {
      const valOffset = tiffStart + view.getUint32(entry + 8, littleEndian);
      lonDms = readDmsRationals(view, valOffset, littleEndian);
    }
  }

  if (!latDms || !lonDms) return null;

  // Fallback arah untuk foto (mis. WebP hasil ekspor) yang menyimpan DMS tanpa tag Ref.
  if (!lonRef) {
    lonRef = lonDms[0] < 0 ? 'W' : 'E';
  }
  if (!latRef) {
    const latDeg = latDms[0];
    const lonDeg = Math.abs(lonDms[0]);
    if (latDeg < 0) latRef = 'S';
    else if (latDeg >= 5.0 && latDeg <= 11.0 && lonDeg >= 95.0 && lonDeg <= 141.0) latRef = 'S';
    else latRef = 'N';
  }

  const lat = dmsToDecimal(latDms, latRef);
  const lng = dmsToDecimal(lonDms, lonRef);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;

  return { lat, lng };
};

const extractFromJpeg = (view) => {
  let offset = 2;
  while (offset + 4 <= view.byteLength) {
    if (view.getUint8(offset) !== 0xff) break;
    const marker = view.getUint8(offset + 1);
    if (marker === 0xda || marker === 0xd9) break;
    const size = view.getUint16(offset + 2, false);
    if (size < 2 || offset + 2 + size > view.byteLength) break;

    if (marker === 0xe1 && readAscii(view, offset + 4, 6) === 'Exif') {
      const gps = parseTiffForGps(view, offset + 10);
      if (gps) return gps;
    }
    offset += 2 + size;
  }
  return null;
};

const extractFromWebp = (view) => {
  let offset = 12;
  while (offset + 8 <= view.byteLength) {
    const fourCC = readAscii(view, offset, 4);
    const chunkSize = view.getUint32(offset + 4, true);
    const dataStart = offset + 8;
    if (dataStart + chunkSize > view.byteLength) break;

    if (fourCC === 'EXIF') {
      const hasExifHeader = readAscii(view, dataStart, 6) === 'Exif';
      const tiffStart = hasExifHeader ? dataStart + 6 : dataStart;
      const gps = parseTiffForGps(view, tiffStart);
      if (gps) return gps;
    }

    offset = dataStart + chunkSize + (chunkSize % 2);
  }
  return null;
};

/**
 * Membaca koordinat GPS EXIF langsung dari ArrayBuffer file JPEG atau WebP.
 * Mengembalikan `{ lat, lng }` atau `null` bila foto tidak menyimpan GPS EXIF.
 */
export const extractGpsFromArrayBuffer = (buffer) => {
  if (!buffer || buffer.byteLength < 12) return null;
  const view = new DataView(buffer);

  // JPEG: SOI 0xFFD8
  if (view.getUint16(0, false) === 0xffd8) {
    return extractFromJpeg(view);
  }

  // WebP: RIFF....WEBP
  if (readAscii(view, 0, 4) === 'RIFF' && readAscii(view, 8, 4) === 'WEBP') {
    return extractFromWebp(view);
  }

  return null;
};

/**
 * Membaca koordinat GPS EXIF dari File/Blob yang diunggah pengguna.
 */
export const extractGpsFromFile = async (file) => {
  if (!file || typeof file.arrayBuffer !== 'function') return null;
  try {
    const buffer = await file.arrayBuffer();
    return extractGpsFromArrayBuffer(buffer);
  } catch {
    return null;
  }
};
