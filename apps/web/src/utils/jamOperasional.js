const POLA_HARI_JAM = /^(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu)(?:\s*-\s*(Senin|Selasa|Rabu|Kamis|Jumat|Sabtu|Minggu))?\s+(.+)$/i;

/**
 * Memisahkan string jam operasional (mis. "Senin-Minggu 07.00-17.00; Sabtu Tutup")
 * menjadi daftar pasangan `{ hari, jam }` agar mudah dibaca di UI.
 *
 * @param {string} teks
 * @returns {Array<{ hari: string | null, jam: string }>}
 */
export const uraiJamOperasional = (teks) => {
  if (!teks || typeof teks !== 'string') return [];
  const bersih = teks.trim();
  if (!bersih || bersih.toLowerCase() === 'belum tersedia') return [];

  return bersih
    .split(';')
    .map((bagian) => bagian.trim())
    .filter(Boolean)
    .map((segmen) => {
      const cocok = segmen.match(POLA_HARI_JAM);
      if (!cocok) {
        return { hari: null, jam: segmen };
      }
      const hariAwal = cocok[1];
      const hariAkhir = cocok[2];
      const hari = hariAkhir ? `${hariAwal} – ${hariAkhir}` : hariAwal;
      const jam = cocok[3].trim().replace(/(\d{2}\.\d{2})\s*-\s*(\d{2}\.\d{2})/g, '$1 – $2');
      return { hari, jam };
    });
};

/**
 * Mengelompokkan hasil `uraiJamOperasional` menjadi dua baris terpisah:
 * `{ jam, hari }` untuk ditampilkan pada kartu info warga.
 *
 * @param {string} teks
 * @returns {{ jam: string, hari: string | null }}
 */
export const ringkasJamDanHari = (teks) => {
  const jadwal = uraiJamOperasional(teks);
  if (jadwal.length === 0) {
    return { jam: teks || 'Belum tersedia', hari: null };
  }
  if (jadwal.length === 1) {
    return { jam: jadwal[0].jam, hari: jadwal[0].hari };
  }

  const buka = jadwal.filter((j) => j.jam.toLowerCase() !== 'tutup');
  const tutup = jadwal.filter((j) => j.jam.toLowerCase() === 'tutup');

  const jamUnik = [...new Set((buka.length > 0 ? buka : jadwal).map((j) => j.jam))];
  const daftarHariBuka = buka.map((j) => j.hari).filter(Boolean);
  const daftarHariTutup = tutup.map((j) => j.hari).filter(Boolean);

  let hari = daftarHariBuka.join(', ');
  if (daftarHariTutup.length > 0) {
    const ketTutup = `${daftarHariTutup.join(', ')} Tutup`;
    hari = hari ? `${hari} (${ketTutup})` : ketTutup;
  }

  return {
    jam: jamUnik.join(' / '),
    hari: hari || null,
  };
};

export default uraiJamOperasional;
