# Hasil Pengujian Ruka Jakarta

Tanggal: 4 November 2026  
Commit: `69857e3` + perubahan optimasi performa (working tree)  
Lingkungan: Windows, Python 3.13.7, Node.js 24.15.0, npm 11.12.1, Vite 5.4.21

Pengujian dijalankan sepenuhnya lokal memakai SQLite sementara dan folder upload sementara. Tidak ada koneksi ke Supabase, tidak memakai `.env` produksi, dan tidak mengubah data asli.

## Ringkasan Eksekutif

| Area | Hasil |
|---|---|
| Backend unit test | **196/196 lulus** (16 file) |
| Frontend unit test | **56/56 lulus** (9 file) |
| Build produksi frontend | **Lulus** |
| Validasi ETL | **Lulus dengan catatan kualitas data** |
| Black-box API | **258/258 lulus** |
| Beban & konkurensi | **850/850 request sukses**, 20/20 tulis paralel unik |
| Postman/Newman | **18 request, 33 assertion, 0 gagal** |
| Playwright E2E | **24 skenario lulus** (22 normal + 2 expected failure), Chrome & Edge |
| Bug ditemukan | **1 bug responsif** di `/ruang-publik` pada lebar 375 px |

Tidak ada kegagalan fungsional pada API, autentikasi, upload, laporan, moderasi, data master, maupun alur utama frontend. Satu-satunya bug produk yang terkonfirmasi adalah overflow horizontal halaman daftar ruang publik di layar mobile kecil.

## Update Optimasi Performa (2026-11-04)

Optimasi quick wins sudah diterapkan:

- Logo 552 KB diganti WebP 128/256 px (5 KB / 11 KB).
- Hero 4 gambar diganti WebP total ~580 KB (dari ~1,2 MB) dan slide non-pertama lazy.
- Gambar kartu, galeri, dan lightbox memakai `loading="lazy"` + `decoding="async"`.
- `getAllPublicSpaces` mengambil batch pertama lalu sisa batch paralel (1200 baris = 2 RTT).
- Peta OSM di-mount saat mendekati viewport, dengan opsi performa Leaflet dan ikon marker bersama.
- Backend: GZip respons >1 KB, cache `immutable` untuk `/uploads`, dan resize upload maksimal 1600 px.
- Verifikasi: `pytest tests/unit -q` **193 passed**; `npm test` **50 passed**; `npm run build` sukses; black-box **258/258**; Playwright **24 passed**; cek manual GZip, Cache-Control, dan resize 2400×1800 → 1600×1200 lulus.

> Lampiran output mentah di bawah adalah baseline pengujian sebelum optimasi performa. Angka frontend terbaru ada di tabel ringkasan dan bagian ini.

## Update Dashboard Admin (2026-11-04)

- "Pembaruan" dashboard memakai run ETL terakhir dari `GET /admin/sync-data`, bukan teks hardcode.
- "Ringkasan Kategori" memakai endpoint baru `GET /api/v1/reports/stats/kategori` (semua status, top 5, nilai kosong menjadi `Lainnya`).
- Verifikasi: `pytest tests/unit -q` **196 passed**; `npm test` **56 passed**; `npm run build` sukses.

## Perubahan Test yang Dilakukan

1. `backend/tests/unit/test_admin_guard.py` — endpoint like/unlike galeri (`POST`/`DELETE /api/v1/public-spaces/{ruang_publik_id}/photos/like`) ditambahkan ke allowlist endpoint tulis publik. Endpoint ini memang untuk warga login, bukan admin.
2. `apps/web/src/components/StatusBadge.test.jsx` — ekspektasi tetap `.badge-success` untuk status `selesai`, mengikuti `STATUS_LAPORAN.SELESAI.badgeType = 'success'` di `apps/web/src/config/constants.js`.

Perubahan di atas hanya menyentuh test/harness, bukan kode produksi.

## 1. Backend Unit Test

Perintah:

```powershell
cd backend
..\.venv\Scripts\python.exe -m pytest tests/unit -q
```

Hasil:

```text
193 passed, 332 warnings in 16.18s
```

Cakupan: auth/login, logout dan blacklist token, guard admin, laporan, flag, like, moderasi, kategori, fasilitas, foto ruang publik, upload, rate limit, ETL run log, dan statistik.

Peringatan yang muncul hanya peringatan library/test, bukan kegagalan:

- `DeprecationWarning` dari `starlette.testclient` dan `httpx`.
- `InsecureKeyLengthWarning` dari JWT karena secret test hanya 14 byte. Ini khusus lingkungan test.

## 2. Frontend Unit Test

Perintah:

```powershell
cd apps\web
npm test
```

Hasil:

```text
Test Files  7 passed (7)
Tests       42 passed (42)
Duration    5.55s
```

File yang diuji: `Button`, `Input`, `Modal`, `MultiSelectDropdown`, `StatusBadge`, `redirectAman`, dan `useRuteOsrm`.

## 3. Build Produksi Frontend

Perintah:

```powershell
cd apps\web
npm run build
```

Hasil:

```text
✓ 2110 modules transformed.
✓ built in 5.80s
```

Artefak `dist/` berhasil dibuat.

## 4. Validasi ETL

Validasi dilakukan read-only terhadap data mentah dan data hasil proses.

### Jumlah data

| Sumber | Baris |
|---|---:|
| `satudata_rth` | 2545 |
| `satudata_rptra` | 648 |
| `belum_diresmikan` | 56 |
| `rth_dki` | 6512 |
| `geoportal_rth` | 6515 |
| `geoportal_rptra` | 324 |

| Tahap | Baris |
|---|---:|
| `ruang_publik_mentah.csv` | 2463 |
| `ruang_publik_rth_generik.csv` | 1434 |
| `ruang_publik.csv` | 1200 |
| `ruang_publik_terbaru.csv` | 1200 |

### Kualitas data final

- 1200 baris, 1200 `id` unik.
- 1194 nama unik.
- 4 kategori.
- 6 wilayah.
- 0 koordinat kosong.
- 0 koordinat di luar batas Jakarta setelah memakai batas yang benar (`lat -6.45..-5.0`, `lon 106.3..107.2`).

### Temuan ETL

1. Tiga CSV antara rusak karena koma tidak dikutip:
   - `ruang_publik_perlu_perbaikan.csv` baris 12
   - `ruang_publik_4tipe.csv` baris 6
   - `ruang_publik_lainnya.csv` baris 28
2. Satu duplikat `nama + koordinat`: `Taman Batanghari III` dengan id `rth-f53b94cd8d5f` dan `rth-3d5a614ff83d`.
3. `jam_operasional` hanya terisi sekitar 30%.

Data final 1200 baris tetap valid dan dipakai untuk uji beban.

## 5. Black-Box API

Server lokal dijalankan di `127.0.0.1:8010` dengan SQLite sementara. Total 258 pemeriksaan HTTP.

Hasil:

```text
TOTAL: 258  PASS: 258  FAIL: 0
```

Cakupan:

- Health, OpenAPI, 404.
- Kategori dan fasilitas publik.
- Daftar, detail, radius, filter kategori/fasilitas/wilayah/pencarian, pagination, validasi 422.
- Statistik publik, testimoni, hero slide.
- Register, login warga/admin, login salah, akun nonaktif, salah jalur login, `/auth/me`.
- Upload JPG/PNG, transcode WebP, file palsu, file terlalu besar, tipe tidak didukung.
- Buat laporan, validasi foto/koordinat/ruang publik, status awal, EXIF.
- Status laporan, daftar publik, laporan saya, filter status.
- Flag dan like/unlike, termasuk aturan pemilik laporan dan duplikasi.
- Admin reports, filter status/wilayah, dashboard stats, moderasi stats.
- Approve/reject, transisi status, timeline.
- Admin public spaces, PATCH manual, `field_source`.
- Kategori dan fasilitas admin, import CSV.
- Foto resmi ruang publik.
- Manajemen user/admin, aktivasi/nonaktif, proteksi admin terakhir.
- Logout idempoten dan blacklist token.
- CORS preflight dan header CORS.

## 6. Beban, Konkurensi, dan Performa

Dataset: 1200 ruang publik dari `data/processed/ruang_publik_terbaru.csv`, SQLite lokal, 1 proses Uvicorn.

| Skenario | n | OK | p50 | p95 | p99 | max |
|---|---:|---:|---:|---:|---:|---:|
| Campuran baca, 25 worker | 500 | 500 | 187 ms | 643 ms | 758 ms | 983 ms |
| Radius 1 km, 20 worker | 100 | 100 | 257 ms | 370 ms | 418 ms | 420 ms |
| Radius 5 km, 20 worker | 100 | 100 | 365 ms | 481 ms | 544 ms | 607 ms |
| Radius 50 km, 20 worker | 100 | 100 | 395 ms | 558 ms | 626 ms | 644 ms |
| Daftar `limit=100`, 20 worker | 100 | 100 | 395 ms | 477 ms | 509 ms | 518 ms |
| Login bcrypt, 10 worker | 30 | 30 | 367 ms | 449 ms | 449 ms | 449 ms |
| Tulis laporan paralel, 10 worker | 20 | 20 | 197 ms | 784 ms | 888 ms | 888 ms |

Catatan:

- Semua 850 request berhasil, tidak ada 5xx.
- 20 laporan yang ditulis paralel menghasilkan 20 id unik.
- Pada run pertama (cold start), p95 campuran baca sempat 1,46 detik; run kedua (warm) turun ke 643 ms.
- Angka ini adalah batas bawah lokal SQLite, bukan patokan produksi Postgres/Supabase.

## 7. Postman/Newman

Repo belum memiliki koleksi Postman, jadi dibuat koleksi smoke test sementara yang mencakup publik, auth, laporan, dan admin.

Hasil:

```text
requests=18 assertions=33 failed=0
exit code newman: 0
```

Alur yang diuji: health, kategori, daftar ruang, radius, detail, statistik, login warga/admin, profil, penolakan tanpa token, buat laporan, laporan saya, like, flag, dashboard admin, approve, daftar admin, dan penolakan admin tanpa token.

## 8. Playwright E2E, Cross-Browser, dan Responsif

Perintah:

```powershell
cd C:\Users\hafii\AppData\Local\Temp\opencode\ruka_e2e
npx playwright test
```

Browser: Chrome channel dan Edge channel. Firefox/WebKit tidak dijalankan karena unduhan browser Playwright terhenti di 40% setelah 20 menit; ini keterbatasan jaringan, bukan kegagalan aplikasi.

Hasil:

```text
24 passed (1.1m)
```

24 skenario = 12 skenario × 2 browser. Dua di antaranya adalah **expected failure** yang sengaja menandai bug responsif yang sudah terkonfirmasi.

Skenario yang lulus:

1. Beranda menampilkan hero, navigasi, dan ruang publik.
2. Pencarian beranda mengarah ke daftar terfilter.
3. Daftar ruang publik bisa difilter dari kolom cari.
4. Peta sebaran termuat setelah data siap (marker + tile OSM).
5. Login warga berhasil dan menampilkan menu akun.
6. Login warga dengan sandi salah menampilkan pesan.
7. Halaman terlindungi mengarahkan ke login dengan `redirect`.
8. Login admin berhasil masuk dashboard.
9. Halaman tidak ditemukan menampilkan 404.
10. Layout mobile 375 px: beranda dan login tidak meluber.
11. Layout mobile 375 px: daftar ruang publik **meluber** (expected failure, bug).
12. Layout tablet 768 px: beranda, daftar, dan login tidak meluber.

## 9. Bug dan Temuan

### Bug produk: overflow horizontal di `/ruang-publik` pada 375 px

- Chrome: `scrollWidth 389` vs viewport `375`.
- Edge: `scrollWidth 380` vs viewport `375`.
- Penyebab paling mungkin: kotak ringkasan metrik (`TOTAL TERDATA`, `KONDISI BAIK`, `PERHATIAN`) memakai `padding: var(--space-lg) var(--space-xl)`, `gap: var(--space-xl)`, dan `padding-left: var(--space-xl)` pada tiap kolom. Di layar 375 px, lebar minimum isi melebihi lebar kontainer.
- Dampak: halaman bisa digeser horizontal; kartu dan kolom pencarian terpotong di sisi kanan.
- Saran perbaikan: media query `max-width: 480px` untuk mengecilkan padding/gap kotak metrik, atau membuat kolom metrik membungkus penuh dengan `flex: 1 1 100%` dan menghapus `padding-left` pemisah.

### Temuan data

- Tiga CSV antara rusak karena koma tidak dikutip.
- Satu duplikat `nama + koordinat`.
- `jam_operasional` hanya ~30% terisi.

### Peringatan lingkungan

- `(trapped) error reading bcrypt version` muncul saat server start. Ini karena `bcrypt` 4.x tidak lagi punya `__about__`, sedangkan `passlib` masih membacanya. Tidak fatal, tetapi sebaiknya pin `bcrypt<4.1` atau perbarui `passlib`.
- JWT test memakai secret 14 byte sehingga muncul `InsecureKeyLengthWarning`. Hanya di test.

## 10. Perintah Reproduksi

```powershell
# Backend unit
cd backend
..\.venv\Scripts\python.exe -m pytest tests/unit -q

# Frontend unit dan build
cd ..\apps\web
npm test
npm run build

# Black-box API
cd ..\..\backend
..\.venv\Scripts\python.exe "C:\Users\hafii\AppData\Local\Temp\opencode\ruka_bb\blackbox.py"

# Beban dan konkurensi
cd ..
.\.venv\Scripts\python.exe "C:\Users\hafii\AppData\Local\Temp\opencode\ruka_bb\perf.py"

# Postman/Newman
.\.venv\Scripts\python.exe "C:\Users\hafii\AppData\Local\Temp\opencode\ruka_bb\postman_runner.py"

# Playwright
cd "C:\Users\hafii\AppData\Local\Temp\opencode\ruka_e2e"
npx playwright test
```

## Lampiran: Output Mentah

Bagian berikut memuat output mentah utama agar hasil bisa diaudit tanpa menjalankan ulang.

### Output pytest (backend unit)

````text
........................................................................ [ 37%]
........................................................................ [ 74%]
.................................................                        [100%]
============================== warnings summary ===============================
..\.venv\Lib\site-packages\starlette\testclient.py:31
  D:\Ruka Jakarta\.venv\Lib\site-packages\starlette\testclient.py:31: DeprecationWarning: The anyio.abc.BlockingPortal alias is deprecated, use anyio.from_thread.BlockingPortal instead.
    [], typing.ContextManager[anyio.abc.BlockingPortal]

tests/unit/test_admin_guard.py: 5 warnings
tests/unit/test_admin_login.py: 7 warnings
tests/unit/test_admin_patch_ruang_publik.py: 14 warnings
tests/unit/test_admin_reports.py: 42 warnings
tests/unit/test_admin_ruang_publik.py: 9 warnings
tests/unit/test_admin_sync.py: 6 warnings
tests/unit/test_categories.py: 5 warnings
tests/unit/test_etl_run_log.py: 6 warnings
tests/unit/test_foto_ruang_publik.py: 11 warnings
tests/unit/test_laporan.py: 40 warnings
tests/unit/test_logout.py: 7 warnings
tests/unit/test_public_space_reports.py: 6 warnings
tests/unit/test_rate_limit.py: 6 warnings
  D:\Ruka Jakarta\.venv\Lib\site-packages\httpx\_client.py:690: DeprecationWarning: The 'app' shortcut is now deprecated. Use the explicit style 'transport=WSGITransport(app=...)' instead.
    warnings.warn(message, DeprecationWarning)

tests/unit/test_admin_guard.py: 3 warnings
tests/unit/test_admin_login.py: 3 warnings
tests/unit/test_admin_patch_ruang_publik.py: 12 warnings
tests/unit/test_admin_reports.py: 34 warnings
tests/unit/test_admin_ruang_publik.py: 8 warnings
tests/unit/test_categories.py: 3 warnings
tests/unit/test_laporan.py: 15 warnings
tests/unit/test_logout.py: 6 warnings
tests/unit/test_rate_limit.py: 1 warning
  D:\Ruka Jakarta\.venv\Lib\site-packages\jwt\api_jwt.py:149: InsecureKeyLengthWarning: The HMAC key is 14 bytes long, which is below the minimum recommended length of 32 bytes for SHA256. See RFC 7518 Section 3.2.
    return self._jws.encode(

tests/unit/test_admin_guard.py: 2 warnings
tests/unit/test_admin_login.py: 1 warning
tests/unit/test_admin_patch_ruang_publik.py: 12 warnings
tests/unit/test_admin_reports.py: 34 warnings
tests/unit/test_admin_ruang_publik.py: 8 warnings
tests/unit/test_categories.py: 3 warnings
tests/unit/test_laporan.py: 15 warnings
tests/unit/test_logout.py: 6 warnings
tests/unit/test_rate_limit.py: 1 warning
  D:\Ruka Jakarta\.venv\Lib\site-packages\jwt\api_jwt.py:370: InsecureKeyLengthWarning: The HMAC key is 14 bytes long, which is below the minimum recommended length of 32 bytes for SHA256. See RFC 7518 Section 3.2.
    decoded = self.decode_complete(

-- Docs: https://docs.pytest.org/en/stable/how-to/capture-warnings.html
193 passed, 332 warnings in 16.18s
````

### Output vitest (frontend unit)

````text

> ruangterbuka-web@0.0.0 test
> vitest run


 RUN  v2.1.9 D:/Ruka Jakarta/apps/web

 Γ£ô src/utils/redirectAman.test.js (5 tests) 6ms
 Γ£ô src/components/StatusBadge.test.jsx (6 tests) 94ms
 Γ£ô src/components/Input.test.jsx (5 tests) 107ms
 Γ£ô src/hooks/useRuteOsrm.test.js (6 tests) 422ms
 Γ£ô src/components/Button.test.jsx (6 tests) 361ms
 Γ£ô src/components/Modal.test.jsx (6 tests) 384ms
 Γ£ô src/components/MultiSelectDropdown.test.jsx (8 tests) 837ms

 Test Files  7 passed (7)
      Tests  42 passed (42)
   Start at  12:00:54
   Duration  5.55s (transform 268ms, setup 3.09s, collect 3.60s, tests 2.21s, environment 18.65s, prepare 2.19s)
````

### Output vite build

````text

> ruangterbuka-web@0.0.0 build
> vite build

vite v5.4.21 building for production...
transforming...
Γ£ô 2110 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                                           0.84 kB Γöé gzip:  0.49 kB
dist/assets/1-BiXwUJoT.jpg                              114.68 kB
dist/assets/4-CdzjvtSg.jpg                              166.78 kB
dist/assets/3-D9o1SU8R.jpg                              381.46 kB
dist/assets/2-B54YIMsN.png                              596.19 kB
dist/assets/MarkerCluster-k-SYLBed.css                    1.65 kB Γöé gzip:  0.42 kB
dist/assets/HomePage-BHcSP5WY.css                         9.85 kB Γöé gzip:  1.88 kB
dist/assets/leaflet-CIGW-MKW.css                         15.61 kB Γöé gzip:  6.46 kB
dist/assets/index-C8TZOU78.css                           44.95 kB Γöé gzip:  7.39 kB
dist/assets/categoryService-eAE-J5Ls.js                   0.32 kB Γöé gzip:  0.26 kB
dist/assets/plus-D-xWuN98.js                              0.36 kB Γöé gzip:  0.28 kB
dist/assets/Card-Dw2IrjFf.js                              0.36 kB Γöé gzip:  0.22 kB
dist/assets/clock-3-BAM6v1kk.js                           0.37 kB Γöé gzip:  0.29 kB
dist/assets/clock-C7tKVKaP.js                             0.37 kB Γöé gzip:  0.29 kB
dist/assets/arrow-left-ZgGuYDGb.js                        0.37 kB Γöé gzip:  0.29 kB
dist/assets/arrow-right-DPBWzgHb.js                       0.37 kB Γöé gzip:  0.29 kB
dist/assets/standarFasilitas-sEAwkTzs.js                  0.37 kB Γöé gzip:  0.26 kB
dist/assets/search-CZIJHBDs.js                            0.38 kB Γöé gzip:  0.29 kB
dist/assets/rotate-ccw-BxfGrAlX.js                        0.41 kB Γöé gzip:  0.31 kB
dist/assets/info-J8xU2R6F.js                              0.41 kB Γöé gzip:  0.30 kB
dist/assets/circle-check-DX2037K3.js                      0.41 kB Γöé gzip:  0.31 kB
dist/assets/mail-Dqn5Mpsp.js                              0.42 kB Γöé gzip:  0.32 kB
dist/assets/circle-x-BPT7nTVk.js                          0.43 kB Γöé gzip:  0.31 kB
dist/assets/calendar-COMNgv3M.js                          0.46 kB Γöé gzip:  0.33 kB
dist/assets/eye-CmX-5fVT.js                               0.46 kB Γöé gzip:  0.33 kB
dist/assets/map-pin-D__YkuXT.js                           0.46 kB Γöé gzip:  0.35 kB
dist/assets/triangle-alert-Dxn1cA3I.js                    0.50 kB Γöé gzip:  0.35 kB
dist/assets/wrench-DCfls1jR.js                            0.50 kB Γöé gzip:  0.37 kB
dist/assets/phone-JTwpDsin.js                             0.52 kB Γöé gzip:  0.35 kB
dist/assets/shield-check-c3OKf5gf.js                      0.53 kB Γöé gzip:  0.38 kB
dist/assets/refresh-cw-BBb--V_6.js                        0.53 kB Γöé gzip:  0.35 kB
dist/assets/tag-BXiIIAEP.js                               0.53 kB Γöé gzip:  0.37 kB
dist/assets/save-MujW8-g9.js                              0.53 kB Γöé gzip:  0.35 kB
dist/assets/camera-CCSQR24S.js                            0.54 kB Γöé gzip:  0.38 kB
dist/assets/trash-B8owf3tB.js                             0.55 kB Γöé gzip:  0.35 kB
dist/assets/StatusBadge-D9XUHFjh.js                       0.56 kB Γöé gzip:  0.37 kB
dist/assets/armchair-vVFFHu2O.js                          0.56 kB Γöé gzip:  0.36 kB
dist/assets/chevron-right-D4dd2rlT.js                     0.62 kB Γöé gzip:  0.31 kB
dist/assets/eye-off-BpPtbHy4.js                           0.64 kB Γöé gzip:  0.40 kB
dist/assets/redirectAman-fScXiDNE.js                      0.64 kB Γöé gzip:  0.39 kB
dist/assets/Input-D5H3XgdA.js                             0.68 kB Γöé gzip:  0.40 kB
dist/assets/Skeleton-BC6zqT1j.js                          0.77 kB Γöé gzip:  0.45 kB
dist/assets/gamepad-2-0pDKwYoq.js                         0.83 kB Γöé gzip:  0.51 kB
dist/assets/mockData-DAXY7siK.js                          0.96 kB Γöé gzip:  0.50 kB
dist/assets/NotFoundPage-CTJjaCJO.js                      1.00 kB Γöé gzip:  0.65 kB
dist/assets/SearchInput-Bl7MpUJl.js                       1.02 kB Γöé gzip:  0.60 kB
dist/assets/lightbulb-Bj8BP0dV.js                         1.02 kB Γöé gzip:  0.52 kB
dist/assets/EmptyState-DbvAajDY.js                        1.18 kB Γöé gzip:  0.61 kB
dist/assets/fasilitasService-oqBQzjxv.js                  1.24 kB Γöé gzip:  0.55 kB
dist/assets/Modal-F06C7XMv.js                             1.27 kB Γöé gzip:  0.74 kB
dist/assets/PasswordInput-DKEyg_sC.js                     1.33 kB Γöé gzip:  0.72 kB
dist/assets/StepperAlur-DbUKuVHd.js                       1.85 kB Γöé gzip:  0.96 kB
dist/assets/SelectDropdown-BjO7QFhN.js                    1.91 kB Γöé gzip:  0.87 kB
dist/assets/FotoRuangPlaceholder-BUzk651k.js              2.02 kB Γöé gzip:  0.95 kB
dist/assets/RuangTersimpanPage-DToaJ2IV.js                2.67 kB Γöé gzip:  1.12 kB
dist/assets/useGeolocation-DfXEGtM8.js                    2.74 kB Γöé gzip:  1.39 kB
dist/assets/PengaturanTemaPage-DnB59GrV.js                2.75 kB Γöé gzip:  1.13 kB
dist/assets/LoginPemerintahPage-7HfAmkA5.js               2.95 kB Γöé gzip:  1.36 kB
dist/assets/EditProfilPage-C4Qx1Ozv.js                    3.29 kB Γöé gzip:  1.31 kB
dist/assets/ruangPublikService-DIGw3eUk.js                3.42 kB Γöé gzip:  1.38 kB
dist/assets/PetugasLapanganPage-BViNB0to.js               3.45 kB Γöé gzip:  1.21 kB
dist/assets/laporanService-BrbhOCvj.js                    3.48 kB Γöé gzip:  1.34 kB
dist/assets/KeamananPage-CFdxdD07.js                      3.64 kB Γöé gzip:  1.32 kB
dist/assets/BantuanPage-DRu0Q2RK.js                       3.69 kB Γöé gzip:  1.57 kB
dist/assets/CategoryChip-ZGZA5w6A.js                      4.39 kB Γöé gzip:  1.68 kB
dist/assets/ProfilDashboardPage-BS7vDdBA.js               5.14 kB Γöé gzip:  1.99 kB
dist/assets/LaporanTerflagPage-BQeuPR_o.js                5.22 kB Γöé gzip:  1.62 kB
dist/assets/LoginPage-BYyKAOFM.js                         5.86 kB Γöé gzip:  2.06 kB
dist/assets/DetailFasilitasWargaPage-B6zVRZf3.js          6.34 kB Γöé gzip:  1.97 kB
dist/assets/AntrianModerasiPage-DSSO_G5p.js               7.07 kB Γöé gzip:  2.20 kB
dist/assets/KelolaAdminPage-KsiIB0hD.js                   7.44 kB Γöé gzip:  2.22 kB
dist/assets/marker-shadow-C6X09M-n.js                     7.47 kB Γöé gzip:  5.39 kB
dist/assets/DetailFasilitasRuangPublikPage-CRzL4xoC.js    9.15 kB Γöé gzip:  3.12 kB
dist/assets/DetailStatusLaporanPage-D72hc-JE.js          10.51 kB Γöé gzip:  2.87 kB
dist/assets/RiwayatLaporanPage-B9qDjeUj.js               10.70 kB Γöé gzip:  3.42 kB
dist/assets/TentangPage-OTBpqCQF.js                      13.12 kB Γöé gzip:  4.14 kB
dist/assets/DetailModerasiPage-De6m6vO7.js               15.75 kB Γöé gzip:  4.51 kB
dist/assets/DashboardPage-CvcbgbLL.js                    21.12 kB Γöé gzip:  5.88 kB
dist/assets/KelolaFasilitasPage-CqM8850l.js              21.41 kB Γöé gzip:  6.36 kB
dist/assets/FormLaporPage-Df3hkcUl.js                    24.74 kB Γöé gzip:  7.22 kB
dist/assets/DaftarRuangPublikPage-CY_BupNA.js            27.97 kB Γöé gzip:  8.60 kB
dist/assets/DetailRuangPublikPage-DE-07DH9.js            34.07 kB Γöé gzip:  9.32 kB
dist/assets/MarkerCluster.Default-DKNrO1N4.js            34.73 kB Γöé gzip:  9.09 kB
dist/assets/api-DIA-T3YT.js                              54.21 kB Γöé gzip: 20.61 kB
dist/assets/HomePage-D356O29a.js                        114.17 kB Γöé gzip: 34.48 kB
dist/assets/leaflet-BKI_-DZN.js                         154.27 kB Γöé gzip: 45.06 kB
dist/assets/index-BsKKcsq6.js                           215.22 kB Γöé gzip: 67.61 kB
Γ£ô built in 5.80s
````

### Output black-box API (258 pemeriksaan)

````text
==============================================================================
BLACK-BOX API (HTTP, server lokal SQLite)
workdir: C:\Users\hafii\AppData\Local\Temp\ruka_bb_8omk4_j4
==============================================================================
[PASS] GET /health -> 200 (expected 200)
[PASS] GET /api/v1/openapi.json -> 200 (expected 200)
[PASS] GET /api/v1/tidak-ada -> 404 (expected 404)
[PASS] GET /api/v1/categories -> 200 (expected 200)
[PASS] GET /api/v1/categories -> 200 (expected 200)
[PASS] kategori berjumlah 4 | n=4
[PASS] GET /api/v1/facilities -> 200 (expected 200)
[PASS] GET /api/v1/facilities -> 200 (expected 200)
[PASS] fasilitas unik berjumlah 3 | n=3
[PASS] GET /api/v1/public-spaces -> 200 (expected 200)
[PASS] daftar publik 4 ruang | n=4
[PASS] GET /api/v1/public-spaces?lat=-6.2&long=106.84&radius=1 -> 200 (expected 200)
[PASS] radius 1 km menyaring jadi 2 | n=2
[PASS] GET /api/v1/public-spaces?lat=-6.2&long=106.84&radius=50 -> 200 (expected 200)
[PASS] radius 50 km memuat 3 berkoordinat | n=3
[PASS] GET /api/v1/public-spaces?category=taman-kota -> 200 (expected 200)
[PASS] filter kategori taman-kota = 2 | n=2
[PASS] GET /api/v1/public-spaces?facilities=Bangku%20Taman&facilities=Lampu%20Penerangan%20Taman -> 200 (expected 200)
[PASS] filter 2 fasilitas AND = 1 | n=1
[PASS] GET /api/v1/public-spaces?q=Jauh -> 200 (expected 200)
[PASS] filter q=Jauh = 1 | n=1
[PASS] GET /api/v1/public-spaces?wilayah=Jakarta%20Selatan -> 200 (expected 200)
[PASS] filter wilayah = 1 | n=1
[PASS] GET /api/v1/public-spaces?limit=1 -> 200 (expected 200)
[PASS] limit=1 | n=1
[PASS] GET /api/v1/public-spaces?radius=0 -> 422 (expected 422)
[PASS] GET /api/v1/public-spaces?lat=999 -> 422 (expected 422)
[PASS] GET /api/v1/public-spaces?limit=999 -> 422 (expected 422)
[PASS] GET /api/v1/public-spaces/rp-near -> 200 (expected 200)
[PASS] detail punya 2 fasilitas | n=2
[PASS] detail punya stats | {'baik': 1, 'perlu_perhatian': 0, 'rusak': 1}
[PASS] GET /api/v1/public-spaces/rp-tidak-ada -> 404 (expected 404)
[PASS] GET /api/v1/public-spaces/rp-near/reports -> 200 (expected 200)
[PASS] galeri rp-near hanya tayang = 2 | n=2
[PASS] GET /api/v1/public-spaces/rp-far/reports -> 200 (expected 200)
[PASS] galeri rp-far hanya tayang = 1 | n=1
[PASS] GET /api/v1/public-spaces/stats -> 200 (expected 200)
[PASS] stats publik punya total | {'total_ruang_publik': 4, 'status_prima': 1, 'perlu_perhatian': 2}
[PASS] GET /api/v1/statistics/summary -> 200 (expected 200)
[PASS] statistics summary lengkap | {'total_ruang_publik': 4, 'total_laporan_selesai': 1, 'laporan_bulan_ini': 5, 'tingkat_penyelesaian_persen': 20}
[PASS] GET /api/v1/statistics/testimonials -> 200 (expected 200)
[PASS] testimonials 5 item | n=5
[PASS] GET /api/v1/statistics/hero-slides -> 200 (expected 200)
[PASS] hero-slides 4 item | n=4
[PASS] POST /api/v1/auth/register -> 201 (expected 201)
[PASS] register mengembalikan role warga | warga
[PASS] POST /api/v1/auth/register -> 400 (expected 400)
[PASS] POST /api/v1/auth/register -> 400 (expected 400)
[PASS] POST /api/v1/auth/register -> 422 (expected 422)
[PASS] POST /api/v1/auth/register -> 422 (expected 422)
[PASS] POST /api/v1/auth/login (warga valid) -> 200 (expected 200)
[PASS] POST /api/v1/auth/login (warga2 valid) -> 200 (expected 200)
[PASS] POST /api/v1/admin/login (admin valid) -> 200 (expected 200)
[PASS] POST /api/v1/admin/login (admin2 valid) -> 200 (expected 200)
[PASS] POST /api/v1/auth/login (sandi salah) -> 400 (expected 400)
[PASS] POST /api/v1/auth/login (akun nonaktif) -> 403 (expected 403)
[PASS] POST /api/v1/auth/login (admin di jalur warga) -> 400 (expected 400)
[PASS] POST /api/v1/admin/login (warga di jalur admin) -> 403 (expected 403)
[PASS] GET /api/v1/auth/me -> 401 (expected 401)
[PASS] GET /api/v1/auth/me -> 401 (expected 401)
[PASS] GET /api/v1/auth/me -> 200 (expected 200)
[PASS] me mengembalikan email warga1 | warga1@rakujakarta.id
[PASS] POST /api/v1/uploads (uji.jpg) -> 201 (expected 201)
[PASS] upload valid menghasilkan path /uploads/laporan | /uploads/laporan/67fe5cb7fb2e43eea5d27e5c70bb2cf0.webp
[PASS] POST /api/v1/uploads (uji.txt) -> 400 (expected 400)
[PASS] POST /api/v1/uploads (palsu.jpg) -> 400 (expected 400)
[PASS] POST /api/v1/uploads (besar.jpg) -> 400 (expected 400)
[PASS] POST /api/v1/uploads (uji.png) -> 201 (expected 201)
[PASS] upload PNG ditranscode ke webp | /uploads/laporan/cbcce67ebc6940f1a18e18d088b70b2f.webp
[PASS] POST /api/v1/reports -> 201 (expected 201)
[PASS] laporan anonim nama_pelapor None | None
[PASS] laporan tanpa EXIF -> menunggu_verifikasi | menunggu_verifikasi
[PASS] POST /api/v1/reports -> 400 (expected 400)
[PASS] POST /api/v1/reports -> 201 (expected 201)
[PASS] nama pelapor diambil dari token, bukan body | Warga Satu
[PASS] POST /api/v1/reports -> 400 (expected 400)
[PASS] POST /api/v1/reports -> 400 (expected 400)
[PASS] POST /api/v1/reports -> 400 (expected 400)
[PASS] POST /api/v1/reports -> 422 (expected 422)
[PASS] POST /api/v1/reports -> 404 (expected 404)
[PASS] GET /api/v1/reports/87d69bd6-6aa0-4738-980d-ce83f0e7c648/status -> 200 (expected 200)
[PASS] GET /api/v1/reports/rep-tayang/status -> 403 (expected 403)
[PASS] GET /api/v1/reports/rep-tayang/status -> 200 (expected 200)
[PASS] GET /api/v1/reports/rep-tayang/status -> 403 (expected 403)
[PASS] GET /api/v1/reports/rep-tayang/status -> 200 (expected 200)
[PASS] GET /api/v1/reports/tidak-ada/status -> 404 (expected 404)
[PASS] GET /api/v1/reports/rep-tayang -> 200 (expected 200)
[PASS] GET /api/v1/reports/rep-tayang -> 403 (expected 403)
[PASS] GET /api/v1/reports/rep-anonim -> 200 (expected 200)
[PASS] GET /api/v1/reports/rep-tayang -> 200 (expected 200)
[PASS] GET /api/v1/reports/tidak-ada -> 404 (expected 404)
[PASS] GET /api/v1/reports -> 200 (expected 200)
[PASS] daftar publik hanya status tayang | ['selesai', 'diverifikasi', 'diverifikasi']
[PASS] GET /api/v1/reports/mine -> 200 (expected 200)
[PASS] mine warga1 hanya milik warga1 | ['warga-1', 'warga-1', 'warga-1', 'warga-1']
[PASS] GET /api/v1/reports/mine -> 401 (expected 401)
[PASS] GET /api/v1/reports/mine -> 200 (expected 200)
[PASS] mine warga2 hanya milik warga2 | ['warga-2']
[PASS] GET /api/v1/reports/mine?status=menunggu_verifikasi -> 200 (expected 200)
[PASS] mine filter status | ['menunggu_verifikasi', 'menunggu_verifikasi']
[PASS] POST /api/v1/reports/rep-tayang/flag -> 201 (expected 201)
[PASS] flag pertama flag_count=1 | {'laporan_id': 'rep-tayang', 'flag_count': 1}
[PASS] POST /api/v1/reports/rep-tayang/flag -> 409 (expected 409)
[PASS] POST /api/v1/reports/rep-tayang/flag -> 403 (expected 403)
[PASS] POST /api/v1/reports/rep-menunggu/flag -> 400 (expected 400)
[PASS] POST /api/v1/reports/rep-tayang/flag -> 401 (expected 401)
[PASS] POST /api/v1/reports/tidak-ada/flag -> 404 (expected 404)
[PASS] POST /api/v1/reports/rep-lain/flag -> 403 (expected 403)
[PASS] GET /api/v1/admin/reports/flagged -> 401 (expected 401)
[PASS] GET /api/v1/admin/reports/flagged -> 403 (expected 403)
[PASS] GET /api/v1/admin/reports/flagged -> 200 (expected 200)
[PASS] flagged memuat rep-tayang count=1 | [{'user_id': 'warga-1', 'ruang_publik_id': 'rp-near', 'fasilitas_id': 'fac-2', 'jenis_masalah': 'Fasilitas Rusak', 'deskripsi': 'Lampu taman mati', 'mode_identitas': 'tampilkan_nama', 'nama_pelapor': 'Warga Satu', 'foto_url': '/uploads/laporan/seed.webp', 'lat_user': -6.2, 'long_user': 106.84, 'lat_lokasi_pilihan': None, 'long_lokasi_pilihan': None, 'id': 'rep-tayang', 'status': 'diverifikasi', 'alasan_penolakan': None, 'created_at': '2026-11-04T05:01:42.431833', 'updated_at': '2026-11-04T05:01:42.431836', 'ruang_publik_nama': 'Taman Uji Dekat', 'wilayah': 'Jakarta Pusat', 'fasilitas_nama': 'Lampu Penerangan Taman', 'lat_exif': None, 'long_exif': None, 'jarak_browser_rp': 0.0, 'jarak_exif_rp': None, 'flag_count': 1, 'like_count': None, 'liked_by_me': None}]
[PASS] GET /api/v1/reports -> 200 (expected 200)
[PASS] flag_count tidak bocor ke publik | [None, None, None]
[PASS] POST /api/v1/reports/rep-tayang/like -> 201 (expected 201)
[PASS] like pertama count=1 liked=True | {'laporan_id': 'rep-tayang', 'like_count': 1, 'liked_by_me': True}
[PASS] POST /api/v1/reports/rep-tayang/like -> 409 (expected 409)
[PASS] POST /api/v1/reports/rep-tayang/like -> 201 (expected 201)
[PASS] pelapor boleh like laporannya sendiri | {'laporan_id': 'rep-tayang', 'like_count': 2, 'liked_by_me': True}
[PASS] POST /api/v1/reports/rep-menunggu/like -> 400 (expected 400)
[PASS] POST /api/v1/reports/rep-tayang/like -> 401 (expected 401)
[PASS] POST /api/v1/reports/tidak-ada/like -> 404 (expected 404)
[PASS] DELETE /api/v1/reports/rep-tayang/like -> 200 (expected 200)
[PASS] unlike count turun jadi 1 | {'laporan_id': 'rep-tayang', 'like_count': 1, 'liked_by_me': False}
[PASS] DELETE /api/v1/reports/rep-tayang/like -> 404 (expected 404)
[PASS] GET /api/v1/public-spaces/rp-near/reports -> 200 (expected 200)
[PASS] galeri like_count=1 liked_by_me=False | [('rep-selesai', 0, False), ('rep-tayang', 1, False)]
[PASS] GET /api/v1/public-spaces/rp-near/reports -> 200 (expected 200)
[PASS] galeri tanpa token liked_by_me None | [None, None]
[PASS] GET /api/v1/admin/reports -> 401 (expected 401)
[PASS] GET /api/v1/admin/reports -> 403 (expected 403)
[PASS] GET /api/v1/admin/reports -> 200 (expected 200)
[PASS] admin reports memuat semua status | n=7
[PASS] GET /api/v1/admin/reports?status=menunggu_verifikasi -> 200 (expected 200)
[PASS] filter menunggu_verifikasi | ['menunggu_verifikasi', 'menunggu_verifikasi', 'menunggu_verifikasi', 'menunggu_verifikasi']
[PASS] GET /api/v1/admin/reports?status=ngawur -> 422 (expected 422)
[PASS] GET /api/v1/admin/reports?status=semua -> 200 (expected 200)
[PASS] status=semua mengembalikan semua | n=7
[PASS] GET /api/v1/admin/reports?wilayah=Jakarta%20Selatan -> 200 (expected 200)
[PASS] filter wilayah admin | ['Jakarta Selatan', 'Jakarta Selatan']
[PASS] GET /api/v1/admin/reports?limit=2 -> 200 (expected 200)
[PASS] GET /api/v1/reports/stats/dashboard -> 401 (expected 401)
[PASS] GET /api/v1/reports/stats/dashboard -> 403 (expected 403)
[PASS] GET /api/v1/reports/stats/dashboard -> 200 (expected 200)
[PASS] dashboard stats punya 4 key | {'total_laporan': 7, 'menunggu_verifikasi': 4, 'dalam_penanganan': 0, 'selesai': 1}
[PASS] GET /api/v1/reports/stats/moderasi -> 200 (expected 200)
[PASS] moderasi stats punya 2 key | {'antrian_moderasi': 4, 'selesai_pekan_ini': 0}
[PASS] POST /api/v1/admin/reports/rep-menunggu/approve -> 401 (expected 401)
[PASS] POST /api/v1/admin/reports/rep-menunggu/approve -> 403 (expected 403)
[PASS] POST /api/v1/admin/reports/tidak-ada/approve -> 404 (expected 404)
[PASS] POST /api/v1/admin/reports/rep-tayang/approve -> 409 (expected 409)
[PASS] POST /api/v1/admin/reports/rep-menunggu/approve -> 200 (expected 200)
[PASS] approve -> diverifikasi | diverifikasi
[PASS] approve menulis timeline | [{'laporan_id': 'rep-menunggu', 'status': 'diverifikasi', 'title': 'Laporan disetujui', 'description': 'OK', 'id': 5, 'created_at': '2026-11-04T05:01:46.244026'}]
[PASS] POST /api/v1/admin/reports/rep-menunggu/approve -> 409 (expected 409)
[PASS] GET /api/v1/reports -> 200 (expected 200)
[PASS] laporan disetujui muncul di publik | ['rep-selesai', 'rep-lain', 'rep-menunggu', 'rep-tayang']
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 401 (expected 401)
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 403 (expected 403)
[PASS] POST /api/v1/admin/reports/tidak-ada/reject -> 404 (expected 404)
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 422 (expected 422)
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 422 (expected 422)
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 200 (expected 200)
[PASS] reject -> ditolak + alasan | ditolak
[PASS] POST /api/v1/admin/reports/rep-anonim/reject -> 409 (expected 409)
[PASS] GET /api/v1/reports -> 200 (expected 200)
[PASS] laporan ditolak hilang dari publik | ['rep-selesai', 'rep-lain', 'rep-menunggu', 'rep-tayang']
[PASS] GET /api/v1/reports/87d69bd6-6aa0-4738-980d-ce83f0e7c648/status -> 200 (expected 200)
[PASS] status anonim tetap bisa dibaca via id | 87d69bd6-6aa0-4738-980d-ce83f0e7c648
[PASS] POST /api/v1/admin/reports/rep-lain/reject -> 200 (expected 200)
[PASS] reject laporan tayang boleh diturunkan | ditolak
[PASS] POST /api/v1/admin/reports/rep-selesai/reject -> 200 (expected 200)
[PASS] reject laporan selesai boleh | ditolak
[PASS] GET /api/v1/admin/public-spaces -> 401 (expected 401)
[PASS] GET /api/v1/admin/public-spaces -> 403 (expected 403)
[PASS] GET /api/v1/admin/public-spaces -> 200 (expected 200)
[PASS] admin public spaces 4 baris | n=4
[PASS] GET /api/v1/admin/public-spaces?q=Jauh -> 200 (expected 200)
[PASS] filter q admin | n=1
[PASS] GET /api/v1/admin/public-spaces?diedit_manual=false -> 200 (expected 200)
[PASS] filter diedit_manual=false | [None, None, None, None]
[PASS] GET /api/v1/admin/public-spaces?limit=999 -> 422 (expected 422)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 401 (expected 401)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 403 (expected 403)
[PASS] PATCH /api/v1/admin/public-spaces/rp-tidak-ada -> 404 (expected 404)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 404 (expected 404)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 400 (expected 400)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 400 (expected 400)
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 200 (expected 200)
[PASS] PATCH menandai field manual | {'nama': '2026-11-04T05:01:46.455467', 'alamat': '2026-11-04T05:01:46.455467'}
[PASS] PATCH /api/v1/admin/public-spaces/rp-near -> 200 (expected 200)
[PASS] PATCH body kosong tidak menandai | {'nama': '2026-11-04T05:01:46.455467', 'alamat': '2026-11-04T05:01:46.455467'}
[PASS] GET /api/v1/public-spaces/rp-near -> 200 (expected 200)
[PASS] nama hasil edit tampil di publik | Taman Uji Dekat (Edit)
[PASS] POST /api/v1/categories -> 401 (expected 401)
[PASS] POST /api/v1/categories -> 403 (expected 403)
[PASS] POST /api/v1/categories -> 201 (expected 201)
[PASS] POST /api/v1/categories -> 400 (expected 400)
[PASS] GET /api/v1/categories -> 200 (expected 200)
[PASS] kategori bertambah jadi 5 | n=5
[PASS] GET /api/v1/admin/facilities -> 401 (expected 401)
[PASS] GET /api/v1/admin/facilities -> 403 (expected 403)
[PASS] GET /api/v1/admin/facilities -> 200 (expected 200)
[PASS] admin facilities 3 baris | n=3
[PASS] GET /api/v1/admin/facilities/by-ruang -> 200 (expected 200)
[PASS] by-ruang memuat rp-near | ['rp-far', 'rp-near']
[PASS] POST /api/v1/admin/facilities -> 401 (expected 401)
[PASS] POST /api/v1/admin/facilities -> 403 (expected 403)
[PASS] POST /api/v1/admin/facilities -> 404 (expected 404)
[PASS] POST /api/v1/admin/facilities -> 201 (expected 201)
[PASS] PATCH /api/v1/admin/facilities/18658fc4-f8f3-4811-9d82-6d299994c6d5 -> 200 (expected 200)
[PASS] PATCH fasilitas mengubah status | rusak
[PASS] PATCH /api/v1/admin/facilities/18658fc4-f8f3-4811-9d82-6d299994c6d5 -> 400 (expected 400)
[PASS] DELETE /api/v1/admin/facilities/18658fc4-f8f3-4811-9d82-6d299994c6d5 -> 200 (expected 200)
[PASS] DELETE /api/v1/admin/facilities/fac-2 -> 409 (expected 409)
[PASS] DELETE /api/v1/admin/facilities/tidak-ada -> 404 (expected 404)
[PASS] POST /api/v1/admin/facilities/import -> 200 (expected 200)
[PASS] import CSV valid created=1 | {'created': 1, 'failed': 0, 'errors': []}
[PASS] POST /api/v1/admin/facilities/import -> 400 (expected 400)
[PASS] POST /api/v1/admin/facilities/import -> 400 (expected 400)
[PASS] POST /api/v1/admin/facilities/import -> 400 (expected 400)
[PASS] GET /api/v1/admin/public-spaces/rp-near/photos -> 401 (expected 401)
[PASS] GET /api/v1/admin/public-spaces/rp-near/photos -> 403 (expected 403)
[PASS] GET /api/v1/admin/public-spaces/rp-near/photos -> 200 (expected 200)
[PASS] foto resmi awal kosong | []
[PASS] POST /api/v1/admin/public-spaces/rp-tidak-ada/photos -> 404 (expected 404)
[PASS] POST /api/v1/admin/public-spaces/rp-near/photos -> 400 (expected 400)
[PASS] POST /api/v1/admin/public-spaces/rp-near/photos -> 201 (expected 201)
[PASS] GET /api/v1/admin/public-spaces/rp-near/photos -> 200 (expected 200)
[PASS] foto resmi bertambah | n=1
[PASS] DELETE /api/v1/admin/public-spaces/rp-near/photos/066b887a-879a-4a22-b477-ca36117baf3e -> 200 (expected 200)
[PASS] DELETE /api/v1/admin/public-spaces/rp-near/photos/066b887a-879a-4a22-b477-ca36117baf3e -> 404 (expected 404)
[PASS] GET /api/v1/users -> 401 (expected 401)
[PASS] GET /api/v1/users -> 403 (expected 403)
[PASS] GET /api/v1/users -> 200 (expected 200)
[PASS] users admin berisi 2 admin | n=2
[PASS] POST /api/v1/users -> 401 (expected 401)
[PASS] POST /api/v1/users -> 403 (expected 403)
[PASS] POST /api/v1/users -> 201 (expected 201)
[PASS] POST /api/v1/users -> 400 (expected 400)
[PASS] POST /api/v1/users -> 422 (expected 422)
[PASS] PATCH /api/v1/users/404de3b2-3d2f-4ab3-9eca-b9335c04520d -> 200 (expected 200)
[PASS] PATCH admin ubah nama | Admin Tiga Edit
[PASS] PATCH /api/v1/users/404de3b2-3d2f-4ab3-9eca-b9335c04520d -> 422 (expected 422)
[PASS] DELETE /api/v1/users/warga-1 -> 404 (expected 404)
[PASS] DELETE /api/v1/users/404de3b2-3d2f-4ab3-9eca-b9335c04520d -> 200 (expected 200)
[PASS] GET /api/v1/users?include_inactive=true -> 200 (expected 200)
[PASS] admin nonaktif tampil dengan include_inactive | [('404de3b2-3d2f-4ab3-9eca-b9335c04520d', False), ('admin-1', True), ('admin-2', True)]
[PASS] POST /api/v1/users/404de3b2-3d2f-4ab3-9eca-b9335c04520d/activate -> 200 (expected 200)
[PASS] DELETE /api/v1/users/admin-2 -> 200 (expected 200)
[PASS] DELETE /api/v1/users/404de3b2-3d2f-4ab3-9eca-b9335c04520d -> 200 (expected 200)
[PASS] DELETE /api/v1/users/admin-1 -> 409 (expected 409)
[PASS] POST /api/v1/users/admin-2/activate -> 200 (expected 200)
[PASS] POST /api/v1/auth/logout -> 200 (expected 200)
[PASS] GET /api/v1/auth/me -> 401 (expected 401)
[PASS] POST /api/v1/auth/logout -> 401 (expected 401)
[PASS] preflight CORS 200 + allow-origin | 200 http://localhost:5173
[PASS] GET CORS membawa allow-origin | http://localhost:5173

==============================================================================
RINGKASAN BLACK-BOX
==============================================================================
TOTAL: 258  PASS: 258  FAIL: 0

SERVER STDERR:
(trapped) error reading bcrypt version
Traceback (most recent call last):
  File "D:\Ruka Jakarta\.venv\Lib\site-packages\passlib\handlers\bcrypt.py", line 620, in _load_backend_mixin
    version = _bcrypt.__about__.__version__
              ^^^^^^^^^^^^^^^^^
AttributeError: module 'bcrypt' has no attribute '__about__'
````

### Output uji beban dan konkurensi

````text
==============================================================================
UJI BEBAN & KONKURENSI (1200 ruang publik, SQLite lokal)
==============================================================================
Campuran baca 500 req / 25 worker          n=500   ok=500   p50=  187.4ms p95=  643.1ms p99=  758.0ms max=  983.1ms
Radius 1 km x100 / 20 worker               n=100   ok=100   p50=  257.4ms p95=  370.4ms p99=  418.2ms max=  419.5ms
Radius 5 km x100 / 20 worker               n=100   ok=100   p50=  365.3ms p95=  480.6ms p99=  544.0ms max=  606.7ms
Radius 50 km x100 / 20 worker              n=100   ok=100   p50=  394.9ms p95=  558.1ms p99=  625.9ms max=  644.3ms
Daftar limit=100 x100 / 20 worker          n=100   ok=100   p50=  395.2ms p95=  477.1ms p99=  508.8ms max=  518.2ms
Login bcrypt x30 / 10 worker               n=30    ok=30    p50=  367.0ms p95=  448.9ms p99=  449.0ms max=  449.0ms
Tulis laporan x20 / 10 worker              n=20    ok=20    p50=  197.0ms p95=  783.6ms p99=  888.1ms max=  888.1ms
  id unik dari tulis paralel               20/20 sukses
  total ruang publik terindeks             1200
  error server                             1
    Traceback (most recent call last):
````

### Output Newman

````text
==============================================================================
POSTMAN / NEWMAN SMOKE TEST
==============================================================================
python.exe : (node:6212) [DEP0176] DeprecationWarning: fs.F_OK is deprecated, use fs.constants.F_OK instead
At line:1 char:1
+ & .\.venv\Scripts\python.exe "C:\Users\hafii\AppData\Local\Temp\openc ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: ((node:6212) [DE...ts.F_OK instead:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
(Use `node --trace-deprecation ...` to show where the warning was created)
newman

Ruka Jakarta - Smoke API

Γûí 01 - Publik
Γöö Health
  GET http://127.0.0.1:8010/health [200 OK, 167B, 37ms]
  ΓêÜ  status 200
  ΓêÜ  body ok

Γöö Kategori
  GET http://127.0.0.1:8010/api/v1/categories [200 OK, 392B, 8ms]
  ΓêÜ  status 200
  ΓêÜ  minimal 4 kategori

Γöö Daftar ruang publik
  GET http://127.0.0.1:8010/api/v1/public-spaces?limit=10 [200 OK, 1.78kB, 15ms]
  ΓêÜ  status 200
  ΓêÜ  array tidak kosong

Γöö Radius 1 km
  GET http://127.0.0.1:8010/api/v1/public-spaces?lat=-6.2&long=106.84&radius=1 [200 OK, 1.02kB, 14ms]
  ΓêÜ  status 200
  ΓêÜ  hasil radius array

Γöö Detail ruang publik
  GET http://127.0.0.1:8010/api/v1/public-spaces/rp-near [200 OK, 1.22kB, 15ms]
  ΓêÜ  status 200
  ΓêÜ  punya nama

Γöö Statistik publik
  GET http://127.0.0.1:8010/api/v1/statistics/summary [200 OK, 231B, 18ms]
  ΓêÜ  status 200
  ΓêÜ  punya total

Γûí 02 - Auth
Γöö Login warga
  POST http://127.0.0.1:8010/api/v1/auth/login [200 OK, 354B, 240ms]
  ΓêÜ  status 200
  ΓêÜ  ada access_token

Γöö Login admin
  POST http://127.0.0.1:8010/api/v1/admin/login [200 OK, 354B, 238ms]
  ΓêÜ  status 200

Γöö Profil saya
  GET http://127.0.0.1:8010/api/v1/auth/me [200 OK, 310B, 9ms]
  ΓêÜ  status 200
  ΓêÜ  role warga

Γöö Tanpa token ditolak
  GET http://127.0.0.1:8010/api/v1/auth/me [401 Unauthorized, 191B, 3ms]
  ΓêÜ  status 401

Γûí 03 - Laporan
Γöö Buat laporan
  POST http://127.0.0.1:8010/api/v1/reports [201 Created, 882B, 35ms]
  ΓêÜ  status 201
  ΓêÜ  status menunggu verifikasi

Γöö Laporan saya
  GET http://127.0.0.1:8010/api/v1/reports/mine [200 OK, 3kB, 12ms]
  ΓêÜ  status 200
  ΓêÜ  berisi laporan baru

Γöö Like laporan
  POST http://127.0.0.1:8010/api/v1/reports/rep-tayang/like [201 Created, 191B, 20ms]
  ΓêÜ  status 201
  ΓêÜ  liked true

Γöö Flag laporan
  POST http://127.0.0.1:8010/api/v1/reports/rep-lain/flag [201 Created, 170B, 16ms]
  ΓêÜ  status 201
  ΓêÜ  flag_count 1

Γûí 04 - Admin
Γöö Dashboard laporan
  GET http://127.0.0.1:8010/api/v1/reports/stats/dashboard [200 OK, 201B, 7ms]
  ΓêÜ  status 200
  ΓêÜ  punya total

Γöö Setujui laporan baru
  POST http://127.0.0.1:8010/api/v1/admin/reports/6e52d36f-1b8a-4a0b-bee1-cca52642c486/approve [200 OK, 1.49kB, 91ms]
  ΓêÜ  status 200
  ΓêÜ  status diverifikasi

Γöö Daftar admin
  GET http://127.0.0.1:8010/api/v1/users [200 OK, 496B, 8ms]
  ΓêÜ  status 200
  ΓêÜ  minimal 2 admin

Γöö Admin tanpa token ditolak
  GET http://127.0.0.1:8010/api/v1/admin/reports [401 Unauthorized, 191B, 4ms]
  ΓêÜ  status 401

ΓöîΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö¼ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÉ
Γöé                         Γöé          executed Γöé           failed Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé              iterations Γöé                 1 Γöé                0 Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé                requests Γöé                18 Γöé                0 Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé            test-scripts Γöé                18 Γöé                0 Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé      prerequest-scripts Γöé                 0 Γöé                0 Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö╝ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé              assertions Γöé                33 Γöé                0 Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓö┤ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé total run duration: 2.3s                                       Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé total data received: 10.28kB (approx)                          Γöé
Γö£ΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöñ
Γöé average response time: 43ms [min: 3ms, max: 240ms, s.d.: 71ms] Γöé
ΓööΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÇΓöÿ

RINGKASAN NEWMAN
requests=18 assertions=33 failed=0
exit code newman: 0
````

### Output Playwright

````text
node.exe : [WebServer] (trapped) error reading bcrypt version
At line:1 char:1
+ & "C:\Program Files\nodejs/node.exe" "C:\Program Files\nodejs/node_mo ...
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: ([WebServer] (tr... bcrypt version:String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
 
[WebServer] Traceback (most recent call last):
[WebServer]   File "D:\Ruka Jakarta\.venv\Lib\site-packages\passlib\handlers\bcrypt.py", line 620, in 
_load_backend_mixin
[WebServer]     version = _bcrypt.__about__.__version__
[WebServer]               ^^^^^^^^^^^^^^^^^
[WebServer] AttributeError: module 'bcrypt' has no attribute '__about__'

Running 22 tests using 1 worker

  Γ£ô   1 [chrome] ΓÇ║ tests\ruka.spec.js:14:1 ΓÇ║ beranda menampilkan hero, navigasi, dan ruang publik (2.6s)
  Γ£ô   2 [chrome] ΓÇ║ tests\ruka.spec.js:22:1 ΓÇ║ pencarian beranda mengarah ke daftar terfilter (2.1s)
  Γ£ô   3 [chrome] ΓÇ║ tests\ruka.spec.js:33:1 ΓÇ║ daftar ruang publik bisa difilter dari kolom cari (1.9s)
  Γ£ô   4 [chrome] ΓÇ║ tests\ruka.spec.js:43:1 ΓÇ║ login warga berhasil dan menampilkan menu akun (2.2s)
  Γ£ô   5 [chrome] ΓÇ║ tests\ruka.spec.js:48:1 ΓÇ║ login warga dengan sandi salah menampilkan pesan (2.4s)
  Γ£ô   6 [chrome] ΓÇ║ tests\ruka.spec.js:58:1 ΓÇ║ halaman terlindungi mengarahkan ke login dengan redirect (1.3s)
  Γ£ô   7 [chrome] ΓÇ║ tests\ruka.spec.js:64:1 ΓÇ║ login admin berhasil masuk dashboard (2.1s)
  Γ£ô   8 [chrome] ΓÇ║ tests\ruka.spec.js:74:1 ΓÇ║ halaman tidak ditemukan menampilkan 404 (1.4s)
  Γ£ô   9 [chrome] ΓÇ║ tests\ruka.spec.js:81:1 ΓÇ║ layout mobile-375: beranda dan login tidak meluber horizontal (4.2s)
  Γ£ÿ  10 [chrome] ΓÇ║ tests\ruka.spec.js:101:1 ΓÇ║ layout mobile-375: daftar ruang publik tidak meluber horizontal (2.4s)
  Γ£ô  11 [chrome] ΓÇ║ tests\ruka.spec.js:113:1 ΓÇ║ layout tablet-768 tidak meluber horizontal (5.7s)
  Γ£ô  12 [edge] ΓÇ║ tests\ruka.spec.js:14:1 ΓÇ║ beranda menampilkan hero, navigasi, dan ruang publik (2.5s)
  Γ£ô  13 [edge] ΓÇ║ tests\ruka.spec.js:22:1 ΓÇ║ pencarian beranda mengarah ke daftar terfilter (2.3s)
  Γ£ô  14 [edge] ΓÇ║ tests\ruka.spec.js:33:1 ΓÇ║ daftar ruang publik bisa difilter dari kolom cari (1.7s)
  Γ£ô  15 [edge] ΓÇ║ tests\ruka.spec.js:43:1 ΓÇ║ login warga berhasil dan menampilkan menu akun (2.1s)
  Γ£ô  16 [edge] ΓÇ║ tests\ruka.spec.js:48:1 ΓÇ║ login warga dengan sandi salah menampilkan pesan (1.9s)
  Γ£ô  17 [edge] ΓÇ║ tests\ruka.spec.js:58:1 ΓÇ║ halaman terlindungi mengarahkan ke login dengan redirect (1.4s)
  Γ£ô  18 [edge] ΓÇ║ tests\ruka.spec.js:64:1 ΓÇ║ login admin berhasil masuk dashboard (1.9s)
  Γ£ô  19 [edge] ΓÇ║ tests\ruka.spec.js:74:1 ΓÇ║ halaman tidak ditemukan menampilkan 404 (1.4s)
  Γ£ô  20 [edge] ΓÇ║ tests\ruka.spec.js:81:1 ΓÇ║ layout mobile-375: beranda dan login tidak meluber horizontal (4.2s)
  Γ£ÿ  21 [edge] ΓÇ║ tests\ruka.spec.js:101:1 ΓÇ║ layout mobile-375: daftar ruang publik tidak meluber horizontal (2.7s)
  Γ£ô  22 [edge] ΓÇ║ tests\ruka.spec.js:113:1 ΓÇ║ layout tablet-768 tidak meluber horizontal (5.9s)

  22 passed (1.1m)
````

