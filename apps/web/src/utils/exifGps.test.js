import { describe, it, expect } from 'vitest';
import { extractGpsFromArrayBuffer } from './exifGps';

// Helper membangun blok TIFF minimal berisi GPS IFD untuk uji JPEG & WebP.
const buildTiffGps = ({ latDms, lonDms, includeRefs = true }) => {
  const entriesCount = includeRefs ? 4 : 2;
  const ifd0Offset = 8;
  const gpsIfdOffset = ifd0Offset + 2 + 12 + 4; // 1 entry di IFD0
  const rationalsOffset = gpsIfdOffset + 2 + entriesCount * 12 + 4;
  const totalSize = rationalsOffset + 48;

  const buf = new ArrayBuffer(totalSize);
  const view = new DataView(buf);

  // TIFF header: "II", 42, ifd0Offset
  view.setUint8(0, 0x49);
  view.setUint8(1, 0x49);
  view.setUint16(2, 0x002a, true);
  view.setUint32(4, ifd0Offset, true);

  // IFD0: 1 entry -> tag 0x8825 (GPSInfo)
  view.setUint16(ifd0Offset, 1, true);
  view.setUint16(ifd0Offset + 2, 0x8825, true);
  view.setUint16(ifd0Offset + 4, 4, true);
  view.setUint32(ifd0Offset + 6, 1, true);
  view.setUint32(ifd0Offset + 10, gpsIfdOffset, true);

  // GPS IFD
  view.setUint16(gpsIfdOffset, entriesCount, true);
  let cursor = gpsIfdOffset + 2;
  const writeEntry = (tag, type, count, valOrOffset) => {
    view.setUint16(cursor, tag, true);
    view.setUint16(cursor + 2, type, true);
    view.setUint32(cursor + 4, count, true);
    view.setUint32(cursor + 8, valOrOffset, true);
    cursor += 12;
  };

  if (includeRefs) {
    // 'S' (0x53) & 'E' (0x45)
    writeEntry(1, 2, 2, 0x53);
    writeEntry(3, 2, 2, 0x45);
  }
  writeEntry(2, 5, 3, rationalsOffset);
  writeEntry(4, 5, 3, rationalsOffset + 24);

  const writeDms = (offset, dms) => {
    dms.forEach(([num, den], idx) => {
      view.setUint32(offset + idx * 8, num, true);
      view.setUint32(offset + idx * 8 + 4, den, true);
    });
  };
  writeDms(rationalsOffset, latDms);
  writeDms(rationalsOffset + 24, lonDms);

  return new Uint8Array(buf);
};

describe('extractGpsFromArrayBuffer', () => {
  it('mengekstrak GPS dari file JPEG dengan tag Ref lengkap', () => {
    const tiff = buildTiffGps({
      latDms: [[6, 1], [13, 1], [7400, 1000]],
      lonDms: [[106, 1], [50, 1], [25600, 1000]],
      includeRefs: true,
    });

    const app1Len = 2 + 6 + tiff.length;
    const jpeg = new Uint8Array(2 + 2 + app1Len);
    jpeg[0] = 0xff;
    jpeg[1] = 0xd8;
    jpeg[2] = 0xff;
    jpeg[3] = 0xe1;
    jpeg[4] = (app1Len >> 8) & 0xff;
    jpeg[5] = app1Len & 0xff;
    jpeg.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 6); // "Exif\0\0"
    jpeg.set(tiff, 12);

    const coords = extractGpsFromArrayBuffer(jpeg.buffer);
    expect(coords).not.toBeNull();
    expect(coords.lat).toBeCloseTo(-6.218722, 5);
    expect(coords.lng).toBeCloseTo(106.840444, 5);
  });

  it('mengekstrak GPS dari file WebP meski tanpa tag GPSLatitudeRef/GPSLongitudeRef', () => {
    const tiff = buildTiffGps({
      latDms: [[6, 1], [13, 1], [7396, 1000]],
      lonDms: [[106, 1], [50, 1], [25600, 1000]],
      includeRefs: false,
    });

    const paddedLen = tiff.length + (tiff.length % 2);
    const webp = new Uint8Array(12 + 8 + paddedLen);
    const view = new DataView(webp.buffer);
    webp.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
    view.setUint32(4, 4 + 8 + paddedLen, true);
    webp.set([0x57, 0x45, 0x42, 0x50], 8); // WEBP
    webp.set([0x45, 0x58, 0x49, 0x46], 12); // EXIF
    view.setUint32(16, tiff.length, true);
    webp.set(tiff, 20);

    const coords = extractGpsFromArrayBuffer(webp.buffer);
    expect(coords).not.toBeNull();
    expect(coords.lat).toBeCloseTo(-6.218721, 5);
    expect(coords.lng).toBeCloseTo(106.840444, 5);
  });

  it('mengembalikan null untuk data tanpa EXIF', () => {
    const dummy = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(extractGpsFromArrayBuffer(dummy.buffer)).toBeNull();
  });
});
