# 05 — Information Architecture

Struktur navigasi, daftar route, alur user, dan hierarki section per layar.

Setiap perubahan route di sini **wajib** diikuti perubahan di `src/routes/route-config.js` pada commit yang sama. Dokumen dan kode tidak boleh bercerai.

---

## 1. Prinsip IA

1. **Satu konsep, satu URL kanonik.** Kalau dua route menampilkan hal yang sama, pilih satu dan redirect yang lain.
2. **Direktori publik tanpa login.** Warga dan wisatawan harus bisa melihat ruang publik dan kondisinya tanpa akun. Login hanya untuk yang menulis (lapor) atau menyimpan.
3. **Setiap layar punya URL nyata.** Aturan penuh: `docs/CONVENTIONS.md` §0.
4. **Filter dan tab masuk query string**, bukan state komponen.
5. **Info → kondisi → aksi.** Di setiap halaman ruang publik, urutan blok mengikuti cara warga berpikir, bukan urutan data di database.
6. **Warga dan pemerintah memakai sistem berbeda, bukan layout berbeda.** Shell boleh beda, komponen (badge, kartu, tabel, timeline) sama.

---

## 2. Sitemap

```
RuangTerbuka
│
├── /                              → redirect /home
│
├── (Publik — tanpa login)
│   ├── /home                                       Beranda
│   ├── /ruang-publik                               Direktori: peta + daftar
│   │   ├── /ruang-publik/:id                       Detail ruang publik
│   │   │   └── /ruang-publik/:id/fasilitas/:fasilitasId   Detail fasilitas
│   │   └── /ruang-publik/:id/lapor                 Form pelaporan
│   ├── /tentang                                    Tentang & cara data disusun
│   ├── /login                                      Login & registrasi warga
│   └── /login-pemerintah                           Login pengelola
│
├── (Akun warga — login)
│   └── /profil
│       ├── /profil                                 Ringkasan kontribusi
│       ├── /profil/laporan                         Laporan saya
│       │   └── /profil/laporan/:id                 Detail status laporan
│       ├── /profil/tersimpan                       Ruang tersimpan
│       ├── /profil/edit                            Edit profil
│       ├── /profil/keamanan                        Keamanan akun
│       ├── /profil/tema                            Tampilan (terang/gelap)
│       └── /profil/bantuan                         Bantuan
│
└── (Admin — role admin)
    └── /dashboard
        ├── /dashboard                             Ringkasan
        ├── /dashboard/moderasi                    Daftar laporan
        │   └── /dashboard/moderasi/:laporanId     Detail & aksi laporan
        ├── /dashboard/laporan-terflag             Laporan yang ditandai
        ├── /dashboard/fasilitas                   Data master fasilitas
        │   └── /dashboard/fasilitas/:ruangPublikId       Detail & edit entri
        └── /dashboard/kelola-admin                Akun pengelola
```

---

## 3. Tabel route (target)

Kolom **Status** menjelaskan perlakuan terhadap route yang ada sekarang (`02` §2).

| Path | Komponen (target) | Layout | Akses | Status |
|---|---|---|---|---|
| `/` | — | — | publik | tetap: redirect `/home` |
| `/home` | `ruang-publik/pages/HomePage` | public | publik | **rombak layout** (hero tidak boleh menutupi hasil) |
| `/ruang-publik` | `ruang-publik/pages/DaftarRuangPublikPage` | public | publik | **rombak** ke SplitView |
| `/ruang-publik/:id` | `ruang-publik/pages/DetailRuangPublikPage` | public | **publik** | **ubah akses**: hapus `protected` (keputusan K-01) |
| `/ruang-publik/:id/fasilitas/:fasilitasId` | `ruang-publik/pages/DetailFasilitasWargaPage` | public | publik | tetap, diselaraskan visual |
| `/ruang-publik/:id/lapor` | `laporan/pages/FormLaporPage` | public | publik | **rombak** ke form berbentuk langkah |
| `/tentang` | `tentang/pages/TentangPage` | public | publik | tetap, ritme section global |
| `/login` | `auth/pages/LoginPage` | public | publik | tetap; field & shell bersama dengan login pemerintah |
| `/login-pemerintah` | `auth/pages/LoginPemerintahPage` | public | publik | tetap; berbagi `AuthShell` |
| `/profil` | `profil/pages/ProfilDashboardPage` | akun | wajib login | tetap |
| `/profil/laporan` | `laporan/pages/RiwayatLaporanPage` | akun | wajib login | **kanonik baru** untuk laporan saya |
| `/profil/laporan/:id` | `laporan/pages/DetailStatusLaporanPage` | akun | wajib login | **kanonik baru** untuk detail status |
| `/profil/tersimpan` | `profil/pages/RuangTersimpanPage` | akun | wajib login | tetap (definisi diperketat, K-04) |
| `/profil/edit` | `profil/pages/EditProfilPage` | akun | wajib login | tetap |
| `/profil/keamanan` | `profil/pages/KeamananPage` | akun | wajib login | tetap |
| `/profil/tema` | `profil/pages/PengaturanTemaPage` | akun | publik | tetap |
| `/profil/bantuan` | `profil/pages/BantuanPage` | akun | wajib login | tetap |
| `/dashboard` | `moderasi/pages/DashboardPage` | admin | admin | **rombak** ringkasan, istilah |
| `/dashboard/moderasi` | `moderasi/pages/AntrianModerasiPage` | admin | admin | **rombak** ke komponen `Table` |
| `/dashboard/moderasi/:laporanId` | `moderasi/pages/DetailModerasiPage` | admin | admin | tetap, struktur ulang |
| `/dashboard/laporan-terflag` | `moderasi/pages/LaporanTerflagPage` | admin | admin | tetap |
| `/dashboard/fasilitas` | `data-master/pages/KelolaFasilitasPage` | admin | admin | tetap |
| `/dashboard/fasilitas/:ruangPublikId` | `data-master/pages/DetailFasilitasRuangPublikPage` | admin | admin | tetap |
| `/dashboard/kelola-admin` | `moderasi/pages/KelolaAdminPage` | admin | admin | tetap |
| `*` | `shared/pages/NotFoundPage` | public | publik | tetap |

### Route lama yang di-redirect (bukan dihapus)

| Lama | Baru | Mekanisme |
|---|---|---|
| `/laporan-saya` | `/profil/laporan` | `<Navigate replace>` dengan query string dipertahankan |
| `/laporan-saya/:id` | `/profil/laporan/:id` | idem |
| `/pengaturan-tema` | `/profil/tema` | idem |
| `/dashboard/data-master` | `/dashboard/fasilitas` | sudah redirect, tetap |

Redirects didaftarkan di `route-config.js` sebagai entri `redirectTo` dengan `keepParams: true` (ekstensi kecil di `App.jsx` renderer). Tautan internal lama harus diperbarui di saat yang sama; redirect hanya jaring pengaman untuk bookmark.

---

## 4. Keputusan IA

Tiap keputusan meninggalkan satu baris jejak di log `08` §Log Keputusan.

**K-01 — Detail ruang publik bisa dilihat tanpa login.**
Rasional: direktori adalah inti produk dan target SEO; persona wisatawan datang dari mesin pencari langsung ke detail. Login diminta tepat saat pengguna menekan aksi yang membutuhkannya (lapor, simpan).
Konsekuensi: `route-config.js` menghapus `protected: true` pada `/ruang-publik/:id`; tombol lapor pada pengguna tamu mengarah ke `/login?redirect=/ruang-publik/:id/lapor`.

**K-02 — Laporan saya pindah ke `/profil/laporan`.**
Rasional: menghapus duplikasi `/laporan-saya` vs `/profil/laporan` (`02` §2). Area akun sudah punya sidebar dan konteks; riwayat laporan adalah bagian dari akun, bukan layar publik terpisah.
Konsekuensi: menu bawah "Laporan Saya" di navbar publik diganti tautan langsung ke `/profil/laporan` (pengguna login) atau `/login` (tamu).

**K-03 — Tema pindah ke `/profil/tema`.**
Tema adalah preferensi perangkat, tetapi tempatnya logis di akun (warga) dan footer (tamu). Satu route, dua pintu masuk.
Konsekuensi: `/pengaturan-tema` → redirect.

**K-04 — "Ruang Tersimpan" dipertahankan, definisinya diperketat.**
Rasional: fitur sudah ada di kode dan route, dan bookmark ruang publik adalah manifestasi wajar dari "direktori". Istilah "favorit" yang dilarang (`docs/WORKFLOW_FRONTEND.md` §5) merujuk pada sistem rating/like penilaian, bukan menyimpan tautan.
Batasan: hanya simpan/buang ruang publik; tanpa hitungan "disukai orang", tanpa ranking.

**K-05 — Detail fasilitas tetap route terpisah.**
`docs/WORKFLOW_FRONTEND.md` §7 meminta keputusan eksplisit. Pilihan: tetap `/ruang-publik/:id/fasilitas/:fasilitasId` karena (a) sudah ada dan dites, (b) dapat dibagikan langsung, (c) membantu form lapor mempertahankan konteks fasilitas.
Konsekuensi: header detail fasilitas wajib menampilkan breadcrumb ke ruang publik induk dan state kondisi saat ini.

**K-06 — Tidak ada halaman "semua laporan publik".**
Rasional: riwayat laporan warga hanya dibaca dalam konteks ruang publik (di halaman detail) dan dalam akun pemiliknya. Membuka feed laporan publik menciptakan permukaan moderasi baru dan menggeser produk dari direktori menjadi kanal pengaduan.
Konsekuensi: kalau permintaan muncul kemudian, itu keputusan produk baru, bukan penyesuaian redesign.

**K-07 — Like per foto dipertahankan.**
Fitur sudah terpasang dan teruji (BE-58). Diposisikan sebagai "berguna" penanda foto informatif, ditampilkan sebagai aksi kecil di lightbox, bukan metrik yang mendominasi. Bila menambah beban visual pada galeri, matikan di tampilan grid dan sisakan di lightbox.

**K-08 — Dashboard admin tetap, bahasanya diubah.**
Rasional: kebutuhan operasional nyata. Yang diubah adalah nada (civic, bukan enterprise) dan struktur (ringkasan dulu, pada layar sempit tabel → kartu).

---

## 5. Navigasi

### 5.1 Navbar publik (desktop)

```
[Logo]     Beranda     Ruang Publik     Tentang              [Cari]  [Masuk]  atau  [Profil ▾]
```

- "Laporan Saya" keluar dari navbar utama (K-02); aksesnya lewat menu profil.
- Tombol "Cari" membuka input inline yang langsung menuju `/ruang-publik?q=…`.
- Saat login: `ProfileDropdown` berisi identitas, tautan profil, laporan saya, ruang tersimpan, pengaturan tema, keluar.
- Saat login sebagai admin: dropdown sama, ditambah pintu ke `/dashboard`.

### 5.2 Navbar publik (mobile, < md)

Logo + tombol menu. Drawer berisi tautan utama, kotak pencarian di atas, dan blok akun di bawah (Masuk/Register atau profil).

### 5.3 Footer

Empat kolom:

| Kolom | Isi |
|---|---|
| Brand | Logo, satu kalimat, tanggal data terakhir disinkronkan |
| Jelajahi | Beranda, Ruang Publik, RPTRA, Taman Kota, Tentang |
| Untuk Pengelola | Masuk pengelola, Panduan data, Sumber data |
| Legitimasi | Kebijakan Privasi, Ketentuan Penggunaan, Peta situs |

Aturan: **tidak ada anchor mati**. Tautan yang belum ada tujuannya dihapus, bukan dibiarkan sebagai `href="#"`. Tautan instansi harus ke Dinas Pertamanan dan Hutan Kota, bukan Bina Marga (`02` §3.1).

### 5.4 Sidebar akun warga

Tetap memakai `menuConfig.js`, tiga grup:

- **Kontribusi**: Ringkasan (`/profil`), Laporan Saya (`/profil/laporan`), Ruang Disimpan (`/profil/tersimpan`).
- **Pengaturan**: Edit Profil, Tampilan, Keamanan.
- **Bantuan**: FAQ & Bantuan.

Breadcrumb: `Akun / <Halaman>`.

### 5.5 Sidebar admin

```
Ringkasan        /dashboard
Laporan
  ├ Daftar       /dashboard/moderasi
  └ Ditandai     /dashboard/laporan-terflag
Data
  └ Fasilitas    /dashboard/fasilitas
Pengelola        /dashboard/kelola-admin
```

Footer sidebar: identitas petugas, tautan ke situs publik, keluar.

### 5.6 Breadcrumb

Wajib di semua halaman kedalaman ≥ 2:

- `Ruang Publik / <nama> / <nama fasilitas>`
- `Akun / Laporan Saya / <ringkas laporan>`
- `Pengelola / Laporan / <ringkas laporan>`

Breadcrumb terakhir tidak berupa tautan, cukup teks.

---

## 6. Alur user

### 6.1 Menemukan ruang publik (P1)

1. Buka `/home`. Lokasi **tidak diminta otomatis**; ada tombol "Gunakan lokasi saya" dan kotak cari.
2. Lihat strip "Terdekat dari Jakarta Pusat" (tanpa izin) atau hasil berbasis lokasi.
3. Klik kartu/strip atau menu "Ruang Publik" → `/ruang-publik`.
4. Persempit dengan kategori, fasilitas, radius (masuk query string).
5. Kartu terpilih → `/ruang-publik/:id` (langsung, tanpa login).
6. Dari detail: baca kondisi fasilitas → "Lihat rute" (OSRM) atau "Lapor".

Titik kritis: langkah 1 harus bisa dilanjutkan tanpa izin lokasi. Langkah 4 harus bertahan saat refresh dan bisa dibagikan.

### 6.2 Melaporkan kondisi fasilitas (P2)

1. Dari detail ruang publik (atau dari detail fasilitas) → `/ruang-publik/:id/lapor?fasilitas=<id>`.
2. Tamu: diarahkan ke `/login?redirect=<path lapor>`; setelah login kembali ke form dengan konteks utuh.
3. Form berbentuk 3 langkah — **Masalah** (kategori + fasilitas) → **Bukti** (foto, deskripsi) → **Identitas & kirim**. Stepper terlihat; langkah bisa dikembalikan. Query `?langkah=2` supaya refresh tidak lagi memulai dari awal.
4. Sebelum kirim: ringkasan satu kartu ("Dilaporkan sebagai Anonim · <ruang publik> · <kategori>").
5. Submit → layar hasil: laporan masuk antrean, status awa `menunggu_verifikasi`, tautan ke `/profil/laporan/:id`, dan catatan bahwa laporan tayang setelah ditinjau.

### 6.3 Memantau status (P2)

1. `/profil/laporan` (tab status lewat query `?status=`).
2. Klik → `/profil/laporan/:id`: stepper + timeline + catatan petugas.
3. Status berubah memicu notifikasi di halaman, bukan email/push (fitur notifikasi masih terlarang).

### 6.4 Warga memeriksa kondisi sebelum berkunjung (P4)

Langsung ke `/ruang-publik/:id` dari mesin pencari → lihat ringkasan kondisi, fasilitas bermasalah, jam operasional, lokasi → "Lihat rute". Tidak ada langkah login yang menghalangi.

### 6.5 Petugas memproses laporan (P3)

1. `/dashboard`: ringkasan antrean, tren minggu ini, entri data terakhir disinkronkan.
2. `/dashboard/moderasi?status=menunggu_verifikasi`: saring, urutkan.
3. Detail → verifikasi/tolak/ubah status dengan catatan → timeline mencatat aksi.
4. Kembali ke daftar dengan filter yang sama (query string bertahan).

---

## 7. Hierarki section per layar (12 layar inti)

Di laptop 1366 × 768. Setiap blok = satu `<Section>` (`04` §3.3). Urutan = urutan membaca atas ke bawah.

### 7.1 Beranda

1. **Hero ringkas (maks 420 px)** — H1 satu kalimat, kotak cari besar, dua tombol: "Cari ruang publik" & "Gunakan lokasi saya". Gambar latar satu foto (bukan slider otomatis).
2. **Strip terdekat** — 3–6 kartu ruang publik terdekat/populer, langsung di bawah lipatan.
3. **Jelajahi kategori** — grid chip/ikon kategori (RPTRA, Taman Kota, Hutan Kota, …) menuju `/ruang-publik?kategori=…`.
4. **Cara data disusun** (muted) — 3 langkah singkat: data resmi Satu Data → dilengkapi warga → diperbarui berkala. Sertakan tanggal sinkronisasi.
5. **CTA partisipasi** — satu kalimat + tombol "Lihat ruang publik", tanpa form laporan di beranda.

Hapus: slider auto-play, section "Cek Kondisi Fasilitas Sebelum Berkunjung" sebagai section tersendiri (isinya pindah ke kartu strip), testimoni berjalan (tidak ada di PRD).

### 7.2 Daftar ruang publik

1. **PageHeader** — H1 "Ruang publik di Jakarta", deskripsi singkat, tombol lokasi.
2. **SplitView** — kiri: FilterBar (kategori, fasilitas, radius, status kondisi) + jumlah hasil + kartu; kanan: peta.
3. **Pagination/load more** — bukan scroll tak terbatas.
4. **Empty state** — kalau filter terlalu sempit: jelaskan, tawarkan "Hapus filter" dan lihat semua.

### 7.3 Detail ruang publik

1. **PageHeader** — breadcrumb, H1 nama, badge kategori, alamat/kelurahan, tombol "Lihat rute" (primary) & "Simpan" & "Lapor" (outline).
2. **Ringkasan kondisi** — satu kalimat ("4 dari 6 fasilitas dalam kondisi baik, 2 perlu perhatian") + bar status.
3. **Peta & akses** — peta + jam operasional + aksesibilitas dalam satu blok dua kolom.
4. **Kondisi fasilitas** — grup per jenis, tiap baris: ikon, nama, status (ikon+teks), waktu pembaruan, tautan ke detail fasilitas.
5. **Galeri foto** — grid 6, label sumber per foto, lightbox untuk sisanya.
6. **Pembaruan partisipasi warga** — entri laporan terbaru (teaser 3), tautan "Lihat semua di Laporan Saya" tidak ditampilkan ke tamu; cukup tampilkan 3 entri.
7. **CTA lapor (secondary tone)** — satu blok ringkas "Ada fasilitas yang bermasalah?" + tombol.

### 7.4 Detail fasilitas

1. Breadcrumb (Ruang Publik / nama / nama fasilitas).
2. H1 nama fasilitas + status.
3. Foto fasilitas + deskripsi.
4. Riwayat laporan fasilitas ini.
5. Tombol "Lapor fasilitas ini" (membawa `?fasilitas=`).

### 7.5 Form pelaporan

1. **Sticky header form** — nama ruang publik, fasilitas terpilih, stepper.
2. **Langkah 1 Masalah** — kategori masalah (RadioCardGroup), fasilitas terkait, judul singkat (opsional).
3. **Langkah 2 Bukti** — unggah/kamera (dropzone), deskripsi (min karakter jelas), peta titik presisi ringkas.
4. **Langkah 3 Identitas** — RadioCard anonim (default, ditandai "Direkomendasikan") vs nama, ringkasan, tombol kirim.
5. **Layar hasil** — status, apa berikutnya, tautan ke laporan saya & ke ruang publik.

### 7.6 Laporan saya

1. PageHeader + counter laporan aktif.
2. Tabs status (URL `?status=`): Semua, Menunggu Verifikasi, Dalam Penanganan, Selesai, Ditolak.
3. Daftar kartu: ruang publik, kategori, tanggal, status (ikon+teks), pembaruan terakhir.
4. Empty state (belum pernah lapor) dengan tautan ke direktori.

### 7.7 Detail status laporan

1. Breadcrumb + H1 ringkas.
2. StepperAlur + catatan status terkini.
3. Ringkasan laporan + foto bukti.
4. Timeline pembaruan (waktu, aksi, catatan petugas).
5. Tautan ke ruang publik terkait + "Laporkan masalah lain".

### 7.8 Login / registrasi warga

1. Layar dua kolom pada `lg`: panel kiri dengan satu kalimat nilai + ilustrasi ringan; kanan `AuthShell` (logo, judul, form).
2. Mode login & register dalam satu komponen (tab URL `?mode=`).
3. Pesan sesi berakhir dari `?sesi=berakhir`.

### 7.9 Login pemerintah

Sama dengan 7.8, tetapi: label eksplisit "Akun pengelola", tanpa tautan registrasi, catatan keamanan singkat, dan tautan kecil "Kembali ke situs publik".

### 7.10 Dashboard pengelola

1. PageHeader: "Ringkasan" + tanggal data.
2. Baris `MetricCard` (4): antrean baru, dalam penanganan, selesai 7 hari, ruang publik terdata.
3. Dua kolom: peta sebaran laporan (60%) + distribusi kategori (40%).
4. Daftar laporan terkini (10 baris) + tautan "Lihat semua".

### 7.11 Daftar laporan (admin)

1. PageHeader + counter.
2. FilterBar (status, kategori, wilayah, rentang tanggal, pencarian) — query string.
3. `Table` dengan kolom: laporan, ruang publik, kategori, status, pembaruan, aksi.
4. Di `sm`: kartu bertumpuk.
5. Pagination.

### 7.12 Detail laporan (admin)

1. Breadcrumb + H1.
2. Dua kolom: kiri — rincian laporan, foto, lokasi presisi, info pelapor (anonim/nama); kanan — panel aksi (status, catatan, simpan).
3. Timeline audit.
4. Aksi destruktif (tolak) diberi konfirmasi modal dan warna `--color-danger-solid`.

---

## 8. Aturan URL

| Kebutuhan | Tempat | Contoh |
|---|---|---|
| Entitas | path segment | `/ruang-publik/abc123` |
| Filter, tab, kata kunci, radius, langkah form | query string | `/ruang-publik?kategori=rptra&fasilitas=toilet&radius=5` |
| Seleksi item pada split view | query string | `/ruang-publik?selected=abc123` |
| Redirect setelah login | query string | `/login?redirect=/ruang-publik/abc123/lapor` |
| Pesan sesi | query string tidak menonjol | `/login?sesi=berakhir` |
| Modal yang harus bisa dibagikan (bila ada) | jangan; gunakan route penuh | — |

Nilai query selalu lowercase-kebab untuk kategori/fasilitas agar bisa dibagikan; angka tetap angka (`radius=5`).

Parameter yang dipakai lebih dari satu layar dibaca lewat satu hook (`useQueryFilters`) supaya parsing & penulisan URL seragam (`07` §5).
