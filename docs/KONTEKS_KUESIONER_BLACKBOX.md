# Konteks Formulir Kuesioner Black-Box Testing Raku Jakarta

Dokumen ini adalah bahan mentah untuk membangun formulir kuesioner black-box testing
(Google Form atau Microsoft Form). Isinya bukan formulir jadi, melainkan konteks lengkap:
produk yang diuji, profil responden, daftar skenario, butir penilaian, aturan skor, dan
pemetaan jenis pertanyaan.

Pakai dokumen ini dengan cara menyalin setiap bagian ke form builder sesuai urutan.
Bagian 9 memetakan tiap blok ke jenis field yang tersedia di Google Forms.

---

## 1. Ringkasan Produk yang Diuji

| Hal | Keterangan |
|---|---|
| Nama produk | Raku Jakarta (Ruang Terbuka Jakarta) |
| Jenis | Aplikasi web direktori ruang publik dan pelaporan kondisi fasilitas di DKI Jakarta |
| Frontend | ReactJS + Vite, peta Leaflet dengan marker clustering |
| Backend | Python FastAPI, REST API di `/api/v1` |
| Basis data | MySQL/Supabase melalui migrasi Alembic |
| Peran pengguna | `warga` (publik) dan `admin`/`dinas` (pengelola) |
| Lingkup uji | Antarmuka web, alur pengguna, dan respons API yang terlihat dari UI |

Fitur yang masuk lingkup pengujian:

1. Pencarian ruang publik lewat peta dan daftar, dengan radius, kata kunci, filter kategori, wilayah, dan fasilitas.
2. Halaman detail ruang publik: fasilitas, jam operasional, peta, rute, galeri foto, dan riwayat laporan warga.
3. Pendaftaran dan login warga, termasuk mode identitas anonim saat melapor.
4. Formulir lapor fasilitas dengan foto bukti wajib dan titik lokasi.
5. Riwayat laporan milik sendiri beserta status dan timeline.
6. Panel admin: dashboard statistik, antrian moderasi, verifikasi laporan, laporan ter-flag, kelola data fasilitas, sinkronisasi data, dan kelola akun admin.
7. Pengaturan akun warga: profil, ruang tersimpan, tema terang/gelap, keamanan sandi, dan bantuan.

Catatan penting: pengujian black-box otomatis untuk API sudah pernah dijalankan dan
tercatat 258 pemeriksaan lulus di `docs/TEST_RESULTS.md`. Formulir ini menguji ulang
lewat antarmuka dan menambah penilaian persepsi penguji, jadi bukan pengganti uji otomatis.

---

## 2. Profil Responden dan Kebutuhan Sampel

Kriteria responden:

- Mahasiswa atau praktisi yang pernah memakai aplikasi web, minimal satu kali.
- Dibagi dua kelompok: penguji peran warga dan penguji peran admin/dinas.
- Setiap responden menguji satu build yang sama. Tuliskan URL dan versi commit di bagian identitas.

Jumlah responden dan jadwal tidak ditentukan di dokumen ini. Isi sendiri saat menyebar form:

- Target jumlah responden warga: `[ISI]`
- Target jumlah responden admin: `[ISI]`
- Periode pengujian: `[ISI]`
- URL build yang diuji: `[ISI]`
- Commit atau versi build: `[ISI]`

Aturan data:

- Jangan memakai data pribadi asli saat mengisi laporan. Sediakan akun uji khusus.
- Kredensial akun uji dibagikan terpisah, tidak ditulis di formulir.
- Satu responden mengisi satu formulir, kecuali ia menguji dua peran sekaligus.

---

## 3. Struktur Formulir

Formulir terdiri dari 4 bagian dan 1 penutup.

| Bagian | Isi | Perkiraan jumlah pertanyaan |
|---|---|---|
| A | Identitas responden dan lingkungan uji | 7 |
| B | Checklist skenario per modul (Berhasil/Gagal/Tidak dijalankan) | 9 kisi, 76 baris skenario |
| C | Penilaian persepsi skala 1 sampai 5 | 4 kisi, 16 pernyataan |
| D | Temuan dan saran terbuka | 4 |
| Penutup | Ucapan terima kasih dan kontak | 0 |

Urutan bagian tidak boleh dibalik. Responden harus menyelesaikan skenario sebelum menilai
persepsi, supaya penilaian didasarkan pada pengalaman yang baru dijalankan.

---

## 4. Bagian A: Identitas Responden

Semua pertanyaan wajib kecuali ditandai opsional.

| Kode | Pertanyaan | Jenis | Pilihan atau batasan |
|---|---|---|---|
| A1 | Nama atau kode responden | Isian singkat | Bebas, boleh inisial |
| A2 | Peran yang diuji | Pilihan ganda | Warga; Admin/Dinas; Keduanya |
| A3 | Perangkat yang dipakai | Pilihan ganda | Laptop/PC; Ponsel Android; Ponsel iPhone; Tablet |
| A4 | Browser dan versi | Isian singkat | Contoh: Chrome 141, Edge 142, Firefox 145 |
| A5 | Ukuran layar saat menguji | Pilihan ganda | Di bawah 375 px; 375 sampai 767 px; 768 sampai 1023 px; 1024 px ke atas |
| A6 | Tanggal dan jam pengujian | Isian singkat | Format `YYYY-MM-DD HH:MM` |
| A7 | URL dan versi build | Isian singkat | Salin dari penguji sebelumnya, opsional bila sudah disepakati |

Pertanyaan A2 mengatur cabang formulir. Jika jawabannya `Warga`, bagian admin dilewati.
Jika `Admin/Dinas` atau `Keduanya`, bagian admin wajib diisi.

---

## 5. Bagian B: Checklist Skenario Uji

Bagian ini memakai kisi pilihan ganda (multiple choice grid) per modul. Kolom jawaban
selalu sama: **Berhasil**, **Gagal**, **Tidak dijalankan**. Satu baris berisi satu skenario.

Aturan pengisian yang ditulis di deskripsi bagian:

> Jalankan setiap langkah pada build yang diuji. Pilih `Berhasil` bila hasil sesuai
> harapan, `Gagal` bila ada yang menyimpang, dan `Tidak dijalankan` bila skenario tidak
> bisa diakses. Jangan menilai dari membaca kode.

Prioritas: **W** wajib dijalankan, **O** opsional bila waktu memungkinkan.

### 5.1 Modul Umum dan Navigasi

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B01 | W | Buka alamat root aplikasi | Halaman diarahkan ke `/home` dan beranda tampil tanpa error |
| B02 | W | Klik setiap menu utama di navbar | Setiap menu membuka halaman yang benar, tidak ada tautan mati |
| B03 | W | Buka URL yang tidak terdaftar, misalnya `/halaman-acak` | Muncul halaman 404 dengan tombol kembali yang berfungsi |
| B04 | O | Buka `/tentang` lalu baca seluruh bagian | Isi halaman tampil lengkap, tidak ada teks terpotong |
| B05 | O | Buka `/pengaturan-tema` tanpa login | Halaman tampil, tema bisa diganti tanpa diminta masuk |

### 5.2 Modul Direktori Ruang Publik

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B06 | W | Buka `/ruang-publik` | Peta dan daftar ruang publik tampil, jumlah hasil terlihat |
| B07 | W | Geser slider radius dari 10 km ke 5 km lalu 50 km | Jumlah hasil dan peta berubah mengikuti radius, label nilai ikut berubah |
| B08 | W | Ketik kata kunci yang tidak ada, misalnya `zzz` | Muncul keadaan kosong dengan tombol reset pencarian |
| B09 | W | Pilih satu kategori pada filter kategori | Hanya ruang publik kategori itu yang tampil |
| B10 | W | Pilih satu wilayah pada filter wilayah | Hanya ruang publik wilayah itu yang tampil |
| B11 | W | Pilih dua fasilitas pada filter fasilitas | Hasil hanya memuat ruang publik yang punya kedua fasilitas tersebut |
| B12 | W | Ubah pilihan urutan | Urutan daftar berubah dan tetap konsisten setelah halaman dimuat ulang |
| B13 | W | Klik tombol Reset Filter | Semua filter kembali ke nilai awal dan hasil penuh muncul lagi |
| B14 | O | Pindah ke halaman 2 lalu kembali ke halaman 1 | Daftar berganti tanpa kehilangan filter aktif |
| B15 | O | Salin URL hasil filter ke tab baru | Filter yang sama terbaca dari query string dan hasilnya identik |
| B16 | O | Arahkan kursor ke penanda pada peta lalu klik | Muncul informasi ruang publik dan tautan menuju detail |

### 5.3 Modul Detail Ruang Publik

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B17 | W | Buka detail satu ruang publik | Nama, kategori, alamat, jam operasional, dan daftar fasilitas tampil |
| B18 | W | Cari field yang datanya kosong pada sumber resmi | Field bertanda "data tidak tersedia", bukan kosong tanpa keterangan |
| B19 | W | Klik tombol arah atau rute | Rute tergambar dan ringkasan jarak serta durasi muncul |
| B20 | W | Saring daftar fasilitas berdasarkan kondisi | Hanya fasilitas dengan kondisi terpilih yang tampil |
| B21 | W | Buka galeri foto, klik foto, lalu tutup pratinjau | Foto tampil besar, tombol berikut/sebelumnya dan tutup berfungsi |
| B22 | O | Sukai foto lalu batalkan suka | Status suka berubah dan jumlah suka menyesuaikan |
| B23 | O | Saring riwayat laporan warga berdasarkan status | Hanya laporan dengan status terpilih yang tampil |
| B24 | W | Klik tombol menuju formulir lapor dari halaman detail | Formulir terbuka dengan ruang publik dan fasilitas yang sudah terpilih |

### 5.4 Modul Autentikasi Warga

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B25 | W | Daftar akun dengan data lengkap dan sandi 8 karakter | Pendaftaran berhasil dan diarahkan kembali ke mode masuk |
| B26 | W | Daftar dengan sandi 7 karakter | Muncul pesan "Kata sandi minimal 8 karakter" dan data tidak terkirim |
| B27 | W | Daftar dengan konfirmasi sandi berbeda | Muncul pesan "Konfirmasi kata sandi tidak cocok" |
| B28 | W | Daftar tanpa mencentang persetujuan syarat | Muncul pesan kewajiban menyetujui syarat dan pendaftaran ditolak |
| B29 | W | Masuk dengan email dan sandi yang benar | Masuk berhasil dan diarahkan ke beranda atau halaman tujuan |
| B30 | W | Masuk dengan sandi salah | Muncul pesan kredensial salah, sesi tidak dibuat |
| B31 | W | Masuk memakai akun admin di halaman login warga | Ditolak dengan pesan kredensial salah, tidak ada kebocoran peran |
| B32 | O | Biarkan sesi berakhir lalu buka halaman terlindungi | Diarahkan ke login dengan pesan "Sesi Anda telah berakhir" |
| B33 | O | Keluar dari akun | Sesi dihapus dan halaman terlindungi tidak bisa dibuka lagi |

### 5.5 Modul Formulir Lapor Fasilitas

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B34 | W | Buka formulir lapor, lihat lokasi dan fasilitas | Ruang publik dan fasilitas terisi otomatis, titik lokasi tampil di peta |
| B35 | W | Ganti fasilitas terkait pada dropdown | Titik lokasi ikut berpindah ke koordinat fasilitas baru |
| B36 | W | Kosongkan deskripsi lalu kirim | Formulir ditolak, field deskripsi ditandai wajib |
| B37 | W | Isi deskripsi lebih dari 200 karakter | Teks berhenti di 200 karakter dan penghitung ikut batas |
| B38 | W | Kirim tanpa foto bukti | Muncul pesan "Foto bukti fisik wajib diunggah" dan laporan tidak terkirim |
| B39 | W | Unggah file PDF atau dokumen lain | Muncul pesan tipe file tidak diizinkan, file tidak dipakai |
| B40 | W | Unggah foto berukuran lebih dari 5 MB | Muncul pesan batas 5 MB, foto tidak dipakai |
| B41 | W | Pilih mode identitas Anonim lalu kirim laporan valid | Laporan terkirim dan panel hasil menampilkan status akhir |
| B42 | W | Pilih mode Tampilkan Nama lalu kirim laporan valid | Laporan terkirim dan identitas pelapor tercatat sesuai pilihan |
| B43 | O | Tekan tombol laporkan lagi pada panel hasil | Formulir kembali kosong dengan mode identitas anonim |
| B44 | O | Klik peta untuk memindahkan titik lokasi di luar radius 100 m | Titik berpindah dan status hasil laporan menjadi menunggu tinjauan |

### 5.6 Modul Laporan Saya

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B45 | W | Buka `/laporan-saya` setelah punya laporan | Hanya laporan milik akun yang login yang tampil |
| B46 | W | Buka detail salah satu laporan | Status terkini dan timeline pembaruan tampil berurutan |
| B47 | O | Buka detail laporan milik akun lain lewat URL langsung | Ditolak dengan pesan tidak berhak, bukan menampilkan data |
| B48 | O | Buka `/laporan-saya` saat belum punya laporan | Muncul keadaan kosong dengan tombol untuk mulai melapor |

### 5.7 Modul Panel Admin (khusus peran admin/dinas)

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B49 | W | Masuk lewat `/login-pemerintah` dengan akun admin | Masuk berhasil dan diarahkan ke `/dashboard` |
| B50 | W | Masuk lewat `/login-pemerintah` dengan akun warga | Ditolak dengan pesan hanya pengelola yang diizinkan |
| B51 | W | Buka dashboard admin | Kartu total, menunggu verifikasi, dalam penanganan, dan selesai menampilkan angka |
| B52 | W | Buka antrian moderasi, cari dan saring status | Tabel menyaring sesuai kata kunci dan status, kolom tabel lengkap |
| B53 | W | Buka detail laporan lalu isi catatan petugas | Catatan tersimpan dan muncul di timeline laporan |
| B54 | W | Ubah status laporan ke Dalam Penanganan | Status berubah, tombol status aktif ditandai dengan benar |
| B55 | W | Tolak laporan tanpa mengisi alasan | Aksi ditolak, field alasan wajib ditandai |
| B56 | W | Tolak laporan dengan alasan lengkap | Status menjadi Ditolak dan alasan tersimpan |
| B57 | W | Setujui laporan yang menunggu verifikasi | Status menjadi Diverifikasi dan laporan tayang publik |
| B58 | W | Buka daftar laporan ter-flag | Hanya laporan ter-flag tampil dengan jumlah flag, urut dari terbanyak |
| B59 | W | Buka kelola fasilitas, ubah satu field, simpan | Perubahan tersimpan dan field ditandai sudah diedit manual |
| B60 | O | Jalankan sinkronisasi data dari panel | Proses berjalan dan riwayat run terakhir muncul |
| B61 | W | Tambah akun admin baru | Akun tersimpan dan muncul di daftar dengan status aktif |
| B62 | W | Nonaktifkan akun admin lain lalu aktifkan lagi | Status berubah dua arah dan tombol aksi menyesuaikan |
| B63 | O | Coba nonaktifkan admin aktif terakhir | Aksi ditolak dengan pesan yang jelas |
| B64 | O | Buka halaman admin dengan akun warga lewat URL langsung | Ditolak dan diarahkan ke halaman login atau beranda |

### 5.8 Modul Akun Warga

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B65 | O | Buka dashboard profil | Ringkasan aktivitas dan menu akun tampil |
| B66 | O | Ubah nama, email, wilayah, atau telepon lalu simpan | Muncul konfirmasi perubahan tersimpan |
| B67 | O | Ganti sandi dengan sandi lama benar dan sandi baru 8 karakter | Perubahan sandi berhasil dan bisa dipakai untuk login berikutnya |
| B68 | O | Ganti sandi dengan konfirmasi berbeda | Muncul pesan konfirmasi tidak cocok |
| B69 | O | Pilih Mode Gelap lalu Mode Terang | Seluruh halaman berganti tema tanpa warna atau teks yang rusak |
| B70 | O | Buka halaman bantuan | Daftar pertanyaan bantuan tampil dan bisa dibuka |

### 5.9 Modul Ketahanan Antarmuka

| Kode | P | Skenario | Hasil yang diharapkan |
|---|---|---|---|
| B71 | W | Buka `/ruang-publik` pada lebar 375 px | Tidak ada geser horizontal, kartu tidak terpotong |
| B72 | W | Tab melalui navbar, filter, dan tombol utama | Fokus berpindah berurutan dan selalu terlihat |
| B73 | W | Tutup dialog atau modal dengan tombol Escape | Dialog tertutup dan fokus kembali ke pemicu |
| B74 | O | Matikan jaringan lalu muat ulang satu halaman data | Muncul keadaan error dengan pesan yang bisa dimengerti |
| B75 | O | Perlambat jaringan lalu buka daftar ruang publik | Muncul indikator loading sebelum data tampil |
| B76 | O | Periksa teks pada latar terang dan gelap | Tidak ada teks yang sulit dibaca pada kedua tema |

---

## 6. Bagian C: Penilaian Persepsi

Gunakan kisi pilihan ganda dengan kolom 1 sampai 5 untuk setiap pernyataan.

Label skala:

| Nilai | Label |
|---|---|
| 1 | Sangat tidak setuju |
| 2 | Tidak setuju |
| 3 | Netral |
| 4 | Setuju |
| 5 | Sangat setuju |

Petunjuk untuk responden: nilai berdasarkan pengalaman saat menjalankan skenario di
bagian B, bukan dugaan umum.

### 6.1 Kemudahan Penggunaan

| Kode | Pernyataan |
|---|---|
| C01 | Saya menemukan menu yang saya butuhkan tanpa membaca petunjuk tambahan |
| C02 | Saya bisa menyelesaikan alur lapor fasilitas tanpa ragu di langkah berikutnya |
| C03 | Istilah pada formulir lapor mudah dipahami |
| C04 | Pesan kesalahan membantu saya memperbaiki isian, bukan sekadar menolak |

### 6.2 Kemanfaatan

| Kode | Pernyataan |
|---|---|
| C05 | Filter membuat saya lebih cepat menemukan ruang publik yang sesuai |
| C06 | Riwayat laporan membantu saya memantau tindak lanjut laporan saya |
| C07 | Informasi detail ruang publik cukup untuk memutuskan apakah layak dikunjungi |
| C08 | Panel admin memudahkan pekerjaan verifikasi laporan |

### 6.3 Keandalan Fungsi

| Kode | Pernyataan |
|---|---|
| C09 | Data yang tampil konsisten antara peta, daftar, dan halaman detail |
| C10 | Perubahan status laporan terlihat tanpa harus memuat ulang halaman secara manual |
| C11 | Keadaan kosong, loading, dan error muncul dengan jelas saat data bermasalah |
| C12 | Saya tidak menemukan tombol atau tautan yang tidak bereaksi |

### 6.4 Kepuasan dan Niat Pakai

| Kode | Pernyataan |
|---|---|
| C13 | Saya bersedia memakai aplikasi ini lagi untuk mencari ruang publik |
| C14 | Saya bersedia merekomendasikan aplikasi ini ke warga lain |
| C15 | Tampilan aplikasi nyaman dipakai di ponsel saya |
| C16 | Secara keseluruhan, aplikasi memenuhi kebutuhan yang saya uji |

---

## 7. Bagian D: Temuan dan Saran

| Kode | Pertanyaan | Jenis | Wajib |
|---|---|---|---|
| D1 | Skenario gagal yang paling berdampak | Paragraf | Tidak |
| D2 | Langkah reproduksi dan perangkat saat bug muncul | Paragraf | Tidak |
| D3 | Bagian yang paling membingungkan | Paragraf | Tidak |
| D4 | Saran perbaikan | Paragraf | Tidak |

Untuk D1, minta responden menuliskan kode skenario, misalnya `B39`, agar hasil mudah
dipetakan ke tabel bagian B. Untuk D2, minta urutan langkah, hasil yang diharapkan,
hasil yang terjadi, dan perangkat.

Klasifikasi tingkat gangguan yang dipakai saat merekap, bukan pertanyaan formulir:

| Tingkat | Arti |
|---|---|
| Blocker | Alur utama tidak bisa diselesaikan sama sekali |
| Mayor | Fitur berjalan tetapi hasilnya salah atau data tidak tersimpan |
| Minor | Fungsi benar, tampilan atau pesan membingungkan |
| Kosmetik | Ketidakrapian visual tanpa dampak fungsi |

---

## 8. Aturan Penilaian

### 8.1 Kelulusan Skenario

```
persentase modul = (jumlah Berhasil / (jumlah Berhasil + jumlah Gagal)) x 100
```

`Tidak dijalankan` dikeluarkan dari penyebut. Hitung per modul 5.1 sampai 5.9.

| Rentang | Status modul | Tindakan |
|---|---|---|
| 90 sampai 100 persen | Lulus | Tidak ada perbaikan wajib |
| 70 sampai 89 persen | Lulus bersyarat | Perbaiki skenario gagal sebelum rilis |
| Di bawah 70 persen | Gagal | Modul diuji ulang setelah perbaikan |

### 8.2 Skor Persepsi

Hitung rata-rata tiap dimensi C1 sampai C4, lalu rata-rata keseluruhan 16 butir.

| Rentang rata-rata | Tafsir |
|---|---|
| 1,00 sampai 1,79 | Sangat rendah |
| 1,80 sampai 2,59 | Rendah |
| 2,60 sampai 3,39 | Cukup |
| 3,40 sampai 4,19 | Tinggi |
| 4,20 sampai 5,00 | Sangat tinggi |

Skala ini alat bantu rekap, bukan instrumen yang sudah divalidasi. Sebutkan itu di
laporan akhir bila hasilnya dipakai untuk klaim.

### 8.3 Hubungan dengan Uji Lain

- Skenario di bagian B menguji perilaku yang terlihat. Uji unit dan uji kontrak API tetap dijalankan terpisah.
- Bila satu skenario gagal karena API mengembalikan `403`, `409`, atau `422`, catat kode status di kolom catatan D2.
- Hasil bagian B dan C dilaporkan terpisah, jangan digabung menjadi satu angka tunggal.

---

## 9. Pemetaan ke Google Forms atau Microsoft Forms

| Blok dokumen | Jenis field yang dipakai |
|---|---|
| Bagian A1, A4, A6, A7 | Isian singkat (short answer) |
| Bagian A2, A3, A5 | Pilihan ganda (multiple choice) |
| Bagian B 5.1 sampai 5.9 | Kisi pilihan ganda (multiple choice grid), kolom: Berhasil, Gagal, Tidak dijalankan |
| Bagian C 6.1 sampai 6.4 | Kisi pilihan ganda, kolom: 1, 2, 3, 4, 5 |
| Bagian D | Paragraf (paragraph) |

Pengaturan form:

1. Aktifkan pengumpulan respons tanpa login, supaya responden tidak perlu akun Google.
2. Tandai semua pertanyaan wajib kecuali D1 sampai D4.
3. Setiap kisi diberi deskripsi singkat berisi aturan pengisian dari bagian 5.
4. Aktifkan bilah kemajuan bila tersedia.
5. Acak urutan pilihan pada A2 dan A3, tetapi jangan acak baris skenario.
6. Jangan acak kolom Berhasil, Gagal, Tidak dijalankan.
7. Pakai satu halaman per bagian besar, bukan satu halaman panjang.

Logika cabang:

- Setelah A2, arahkan responden `Warga` ke bagian 5.1 lalu lewati 5.7.
- Responden `Admin/Dinas` wajib melewati 5.7, dan boleh melewati 5.5 sampai 5.6 bila tidak menguji alur warga.
- Responden `Keduanya` melewati semua bagian.

Batasan teknis yang perlu diketahui:

- Setiap platform punya batas jumlah baris dan kolom per kisi, dan batas itu bisa berubah. Periksa batas terbaru di dokumentasi platform sebelum menyusun form.
- Bila jumlah baris satu modul melebihi batas, pecah modul itu menjadi dua kisi dan beri judul `5.7a` dan `5.7b`. Jangan mengurangi skenario.
- Bila kolom kisi tidak bisa diberi label teks, tulis pemetaan `1 = Berhasil`, `2 = Gagal`, `3 = Tidak dijalankan` di deskripsi bagian.

---

## 10. Skema Data Hasil

Ekspor respons ke spreadsheet dengan kolom berikut, supaya bisa direkap tanpa menebak.

| Kelompok kolom | Isi |
|---|---|
| Meta | timestamp, responden_id, peran, perangkat, browser, ukuran_layar, tanggal_uji, build_url |
| Skenario | B01 sampai B76 dengan nilai `berhasil`, `gagal`, atau `tidak_dijalankan` |
| Persepsi | C01 sampai C16 dengan nilai 1 sampai 5 |
| Turunan | rata_rata_kemudahan, rata_rata_kemanfaatan, rata_rata_keandalan, rata_rata_kepuasan, persen_modul_direktori, persen_modul_lapor, persen_modul_admin |
| Kualitatif | d1_skenario_gagal, d2_langkah_reproduksi, d3_bagian_membingungkan, d4_saran |

Kolom turunan boleh dihitung di spreadsheet dengan formula, tidak perlu diisi manual.

---

## 11. Placeholder yang Wajib Diisi Manusia

Jangan menyebar formulir sebelum semua isian di bawah ini lengkap.

- [ ] Jumlah responden target per peran
- [ ] Periode pengujian
- [ ] URL build dan versi commit
- [ ] Akun uji warga dan admin, dibagikan di luar formulir
- [ ] Data contoh untuk laporan uji, termasuk satu foto valid di bawah 5 MB
- [ ] Nama penanggung jawab yang menerima laporan bug
- [ ] Kanal kontak untuk pertanyaan responden

---

## 12. Checklist Sebelum Formulir Disebar

- [ ] Semua kode skenario B01 sampai B76 ada di formulir tanpa duplikat.
- [ ] Kolom kisi berurutan: Berhasil, Gagal, Tidak dijalankan.
- [ ] Cabang A2 sudah diuji dengan tiga jawaban berbeda.
- [ ] Semua pernyataan C memakai skala 1 sampai 5 dengan label yang sama.
- [ ] Deskripsi setiap bagian memuat aturan pengisian.
- [ ] Uji coba formulir oleh satu orang, lalu periksa hasil ekspornya sesuai skema bagian 10.
- [ ] Tidak ada sandi, token, atau data pribadi yang tertulis di formulir.