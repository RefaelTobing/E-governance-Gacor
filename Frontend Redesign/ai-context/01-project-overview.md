# 01 — Project Overview

Konteks produk yang perlu dipegang sebelum merancang layar apa pun.
Sumber angka dan fitur: `docs/PRD.md`. Dokumen ini meringkasnya dari sudut pandang desain.

---

## 1. Produk dalam satu paragraf

RuangTerbuka adalah situs web yang memetakan ruang publik di DKI Jakarta (RTH/taman kota, RPTRA, hutan kota,dan kategori sejenis) dan menempelkan riwayat laporan kondisi fasilitas pada tiap ruang publik.
Warga bisa mencari ruang publik terdekat, melihat fasilitas dan jam operasionalnya, meminta petunjuk arah, dan mengirim laporan kerusakan langsung dari halaman ruang publik tersebut — dengan identitas anonim atau nama.

Tiga hal yang membedakannya dari aplikasi kota yang sudah ada:

1. Laporan **menempel pada satu entri ruang publik**, bukan kanal pengaduan umum.
2. Riwayat laporan itu **tayang publik**, bisa dibaca siapa pun sebelum berkunjung.
3. Data ruang publik berasal dari **Satu Data Jakarta** (ETL berkala), dilengkapi data partisipatif warga.

Stack: React (frontend), FastAPI (backend), database relasional, peta Leaflet, routing OSRM.

---

## 2. Masalah yang diselesaikan

Berdasarkan pengamatan atas JAKI dan JakLapor (rujukan lengkap di `docs/PRD.md` §2):

| Masalah | Akibat bagi warga |
|---|---|
| Peta ruang publik dan kanal lapor adalah dua modul terpisah | Warga yang melihat taman tidak bisa langsung melaporkan kondisinya; laporan tidak kembali ke entri ruang publik itu |
| Foto ruang publik masih dummy/generik | Warga tidak tahu kondisi nyata sebelum datang |
| Tidak ada riwayat kondisi fasilitas per titik | Warga datang ke taman yang ayunan anaknya rusak, tanpa peringatan |

Posisi RuangTerbuka: direktori ruang publik yang tiap entrinya punya dinding laporan sendiri, terbuka dibaca, dengan pilihan privasi identitas.

---

## 3. Persona & pekerjaan yang ingin diselesaikan

### P1 — Warga umum Jakarta (utama)

- **Situasi:** akhir pekan, ingin mengajak anak main, atau mencari tempat lari pagi dekat rumah.
- **Pekerjaan:** "Temukan ruang publik terdekat yang punya fasilitas X, lalu putuskan apakah layak dikunjungi hari ini."
- **Yang dibutuhkan dari UI:** hasil cepat tanpa peta penuh, jarak yang jelas, daftar fasilitas yang terbaca, indikator kondisi terkini, rute sekali klik.
- **Titik gagal:** harus mengizinkan lokasi sebelum melihat apa pun; hasil kosong tanpa jalan keluar; fasilitas ditulis sebagai daftar panjang tanpa pengelompokan.

### P2 — Warga pelapor (sub-peran P1)

- **Situasi:** sedang berada di lokasi, menemukan fasilitas rusak.
- **Pekerjaan:** "Laporkan ini dalam waktu sesingkat mungkin, tanpa memikirkan privasi terlalu lama."
- **Yang dibutuhkan:** form yang bisa diselesaikan di ponsel sambil berdiri, kamera langsung, default anonim, lokasi terisi otomatis, konfirmasi jelas bahwa laporan masuk antrean.
- **Titik gagal:** wajib login sebelum tahu apa yang diminta; form panjang dalam satu kolom tanpa progres; tidak jelas apa yang terjadi setelah submit.

### P3 — Pengelola/petugas (admin dinas)

- **Situasi:** pagi hari, meninjau antrean laporan baru.
- **Pekerjaan:** "Saring laporan yang paling mendesak, putuskan statusnya, dan pastikan data ruang publik tetap akurat."
- **Yang dibutuhkan:** kepadatan informasi tinggi, filter yang cepat, aksi status satu-dua klik, jejak audit yang terlihat.
- **Titik gagal:** tabel yang harus dibaca baris demi baris tanpa ringkasan; aksi tersembunyi di menu; konfirmasi destruktif yang tidak jelas.

### P4 — Wisatawan domestik (sekunder)

Searah dengan P1, tetapi lebih sering masuk lewat mesin pencari ke halaman detail ruang publik, bukan lewat beranda. Konsekuensi desain: halaman detail harus bisa berdiri sendiri, tanpa bergantung pada state dari halaman daftar, dan judulnya harus deskriptif untuk SEO.

### Pengguna tidak langsung — OPD terkait

Dinas Pertamanan dan Hutan Kota, Dinas Perumahan Rakyat dan Kawasan Permukiman. Belum memakai sistem ini, tetapi datanya bisa berguna nanti. Konsekuensi desain: jangan membuat janji yang tidak bisa ditepati. UI harus menyatakan bahwa laporan **belum terintegrasi resmi** dengan sistem tindak lanjut Pemprov.

---

## 4. Prinsip produk yang mengikat keputusan desain

1. **Info dulu, lapor kedua.** Urutan pengalaman warga: temukan ruang publik → pahami kondisinya → (kalau perlu) lapor → pantau status. Tombol lapor tidak boleh menjadi elemen paling menonjol di halaman detail.
2. **Peta adalah alat bantu, bukan produk.** Peta ada untuk menemukan, bukan untuk dipandang. Di layar kecil, daftar yang memimpin dan peta yang mengikuti.
3. **Jujur soal kekurangan data.** Field yang tidak tersedia ditandai "Data belum tersedia", bukan dikosongkan atau diisi tebakan.
4. **Privasi sebagai default.** Identitas pelapor default anonim; memilih nama adalah tindakan sadar.
5. **Desain pemerintah yang tidak birokratis.** Civic, tenang, tepercaya — bukan portal dinas, bukan dashboard SaaS.
6. **Duplikasi lebih mahal daripada abstraksi.** Kalau komponen yang sama muncul di tiga tempat dengan tiga gaya berbeda, itu bug desain, bukan variasi.

---

## 5. KPI produk vs KPI redesign

| Kategori | Metrik | Target arah |
|---|---|---|
| Produk | Warga menemukan ruang publik yang relevan dalam sekali pencarian | Naik |
| Produk | Laporan yang lolos moderasi per bulan | Naik |
| Produk | Laporan yang dibaca lebih dari 1 kali (riwayat berguna) | Naik |
| Redesign | **Time to first result** — dari buka beranda sampai melihat daftar ruang publik | ≤ 10 detik, tanpa wajib izin lokasi |
| Redesign | **Langkah cari** — jumlah klik dari beranda ke detail ruang publik | ≤ 2 |
| Redesign | **Completion form lapor** — diajukan / dimulai | Naik; turunkan langkah wajib |
| Redesign | **Paham mode identitas** — jumlah kesalahan pilihan saat usability test | Turun |
| Redesign | **Konsistensi visual** — jumlah hex literal & inline style statis di JSX | Turun (baseline di `02`) |
| Redesign | **Aksesibilitas** — layar lolos checklist kontras & keyboard | 100% layar inti |

Catatan pengukuran: proyek ini akademik. KPI di atas diukur lewat usability test kecil (5–8 responden mahasiswa/warga) dan audit manual, bukan analytics produksi.

---

## 6. Benchmark & sikap terhadapnya

| Pembanding | Apa yang diambil | Apa yang dihindari |
|---|---|---|
| JAKI (peta ruang publik) | Pola radius ±10 km, kategori ruang publik, marker cluster | Modul lapor terpisah; foto dummy; UI super-app yang penuh pintu masuk lain |
| Google Maps | Kerangka familiar: kolom hasil di kiri, peta di kanan; kartu hasil ringkas | Menyalin estetika peta komersial; membuat peta jadi layar utama |
| Portal RTH Pemprov | Nomenklatur kategori resmi, rujukan instansi | Tabel panjang tanpa filter, tampilan dokumen kaku |
| Aplikasi transportasi Indonesia | Kejelasan jarak & waktu tempuh, aksi "Rute" sekali tekan | Gamifikasi, notifikasi agresif |

---

## 7. Peta 12 layar inti

Rincian route, hierarki, dan alur ada di `05-information-architecture.md`. Ini hanya daftar namanya supaya konteks terbentuk.

**Warga:** Login/Registrasi · Beranda · Daftar Ruang Publik · Detail Ruang Publik · Detail Fasilitas · Form Pelaporan · Laporan Saya · Detail Status Laporan
**Pemerintah:** Login Pemerintah · Dashboard · Daftar Laporan · Detail Laporan

Di luar 12 layar itu ada layar pendukung yang tetap harus ada: Tentang, area akun warga (profil, ruang tersimpan, edit profil, keamanan, bantuan, tema), dan area admin pendukung (kelola fasilitas, kelola petugas). Semuanya dibahas di `05`.

---

## 8. Non-goals

- Aplikasi mobile native.
- Integrasi resmi dengan CRM Jakarta / tindak lanjut OPD.
- Verifikasi lapangan otomatis.
- Sosial: komentar, follow, chat, rating, review.
- Kanal pengaduan layanan umum di luar fasilitas ruang publik.

---

## 9. Ruang lingkup geografis & data

- Wilayah: seluruh DKI Jakarta (5 kota administrasi + 1 kabupaten administrasi).
- Kategori awal: RTH/taman kota, RPTRA, hutan kota, dan yang tersedia di Satu Data Jakarta.
- Atribut tidak seragam antar dataset. Desain harus tahan terhadap field kosong, foto generik, dan koordinat kasar.
- Data diperbarui berkala (bukan real-time). Tanggal sinkronisasi terakhir wajib terlihat di UI agar warga tahu tingkat kesegaran data.
