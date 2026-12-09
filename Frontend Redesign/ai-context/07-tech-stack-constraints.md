# 07 — Tech Stack & Constraints

Apa yang dipakai, apa yang diputuskan Ulang untuk rebuild, dan batas keras yang tidak boleh dilanggar.

Dokumen ini melengkapi `docs/CONVENTIONS.md` (aturan menulis kode) — semua aturan di sana tetap berlaku. Yang ditambahkan di sini adalah konsekuensi teknis dari "total rebuild layout".

---

## 1. Stack aktual

Dari `apps/web/package.json`:

| Lapisan | Teknologi | Versi | Catatan |
|---|---|---|---|
| Runtime UI | React | 18.2 | Hooks, tanpa TypeScript |
| Build | Vite | 5.1 | `@vitejs/plugin-react` |
| Routing | React Router | 6.22 | `createBrowserRouter`-kompatibel; config di `route-config.js` |
| HTTP | axios | 1.20 | Wrapper di `src/config/api.js` |
| Peta | Leaflet + react-leaflet + react-leaflet-cluster | 1.9 / 4.2 / 3.1 | **Satu-satunya** implementasi peta |
| Ikon | lucide-react | 1.46 | **Satu-satunya** set ikon |
| Slider | Swiper | 14.2 | Hanya bila slider memang diperlukan |
| Tes | Vitest + Testing Library + jsdom | 2.1 / 16.3 / 25 | `*.test.jsx` co-located |

Tidak ada: TypeScript, Tailwind, CSS Modules, styled-components, UI kit, state library (Redux/Zustand/React Query), form library, i18n.

**Dampak untuk redesign:** tidak menambah library adalah default. Setiap penambahan harus memenuhi syarat di §4.

---

## 2. Keputusan styling untuk rebuild

### 2.1 Masalah yang harus diselesaikan

Audit `02` §4 T1–T2: 1.114 objek inline style, 16 hex di JSX, dan satu `index.css` 2.859 baris untuk seluruh aplikasi. Rebuild layout di atas lapisan ini akan menumpuk masalah, bukan menghapusnya.

### 2.2 Struktur CSS yang diputuskan

Tetap **CSS murni** (tanpa Tailwind, tanpa CSS-in-JS), tetapi dipecah per lapisan:

```
src/styles/
├── tokens.css        # :root + [data-theme="dark"] — dipindah dari index.css
├── base.css          # reset, tipografi, elemen dasar, skip link
├── layout.css        # container, grid, section, app shell, page header, split view
└── utilities.css     # jumlah terbatas: .visually-hidden, .truncate, .stack
```

- `src/index.css` menjadi satu import berantai (`@import` di top) dan **tidak lagi** memuat aturan komponen/halaman.
- Gaya komponen bersama → `src/components/<Nama>.css`, di-import oleh komponennya.
- Gaya per fitur → `src/features/<fitur>/<halaman>.css` atau `<komponen>.css`, co-located (sesuai `docs/CONVENTIONS.md` §6: "style spesifik fitur tinggal di folder fitur").
- Tidak memakai CSS Modules karena pilihan mekanisme belum ada di repo; kalau dipilih, harus satu keputusan menyeluruh (catat di `08`), bukan sebagian file.

**Urutan migrasi:** token → base → layout → komponen → halaman. Jangan memindahkan aturan halaman sebelum primitif layout ada, karena halaman akan tetap menyimpan layout sendiri.

### 2.3 Konvensi kelas

- Blok–elemen BEM ringan: `.result-card`, `.result-card__title`, `.result-card--selected`.
- Kelas utilitas hanya untuk hal yang tidak punya peran: `.visually-hidden`, `.truncate`, `.no-scroll`.
- Tidak ada kelas bertingkat > 3 level (`.page .list .item h3`).
- Nama kelas berbasis peran, bukan posisi/angka.

### 2.4 Inline style

| Boleh | Contoh |
|---|---|
| Nilai dinamis dari data | `style={{ left: `${pct}%` }}` untuk progress |
| Posisi marker Leaflet | `L.divIcon({ className, html })` |
| Warna dari data | marker tone — lewat peta warna terpusat, bukan hex di JSX |

| Dilarang | Alasan |
|---|---|
| `style={{ fontSize: '18px' }}` untuk mengecilkan `h3` | Buat varian `.h3--sm` atau pakai `.h4` |
| `style={{ marginBottom: '4px' }}` | Token `--space-xs` |
| `style={{ backgroundColor: '#0F172A' }}` | Token |

**Aturan keras:** setiap PR redesign yang menyentuh halaman tidak boleh menaikkan jumlah `style={{` maupun hex di file itu. Target akhir: 0 hex statis, inline style hanya untuk nilai dinamis.

### 2.5 Kelas global yang berisiko

`index.css` sekarang punya kelas global seperti `.h2`, `.h3`, `.text-display`, `.container`, `.navbar-menu`, `.footer-link`. Saat memecah, kelas yang dipakai di > 2 fitur naik ke `base.css`/`layout.css`; sisanya dipindah ke file pemiliknya lalu dipersempit. Jangan membuat kelas global baru dengan nama generik (`.card`, `.row`, `.left`) — bentrok di satu namespace.

---

## 3. Arsitektur aplikasi (tidak berubah)

| Area | Aturan | Rujukan |
|---|---|---|
| Routing | Semua path di `route-config.js`; `App.jsx` hanya me-render | `docs/CONVENTIONS.md` §1 |
| Guard | `RequireAuth`, `RequireAdmin`, redirect `?redirect=` | `docs/CONVENTIONS.md` §1.3 |
| Folder | Feature-first: `features/<fitur>/{pages,components,hooks,services.js,index.js}` | `docs/CONVENTIONS.md` §2 |
| Barrel export | Import lintas fitur lewat `index.js` fitur | `docs/CONVENTIONS.md` §2 |
| HTTP | Semua lewat `services/*.js` + `config/api.js` | `docs/CONVENTIONS.md` §3 |
| State | Server → hook fitur; sesi → `AuthContext`; filter → URL; form → lokal | `docs/CONVENTIONS.md` §4 |
| Env | Hanya `config/api.js` dan `config/constants.js` membaca `import.meta.env` | `docs/CONVENTIONS.md` §7 |
| Penamaan | `PascalCase.jsx`, `use*.js`, akhiran `Page` untuk route | `docs/CONVENTIONS.md` §5 |

### 3.1 Hook baru yang diizinkan untuk rebuild

Tempatnya di `src/hooks/` karena dipakai 2+ fitur:

| Hook | Fungsi |
|---|---|
| `useQueryFilters` | Baca/tulis filter ke `useSearchParams` dengan default & validasi terpusat |
| `useMediaQuery` | Responsif di JS (drawer, split view, sheet) |
| `useDisclosure` | State buka/tutup modal, drawer, sheet (termasuk focus trap) |
| `usePrefersReducedMotion` | Matikan motion |
| `useDocumentTitle` | `<title>` per halaman + `meta description` |

Hook yang spesifik satu fitur tetap di `features/<fitur>/hooks/`.

### 3.2 Konteks

`AuthContext` tetap satu-satunya global context (`docs/CONVENTIONS.md` §4). Jangan menambah context untuk tema (sudah ada lewat `data-theme` + penyimpanan preferensi), filter, atau data server.

---

## 4. Batasan keras

1. **Backend tidak disentuh.** Tidak menambah endpoint, tidak mengubah kontrak respons. Kalau UI butuh data yang tidak ada, tulis di `08` §Risiko dan gunakan state kosong yang jujur.
2. **Dependency baru = keputusan tertulis.** Syarat: (a) tidak bisa diselesaikan < 150 baris kode sendiri, (b) tidak menggandakan kemampuan yang sudah ada, (c) ukuran bundle gzip < 15 KB atau di-code-split, (d) dicatat di log `08`.
3. **`route-config.js` satu sumber.** Redirect route lama (`05` §3) adalah entri config, bukan `<Navigate>` yang disebar di halaman.
4. **Satu peta.** `PetaSebaranLokasi`, `PetaDashboardAdmin`, dan peta di detail digabung menjadi `PetaInteraktif` (`04` §4). Tidak ada implementasi Leaflet kedua.
5. **Satu set ikon** (lucide). **Satu font** (Plus Jakarta Sans).
6. **Mock terpusat** di `src/data/mockData.js`, aktif hanya bila `IS_DEV` dan backend tidak menjawab. Jangan menambah objek mock di komponen.
7. **Tes tidak boleh berkurang.** 50 tes baseline; komponen yang di-rename harus memperbarui tesnya, bukan menghapusnya.
8. **Dilarang fitur** di `docs/WORKFLOW_FRONTEND.md` §5/§10: SLA, countdown, penugasan teknisi, kode aset, rating, review, notifikasi, chat, gamifikasi, AI assistant.
9. **Nama produk** hanya `RuangTerbuka` (`03` §1).
10. **Tidak mengubah `docs/CONVENTIONS.md`/`docs/WORKFLOW_FRONTEND.md`** untuk menyesuaikan kode. Kalau konvensi perlu berubah, itu keputusan pemilik produk; catat di `08`.

---

## 5. Performa

Baseline yang sudah diperbaiki (log 2026-11-04) dan harus dipertahankan:

- Logo WebP 128/256 (552 KB → 5/11 KB).
- Hero WebP; JPG/PNG hanya fallback yang tidak dipakai di `src` utama.
- `loading="lazy"` untuk gambar non-hero; `width`/`height` wajib.
- Peta hanya di-mount saat mendekati viewport (`IntersectionObserver`), `updateWhenIdle`, `keepBuffer`, `detectRetina={false}`.

Tambahan untuk rebuild:

| Area | Aturan |
|---|---|
| Route-level code splitting | **Sudah ada**: `App.jsx` memakai `import.meta.glob` + `React.lazy` per halaman, dengan cache agar tidak remount. Pertahankan mekanisme ini; jangan pindah ke import statis |
| Bundle | Target awal: entry chunk ≤ 250 KB gzip. Ukur `npm run build` |
| Font | Satu keluarga, `display=swap`, bobot yang benar-benar dipakai saja |
| Gambar | `srcset` untuk kartu (1x/2x) bila memungkinkan |
| Animasi | CSS, `transform`/`opacity` saja; tidak animasi `height`/`width`/`top` |
| Peta | Jangan render > 300 marker tanpa cluster |
| Data daftar | Batch pertama dulu, sisanya paralel, dedup by `id` (`docs/WORKFLOW_FRONTEND.md` §6.1) |

Ukur dari `npm run build && npm run preview`, bukan `npm run dev`.

---

## 6. Browser & perangkat target

| Target | Versi |
|---|---|
| Chrome / Edge | 2 versi terakhir |
| Firefox | 2 versi terakhir |
| Safari macOS / iOS | 2 versi terakhir |
| Android Chrome | 2 versi terakhir |
| Lebar minimum yang diuji | 360 px |
| Lebar utama | 1366 × 768 dan 1440 × 900 |

Fitur platform yang dipakai harus punya fallback: `IntersectionObserver` (sudah wajib), `backdrop-filter` (fallback latar solid), `env(safe-area-inset-*)` (abaikan bila tidak didukung), `:focus-visible` (fallback `:focus`).

---

## 7. Testing

| Jenis | Alat | Cakupan minimum |
|---|---|---|
| Unit komponen | Vitest + RTL | Tombol, badge, input, modal, dropdown, dashboard peta |
| Halaman | RTL | `DaftarRuangPublikPage` (filter), halaman baru yang memakai URL state |
| Util | Vitest | `redirectAman`, `useRuteOsrm`, `standarFasilitas` |

Aturan menulis tes untuk rebuild:

- Tes perilaku, bukan snapshot markup. Snapshot besar akan pecah di setiap perubahan layout.
- Setiap hook baru (`useQueryFilters`) mendapat tes: parse, tulis, default, nilai invalid.
- Tes aksesibilitas ringan: elemen punya label, tombol punya nama aksesibel.
- `npm test` harus hijau sebelum pekerjaan ditutup.

---

## 8. Perintah kerja

```powershell
# D:\Ruka Jakarta\apps\web
npm run dev        # 5173
npm run build      # verifikasi produksi + ukur ukuran bundle
npm run preview    # ukur di mode produksi
npm test           # 8 file / 50 tes (baseline)
npm run test:watch
```

Backend (opsional, untuk data nyata): lihat `README.md` root — `uvicorn app.main:app --reload` di 8000. Tanpa backend, service memakai mock dev.

Audit cepat sebelum tutup:

```powershell
# brand
Select-String -Path "apps\web\src\**\*.jsx" -Pattern "Raku|RUKA|RuangWarga"
# hex statis di JSX
Select-String -Path "apps\web\src\**\*.jsx" -Pattern "#[0-9A-Fa-f]{6}"
# istilah terlarang
Select-String -Path "apps\web\src\**\*.jsx" -Pattern "SLA|dispatch|teknisi|tiket"
# ukuran CSS per file
Get-ChildItem -Recurse -Include *.css "apps\web\src" | ForEach-Object { "$($_.Name): $((Get-Content $_.FullName).Count)" }
```

---

## 9. Larangan teknis

- Memakai `document.querySelector` untuk styling atau manipulasi DOM di luar Leaflet.
- Menyimpan token di tempat selain mekanisme yang sudah ada (`AuthContext` + localStorage) tanpa keputusan tertulis.
- Menambah `fetch` atau `axios` langsung di komponen.
- Membaca `import.meta.env` di luar `config/`.
- Menaruh logika auth (cek role) di dalam halaman; itu tugas guard.
- Menulis gaya global baru untuk kebutuhan satu halaman.
- Mengubah nama file/komponen existing tanpa memperbarui tes dan dokumentasi yang menyebutnya.
- Menganggap CSS `@import` berantai sebagai alasan menambah preprocessor.
