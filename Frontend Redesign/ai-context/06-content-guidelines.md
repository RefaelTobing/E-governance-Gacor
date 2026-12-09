# 06 — Content Guidelines

Aturan kata: nada, leksikon, microcopy per komponen, format angka, aksesibilitas teks, dan SEO.

Yang diatur dokumen ini adalah **apa yang tertulis di layar**. Nama brand, warna, dan tipografi ada di `03`. Struktur layar ada di `05`.

---

## 1. Suara & nada

RuangTerbuka berbicara seperti petugas layanan kota yang ramah dan efisien, bukan seperti institusi yang membuat pengumuman.

| Dimensi | Posisi |
|---|---|
| Formalitas | Semi-formal. "Anda", bukan "kamu", bukan "user" |
| Panjang kalimat | Rata-rata ≤ 15 kata. Satu ide per kalimat |
| Sikap | Membantu, tidak mengarahkan berlebihan, tidak memaksa |
| Emosi | Tenang. Tidak heboh (banyak tanda seru), tidak merendahkan |
| Klaim | Hanya yang bisa dibuktikan. Tidak ada "resmi", "terbaik", "terintegrasi penuh" tanpa dasar |

Tiga aturan yang paling sering dilanggar dan harus dijaga:

1. **Tulis tindakan, bukan proses internal.** Tombol berbunyi "Kirim laporan", bukan "Submit" atau "Simpan ke database".
2. **Jangan menyalahkan pengguna.** Error: "Foto terlalu besar (maksimal 5 MB). Pilih file lain." bukan "File tidak valid!".
3. **Jangan menjanjikan yang belum ada.** Laporan belum terintegrasi dengan OPD; katakan begitu di form dan di layar hasil.

---

## 2. Leksikon baku

Satu istilah untuk satu hal, di seluruh aplikasi — warga maupun admin.

| Konsep | Istilah baku | Jangan pakai |
|---|---|---|
| Entitas utama | **Ruang publik** | lokasi, spot, tempat, objek |
| Jenis entitas | **Kategori** (RPTRA, Taman Kota, Hutan Kota) | tipe, jenis ruang |
| Fasilitas | **Fasilitas** | sarana, item, aset |
| Kondisi fasilitas | **Baik**, **Perlu perhatian**, **Rusak** | normal, warning, error |
| Laporan warga | **Laporan** | tiket, pengaduan, case, aduan |
| Status laporan | **Menunggu verifikasi**, **Diverifikasi**, **Dalam penanganan**, **Selesai**, **Ditolak** | open, closed, pending, resolved (di UI) |
| Pembuat laporan | **Pelapor** | reporter, user, pengguna terdaftar |
| Anonim | **Anonim** | tanpa nama, hidden, private |
| Petugas | **Pengelola** | admin, dispatcher, teknisi, operator |
| Rute | **Lihat rute** | direction, navigasi, petunjuk arah |
| Simpan ruang | **Simpan** / **Disimpan** | favorit, bookmark, wishlist |

Istilah teknis yang **dilarang muncul di UI** (arah produk di `docs/WORKFLOW_FRONTEND.md` §5): SLA, dispatch, tiket, antrean teknis, regu, presisi GPS, akurasi koordinat, kode aset, gamifikasi.

Istilah "antrean" boleh dipakai hanya untuk moderasi laporan ("menunggu ditinjau"), bukan untuk penugasan petugas.

---

## 3. Pola copy per komponen

### 3.1 Judul halaman (H1)

Rumus: **[Apa]** + [cakupan, bila perlu].

| Halaman | H1 |
|---|---|
| Beranda | Temukan ruang publik Jakarta |
| Daftar | Ruang publik di Jakarta |
| Detail | `<Nama ruang publik>` (nama asli, tanpa awalan) |
| Form lapor | Lapor kondisi fasilitas |
| Laporan saya | Laporan saya |
| Detail status | Laporan di `<Nama ruang publik>` |
| Login warga | Masuk ke RuangTerbuka |
| Login pengelola | Masuk sebagai pengelola |
| Dashboard | Ringkasan |
| Daftar laporan (admin) | Laporan warga |

Jangan menulis H1 yang hanya mengulang label menu ("Beranda", "Dashboard Pengelola Ruang Publik").

### 3.2 Deskripsi pendukung

Satu kalimat, ≤ 25 kata, menjelaskan **nilai**, bukan fungsi teknis.

- Baik: "Lihat kondisi fasilitas sebelum berkunjung, lalu laporkan yang rusak dari lokasi."
- Buruk: "Sistem informasi pengelolaan data fasilitas berbasis web."

### 3.3 Tombol (CTA)

Rumus: **kata kerja + objek**, 1–3 kata, kapital hanya di huruf pertama.

| Konteks | Teks |
|---|---|
| Cari | Cari ruang publik |
| Lokasi | Gunakan lokasi saya |
| Rute | Lihat rute |
| Lapor | Lapor kondisi fasilitas |
| Kirim | Kirim laporan |
| Simpan | Simpan ruang |
| Filter | Terapkan filter / Hapus filter |
| Admin verifikasi | Verifikasi laporan |
| Admin tolak | Tolak laporan |
| Destruktif | Ya, tolak laporan |

Larangan: "Submit", "OK", "Klik di sini", "Selengkapnya" tanpa konteks, "Explore".

### 3.4 Label form

- Label di atas input, kalimat biasa, tanpa titik dua.
- Wajib ditandai `Wajib` sebagai teks kecil, bukan hanya `*`.
- Teks bantu di bawah input, 14 px, menjelaskan batasan: "JPG, PNG, atau WebP. Maks 5 MB."

| Field | Label | Teks bantu |
|---|---|---|
| Kategori masalah | Kategori masalah | Pilih yang paling mendekati. |
| Deskripsi | Apa yang terjadi? | Sebutkan bagian yang rusak dan sejak kapan. |
| Foto | Foto kondisi fasilitas | Maks 5 MB per foto. Bisa langsung dari kamera. |
| Fasilitas | Fasilitas terkait | Opsional, jika laporannya menyangkut satu fasilitas. |
| Identitas | Tampilkan identitas | Lihat §3.6. |

### 3.5 Mode identitas

Dua pilihan, teks lengkap:

- **Anonim** — "Nama Anda tidak ditampilkan. Laporan tetap terbaca publik." Tanpa label "(Direkomendasikan)"; gunakan default yang sudah terpilih dan penanda "Pilihan awal" hanya bila perlu.
- **Tampilkan nama** — "Nama akun Anda terlihat oleh semua pembaca laporan."

Ringkasan sebelum kirim wajib menyebut salah satu: "Dikirim sebagai Anonim" atau "Dikirim sebagai `<Nama>`".

### 3.6 Status laporan (microcopy)

| Status | Label | Penjelasan sekali baca |
|---|---|---|
| `menunggu_verifikasi` | Menunggu verifikasi | Laporan sudah masuk dan sedang ditinjau pengelola. |
| `diverifikasi` | Diverifikasi | Laporan diterima dan akan ditindaklanjuti. |
| `dalam_penanganan` | Dalam penanganan | Perbaikan sedang berjalan. |
| `selesai` | Selesai | Kondisi fasilitas sudah ditangani. |
| `ditolak` | Ditolak | Laporan tidak ditindaklanjuti. Lihat catatan pengelola. |

Label harus sama dengan `LABEL_STATUS_LAPORAN` di `src/config/constants.js`. Jangan menulis ulang label di komponen.

### 3.7 Kondisi fasilitas

| Kondisi | Label | Kalimat ringkas |
|---|---|---|
| Baik | Baik | Berfungsi normal saat pengecekan terakhir. |
| Perlu perhatian | Perlu perhatian | Bisa dipakai, tetapi ada kerusakan ringan. |
| Tidak ada data | Belum ada data | Belum ada laporan atau pengecekan. |

### 3.8 Empty state

Rumus: **keadaan + sebab + jalan keluar**, maksimal tiga baris.

| Layar | Judul | Kalimat | Aksi |
|---|---|---|---|
| Hasil filter kosong | Tidak ada ruang publik yang cocok | Coba perluas radius atau hapus satu filter. | Hapus filter |
| Belum pernah lapor | Belum ada laporan | Laporan Anda akan muncul di sini setelah dikirim. | Lihat ruang publik |
| Data fasilitas kosong | Data fasilitas belum tersedia | Sumber data resmi belum memuat rincian fasilitas untuk ruang publik ini. | Lapor kondisi |
| Peta tidak bisa dimuat | Peta tidak dapat ditampilkan | Anda tetap bisa melihat daftar ruang publik di bawah. | Muat ulang |

### 3.9 Error

Rumus: **apa yang gagal + kenapa (jika diketahui) + apa yang bisa dilakukan**. Tanpa kode teknis, tanpa tanda seru ganda.

| Kejadian | Teks |
|---|---|
| Gagal memuat daftar | "Ruang publik gagal dimuat. Periksa koneksi lalu coba lagi." + tombol **Coba lagi** |
| Gagal kirim laporan | "Laporan belum terkirim. Coba lagi, atau simpan deskripsi Anda lalu ulangi nanti." |
| Foto terlalu besar | "Foto melebihi 5 MB. Pilih foto lain atau kecilkan ukurannya." |
| Format foto salah | "Format foto harus JPG, PNG, atau WebP." |
| Lokasi tidak tersedia | "Lokasi tidak terbaca. Aktifkan izin lokasi atau pilih ruang publik dari daftar." |
| Sesi berakhir | Pakai `PESAN_SESI_BERAKHIR` dari `constants.js`. |

### 3.10 Konfirmasi & hasil

- Konfirmasi destruktif memakai modal: judul aksi, konsekuensi satu kalimat, tombol batal di kiri, tombol destruktif di kanan.
- Hasil laporan: "Laporan terkirim. Akan tayang setelah ditinjau pengelola." + tautan ke laporan saya.
- Admin setelah aksi status: "Status diperbarui menjadi Selesai."

### 3.11 Rumus angka, tanggal, dan jarak

| Jenis | Format | Contoh |
|---|---|---|
| Jarak < 1 km | meter bulat, maks 10 | `450 m` |
| Jarak ≥ 1 km | satu desimal di bawah 10 km, bulat di atasnya | `1,4 km` · `12 km` |
| Waktu tempuh | jam & menit | `18 menit` · `1 jam 5 menit` |
| Jam operasional | 24 jam dengan titik dua | `06.00–21.00` (gaya Indonesia) |
| Tanggal | 3 huruf bulan | `9 Nov 2026` |
| Tanggal relatif | di bawah 7 hari | `2 hari lalu` |
| Jam pembaruan | sertakan zona | `14.20 WIB` |
| Angka besar | titik ribuan gaya Indonesia | `1.204` |
| Persen | tanpa desimal kecuali < 1 | `68%` |

Pemisah desimal memakai koma (gaya Indonesia) untuk semua angka yang tampil ke pengguna.

### 3.12 Tanggal data & keterbatasan

Wajib terlihat, minimal di footer dan di dashboard admin:

> "Data ruang publik diperbarui 12 Nov 2026 dari Satu Data Jakarta."

Dan satu kalimat yang tidak boleh hilang di form lapor dan halaman status:

> "Laporan tampil sebagai informasi bagi warga dan belum terintegrasi resmi dengan sistem tindak lanjut Pemprov DKI."

---

## 4. Gaya penulisan teknis di layar

- **Kapitalisasi**: judul dan tombol pakai *sentence case*. Nama kategori resmi (RPTRA, RTH) tetap kapital sesuai singkatan.
- **Tanda baca**: hindari titik dua di akhir label, hindari titik di tombol.
- **Angka di awal kalimat**: jangan ("3 ruang publik ditemukan" → "Ditemukan 3 ruang publik").
- **Singkatan**: WIB, RTH, RPTRA, DKI boleh. Lainnya ditulis penuh.
- **Slash**: hindari di label button.
- **Emoji**: tidak dipakai di UI, kecuali tidak pernah.

---

## 5. Aksesibilitas teks

| Kebutuhan | Aturan |
|---|---|
| Alt gambar ruang publik | "`<Nama ruang publik>`: `<bagian yang terlihat>`", mis. "Taman Suropati: jalur lari di sisi timur" |
| Alt foto laporan | Deskripsi yang diberikan pelapor; jika kosong, "Foto laporan kondisi fasilitas" |
| Ikon fungsional | `aria-label` teks lengkap, sama dengan aksi |
| Status | Teks selalu ada, warna hanya penunjang |
| Tautan | Harus bermakna di luar konteks: "Lihat rute ke Taman Suropati", bukan "Klik di sini" |
| Judul halaman `<title>` | "`<Halaman>` · RuangTerbuka" |
| Bahasa | `lang="id"` pada `<html>` |

---

## 6. SEO

Halaman publik wajib punya:

- `<title>` unik per halaman; untuk detail: "`<Nama>` — Ruang publik Jakarta · RuangTerbuka".
- `<meta name="description">` 140–160 karakter, menyebut kategori dan kelurahan: "Taman kota di Menteng, Jakarta Pusat. Cek fasilitas, jam operasional, dan kondisi terkini sebelum berkunjung."
- URL kanonik menunjuk path tanpa query string `selected` dan tanpa `utm_*`.
- Data terstruktur `Place` (skema schema.org) untuk detail ruang publik: nama, alamat, koordinat, jam buka — hanya bila filenya lengkap; jangan mengarang nilai kosong.
- Heading berurutan (satu H1, H2 untuk section).
- Teks alternatif untuk gambar hero.

Halaman yang **tidak** diindeks: `/login*`, `/profil/*`, `/dashboard/*` (meta `noindex`).

---

## 7. Aset konten

| Aset | Aturan |
|---|---|
| Nama ruang publik | Pakai nama resmi dari dataset. Jangan menyingkat ("Taman Suropati", bukan "Tmn Suropati"). |
| Alamat | Urutan: jalan/patokan → kelurahan → kecamatan → kota administrasi. |
| Deskripsi ruang publik | Dari dataset bila ada, ditandai sumbernya. Kalau tidak ada, tulis "Deskripsi belum tersedia dari data resmi." |
| Hero foto | Foto nyata ruang publik Jakarta, bukan stok kota generik. Menyebut lokasi di alt. |
| Ilustrasi empty state | Ikon lucide berukuran besar, bukan ilustrasi 3D. |

---

## 8. Daftar frasa terlarang

Pola ini adalah tanda tulisan AI generik atau brosur, bukan layanan kota. Hilangkan setiap kemunculannya.

- "Mari kita …" sebagai pembuka section.
- "Di era digital yang serba cepat …"
- "Solusi terpadu / one-stop solution / seamless / effortless / elevate".
- "Platform resmi" tanpa dasar hukum.
- "Kami berkomitmen untuk memberikan pengalaman terbaik".
- "Jelajahi" sebagai tombol tanpa tujuan jelas.
- "Empowering", "revolutionize", "unlock", "supercharge", dan padanannya.
- Tiga adjektiva berderet ("cepat, mudah, dan terpercaya") tanpa bukti.
- Metafora berlebihan: "napas kota", "jantung kota", "oase hijau" di label UI (boleh di satu-satunya paragraf pembuka Tentang).
- Emoji di UI.
- Pertanyaan retoris ("Siapa yang tidak ingin taman yang nyaman?").
- Tanda seru berulang.

Jika sebuah kalimat bisa dipindahkan ke situs kota mana pun tanpa perubahan, kalimat itu belum cukup spesifik untuk RuangTerbuka.

---

## 9. Checklist copy sebelum tutup pekerjaan

- [ ] Semua label/status sesuai leksikon §2.
- [ ] Tidak ada istilah terlarang (`SLA`, `tiket`, `dispatch`, `teknisi`, `Raku`, `RUKA`).
- [ ] Tombol berbentuk kata kerja + objek.
- [ ] Empty state & error punya jalan keluar, bukan hanya pesan.
- [ ] Format angka, jarak, tanggal sesuai §3.11.
- [ ] Tanggal sinkronisasi data terlihat di footer.
- [ ] Pernyataan "belum terintegrasi resmi" ada di form lapor & status.
- [ ] `title` dan `meta description` ada di halaman publik.
- [ ] Tidak ada frasa terlarang §8.
