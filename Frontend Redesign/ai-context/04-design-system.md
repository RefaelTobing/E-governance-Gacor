# 04 — Design System

Spesifikasi teknis untuk rebuild layout. Token dasar dipertahankan (nilainya sudah ada di `src/index.css`); dokumen ini menetapkan **lapisan yang selama ini tidak ada**: primitif layout, kontrak komponen, state, responsif, dan aksesibilitas.

Rujukan nilai warna/logo/tipe: `03-brand-guidelines.md`. Rujukan tempat komponen dipakai: `05-information-architecture.md`.

---

## 1. Prinsip lapisan

```
Token (index.css :root / [data-theme="dark"])
  └── Primitif CSS (layout, section, container)      ← lapisan baru, F2
        └── Komponen bersama (src/components)         ← ada, diperluas, F2-F3
              └── Komponen fitur (features/*/components) ← co-located
                    └── Halaman (features/*/pages)
```

Aturan:

1. Halaman **tidak** menetapkan warna, ukuran huruf, atau jarak secara langsung. Ia memilih varian (`<Button variant="primary" size="md">`, `<Section tone="muted">`).
2. Hex di JSX hanya untuk nilai dinamis dari data (mis. warna marker dari `item.kategori`), dan itu pun harus lewat pemetaan terpusat.
3. Nama kelas berbasis peran (`app-shell`, `page-header`, `result-card`), bukan posisi (`mt-20`, `left-col`).
4. Tidak ada `!important` kecuali untuk override tema browser (`::-webkit-scrollbar`, `option`).

---

## 2. Token

Nilai di bawah adalah kontrak. Jangan menambah token baru kecuali benar-benar tidak ada peran yang cocok, dan catat di `08` §Log Keputusan.

### 2.1 Spasi (kelipatan 4 px)

| Token | Nilai | Pakai |
|---|---|---|
| `--space-xs` | 4 | Jarak ikon–teks |
| `--space-sm` | 8 | Padding input, jarak elemen rapat |
| `--space-md` | 12 | Gap chip, padding kartu kecil |
| `--space-lg` | 16 | Padding kartu, gap baris form |
| `--space-xl` | 24 | Gap antar blok, padding container |
| `--space-2xl` | 32 | Padding panel/modal |
| `--space-3xl` | 48 | Jarak antar section inti |
| `--space-4xl` | 64 | Padding vertikal section besar |

Aplikasi saat ini hanya memakai sampai `--space-xl` secara konsisten; `2xl`/`3xl`/`4xl` dipakai lewat angka langsung. Redesign menambahkan ketiganya ke `:root` dan memakai token, bukan `padding: '48px 0'`.

### 2.2 Radius

| Token | Nilai | Pakai |
|---|---|---|
| `--radius-xs` | 6 | Logo, elemen kecil |
| `--radius-sm` | 4 | Checkbox, tooltip, lencana kecil |
| `--radius-md` | 8 | Input, textarea, popover |
| `--radius-lg` | 12 | Kartu fasilitas, dialog kecil |
| `--radius-xl` | 16 | Kartu ruang publik, modal, banner |
| `--radius-pill` | 9999 | Semua tombol, chip filter, tab, lencana |

### 2.3 Elevasi

| Token | Nilai | Pakai |
|---|---|---|
| `--shadow-sm` | 0 1px 2px rgba(0,0,0,.05) | Kartu diam |
| `--shadow-md` | 0 4px 6px -1px rgba(15,23,42,.08) | Kartu hover, dropdown |
| `--shadow-lg` | 0 10px 15px -3px rgba(15,23,42,.08) | Modal, sheet |

Tiga tingkat saja. Tidak ada bayangan berwarna.

### 2.4 Motion

| Token baru | Nilai | Pakai |
|---|---|---|
| `--ease-out` | `cubic-bezier(.2,.8,.2,1)` | Masuk, buka |
| `--dur-fast` | 150 ms | Hover, fokus |
| `--dur-base` | 200 ms | Buka/tutup dropdown, sheet |
| `--dur-slow` | 300 ms | Transisi halaman, drawer |

Semua transisi wajib dimatikan di `@media (prefers-reduced-motion: reduce)`.

### 2.5 Z-index

| Lapisan | Nilai |
|---|---|
| Konten | 0 |
| Sticky header | 100 |
| Dropdown/popover | 200 |
| Bottom sheet & backdrop | 300 |
| Modal | 400 |
| Toast | 500 |
| Leaflet pane | biarkan kontrol Leaflet (400–700 internal), jangan ditimpa |

Aturan: jangan memakai angka 9999 ad hoc; ambil dari tabel ini dan buat token `--z-*`.

### 2.6 Breakpoint

| Nama | Lebar | Makna |
|---|---|---|
| `xs` | < 480 | Ponsel tegak |
| `sm` | 480–767 | Ponsel lebar |
| `md` | 768–1023 | Tablet, laptop kecil |
| `lg` | 1024–1279 | Laptop — **target utama** |
| `xl` | ≥ 1280 | Desktop |

Desktop-first (`max-width` media query), sesuai arahan `docs/WORKFLOW_FRONTEND.md` §8 Fase 5. Bukan mobile-first.

---

## 3. Primitif layout

### 3.1 Container

```
.container          max-width 1280px; padding-inline 24px (sm 16px); margin auto
.container-narrow   max-width 760px    (form, artikel, halaman auth)
.container-wide     max-width 1440px   (split peta+daftar, dashboard admin)
```

Saat ini `index.css` memakai 1280px global, 1200px (Tentang), 680px (teks) — semua dijadikan tiga varian di atas.

### 3.2 Grid

- 12 kolom, gap 24 px (sm: gap 16 px).
- Pemakaian tipikal: sidebar filter 3 kolom + hasil 9 kolom; dashboard admin kartu 3/3/3/3.
- Di bawah `md`, grid jadi satu kolom dan gap turun ke 16 px.

### 3.3 Ritme section

Setiap section memakai `<Section>` dengan kontrak:

| Prop | Nilai | Efek |
|---|---|---|
| `tone` | `default` \| `muted` \| `inverse` | `default` = `--color-bg-main`, `muted` = `--color-surface` (atau sebaliknya), `inverse` = latar teal gelap |
| `spacing` | `normal` \| `tight` \| `none` | `normal` = padding vertikal 48 px (mobile 32), `tight` = 24 px |
| `id` | string | Untuk anchor & `aria-labelledby` |

Aturan: **maksimal satu section `inverse` per halaman**, dan tidak boleh berdekatan dengan section `muted` bernada sama. Ini menutup masalah beranda yang tiga section-nya terasa seragam (`02` §3.2).

### 3.4 App shell

Tiga shell, satu pola:

| Shell | Struktur | Dipakai |
|---|---|---|
| Publik | `Header` sticky (tinggi 64) + `main` + `Footer` | semua route layout `public` |
| Akun | `Header` publik + sidebar kiri 240 px (≥ md) / drawer (< md) + konten | route layout `akun` |
| Admin | `Topbar` 64 px + sidebar kiri 260 px (≥ md) / drawer + konten `container-wide` | route layout `admin` |

Spesifikasi:

- Header sticky: `backdrop-filter` tipis diperbolehkan; tingginya tidak boleh berubah saat scroll (mencegah lompatan layout).
- **Wajib** tautan "Lewati ke konten" (skip link) sebagai elemen fokus pertama di setiap shell.
- Sidebar akun dan admin memakai komponen `NavGroup` & `NavItem` yang sama; isi menu berasal dari satu konfigurasi (pola `menuConfig.js` yang sudah ada, dipertahankan dan diperluas).
- Di bawah `md`, sidebar menjadi drawer: backdrop, fokus terperangkap, `Esc` menutup, tombol dengan `aria-expanded` + `aria-controls`.

### 3.5 Page header

Blok pembuka standar untuk setiap halaman:

```
[Breadcrumb?]
H1  Judul halaman
    Deskripsi satu baris (opsional)
[    Aksi utama kanan: tombol primary, filter         ]
[    Metadata: jumlah hasil, tanggal data, status      ]
```

- H1 wajib ada tepat satu per halaman.
- Aksi utama rata kanan pada `lg`, turun ke bawah judul pada `md` ke bawah.
- Metadata memakai `--color-text-muted`, ukuran 14 px.

### 3.6 Split view peta + daftar (layar Daftar Ruang Publik)

- `lg` ke atas: kolom hasil 5/12 di kiri (scroll independen) + peta 7/12 di kanan, **sticky** setinggi viewport dikurangi header.
- `md`: peta di atas (40 vh, collapsible), daftar di bawah.
- `xs`–`sm`: daftar dulu; peta diakses lewat tombol "Lihat di peta" yang membuka bottom sheet layar penuh.
- Sinkronisasi dua arah: hover kartu → marker menyorot; klik marker → kartu di-scroll ke tampilan dan disorot. Satu sumber seleksi (query string `?selected=`), bukan dua state.
- Panel filter: sidebar kiri pada `lg`, chip bar horizontal yang bisa di-scroll pada layar kecil, dengan modal filter penuh bila pilihan > 3 dimensi.

### 3.7 Sticky action bar

Untuk form panjang (form lapor) dan detail laporan admin:

- Di `lg`: aksi menempel di kanan atas (`position: sticky; top: 88px`).
- Di `sm`–`md`: bar bawah `position: fixed` berisi progress/aksi utama, tinggi 64 px + `padding-bottom: env(safe-area-inset-bottom)`.
- Konten wajib diberi `padding-bottom` setara tinggi bar agar tidak tertutup.

### 3.8 Bottom sheet

Hanya di `xs`/`sm`:
- Backdrop 40% hitam, sheet radius atas 16, drag handle, tinggi maksimum 90 vh.
- Fokus terperangkap; `Esc` atau tombol tutup; `aria-modal="true"`; memakai `<dialog>` atau role `dialog`.

---

## 4. Token komponen: tabel keputusan

Komponen existing di `src/components/` **dipertahankan namanya** (banyak halaman & tes bergantung padanya). Yang berubah adalah kontrak vaian dan state-nya.

| Komponen | Keputusan |
|---|---|
| `Button` | Diperluas: varian `primary`, `secondary` (amber berteks gelap), `outline`, `ghost`, `danger`, `danger-outline`; ukuran `sm` 32 px, `md` 40 px, `lg` 48 px; state loading (spinner + teks tetap, `aria-busy`), `fullWidth`; ikon kiri/kanan 20 px |
| `Card` | Menjadi primitif: `radius-lg` default, `padding` varian `sm/md/lg`, prop `interactive` (hover elevasi + fokus luar), `as` (article/section/li) |
| `Input`, `PasswordInput` | State: default, hover, focus (ring teal 3 px), disabled, error (`aria-invalid`, pesan 14 px di bawah), dengan `helpText` |
| `SelectDropdown`, `MultiSelectDropdown` | Mempertahankan API; tambahkan state kosong, "hapus filter", pencarian dalam dropdown, dan navigasi keyboard penuh |
| `SearchInput` | Menjadi bagian dari `SearchField` dengan tombol submit; di beranda berbentuk besar (56 px) |
| `CategoryChip` | Variant `filter` (dapat di-toggle, `aria-pressed`) & `static` (label) |
| `StatusBadge` | Wajib ikon + teks; `badgeType` tetap (`info`, `success`, `danger`, `neutral`, `warning`); jangan menambah tipe tanpa aturan warna di `03` §3.1 |
| `EmptyState` | Kontrak: ilustrasi/ikon 32, judul, satu kalimat, satu aksi. Tidak lebih dari satu aksi |
| `Skeleton` | Satu bentuk bersama + turunan `SkeletonCard`, `SkeletonList` |
| `Spinner` | Hanya untuk aksi < 1 detik; untuk memuat data pakai Skeleton |
| `Modal` | Radius 16, judul H3, aksi kanan bawah, fokus terperangkap, `Esc`, klik backdrop (kecuali formIsDirty) |
| `StepperAlur` | Dipertahankan; ditambah varian `compact` untuk mobile dan `aria-current="step"` |
| `ErrorBoundary` | Dipertahankan; tambah slot "Coba lagi" |
| `ScrollToAtas` | Tetap, tetapi hanya tampil setelah scroll 800 px, dan bisa dinonaktifkan |
| `PetaZoomPinch` | Dicabut bila `PetaSebaranLokasi` versi baru sudah menangani pinch |

### Komponen baru yang dibutuhkan rebuild

| Komponen | Guna | Halaman |
|---|---|---|
| `Section` | Ritme section (3.3) | semua |
| `PageHeader` | Pembuka halaman seragam (3.5) | semua |
| `NavGroup`, `NavItem`, `Sidebar`, `Drawer` | Shell akun & admin | akun, admin |
| `SplitView` | Peta + daftar | Daftar Ruang Publik |
| `FilterBar` + `FilterModal` | Filter unik untuk desktop & mobile | daftar, laporan admin |
| `Tabs` (URL-driven) | Tab status laporan | Laporan Saya, admin |
| `Table` (head, row, cell, sort, mobile-card) | Satu pola tabel | admin |
| `MetricCard` | Kartu angka ringkasan | beranda, dashboard |
| `FacilityRow` / `FacilityGroup` | Daftar fasilitas dengan kelompok & status | detail, detail fasilitas |
| `Timeline` | Riwayat status laporan | detail status, admin detail |
| `PhotoGallery` + `PhotoLightbox` | Galeri dengan sumber & like | detail ruang publik |
| `FormField` (wrapper label+help+error) | Form seragam | auth, lapor, admin, profil |
| `RadioCardGroup` | Mode identitas, kategori masalah | form lapor |
| `Toast` / inline notice | Umpan balik non-blocking | semua |
| `Breadcrumb` | Navigasi hierarkis | detail, admin |

### Peta: satu implementasi

Tiga peta di kode sekarang (`PetaSebaranLokasi`, `PetaDashboardAdmin`, peta detail) digabung ke satu `PetaInteraktif` dengan prop:

| Prop | Fungsi |
|---|---|
| `markers` | daftar titik `{id, lat, lng, label, tone}` |
| `cluster` | boolean |
| `selectedId` + `onSelect` | sinkronisasi dengan daftar |
| `route` | geometri OSRM bila ada |
| `fitBounds` | auto-fit awal |
| `onIdle` / observasi viewport | lazy-mount lewat `IntersectionObserver` |
| `height` | string atau varian `sm/md/full` |

Detail teknis (tile, atribusi, ikon marker bersama, `detectRetina={false}`) mengikuti `docs/WORKFLOW_FRONTEND.md` §6.1.

---

## 5. Kontrak state untuk setiap komponen interaktif

Setiap tombol, input, kartu hasil, dan tautan harus punya keenam state ini didefinisikan. Kalau salah satu tidak ada, komponen dianggap belum selesai.

| State | Visual | Aksesibilitas |
|---|---|---|
| Default | Warna & border dari token | — |
| Hover | Elevasi/ warna 1 tingkat, `--dur-fast` | — |
| Focus-visible | Ring `2px` `--color-primary` + offset `2px` | **Wajib**, jangan `outline: none` tanpa pengganti |
| Active/pressed | Skala 0.98 atau warna lebih gelap | — |
| Disabled | Opasitas 50%, `cursor: not-allowed` | `aria-disabled` atau `disabled` HTML |
| Loading | Spinner/ganti teks, ukuran tetap (tidak melompat) | `aria-busy="true"` |
| Error | Border `--color-danger`, pesan teks di bawah | `aria-invalid`, `aria-describedby` |
| Empty | `EmptyState` dengan satu aksi | teks terbaca pembaca layar |

---

## 6. Hierarki visual: aturan yang wajib ditegakkan

Masalah utama situs sekarang bukan warna, melainkan **semuanya tampil sama kuat**. Aturan untuk rebuild:

1. **Satu aksi primer per layar** (satu tombol primary). Aksi lain outline/ghost.
2. **Satu angka terbesar per layar**: judul; angka metrik memakai ukuran lebih besar dari label, bukan sebaliknya.
3. **Warna sinyal maksimal dua per layar** selain tautan teal.
4. **Tinggi judul turun monoton**: H1 > H2 > H3 > body. Tidak boleh ada H2 berukuran sama dengan body (kesalahan yang terjadi di detail ruang publik).
5. **Jarak mengikuti hierarki**: jarak antar section (48) > jarak antar blok dalam section (24) > jarak antar elemen (16) > jarak dalam elemen (8).
6. **Border hanya untuk memisahkan**, bukan sebagai dekorasi. Kartu dibedakan oleh latar + bayangan tipis, bukan kerangka di setiap sisi.

---

## 7. Responsif: aturan per breakpoint

| Elemen | xl / lg | md | sm / xs |
|---|---|---|---|
| Container padding | 24 | 24 | 16 |
| Navbar | logo + menu + aksi | logo + menu ringkas + aksi | logo + tombol menu (drawer) |
| Section spacing | 48 | 40 | 32 |
| Grid kartu ruang publik | 3 kolom | 2 kolom | 1 kolom |
| Split peta/daftar | samping | atas/bawah | daftar dulu, peta via sheet |
| Tabel admin | tabel penuh | tabel + scroll horizontal | kartu bertumpuk (label + nilai) |
| Form | kolom 2 | kolom 2 | kolom 1 |
| Tombol utama form | kanan atas sticky | bar bawah | bar bawah |
| Modal | tengah, lebar 560 | tengah | sheet penuh |

Aturan: tidak ada target klik < 44 × 44 px di layar sentuh. Tidak ada horizontal scroll di `<body>`; tabel admin boleh scroll di dalam wadahnya.

---

## 8. Aksesibilitas (kriteria lulus)

| Kriteria | Standar |
|---|---|
| Kontras teks normal | ≥ 4.5:1 |
| Kontras teks besar (≥ 18.66 px bold / 24 px) | ≥ 3:1 |
| Kontras ikon fungsional & border form | ≥ 3:1 |
| Status | Ikon + teks + warna |
| Fokus | Terlihat di semua elemen interaktif, urutan mengikuti DOM |
| Struktur | Satu `<main>` per halaman, satu H1, heading berurutan tanpa lompat tingkat |
| Landmark | `header`, `nav`, `main`, `footer`; `nav` diberi `aria-label` bila lebih dari satu |
| Form | Semua input berlabel (`<label for>` atau `aria-label`), error terhubung `aria-describedby` |
| Gambar | `alt` deskriptif; dekoratif `alt=""` |
| Tombol ikon | `aria-label` |
| Modal/sheet | Fokus terperangkap, kembali ke pemicu saat tutup |
| Gerak | Patuh `prefers-reduced-motion` |
| Skip link | Ada di setiap shell |

Alat bantu verifikasi: panel Accessibility devtools, tab berurutan dengan keyboard saja, dan pemeriksa kontras (mis. WebAIM Contrast Checker) untuk setiap pasangan warna baru.

---

## 9. Tema gelap

Mode gelap sudah ada lewat `[data-theme="dark"]`. Rebuild tidak boleh merusaknya.

- Semua komponen baru memakai token, sehingga tema gelap ikut otomatis. Kalau ada komponen yang tampil salah di tema gelap, penyebabnya hampir pasti nilai hardcode.
- Permukaan bertingkat di gelap: `--color-bg-main` (`#0B1120`) → `--color-surface` (`#1E293B`) → elevasi kartu tambahan (border `#334155`), bukan bayangan lebih besar.
- Foto dan peta tetap terang; beri border 1 px `--color-border` agar tidak menyatu dengan latar.
- Verifikasi setiap layar di kedua tema sebelum tutup.

---

## 10. Checklist verifikasi visual per halaman

- [ ] H1 ada, satu, ukuran sesuai tabel tipe.
- [ ] Tidak ada `style={{` untuk warna/jarak/ukuran huruf statis.
- [ ] Tidak ada hex literal statis di JSX.
- [ ] Satu tombol primary.
- [ ] Jarak section memakai token `--space-*`.
- [ ] State fokus terlihat pada tautan, tombol, input, kartu interaktif.
- [ ] Loading memakai Skeleton (bukan kosong), error & empty punya `EmptyState`/pesan.
- [ ] Tema gelap: teks, border, badge, dan peta terbaca.
- [ ] 375 / 768 / 1024 / 1440 px tanpa scroll horizontal dan tanpa elemen tertutup.
- [ ] Status kondisi/laporan tidak hanya warna.
