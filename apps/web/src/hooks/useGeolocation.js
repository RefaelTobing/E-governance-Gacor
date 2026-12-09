import { useState, useCallback, useEffect, useRef } from 'react';

// Nilai kode baku GeolocationPositionError (spec W3C), dipakai langsung supaya
// pemetaan pesan tidak bergantung pada error yang dilempar browser.
const DITOLAK = 1;
const TIDAK_TERSEDIA = 2;
const HABIS_WAKTU = 3;

const OPSI_AKURASI_TINGGI = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };
const OPSI_AKURASI_JARINGAN = { enableHighAccuracy: false, timeout: 15000, maximumAge: 0 };
const OPSI_HEMAT = { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 };

const KUNCI_LOKASI = 'ruangterbuka.lokasi';

const PESAN_IZIN_BLOKIR =
  'Akses lokasi ditolak browser atau sistem perangkat. Pastikan izin Lokasi di pengaturan situs browser sudah "Izinkan" dan layanan Lokasi di Windows (Settings > Privacy & security > Location) dalam keadaan aktif.';

const pesanDariKode = (code) => {
  switch (code) {
    case DITOLAK:
      return PESAN_IZIN_BLOKIR;
    case TIDAK_TERSEDIA:
      return 'Lokasi tidak bisa ditentukan perangkat ini. Coba lagi beberapa saat.';
    case HABIS_WAKTU:
      return 'Pembacaan lokasi memakan waktu terlalu lama. Coba lagi.';
    default:
      return 'Lokasi gagal diambil. Coba lagi, atau atur ulang izin lokasi halaman ini lewat ikon gembok di bilah alamat.';
  }
};

const hapusLokasiTersimpan = () => {
  try {
    sessionStorage.removeItem(KUNCI_LOKASI);
  } catch {
    // Penyimpanan diblokir: state in-memory tetap direset oleh pemanggil.
  }
};

export const useGeolocation = () => {
  const [location, setLocation] = useState({ lat: null, lng: null });
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Setiap kali lokasi dibaca, nomor urut ini bertambah. Hasil dari permintaan
  // lama yang sampai belakangan dibuang supaya tidak menimpa hasil yang lebih baru.
  const nomorPermintaan = useRef(0);

  const baca = useCallback((opsi, senyap, sudahCobaUlang) => {
    const permintaan = ++nomorPermintaan.current;
    const masihBerlaku = () => nomorPermintaan.current === permintaan;

    const selesai = (lat, lng) => {
      if (!masihBerlaku()) return;
      setLocation({ lat, lng });
      if (!senyap) {
        setError(null);
        setIsLoading(false);
      }
    };

    const gagal = (err) => {
      console.warn('[useGeolocation] kode:', err.code, 'pesan:', err.message);
      if (!masihBerlaku()) return;

      if (!sudahCobaUlang && (err.code === TIDAK_TERSEDIA || err.code === HABIS_WAKTU)) {
        baca(OPSI_AKURASI_JARINGAN, senyap, true);
        return;
      }

      setLocation({ lat: null, lng: null });
      if (senyap) return;
      setIsLoading(false);
      setError(pesanDariKode(err.code));
    };

    navigator.geolocation.getCurrentPosition(
      (position) => selesai(position.coords.latitude, position.coords.longitude),
      gagal,
      opsi
    );
  }, []);

  // Saat halaman dibuka ulang, bersihkan cache lama dan baca lokasi terkini
  // secara langsung bila izin sudah "granted" (tanpa prompt otomatis).
  useEffect(() => {
    hapusLokasiTersimpan();
    if (!navigator.geolocation || !window.isSecureContext || !navigator.permissions?.query) return;

    navigator.permissions.query({ name: 'geolocation' })
      .then((status) => {
        if (status.state === 'granted') baca(OPSI_HEMAT, true, false);
      })
      .catch(() => {});
  }, [baca]);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Browser ini tidak mendukung pembacaan lokasi.');
      return;
    }

    if (!window.isSecureContext) {
      setError('Lokasi hanya bisa dibaca lewat localhost atau HTTPS.');
      return;
    }

    setIsLoading(true);
    setError(null);
    baca(OPSI_AKURASI_TINGGI, false, false);
  }, [baca]);

  return { location, error, isLoading, requestLocation };
};

export default useGeolocation;
