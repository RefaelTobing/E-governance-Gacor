# 08 — Redesign Scope & Tasks

Rencana kerja: apa yang masuk lingkup, urutan fase, daftar tugas per fase dan per layar, gerbang keluar, log keputusan, risiko, dan metrik penutup.

Dokumen ini **hidup**: status diperbarui saat pekerjaan berjalan. Perbarui kolom status, bukan menulis catatan baru di tempat lain.

---

## 1. Lingkup

### Masuk lingkup

- Seluruh layar publik: beranda, daftar, detail ruang publik, detail fasilitas, form lapor, laporan saya, detail status, tentang, login warga, login pengelola.
- Area akun warga: ringkasan, laporan, ruang tersimpan, edit profil, keamanan, tampilan, bantuan.
- Area admin: ringkasan, daftar laporan, detail laporan, laporan ditandai, kelola fasilitas, detail entri, kelola pengelola.
- Shell dan navigasi untuk tiga layout (publik, akun, admin), termasuk mobile.
- Primitif layout, komponen bersama, satu implementasi peta.
- Tema terang & gelap untuk semua layar di atas.
- Dokumentasi hasil kerja: update `05` bila route berubah, `08` untuk status.

### Tidak masuk lingkup

- Backend, endpoint, skema, migrasi.
- Fitur baru yang tidak ada di PRD (`docs/WORKFLOW_FRONTEND.md` §5).
- Terjemahan/`i18n` selain Bahasa Indonesia.
- Aplikasi native.
- Penataan ulang isi editorial halaman Tentang di luar ritme section (isi diserahkan pemilik produk).

### Batasan yang dipegang

- Brand, palet, dan font tidak diganti (`03`).
- 50 tes baseline tidak berkurang.
- Tidak ada dependency baru tanpa keputusan tertulis (`07` §4).

---

## 2. Fase

Setiap fase punya **gerbang**: pekerjaan fase berikutnya tidak dimulai sebelum gerbang fase sebelumnya lolos. Fase boleh paralel hanya bila tugasnya tidak berbagi file.

### F0 — Baseline & siap ukur

Keluaran: bukti kondisi sekarang, supaya "sebelum/sesudah" bisa dibandingkan.

| Tugas | Detail |
|---|---|
| F0-1 | Tangkap layar 24 halaman (terang & gelap, 1440 / 768 / 375) → `apps/web/public/RukaFinalFigma/../_baseline/` atau folder kerja di luar repo |
| F0-2 | Catat metrik baseline dari `02` §1 ke tabel status di bawah |
| F0-3 | Jalankan `npm run build`, catat ukuran chunk awal |
| F0-4 | Daftar halaman yang belum pernah diuji keyboard manual; uji dan catat |
| F0-5 | Pastikan backend/mock menyala cukup untuk membuka semua alur |

**Gerbang F0:** 24 tangkapan layar ada; build sukses; baseline metrik tercatat; semua halaman bisa dibuka (dengan mock bila perlu).

### F1 — Fondasi token & CSS

Keluaran: lapisan CSS yang siap menerima rebuild.

| Tugas | File |
|---|---|
| F1-1 | Pecah `src/index.css` menjadi `src/styles/{tokens,base,layout,utilities}.css`; `index.css` tinggal import berantai |
| F1-2 | Tambah token yang kurang ke `:root` + `[data-theme="dark"]`: `--space-2xl/3xl/4xl`, `--z-*`, `--dur-*`, `--ease-out` |
| F1-3 | Primitif: `.container`, `.grid`, `.section`, `.page-header`, `.stack`, `.cluster` |
| F1-4 | Verifikasi visual: semua halaman masih tampil **sama** (belum ada perubahan desain di fase ini) |
| F1-5 | Audit kelas global bocor: setiap kelas dipakai ≥ 2 fitur naik ke `base`/`layout`, sisanya dipindah |

**Gerbang F1:** tidak satu pun layar berubah penampilan; 50 tes hijau; build sukses; tidak ada file CSS > ~500 baris; setiap halaman masih bisa dibuka.

> Catatan: F1 adalah refactor murni. Jangan mencampur perubahan visual di sini — kalau tampilan berubah, regresi kita tidak bisa dibedakan dari kesalahan pemindahan.

### F2 — Komponen bersama & peta tunggal

| Tugas | Detail |
|---|---|
| F2-1 | Perluas `Button`, `Card`, `Input`, `SelectDropdown`, `MultiSelectDropdown`, `SearchInput`, `CategoryChip`, `StatusBadge`, `EmptyState`, `Skeleton`, `Modal` sesuai kontrak `04` §4 |
| F2-2 | Tambah komponen baru: `Section`, `PageHeader`, `Breadcrumb`, `Tabs`, `Table`, `MetricCard`, `FormField`, `RadioCardGroup`, `Timeline`, `PhotoGallery` + `Lightbox`, `FilterBar`, `Toast` |
| F2-3 | Bangun `PetaInteraktif` tunggal; portis `PetaSebaranLokasi` & `PetaDashboardAdmin` menjadi pembungkus tipis di atasnya |
| F2-4 | Hook baru: `useQueryFilters`, `useMediaQuery`, `useDisclosure`, `usePrefersReducedMotion`, `useDocumentTitle` |
| F2-5 | Tes: `useQueryFilters`, `Modal` (focus trap), `Table` mobile, `PetaInteraktif` (prop wajib) |

**Gerbang F2:** semua komponen baru punya halaman demo/render di tes; `PetaSebaranLokasi` & `PetaDashboardAdmin` tidak lagi berisi logika Leaflet; build & tes hijau.

### F3 — Shell & navigasi

| Tugas | Detail |
|---|---|
| F3-1 | `Header` publik sticky: logo, menu baru (`05` §5.1), pencarian inline, akun/dropdown, drawer mobile |
| F3-2 | `Footer` 4 kolom tanpa anchor mati; instansi diperbaiki; tanggal data; `©` dinamis |
| F3-3 | Shell akun: `AkunLayout` + `Sidebar`/`Drawer` + `NavGroup` dari `menuConfig.js` (diperluas) |
| F3-4 | Shell admin: `Topbar` + `Sidebar`/`Drawer` admin, keduanya memakai `NavGroup` |
| F3-5 | Skip link, landmark, `<title>` via `useDocumentTitle` |
| F3-6 | Redirect route lama (`05` §3) + perbarui semua tautan internal lama |

**Gerbang F3:** ketiga shell bisa navigasi penuh dengan keyboard; drawer membuka/menutup dengan `Esc` dan tombol fokus kembali; tidak ada tautan mati di header/footer/sidebar; redirect bekerja dan query dipersahankan.

### F4 — Layar publik inti

Urutan: daftar → detail → beranda, karena detail butuh komponen kartu fasilitas dan beranda butuh kartu hasil.

| Tugas | Layar |
|---|---|
| F4-1 | `DaftarRuangPublikPage`: `SplitView` + `FilterBar` + sinkronisasi kartu↔marker via `?selected=` |
| F4-2 | `DetailRuangPublikPage`: pecah 55 KB menjadi `PageHeader`, `RingkasanKondisi`, `PetaAkses`, `KondisiFasilitas`, `GaleriFoto`, `PartisipasiWarga`, `CtaLapor`; hapus `protected` (K-01) |
| F4-3 | `DetailFasilitasWargaPage`: breadcrumb, foto, riwayat, CTA lapor dengan `?fasilitas=` |
| F4-4 | `HomePage`: hero ringkas (tanpa auto-slider), strip terdekat, kategori, cara data disusun, CTA |
| F4-5 | `NotFoundPage`: gunakan `EmptyState` + pencarian |
| F4-6 | `TentangPage`: hanya ritme section; isi tidak diubah tanpa persetujuan |

**Gerbang F4:** detail & daftar bisa dibuka tanpa login; refresh & back/forward mempertahankan filter/seleksi; beranda menampilkan hasil pertama tanpa scroll lebih dari satu layar di 1366×768.

### F5 — Alur laporan

| Tugas | Detail |
|---|---|
| F5-1 | `FormLaporPage` menjadi 3 langkah dengan `?langkah=`; stepper; ringkasan sebelum kirim |
| F5-2 | `RadioCardGroup` untuk kategori masalah & mode identitas; default anonim tetap |
| F5-3 | Unggah foto: dropzone + kamera, validasi klien (JPG/PNG/WebP ≤ 5 MB), progres per file |
| F5-4 | Penanganan tamu: `?redirect=` bolak-balik tanpa kehilangan konteks |
| F5-5 | Layar hasil laporan; tautan ke laporan saya & ruang publik |
| F5-6 | `RiwayatLaporanPage` pindah ke `/profil/laporan`, tab via `?status=`, kartu laporan |
| F5-7 | `DetailStatusLaporanPage` → `/profil/laporan/:id`, `StepperAlur` + `Timeline` |

**Gerbang F5:** alur penuh berfungsi: beranda → daftar → detail → lapor (3 langkah) → hasil → laporan saya → detail status; tes alur baru berstatus hijau; form selesai di 375 px tanpa horizontal scroll.

### F6 — Akun, auth, dan admin

| Tugas | Detail |
|---|---|
| F6-1 | `AuthShell` bersama untuk login warga & pengelola; tab login/register via URL |
| F6-2 | Halaman profil: ringkasan, edit, keamanan, tampilan, ruang tersimpan, bantuan — memakai primitif baru |
| F6-3 | Admin: `DashboardPage` ringkasan (MetricCard, peta, distribusi, tabel terkini) |
| F6-4 | `AntrianModerasiPage` + `LaporanTerflagPage` dengan `Table` |
| F6-5 | `DetailModerasiPage` dua kolom: rincian + panel aksi status + `Timeline` audit |
| F6-6 | `KelolaFasilitasPage`, `DetailFasilitasRuangPublikPage`, `SinkronisasiPanel`, `EditRuangPublikModal` |
| F6-7 | `KelolaAdminPage` |

**Gerbang F6:** semua layar admin berfungsi tanpa regresi perilaku (aksi status, impor CSV, kelola akun); tabel bisa dipakai di 375 px; bahasa dashboard sesuai `06` (tanpa istilah enterprise).

### F7 — QA akhir

| Tugas | Detail |
|---|---|
| F7-1 | Responsif: 360 / 375 / 768 / 1024 / 1366 / 1440 semua layar |
| F7-2 | Aksesibilitas: keyboard menyeluruh, kontras, fokus, label, `aria`, skip link, reduced motion |
| F7-3 | Tema gelap semua layar |
| F7-4 | Performa: `npm run build && npm run preview`, catat chunk & Lighthouse |
| F7-5 | Audit grep brand & fitur terlarang (`07` §8) |
| F7-6 | Audit metrik baseline vs akhir (`02` §7) |
| F7-7 | Tangkapan layar akhir untuk perbandingan sebelum/sesudah |
| F7-8 | Perbarui `05` (route final), `08` (status & log), README bila perlu |

**Gerbang F7:** semua checklist §6 di bawah tercentang; build & tes hijau; tidak ada regresi route; tidak ada anchor mati; tema gelap tanpa elemen hilang.

---

## 3. Daftar tugas per layar

Status: `belum` · `jalan` · `selesai` · `ditunda`. Tugas lintas-fase dikelompokkan di bawah layarnya.

### Publik

| Layar / route | Fase | Tugas kunci | Status |
|---|---|---|---|
| Beranda `/home` | F4 | Hero ringkas, strip terdekat, kategori, cara data, CTA; tanpa slider auto | belum |
| Daftar `/ruang-publik` | F4 | SplitView, FilterBar, seleksi via URL, kartu hasil baru | belum |
| Detail `/ruang-publik/:id` | F4 | Pecah ke 7 sub-komponen, hapus `protected`, ringkasan kondisi | belum |
| Detail fasilitas `/ruang-publik/:id/fasilitas/:fasilitasId` | F4 | Breadcrumb, status, riwayat, CTA lapor berkonteks | belum |
| Form lapor `/ruang-publik/:id/lapor` | F5 | 3 langkah, stepper, ringkasan, dropzone kamera | belum |
| Laporan saya `/profil/laporan` | F5 | Tab URL, kartu laporan, empty state | belum |
| Detail status `/profil/laporan/:id` | F5 | Stepper + timeline + catatan pengelola | belum |
| Tentang `/tentang` | F4 | Ritme section global | belum |
| Login/register `/login` | F6 | `AuthShell`, tab via URL, pesan sesi | belum |
| Login pengelola `/login-pemerintah` | F6 | `AuthShell` bersama, label peran | belum |
| 404 | F4 | `EmptyState` + pencarian | belum |

### Akun warga

| Layar / route | Fase | Tugas kunci | Status |
|---|---|---|---|
| Ringkasan `/profil` | F6 | Kartu kontribusi, tautan cepat | belum |
| Ruang tersimpan `/profil/tersimpan` | F6 | Kartu ruang, aksi simpan/buang | belum |
| Edit profil `/profil/edit` | F6 | FormField, state simpan | belum |
| Keamanan `/profil/keamanan` | F6 | FormField, pesan sukses/error | belum |
| Tampilan `/profil/tema` | F6 | RadioCard terang/gelap/sistem | belum |
| Bantuan `/profil/bantuan` | F6 | Accordion/FAQ | belum |

### Admin

| Layar / route | Fase | Tugas kunci | Status |
|---|---|---|---|
| Ringkasan `/dashboard` | F6 | MetricCard, peta laporan, distribusi, tabel terkini | belum |
| Daftar laporan `/dashboard/moderasi` | F6 | FilterBar + Table + mobile card | belum |
| Detail laporan `/dashboard/moderasi/:laporanId` | F6 | Dua kolom, panel aksi, timeline | belum |
| Laporan ditandai `/dashboard/laporan-terflag` | F6 | Sama dengan daftar, filter terpasang | belum |
| Kelola fasilitas `/dashboard/fasilitas` | F6 | Table, tambah/edit/hapus, impor CSV | belum |
| Detail entri `/dashboard/fasilitas/:ruangPublikId` | F6 | Form edit per field + penanda edit manual | belum |
| Kelola pengelola `/dashboard/kelola-admin` | F6 | Table akun, aksi aktif/nonaktif | belum |

### Lintas layar

| Tugas | Fase | Status |
|---|---|---|
| Pecah `index.css` | F1 | belum |
| Token tambahan | F1 | belum |
| Komponen bersama baru | F2 | belum |
| `PetaInteraktif` tunggal | F2 | belum |
| Header/Footer baru | F3 | belum |
| Shell akun & admin (drawer) | F3 | belum |
| Redirect route lama | F3 | belum |
| Hapus hex & inline style statis | F1–F6 | belum |
| Tema gelap konsisten | F7 | belum |

---

## 4. Prioritas bila waktu terbatas

1. **Wajib:** F4-1, F4-2, F4-4, F5-1, F3-1, F3-2 (inti pengalaman warga + shell).
2. **Penting:** F5-6, F5-7, F6-3, F6-4 (laporan & admin inti).
3. **Bisa menyusul:** halaman bantuan, Tentang ritme, F6-7, `SinkronisasiPanel`.

Kalau memotong lingkup, potong dari bawah dan catat di log (§5) — jangan membiarkan layar setengah jadi tanpa catatan.

---

## 5. Log keputusan

Setiap keputusan yang mengubah apa pun di `01`–`07` atau `route-config.js` dicatat di sini. Format: tanggal · ID · keputusan · alasan · dampak file.

| Tanggal | ID | Keputusan | Alasan | Dampak |
|---|---|---|---|---|
| 2026-11-23 | R-01 | Brand, palet, font **dipertahankan**; yang direbuild layout & komponen | Instruksi pemilik produk: total rebuild layout, bukan identitas baru | `03`, `04` |
| 2026-11-23 | R-02 | Styling tetap CSS murni, dipecah per lapisan & fitur | Repo tanpa Tailwind/CSS-in-JS; menambah keduanya memecah dua sistem | `07` §2 |
| 2026-11-23 | R-03 | Route duplikat dikonsolidasi dengan redirect | `/laporan-saya` vs `/profil/laporan`, `/pengaturan-tema` vs `/profil/tema` | `05` §3, K-02, K-03 |
| 2026-11-23 | K-01 | Detail ruang publik tidak lagi wajib login | Direktori publik + SEO + persona wisatawan | `05` §4, `route-config.js` |
| 2026-11-23 | K-04 | Ruang tersimpan dipertahankan, definisi diperketat | Fitur ada & wajar untuk direktori; bukan sistem rating | `05` §4 |
| 2026-11-23 | K-05 | Detail fasilitas tetap route terpisah | Bisa dibagikan, membantu konteks form lapor | `05` §4 |
| 2026-11-23 | K-07 | Like per foto dipertahankan, dipindah ke lightbox | Fitur terpasang & teruji; tidak boleh mendominasi galeri | `05` §4 |

Bila ada konflik baru, salin blok format dari `Agents.md` §3.

---

## 6. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| F1 refactor CSS menghilangkan gaya yang dipakai halaman | Regresi visual saat pemecahan file | Tangkapan layar baseline (F0); perubahan F1 nol visual; bandingkan per halaman |
| Pecah `DetailRuangPublikPage` 55 KB memecah perilaku | Bug alur atau state hilang | Pindahkan per blok, tes perilaku dulu, jangan ubah data flow dalam satu commit |
| Dua implementasi peta bertabrakan saat konsolidasi | Peta dashboard rusak | Selesaikan `PetaInteraktif` + adapter sebelum ubah dashboard |
| Menambah dependency saat tekanan waktu | Bundle membengkak, konvensi pecah | Syarat `07` §4 + catat di log |
| Backend belum menyediakan field baru (mis. tanggal sinkronisasi) | Halaman kosong/canggung | Tampilkan state "belum tersedia" (`06` §3.8); jangan mengarang data |
| Scope melebar ke fitur baru | Redesign selesai terlambat | Non-goals §1; usul fitur baru → log keputusan, bukan dikerjakan |
| Tema gelap terlewat karena fokus tampilan terang | Elemen hilang di tema gelap | Verifikasi tiap layar dua tema di gerbang F4–F6, bukan hanya di F7 |
| Tes lama gagal karena komponen diperluas | Menutupi regresi | Perbarui tes untuk kontrak baru; jangan hapus tes |

---

## 7. Metrik penutup

Diisi di F7. Bandingkan dengan baseline `02` §7.

| Metrik | Baseline | Target | Akhir |
|---|---|---|---|
| Hex literal statis di JSX | 16 | 0 | — |
| Objek `style={{` | 1.114 | −60% | — |
| File CSS terbesar | 2.859 baris | ≤ 500 | — |
| Anchor mati | 5 | 0 | — |
| Route duplikat konsep | 3 | 0 | — |
| Layar lolos checklist `04` §10 | tak diukur | 100% | — |
| Aksesibilitas: layar lolos kontras & keyboard | tak diukur | 100% | — |
| Tes | 50 | ≥ 50 | — |
| Build | sukses | sukses | — |
| Entry chunk (gzip) | catat di F0 | tidak naik tanpa alasan tertulis | — |

---

## 8. Ringkasan gerbang

| Fase | Gerbang keluar dalam satu kalimat |
|---|---|
| F0 | Baseline layar & metrik tercatat, semua halaman bisa dibuka |
| F1 | CSS terpecah tanpa satu pun perubahan tampilan |
| F2 | Komponen bersama siap & satu implementasi peta |
| F3 | Tiga shell + navigasi + redirect berfungsi dengan keyboard |
| F4 | Alur warga menemukan ruang publik selesai dan bisa di-refresh/dibagikan |
| F5 | Alur lapor 3 langkah sampai pemantauan status selesai |
| F6 | Akun & admin berfungsi tanpa regresi perilaku |
| F7 | Semua checklist QA hijau, metrik akhir tercatat |
