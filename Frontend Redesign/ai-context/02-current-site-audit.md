# 02 — Audit Situs Saat Ini

Baseline sebelum redesign. Semua angka di sini **diukur dari kode** di `apps/web` pada 23 November 2026, bukan dari ingatan atau dari dokumen lama.
Tujuan dokumen: supaya agent berikutnya tidak mengaudit ulang dari nol, dan supaya setiap perubahan bisa dibandingkan terhadap kondisi awal.

Catatan metode: audit ini statis (membaca kode, menghitung kemunculan pola). Belum ada tangkapan layar per halaman. Kalau butuh bukti visual, tangkap layar dulu di Fase F0 (`08-redesign-scope-tasks.md`).

---

## 1. Ringkasan angka

| Metrik | Nilai |
|---|---|
| File `.jsx` di `src/` | 67 |
| Total baris JSX | 11.878 |
| File halaman (`*Page.jsx`) | 24 |
| Komponen generik di `src/components/` | 24 (termasuk 5 file tes) |
| Baris `src/index.css` | 2.859, satu file |
| Objek `style={{` di JSX | 1.114 |
| Hex literal di JSX (`#RRGGBB`) | 16 |
| Kemunculan atribut `aria-*` | 134 |
| Tag `<img>` | 15 |
| Library UI/CSS tambahan | Tidak ada (CSS murni + token) |
| Tes | 8 file, 50 tes (Vitest + Testing Library) |

Interpretasi cepat: token desain sudah ada dan dipakai (ini aset berharga), tetapi **lapisan komponen tidak menyerapnya**. Dua per tiga styling masih inline, dan satu file CSS menampung 2.864 baris untuk seluruh aplikasi.

---

## 2. Inventaris route aktual

Sumber: `src/routes/route-config.js` (52 baris, 27 entri).

| # | Path | Komponen | Layout | Akses |
|---|---|---|---|---|
| 1 | `/` | redirect → `/home` | — | publik |
| 2 | `/home` | `ruang-publik/pages/HomePage` | public | publik |
| 3 | `/ruang-publik` | `ruang-publik/pages/DaftarRuangPublikPage` | public | publik |
| 4 | `/ruang-publik/:id` | `ruang-publik/pages/DetailRuangPublikPage` | public | **wajib login** |
| 5 | `/ruang-publik/:id/fasilitas/:fasilitasId` | `ruang-publik/pages/DetailFasilitasWargaPage` | public | publik |
| 6 | `/ruang-publik/:id/lapor` | `laporan/pages/FormLaporPage` | public | publik |
| 7 | `/laporan-saya` | `laporan/pages/RiwayatLaporanPage` | public | wajib login |
| 8 | `/laporan-saya/:id` | `laporan/pages/DetailStatusLaporanPage` | public | wajib login |
| 9 | `/tentang` | `tentang/pages/TentangPage` | public | publik |
| 10 | `/pengaturan-tema` | `profil/pages/PengaturanTemaPage` | public | publik |
| 11 | `/login` | `auth/pages/LoginPage` | public | publik |
| 12 | `/login-pemerintah` | `auth/pages/LoginPemerintahPage` | public | publik |
| 13 | `/profil` | `profil/pages/ProfilDashboardPage` | akun | wajib login |
| 14 | `/profil/laporan` | `laporan/pages/RiwayatLaporanPage` | akun | wajib login |
| 15 | `/profil/tersimpan` | `profil/pages/RuangTersimpanPage` | akun | wajib login |
| 16 | `/profil/edit` | `profil/pages/EditProfilPage` | akun | wajib login |
| 17 | `/profil/tema` | `profil/pages/PengaturanTemaPage` | akun | wajib login |
| 18 | `/profil/keamanan` | `profil/pages/KeamananPage` | akun | wajib login |
| 19 | `/profil/bantuan` | `profil/pages/BantuanPage` | akun | wajib login |
| 20 | `/dashboard` | `moderasi/pages/DashboardPage` | admin | admin |
| 21 | `/dashboard/moderasi` | `moderasi/pages/AntrianModerasiPage` | admin | admin |
| 22 | `/dashboard/moderasi/:laporanId` | `moderasi/pages/DetailModerasiPage` | admin | admin |
| 23 | `/dashboard/laporan-terflag` | `moderasi/pages/LaporanTerflagPage` | admin | admin |
| 24 | `/dashboard/data-master` | redirect → `/dashboard/fasilitas` | admin | admin |
| 25 | `/dashboard/fasilitas` | `data-master/pages/KelolaFasilitasPage` | admin | admin |
| 26 | `/dashboard/fasilitas/:ruangPublikId` | `data-master/pages/DetailFasilitasRuangPublikPage` | admin | admin |
| 27 | `/dashboard/kelola-admin` | `moderasi/pages/KelolaAdminPage` | admin | admin |
| 28 | `*` | `shared/pages/NotFoundPage` | public | publik |

### Temuan route

- **Duplikasi nyata #1:** `/laporan-saya` dan `/profil/laporan` me-render komponen yang sama (`RiwayatLaporanPage`) dengan dua layout berbeda. Dua URL untuk satu konsep = dua tempat yang harus diuji, dua perilaku back-button.
- **Duplikasi nyata #2:** `/pengaturan-tema` dan `/profil/tema` sama-sama `PengaturanTemaPage`.
- **Detail ruang publik wajib login** (route #4), padahal PRD menyebut direktori terbuka untuk warga umum. Ini menghalangi persona P4 (wisatawan dari mesin pencari) dan menyulitkan SEO. Perlu keputusan eksplisit di `05`.
- **Detail fasilitas punya dua rupa**: `/ruang-publik/:id/fasilitas/:fasilitasId` (warga) dan `/dashboard/fasilitas/:ruangPublikId` (admin) membaca entitas yang sama dengan bahasa berbeda.
- `/dashboard/data-master` tinggal redirect; entri lama sudah dibersihkan, tetapi masih ada di dokumentasi `docs/CONVENTIONS.md` §1.1.
- Tidak ada route untuk melihat semua laporan publik warga di luar akun. Kalau mau, itu keputusan IA baru (`05`).

---

## 3. Inventaris per area

### 3.1 Shell publik — `layouts/PublicLayout.jsx` (158 baris)

- Navbar: Logo, menu Beranda / Ruang Publik / Laporan Saya / Tentang, aksi kanan (Masuk, Register, atau `ProfileDropdown`).
- Menu disembunyikan di halaman auth, diganti tombol "← Kembali ke Beranda". Alasan kode: `.startsWith('/login')` juga cocok untuk `/login-pemerintah`.
- Footer: 3 kolom (brand, Layanan Publik, Pemerintah Terkait) + baris bawah 4 tautan utilitas.

**Masalah:**

1. Footer berisi tautan yang **tidak menuju ke mana-mana**: `#komunitas`, `#izin`, `#privasi`, `#syarat`, `#situs`. Lima anchor mati.
2. Footer menyebut **"Dinas Bina Marga DKI"**, padahal domain produk adalah pertamanan/RTH (Dinas Pertamanan dan Hutan Kota). Nama instansi salah di halaman yang paling sering dibaca.
3. Footer menyatakan "Platform resmi" — klaim yang tidak boleh berdiri tanpa dasar (lihat `06-content-guidelines.md`).
4. `© 2025` di-hardcode.
5. Admin yang login melihat tombol "Dashboard" + "Keluar" dalam satu baris di navbar — tidak konsisten dengan cara warga melihat akunnya (`ProfileDropdown`).
6. Logout admin dipaksa menuju `/login-pemerintah`, bukan halaman publik dengan pesan.
7. Menu mobile tidak terlihat di kode layout ini; navigasi menyusut begitu saja pada lebar kecil.

### 3.2 Beranda — `HomePage.jsx` (29.068 byte, terbesar kedua)

Lima section berurutan:

1. Hero slider (`swiper`, 4 gambar WebP, tinggi minimum 620 px, latar `#0F172A`), satu `<h1>`.
2. "Ruang Publik Pilihan di Jakarta" — grid 1 kartu besar + 2 kartu pendamping.
3. "Cek Kondisi Fasilitas Sebelum Berkunjung" — latar `var(--color-primary-light)`.
4. "Temukan Ruang Publik di Sekitarmu".
5. CTA "Mari Jaga Ruang Bersama".

**Masalah:**

- Hero 620 px mendorong konten pertama (ruang publik pilihan) di bawah lipatan layar laptop 768 px. KPI "time to first result" langsung kalah.
- Hero slider menggeser otomatis: gangguan bagi pembaca layar dan pengguna yang sedang membaca judul.
- Empat gambar hero berkisar 87–250 KB (WebP) ditambah fallback JPG/PNG yang masih tersimpan di repo: beban awal besar untuk halaman pembuka.
- Tiga section setelah hero punya pola yang sama (judul + grid kartu) tanpa perbedaan hierarki yang jelas — halaman terasa berulang, bukan bertingkat.
- Statistik/temuan dari data (jumlah ruang publik, status prima) tidak muncul di atas.

### 3.3 Daftar ruang publik — `DaftarRuangPublikPage.jsx` (33.572 byte)

- Satu `<h1 class="text-display">`, panel filter, peta sebaran, kartu hasil, teks "Menampilkan {n} Ruang Publik".
- Peta `PetaSebaranLokasi.jsx` (14.667 byte) + hook `useGeolocation` (6.367 byte).

**Masalah:**

- Peta dan daftar berada dalam satu kolom data yang sama; pada mobile keduanya memakan tinggi sehingga daftar terdorong jauh ke bawah.
- Kabar baik: filter sudah terbaca dari URL lewat `useSearchParams` (`q`, `kategori`, `fasilitas`, `radius`, `halaman`). Yang belum: seleksi item di peta dan sebagian gaya chip tidak diturunkan dari URL, sehingga hover/klik marker tidak bisa dibagikan dan tidak sinkron saat back-forward.
- Kartu hasil memuat banyak informasi sekaligus dengan tipografi yang sama bobotnya, sehingga jarak dan fasilitas sulit dibandingkan cepat antar kartu.
- Tidak ada indikator loading yang konsisten dengan `Skeleton` di semua fase (peta datang belakangan tanpa ruang yang disiapkan → lompatan layout).

### 3.4 Detail ruang publik — `DetailRuangPublikPage.jsx` (55.378 byte, **file terbesar di repo**)

Satu file untuk: header, peta + rute, jam & aksesibilitas, kondisi fasilitas, galeri foto (dengan like per foto), pembaruan partisipasi warga, CTA lapor, tombol bagikan.

**Masalah:**

- 55 KB dalam satu komponen = sulit diubah tanpa risiko regresi; setiap perubahan kecil menyentuh file terbesar.
- Tujuh `<h2>/<h3>` berderet dengan ukuran 18 px semua (`style={{ fontSize: '18px' }}` diulang lima kali) — hierarki judul datar.
- CTA lapor muncul di akhir halaman sekaligus di header; dua jalur tanpa aturan mana yang utama.
- Galeri + like per foto memperkenalkan pola interaksi (like) yang tidak tercantum di PRD — perlu keputusan: pertahankan sebagai fitur kecil atau lepas.
- Fotonya campuran sumber resmi + upload warga, tetapi tidak ada penanda sumber per foto.

### 3.5 Detail fasilitas warga — `DetailFasilitasWargaPage.jsx` (8.940 byte)

Lebih ringkas, tetapi menggunakan pola visual yang berbeda dari detail ruang publik (header, satuan spacing, badge) karena tidak memakai komponen bersama.

### 3.6 Form pelaporan — `FormLaporPage.jsx` (33.376 byte)

Sudah lengkap secara fungsi: unggah foto asli (`POST /uploads`), validasi JPEG/PNG/WebP ≤ 5 MB, geolokasi, mode identitas (`anonim` default, `tampilkan_nama`), kategori masalah, deskripsi.

**Masalah:**

- Satu halaman panjang tanpa progres. Di ponsel, tombol submit berada 3–4 layar di bawah judul.
- Urutan isian belum mengikuti cara warga berpikir: kategori masalah datang setelah konteks lokasi yang panjang.
- Pilihan identitas memakai radio dengan kalimat panjang; belum ada ringkasan "laporanmu akan tampil sebagai Anonim" sebelum kirim.
- Tidak ada penanda field mana yang wajib vs opsional yang konsisten (sebagian lewat `*`, sebagian lewat teks bantu).
- Perlu konfirmasi sukses yang jelas: laporan masuk antrean moderasi, bukan langsung tayang.

### 3.7 Laporan saya & detail status — `RiwayatLaporanPage.jsx` (16.250 byte), `DetailStatusLaporanPage.jsx` (14.035 byte), `StatusHasilSubmit.jsx`

- Stepper alur status tersedia (`StepperAlur.jsx`, `URUTAN_STATUS_LAPORAN`).
- Tab status ada di halaman riwayat, tetapi tersimpan sebagai `useState('semua')`, bukan query string.

**Masalah:**

- Tab status (`Semua`, dan seterusnya) hilang saat refresh — berbeda dengan halaman daftar yang sudah memakai URL.
- Riwayat dan detail status memakai dua sistem kartu/stepper yang tidak seragam dengan detail ruang publik.
- Status "Menunggu Verifikasi" adalah satu-satunya status yang berwarna (info) menurut aturan di `constants.js`; tampilan perlu memastikan warga juga bisa membedakan "Selesai" tanpa warna.

### 3.8 Auth — `LoginPage.jsx` (11.153 byte), `LoginPemerintahPage.jsx` (4.779 byte)

- Satu komponen login warga merangkap registrasi lewat `?mode=register`.
- Login pemerintah terpisah, visual berbeda.

**Masalah:**

- Dua halaman login yang tidak berbagi komponen field/form; begitu desain berubah, dua tempat harus diubah.
- Tidak ada tampilan state loading/error yang seragam.
- Label tombol "Masuk ke Dashboard" (menurut `DESIGN.md`) berbenturan dengan login warga biasa.

### 3.9 Area akun warga — layout `AkunLayout` + `AkunSidebar` + `ProfileDropdown` + 6 halaman profil

- Menu didefinisikan sekali di `features/profil/menuConfig.js` (3 grup: Kontribusi, Pengaturan, Bantuan) — **ini pola yang benar dan harus dipertahankan**: satu sumber untuk sidebar dan dropdown.
- Halaman: dashboard profil, laporan, ruang tersimpan, edit profil, keamanan, bantuan, tema.

**Masalah:**

- Warga punya **dua tempat** melihat laporan: `/laporan-saya` (layout publik) dan `/profil/laporan` (layout akun), dengan judul dan breadcrumb berbeda.
- `ProfileDropdown` (navbar) dan `AkunSidebar` (halaman akun) menampilkan informasi akun berbeda (satu menampilkan avatar+nama, satu lagi ringkasan).
- Halaman "Ruang Disimpan" menyiratkan fitur bookmark, sedangkan PRD menempatkan "favorit" di daftar fitur terlarang (`docs/WORKFLOW_FRONTEND.md` §5). Perlu keputusan eksplisit: perketat definisi atau lepas.

### 3.10 Area admin — `AdminLayout` (6.953 byte) + 8 halaman `moderasi`/`data-master`

- Sidebar menampilkan mini profil, grup menu, footer kembali ke beranda + logout.
- `DashboardPage` (17.236 byte): empat kartu metrik, `PetaDashboardAdmin.jsx` (32.220 byte), ringkasan kategori, tabel laporan terkini.
- `DetailModerasiPage` (26.449 byte): stepper, rincian laporan + foto, form aksi status, timeline audit.
- `KelolaAdminPage` (12.936 byte): daftar akun petugas, tambah/ubah/nonaktifkan.
- `KelolaFasilitasPage` (12.962 byte) + `SinkronisasiPanel` (13.972 byte) + `EditRuangPublikModal` (11.004 byte): manajemen data master dan impor CSV.

**Masalah:**

- `PetaDashboardAdmin` sebesar 32 KB untuk satu peta menandakan logika (marker, filter, panel, tooltip) tercampur di satu komponen.
- Dashboard admin memakai `<h1 class="text-display">` dengan bahasa "Dashboard Pengelola Ruang Publik" — istilah dashboard enterprise bertabrakan dengan arahan produk civic.
- Tidak ada pola tabel bersama: setiap halaman admin menyusun baris dengan grid sendiri.
- Peta admin dan peta warga adalah dua implementasi Leaflet terpisah — duplikasi logika (ikon marker, cluster, popup).

### 3.11 Tentang — `TentangPage.jsx` (17.883 byte)

Halaman panjang dengan sistem warna dan ritme sendiri (komentar di `index.css:1275` menyebut "satu sistem warna dan ritme untuk area publik"). Bagus sebagai isi, tetapi tidak berbagi pola section dengan beranda.

---

## 4. Temuan lintas-halaman (sistemik)

Ini yang paling menentukan skala pekerjaan redesign.

### T1. Dua lapisan styling yang tidak saling mengenal

Token sudah lengkap (~45 variabel warna di `:root`, ditambah blok `[data-theme="dark"]` dengan ~40 override). Tetapi 1.114 objek inline style menimpa token untuk ukuran huruf, margin, radius, dan bahkan warna sekunder.
Contoh: `fontSize: '18px'` muncul berulang sebagai cara mengecilkan `h3`, bukan lewat kelas varian.
**Konsekuensi:** redesign visual tanpa membersihkan lapisan ini akan gagal pada sentuhan berikutnya.

### T2. Satu file CSS untuk seluruh aplikasi

`src/index.css` 2.859 baris memuat: reset, tipografi, tombol, badge, kartu, input, navbar, dropdown, footer, stat bar, grid beranda, testimoni, halaman Tentang, banner CTA, admin shell, drawer mobile, hero akun, statistik, daftar laporan, empty state, halaman tersimpan, form cards.
**Konsekuensi:** setiap file CSS menyentuh semua layar; kelas global mudah bocor; tidak ada pemilik per fitur — bertentangan dengan aturan feature-first di `docs/CONVENTIONS.md` §2.

### T3. Komponen generik ada, tetapi tidak dipakai seragam

`src/components/` sudah punya `Button`, `Card`, `Input`, `StatusBadge`, `EmptyState`, `Skeleton`, `Spinner`, `Modal`, `SelectDropdown`, `MultiSelectDropdown`, `CategoryChip`, `SearchInput`, `PasswordInput`, `ScrollToAtas`, `StepperAlur`, `ErrorBoundary`.
Namun 24 halaman tidak semuanya memakai ini; beberapa membuat tombol dan kartu sendiri lewat `style`.
**Konsekuensi:** tabel tombol di `04-design-system.md` harus memetakan "komponen existing → dipakai di mana", dan setiap penyimpangan ditutup di fase fondasi.

### T4. State filter belum seragam di URL

Tidak seragam lintas layar: `DaftarRuangPublikPage` sudah membaca `q`, `kategori`, `fasilitas`, `radius`, `halaman` dari query string, sedangkan `RiwayatLaporanPage` menyimpan tab status di `useState`, dan seleksi marker/ruang publik tidak masuk URL di mana pun.
**Konsekuensi:** satu layar aman di-refresh, layar lain tidak. Redesign = menyamakan lewat satu hook bersama (`useQueryFilters`) dan memindahkan tab riwayat ke URL.

### T5. Duplikasi konsep layar

- Laporan warga: `/laporan-saya` vs `/profil/laporan`.
- Tema: `/pengaturan-tema` vs `/profil/tema`.
- Peta: tiga implementasi (`PetaSebaranLokasi`, `PetaDashboardAdmin`, peta di detail + `PetaZoomPinch` untuk pinch-zoom).
- Login: dua halaman, tanpa field bersama.
- Detail fasilitas: dua rupa untuk entitas sama.

### T6. Aksesibilitas: titik yang perlu diawasi

- 134 kemunculan `aria-*` menunjukkan ada usaha, tetapi tidak seragam.
- Status kondisi fasilitas dan status laporan sebagian disampaikan lewat warna; `StatusBadge` sudah mendukung ikon+teks, tetapi tidak semua pemakaian mengikutinya.
- Amber `#F59E0B` sebagai latar dengan teks putih hanya bernilai kontras ~2.2:1. Aturan sudah dicatat di `index.css:35` ("Amber terang butuh teks gelap"), tetapi tombol sekunder di `DESIGN.md` masih menulis "Teks Putih". Ini harus diselesaikan di `04`.
- Hero slider otomatis melanggar `prefers-reduced-motion` bila tidak dimatikan (ada blok reduced-motion untuk testimoni, belum tentu untuk hero).
- Tidak ada penanda `skip to content` di layout publik.

### T7. Brand tidak konsisten di lapisan teks

Nama teknis: Raku Jakarta (README, PRD, `docs/Structure.md`). Nama di UI: RuangTerbuka (Logo, layout, komentar kode). Nama di judul dokumen: "Ruang Terbuka Jakarta".
`docs/DESIGN.md` sendiri mencatat mismatch ini (§3.1 butir 1).
**Keputusan redesign:** yang tampil hanya **RuangTerbuka** (`03-brand-guidelines.md`).

### T8. Klaim dan istilah yang perlu dibereskan

- "Platform resmi" (footer) — klaim status.
- "Dashboard" di sisi warga/admin dengan nuansa enterprise.
- Instansi salah (Bina Marga).
- `© 2025` hardcoded.
- Teks laporan "belum terintegrasi resmi dengan OPD" wajib muncul, sesuai mitigasi risiko di PRD §9.

---

## 5. Yang wajib dipertahankan

Redesign tidak boleh menghapus aset ini:

1. **Token desain** di `index.css` `:root` + `[data-theme="dark"]` — palet teal/amber/slate, spacing 4 px, radius, shadow, font Plus Jakarta Sans.
2. **Pola `menuConfig.js`** — satu sumber menu akun untuk sidebar dan dropdown.
3. **Lapisan service** — semua HTTP lewat `src/services/*.js` + `src/config/api.js`, fallback mock hanya `IS_DEV`.
4. **Routing satu sumber** — `route-config.js` + `App.jsx` renderer. Tidak ada `<Route>` manual.
5. **Guard** `RequireAuth` / `RequireAdmin` dengan `?redirect=`.
6. **Fitur yang sudah jalan penuh** dan tidak boleh pecah: unggah foto, geolokasi, mode identitas, filter per-pengguna laporan, impor CSV data master, kelola akun petugas, dark mode, like per foto (keputusan di `05`).
7. **50 tes** yang sudah ada; jumlahnya boleh bertambah, tidak boleh berkurang tanpa alasan tertulis.
8. **Peta Leaflet** sebagai satu-satunya implementasi peta (jangan tambah Google Maps/Mapbox).
9. **Performa yang sudah diperbaiki** (log 2026-11-04): logo WebP 128/256, hero WebP, lazy-mount peta, `loading="lazy"` untuk gambar konten, `DEFAULT_RADIUS_KM = 10`.

---

## 6. Prioritas perbaikan

### P0 — penghalang pengalaman (harus beres sebelum layar inti diredesign)

- Hero beranda menutupi hasil pencarian.
- Tab status riwayat laporan hilang saat refresh (daftar ruang publik sudah benar, riwayat belum).
- Route duplikat laporan & tema.
- Detail ruang publik wajib login padahal direktori publik.
- Satu file CSS 2.859 baris tanpa batas lapisan.
- Kontras amber + tombol sekunder.
- Anchor footer mati dan instansi salah.

### P1 — konsistensi & keterbacaan

- Hierarchy judul datar di detail ruang publik dan dashboard.
- Kartu hasil daftar sulit dibandingkan.
- Form lapor tanpa progres dan tanpa ringkasan sebelum kirim.
- Empty/error state tidak seragam.
- Navigasi mobile.

### P2 — penyempurnaan

- Animasi & motion yang patuh reduced-motion.
- Ikonografi seragam.
- Bahasa microcopy (lihat `06`).
- Halaman Tentang diselaraskan dengan ritme section global.

---

## 7. Baseline yang harus dipertahankan angkanya saat menutup redesign

| Metrik | Baseline | Arah redesign |
|---|---|---|
| Hex literal di JSX | 16 | → 0 untuk styling statis |
| Objek `style={{` | 1.114 | Turun signifikan; sisa hanya untuk nilai dinamis (posisi marker, lebar progres) |
| Baris `index.css` | 2.859 | Dipecah; tidak ada file > ~500 baris |
| Anchor mati di footer | 5 | 0 |
| Route duplikat konsep | 3 (`/laporan-saya`, `/pengaturan-tema`, peta) | 0 (satu kanonik + redirect) |
| Tes | 50 | ≥ 50 |
| `npm run build` | sukses | sukses |
