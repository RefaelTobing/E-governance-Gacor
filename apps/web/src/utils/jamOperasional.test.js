import { describe, it, expect } from 'vitest';
import { uraiJamOperasional, ringkasJamDanHari } from './jamOperasional';

describe('uraiJamOperasional', () => {
  it('memisahkan rentang hari dan jam buka 24 jam', () => {
    expect(uraiJamOperasional('Senin-Minggu Buka 24 jam')).toEqual([
      { hari: 'Senin – Minggu', jam: 'Buka 24 jam' },
    ]);
  });

  it('memisahkan rentang hari dan jam buka reguler', () => {
    expect(uraiJamOperasional('Senin-Minggu 07.00-17.00')).toEqual([
      { hari: 'Senin – Minggu', jam: '07.00 – 17.00' },
    ]);
  });

  it('memisahkan beberapa jadwal yang dipisah titik koma', () => {
    expect(
      uraiJamOperasional('Senin-Kamis 06.00-19.00; Jumat-Sabtu 06.00-21.00; Minggu Tutup')
    ).toEqual([
      { hari: 'Senin – Kamis', jam: '06.00 – 19.00' },
      { hari: 'Jumat – Sabtu', jam: '06.00 – 21.00' },
      { hari: 'Minggu', jam: 'Tutup' },
    ]);
  });

  it('mengembalikan array kosong bila belum tersedia atau kosong', () => {
    expect(uraiJamOperasional('')).toEqual([]);
    expect(uraiJamOperasional('Belum tersedia')).toEqual([]);
    expect(uraiJamOperasional(null)).toEqual([]);
  });
});

describe('ringkasJamDanHari', () => {
  it('memisahkan jam buka dan hari menjadi dua properti', () => {
    expect(ringkasJamDanHari('Senin-Minggu Buka 24 jam')).toEqual({
      jam: 'Buka 24 jam',
      hari: 'Senin – Minggu',
    });
    expect(ringkasJamDanHari('Senin-Minggu 07.00-17.00')).toEqual({
      jam: '07.00 – 17.00',
      hari: 'Senin – Minggu',
    });
  });

  it('merangkum jadwal yang memiliki hari tutup', () => {
    expect(ringkasJamDanHari('Senin-Jumat 08.00-17.00; Sabtu-Minggu Tutup')).toEqual({
      jam: '08.00 – 17.00',
      hari: 'Senin – Jumat (Sabtu – Minggu Tutup)',
    });
  });
});
