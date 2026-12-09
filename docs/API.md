# Daftar Endpoint API

Semua endpoint diawali `/api/v1`. Dokumentasi ini diambil dari OpenAPI server
yang sedang jalan (`/api/v1/openapi.json`), bukan dari asumsi.

Cara cepat melihat daftar yang selalu ikut sinkron dengan kode:

```
GET http://localhost:8000/api/v1/openapi.json
```

Swagger UI: <http://localhost:8000/docs>

---

## Ringkasan

| Method | Path | Auth | Keterangan |
|---|---|---|---|
| `GET` | `/health` | — | Liveness check |
| `POST` | `/api/v1/auth/login` | — | Tukar email+sandi jadi token (semua role) |
| `POST` | `/api/v1/admin/login` | — | Login khusus petugas (non-admin 403) (BE-34) |
| `POST` | `/api/v1/auth/register` | — | Daftar warga baru |
| `GET` | `/api/v1/auth/me` | Token | Profil user yang sedang login |
| `POST` | `/api/v1/auth/logout` | Token | Cabut token (blacklist `jti`) (BE-55) |
| `GET` | `/api/v1/categories` | — | Daftar kategori ruang publik |
| `POST` | `/api/v1/categories` | **Admin** | Buat kategori baru (BE-54) |
| `GET` | `/api/v1/facilities` | — | Opsi filter fasilitas |
| `GET` | `/api/v1/public-spaces` | — | Daftar + pencarian ruang publik |
| `GET` | `/api/v1/public-spaces/{ruang_publik_id}` | — | Detail satu ruang publik |
| `GET` | `/api/v1/public-spaces/{ruang_publik_id}/reports` | — | Laporan pada satu ruang publik |
| `GET` | `/api/v1/admin/public-spaces` | **Admin** | Data master ruang publik (penanda `field_source` + hitung fasilitas) |
| `PATCH` | `/api/v1/admin/public-spaces/{id}` | **Admin** | Edit manual ruang publik; kolom terubah ditandai `field_source` |
| `GET` | `/api/v1/admin/public-spaces/{ruang_publik_id}/photos` | **Admin** | Daftar foto resmi ruang publik |
| `POST` | `/api/v1/admin/public-spaces/{ruang_publik_id}/photos` | **Admin** | Unggah foto resmi (multipart `file`) |
| `DELETE` | `/api/v1/admin/public-spaces/{ruang_publik_id}/photos/{foto_id}` | **Admin** | Hapus foto resmi |
| `POST` | `/api/v1/uploads` | - | Upload file foto bukti fisik (JPEG/PNG/WebP, <= 5MB) |
| `POST` | `/api/v1/reports` | Opsional | Submit laporan masalah fasilitas (foto wajib, koordinat opsional) |
| `GET` | `/api/v1/reports` | - | Daftar laporan **tayang saja** (BE-52; filter status, wilayah, query) |
| `GET` | `/api/v1/reports/mine` | **Login** | Riwayat laporan milik pemanggil, semua status (BE-50) |
| `GET` | `/api/v1/reports/{report_id}` | Pemilik/Anonim/Admin | Detail + timeline; milik orang lain -> 403 (BE-52) |
| `GET` | `/api/v1/admin/reports` | **Admin** | Antrian tinjauan: semua status, `?status` kanonik (BE-28/BE-52) |
| `GET` | `/api/v1/admin/reports/flagged` | **Admin** | Daftar laporan ter-flag pengguna + `flag_count`, urut terbanyak (BE-31) |
| `POST` | `/api/v1/admin/reports/{report_id}/approve` | **Admin** | Setujui laporan: status -> `diverifikasi` + timeline (BE-29) |
| `POST` | `/api/v1/admin/reports/{report_id}/reject` | **Admin** | Tolak laporan: status -> `ditolak` + alasan wajib tersimpan (BE-30) |
| `GET` | `/api/v1/reports/{report_id}/status` | Opsional | Status + timeline untuk pelapor (BE-24) |
| `POST` | `/api/v1/reports/{report_id}/flag` | **Login** | Tandai laporan tayang tidak pantas (BE-25) |
| `PATCH` | `/api/v1/reports/{report_id}/status` | **Admin** | Perbarui status proses laporan fasilitas |
| `GET` | `/api/v1/reports/stats/moderasi` | **Admin** | Statistik antrian moderasi untuk dashboard admin |
| `GET` | `/api/v1/reports/stats/kategori` | **Admin** | Distribusi laporan per jenis masalah (top 5) |
| `GET` | `/api/v1/users` | **Admin** | Daftar petugas |
| `POST` | `/api/v1/users` | **Admin** | Tambah petugas |
| `PATCH` | `/api/v1/users/{user_id}` | **Admin** | Ganti nama / reset sandi |
| `DELETE` | `/api/v1/users/{user_id}` | **Admin** | Nonaktifkan petugas |
| `POST` | `/api/v1/users/{user_id}/activate` | **Admin** | Aktifkan kembali |
| `POST` | `/api/v1/admin/sync-data` | **Admin** | Trigger manual pipeline ETL dari panel admin |
| `GET` | `/api/v1/admin/sync-data` | **Admin** | Riwayat run ETL terakhir (`?limit=`, 1..200) |

---

## Auth

### `GET /health`

Dipakai memastikan proses server hidup. **Tidak** memastikan database siap —
endpoint ini tetap hijau saat database mati, jadi jangan dipakai sebagai sinyal
"backend siap dipakai".

```json
{ "status": "ok", "message": "API is running" }
```

### `POST /api/v1/auth/login`

Content-Type `application/x-www-form-urlencoded` (bukan JSON). Field mengikuti
standar OAuth2 password flow, jadi field `username` diisi **email**.

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -d "username=petugas@jakarta.go.id&password=RukaJakarta2026"
```

```json
{ "access_token": "eyJhbGciOi...", "token_type": "bearer" }
```

| Status | Kapan |
|---|---|
| `200` | Berhasil |
| `400` | Email atau sandi salah |
| `403` | Akun ada tapi `is_active = false` |

Token berlaku 7 hari (`ACCESS_TOKEN_EXPIRE_MINUTES`).

### `POST /api/v1/admin/login` (BE-34)

Login khusus petugas. Format body sama dengan `/auth/login` (OAuth2 form,
`username`=email). Beda intinya: **role diperiksa sebelum token diterbitkan**,
jadi akun `warga` dengan kredensial benar tetap ditolak `403`.

```bash
curl -X POST http://localhost:8000/api/v1/admin/login \
  -d "username=petugas@jakarta.go.id&password=RukaJakarta2026"
```

| Status | Kapan |
|---|---|
| `200` | Admin aktif, kredensial benar |
| `400` | Email atau sandi salah |
| `403` | Akun nonaktif, atau bukan role `admin` ("Endpoint ini khusus petugas") |

`/auth/login` tetap terbuka semua role untuk FE publik & warga.

### `POST /api/v1/auth/logout` (BE-55)

Cabut token pemanggil supaya tidak bisa dipakai lagi sebelum masa berlakunya.
Butuh header `Authorization: Bearer <token>`; `jti` token dicatat di tabel
`token_blacklist` sehingga request berikutnya dengan token itu ditolak `401`.
Idempoten (panggil ulang tetap `200` sebelum token tercabut; setelah tercabut
panggilan berikutnya `401` karena token sudah tidak valid).

```bash
curl -X POST http://localhost:8000/api/v1/auth/logout \
  -H "Authorization: Bearer $TOKEN"
```

Hanya mencabut **satu** token: sesi/login lain milik user yang sama tetap hidup
sampai masa berlakunya. Blacklist dibersihkan dari baris yang sudah kedaluwarsa
saat ada logout baru.

### `POST /api/v1/auth/register`

Body JSON. Field `role` hanya menerima `"warga"`; nilai lain ditolak `400`.
Role `admin` sengaja tidak bisa diminta lewat endpoint publik — hanya lewat
`POST /api/v1/users`.

```json
{
  "name": "Budi Santoso",
  "email": "budi@contoh.id",
  "password": "sandi-minimal-8",
  "role": "warga"
}
```

| Status | Kapan |
|---|---|
| `201` | Terdaftar |
| `400` | Email sudah dipakai, atau role di luar daftar publik |
| `422` | Email tidak valid / sandi < 8 karakter |

### `GET /api/v1/auth/me`

Header `Authorization: Bearer <token>`.

```json
{
  "id": "2ce5c954-...",
  "name": "Petugas RTH",
  "email": "petugas@jakarta.go.id",
  "role": "admin",
  "is_active": true,
  "created_at": "2026-09-29T08:10:13",
  "updated_at": "2026-09-29T08:10:13"
}
```

| Status | Kapan |
|---|---|
| `200` | Berhasil |
| `401` | Token hilang / kedaluwarsa |
| `403` | Akun sedang dinonaktifkan |

---

## Kategori & Fasilitas

### `GET /api/v1/categories`

Query: `skip` (default 0), `limit` (default 100).

```bash
curl http://localhost:8000/api/v1/categories
```

```json
[ { "id": "taman", "label": "Taman", "icon_name": null } ]
```

> `icon_name` masih `null` untuk kelima kategori di seed data. Kolomnya sudah
> ada di skema tapi belum diisi.

### `POST /api/v1/categories` (admin, BE-54)

Body JSON, `id` wajib diisi manual (bukan auto-increment). Butuh role `admin`
(`get_current_admin`); tanpa token `401`, warga `403`, admin `201`. `400` bila
id sudah ada.

```json
{ "id": "taman", "label": "Taman", "icon_name": "tree" }
```

### `GET /api/v1/facilities`

Daftar fasilitas unik, dipakai FE untuk mengisi dropdown filter. Hasil
`SELECT DISTINCT nama, kategori ... ORDER BY nama`; saat ini 12 baris (katalog
`data/processed/fasilitas.csv`). Beda dengan `GET /api/v1/admin/facilities` di
bawah, yang mengembalikan tiap baris per ruang publik (14400 baris).

```json
[ { "nama": "Bangku Taman", "kategori": "Perabot" } ]
```

### `GET /api/v1/admin/facilities` (admin)

Semua baris `fasilitas` beserta nama induk `ruang_publik`. Query: `q`, `kategori`,
`status` (`baik`/`perlu_perhatian`/`rusak`), `wilayah`, `skip`, `limit` (1..500).
Butuh token admin; warga → `403`.

### `POST /api/v1/admin/facilities` (admin)

```json
{ "nama": "Kursi Roda", "ruang_publik_id": "rth-09107c86114d", "status": "baik" }
```

`201` + baris terbaru; `400` bila `status` di luar enum; `404` bila induk tak ada.
`ruang_publik_id` wajib id yang benar-benar ada.

### `PATCH /api/v1/admin/facilities/{id}` (admin)

Ubah sebagian field (termasuk pindah induk lewat `ruang_publik_id`). `404` bila id tak ada.

### `DELETE /api/v1/admin/facilities/{id}` (admin)

`204`/`200` kalau terhapus; `409` kalau masih jadi rujukan laporan (`laporan.fasilitas_id`).

### `POST /api/v1/admin/facilities/import` (admin)

`multipart/form-data`, field `file` (.csv, ≤1MB, ≤2000 baris). Header wajib `nama`
dan salah satu dari `ruang_publik_id` / `ruang_publik_nama`. Jawaban parsial:

```json
{ "created": 2, "failed": 1, "errors": [ { "baris": 4, "pesan": "ruang publik tidak ditemukan" } ] }
```

Semua endpoint di atas muncul juga di `backend/docs/04-api-endpoints.md` §7
(file itu yang paling ikut kode).

### `POST /api/v1/admin/sync-data` (admin)

Trigger manual pipeline ETL penuh (extract → transform → seed) dari panel admin.
Tanpa body; butuh token admin (warga → `403`). Bila run manual lain masih berjalan → `409`.

```json
{
  "status": "sukses",
  "mulai": "2026-10-04T08:00:00Z",
  "selesai": "2026-10-04T08:00:19Z",
  "total_detik": 19,
  "tahap": [
    { "tahap": "extract_satudata", "status": "sukses", "detik": 12, "log": ["..."] },
    { "tahap": "transform_rth_raw", "status": "sukses", "detik": 4, "log": ["..."] },
    { "tahap": "seed_db", "status": "sukses", "detik": 3, "log": ["..."] }
  ],
  "tahap_gagal": null
}
```

Run yang berhenti di tengah tetap membalas `200` dengan `status: "gagal"` dan
`tahap_gagal` berisi nama tahapnya; `log` dipotong ke 100 baris terakhir per tahap.

### `GET /api/v1/admin/sync-data` (admin)

Riwayat run ETL yang tersimpan di tabel `etl_run`, dipakai Panel Admin supaya hasil sinkronisasi
tetap terbaca setelah refresh atau login ulang. Query `limit` (1..200, default 20); urutan
terbaru di atas.

```json
[
  {
    "id": 3,
    "pemicu": "sekali",
    "status": "sukses",
    "mulai": "2026-10-05T05:03:34Z",
    "selesai": "2026-10-05T05:04:02Z",
    "tahap_gagal": null,
    "hitung": { "baru": 0, "diupdate": 0, "tanpa_perubahan": 1200 },
    "tahap": [
      { "tahap": "extract_satudata", "status": "sukses", "detik": 23, "log": ["..."] },
      { "tahap": "transform_rth_raw", "status": "sukses", "detik": 1, "log": ["..."] },
      { "tahap": "seed_db", "status": "sukses", "detik": 1, "log": ["..."] }
    ]
  }
]
```

`pemicu` bernilai `manual` (endpoint POST), `terjadwal` (scheduler), atau `sekali` (`--once`).
`hitung` terisi hanya bila tahap `seed_db` sukses, `tahap_gagal` terisi pada run gagal, dan
`selesai` masih `null` selama run berstatus `berjalan`. Waktu selalu ber-UTC (akhiran `Z`).

---

## Ruang Publik

### `GET /api/v1/public-spaces`

Pencarian utama di website.

| Query | Tipe | Default | Keterangan |
|---|---|---|---|
| `lat` | float | — | Lintang titik acuan, -90..90 |
| `long` | float | — | Bujur titik acuan, -180..180 |
| `radius` | float | — | Radius dalam **km**; wajib > 0 |
| `category` | string | — | Filter `kategori_id` |
| `facilities` | string[] | — | Semua fasilitas yang diminta harus tersedia |
| `skip` | int | 0 | ≥ 0 |
| `limit` | int | 100 | 1..500 |

`facilities` diulang per nilai, harus persis sama dengan nama di
`GET /api/v1/facilities`: `?facilities=Pohon%20Peneduh&facilities=Bangku%20Taman`.

```bash
curl "http://localhost:8000/api/v1/public-spaces?lat=-6.1754&long=106.8272&radius=3"
```

```json
[
  {
    "id": "rth-09107c86114d",
    "nama": "Buperta Cibubur",
    "kategori_id": "taman-interaktif",
    "kategori": { "id": "taman-interaktif", "label": "Taman Interaktif", "icon_name": "Dumbbell" },
    "wilayah": "Jakarta Timur",
    "alamat": null,
    "latitude": "-6.36388636",
    "longitude": "106.89910953",
    "verified": true,
    "image_url": "/uploads/ruang-publik/0323d32779bd465e8ddc122d3f400f0c.jpg",
    "jarak_km": null,
    "fasilitas": [
      { "id": "seed-b4555c91a1fb0d46-01", "nama": "Pohon Peneduh", "status": "baik" },
      { "id": "seed-b4555c91a1fb0d46-04", "nama": "Bangku Taman", "status": "baik" },
      { "id": "seed-b4555c91a1fb0d46-12", "nama": "Papan Informasi Tata Tertib Taman", "status": "baik" }
    ],
    "stats": { "baik": 12, "perlu_perhatian": 0, "rusak": 0 }
  }
]
```

> `fasilitas` di atas dipotong jadi 3 entri supaya contoh pendek; baris
> sebenarnya ada **12 per ruang publik** (katalog `data/processed/fasilitas.csv`),
> id `seed-<hash>-<urutan>` mengikuti urutan katalog. `stats` tetap menghitung
> semua 12.
>
> `stats` adalah tiga ember **saling lepas** (`baik` + `perlu_perhatian` +
> `rusak` = jumlah baris fasilitas), berbeda dengan
> `GET /api/v1/public-spaces/stats` yang cuma punya dua ember.
>
> `jarak_km` bernilai `null` kalau `lat`/`long` tidak dikirim. Field ini dihitung
> ulang di Python, bukan lewat query SQL.
>
> `image_url` = **foto utama** ruang publik (path relatif `/uploads/...`, `null`
> bila tidak punya foto). Prioritas: foto laporan dengan like terbanyak -> foto
> resmi terlama -> `image_url` lama. Bagian "like terbanyak" menyala penuh saat
> fitur like (BE-58) selesai; sebelum itu hasilnya foto pertama yang tersedia.
>
> **Catatan data sekarang:** 1200 ruang publik, semua punya `latitude`/
> `longitude`, jadi `?lat=..&long=..&radius=..` mengembalikan hasil berurut
> jarak. Baris dengan `latitude` NULL tidak ikut query radius. Kategori
> mengikuti kolom `tipe` (4 tipe di `GET /api/v1/categories`), dan 333 baris
> punya `alamat` NULL.

### `GET /api/v1/public-spaces/{ruang_publik_id}`

Detail lengkap. Menambahkan `fasilitas` (array **penuh**, 12 baris dengan
`deskripsi`/`created_at`/`ruang_publik_id`), `foto` (array — **galeri gabungan**:
foto resmi dari tabel `ruang_publik_foto` urut terlama + `foto_url` laporan
ber-status `diverifikasi`/`dalam_penanganan`/`selesai` urut terbaru, tanpa
duplikat; `image_url` lama ikut tampil bila belum punya baris foto), `stats`
(versi penuh dari `fasilitas`, kunci sama dengan list), `field_source`
(objek penanda kolom hasil edit admin, `null` bila belum pernah diedit), serta
`kecamatan` dan `kelurahan` (kolom baru dari merge ETL, `null` bila sumber tidak
punya) di atas field yang sama dengan response list. Field `image_url` di sini
= **foto utama** (kandidat pertama `gabung_foto`/`foto_utama`), bukan selalu
`image_url` mentah dari tabel.

```bash
curl http://localhost:8000/api/v1/public-spaces/<id>
```

| Status | Kapan |
|---|---|
| `200` | Berhasil |
| `404` | ID tidak ada |

### `GET /api/v1/public-spaces/{ruang_publik_id}/reports`

Laporan yang sudah tayang untuk satu ruang publik. Query `skip` / `limit`
sama seperti list di atas. Tayang = status `diverifikasi` / `dalam_penanganan` /
`selesai` (konstanta `STATUS_TAYANG` di `backend/app/schemas/laporan.py`).

```bash
curl "http://localhost:8000/api/v1/public-spaces/<id>/reports?limit=20"
```

### `GET /api/v1/admin/public-spaces` (admin, BE-32)

Data master lengkap untuk Panel Admin (`/dashboard/data-master`), termasuk
penanda kolom hasil edit manual (`field_source`) dan hitungan fasilitas per baris.

Query: `q` (nama/alamat/wilayah), `category` (kategori_id), `wilayah`,
`diedit_manual` (`true`/`false`), `skip`, `limit` (1..500, default 100).
Urut `nama`, `id` sebagai pemecah seri.

```bash
curl "http://localhost:8000/api/v1/admin/public-spaces?diedit_manual=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

Response: `RuangPublikResponse` lengkap + `jumlah_fasilitas` + `stats{baik,
perlu_perhatian, rusak}`. `field_source` `null` bila belum pernah disunting.
Tanpa token → `401`, warga → `403`.

### `PATCH /api/v1/admin/public-spaces/{id}` (admin, BE-33)

Edit manual satu ruang publik. Body `RuangPublikUpdate`: semua kolom opsional
(`nama`, `alamat`, `deskripsi`, `jam_operasional`, `tiket_masuk`,
`akses_disabilitas`, `ramah_hewan`, `verified`, `status_general`, `image_url`,
`wilayah`, `kecamatan`, `kelurahan`, `latitude`, `longitude`, `kategori_id`).

Hanya field yang dikirim yang berubah; tiap kolom terubah otomatis dicatat di
`field_source` (penanda merge FEAT-012, dibaca ETL `seed_db` supaya edit admin
tidak ditimpa sinkronisasi berikutnya). `null` eksplisit dan body `{}` = tidak
diubah. `404` id tak ada, `400` nama kosong atau latitude/longitude di luar
rentang, `404` `kategori_id` tak dikenal.

```bash
curl -X PATCH "http://localhost:8000/api/v1/admin/public-spaces/<id>" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"deskripsi":"Ramp untuk kursi roda","verified":true}'
```

### `GET /api/v1/admin/public-spaces/{ruang_publik_id}/photos` (admin)

Daftar foto resmi satu ruang publik (tabel `ruang_publik_foto`), urut paling
lama. `404` bila ruang publik tak ada. Foto laporan tayang **tidak** ikut di
sini — yang muncul di galeri publik lewat `GET /public-spaces/{id}`.

### `POST /api/v1/admin/public-spaces/{ruang_publik_id}/photos` (admin)

`multipart/form-data`, field `file` (JPEG/PNG/WebP, validasi magic bytes +
ukuran seperti upload laporan). `201` + baris foto baru; file disimpan ke
`uploads/ruang-publik/`.

```bash
curl -X POST "http://localhost:8000/api/v1/admin/public-spaces/<id>/photos" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -F "file=@foto.jpg"
```

### `DELETE /api/v1/admin/public-spaces/{ruang_publik_id}/photos/{foto_id}` (admin)

Hapus satu foto resmi (file di disk dibiarkan agar path lama tidak rusak).
`200` + baris yang terhapus; `404` bila foto tak ada atau bukan milik ruang
publik tersebut.

---

## Kelola Petugas (Admin)

Semua endpoint di sini butuh role `admin` **dan** akun masih aktif.
Warga yang memanggilnya dapat `403`.

### `GET /api/v1/users`

Query `include_inactive` (bool, default `false`) — `true` ikut menampilkan
petugas yang sudah dinonaktifkan, untuk halaman yang punya tombol "Aktifkan lagi".

```bash
curl http://localhost:8000/api/v1/users \
  -H "Authorization: Bearer $TOKEN"
```

### `POST /api/v1/users`

```json
{
  "name": "Operator Sore",
  "email": "sore@jakarta.go.id",
  "password": "sandi-minimal-8"
}
```

Schema `AdminCreate` **tidak punya field `role`**. Nilai `role` di body diabaikan,
dan router memaksa `admin`. Jadi frontend tidak mungkin membuat role lain
diam-diam.

| Status | Kapan |
|---|---|
| `201` | Petugas dibuat |
| `400` | Email sudah terdaftar |
| `422` | Email tidak valid / sandi < 8 karakter |

### `PATCH /api/v1/users/{user_id}`

Kirim hanya field yang mau diubah. `email` sengaja tidak bisa diganti dari sini.

```json
{ "name": "Nama Baru", "password": "SandiBaru456" }
```

Admin **boleh** mengubah akunnya sendiri, termasuk mengganti sandi yang sedang
dipakai. `200` kalau berhasil, `404` kalau `user_id` bukan admin yang ada.

### `DELETE /api/v1/users/{user_id}`

Nonaktifkan, bukan hapus — laporan yang sudah pernah dibuat petugas itu harus
tetap punya pemiliknya.

| Status | Kapan |
|---|---|
| `200` | Berhasil, `is_active` jadi `false` |
| `400` | Mencoba menonaktifkan akun yang sedang dipakai |
| `404` | ID bukan admin yang ada |
| `409` | Ini admin aktif terakhir |

> `409` dicek lebih dulu sebelum `400` karena jalan keluarnya sama saja: tambah
> admin lain. Kalau tidak, admin tunggal yang salah klik akan melihat
> "tidak bisa mengubah akun sendiri" yang menyesatkan.

### `POST /api/v1/users/{user_id}/activate`

Kembalikan akses untuk petugas yang sebelumnya dinonaktifkan.

---

---

## Upload & Berkas Statis

### `POST /api/v1/uploads`

Upload berkas foto bukti fisik masalah fasilitas (multipart/form-data). Endpoint publik tanpa mewajibkan auth (mendukung pelaporan anonim). Berkas disimpan di `storage/laporan/<uuid.hex><ext>` dengan nama acak.

- **Content-Type:** `multipart/form-data`
- **Field:** `file` (UploadFile)
- **Format diizinkan:** `image/jpeg`, `image/png`, `image/webp`
- **Batas ukuran:** 5 MB (`settings.MAX_UPLOAD_SIZE`)
- **Validasi:** MIME whitelist, ukuran berkas, dan magic bytes header.
- **Normalisasi:** gambar diubah ke WebP (kualitas 82) dan sisi terpanjang dibatasi 1600 px; EXIF tetap dipertahankan untuk validasi GPS laporan.
- **Rate limit (BE-26):** berbagi hitungan dengan `POST /reports` �?" 10 percobaan per kunci (user login / IP anonim) per 10 menit; kelebihan �+' `429` + header `Retry-After`.

**Response Berhasil (201 Created):**
```json
{
  "url": "/uploads/laporan/9fd34df4046e45458173186dfa329515.webp"
}
```

| Kasus | Skenario | Status | Keterangan |
|---|---|---|---|
| U1 | Upload file JPEG valid | `201` | Berkas tersimpan, URL unik UUID hex |
| U2 | `GET` ke URL hasil upload | `200` | Berkas terlayani mount `/uploads` |
| U3 | Upload ekstensi `.txt` | `400` | Tipe file tidak diizinkan |
| U4 | Upload ukuran > 5 MB | `400` | Melebihi batas maksimal 5MB |
| U5 | Ekstensi `.jpg` isi teks biasa | `400` | Ditolak oleh verifikasi magic bytes |
| U6 | Request tanpa field `file` | `422` | Validasi parameter wajib FastAPI |
| U7 | > 10 percobaan `POST /uploads` + `/reports` per kunci per 10 menit | `429` | Rate limit (BE-26), ada header `Retry-After` |

### Static File Serving

```
GET /uploads/<path>
```

Mount `StaticFiles` melayani berkas dari direktori `storage/` (atau `UPLOAD_DIR`). Contoh: `http://localhost:8000/uploads/laporan/xxx.webp`.

Berkas `/uploads/*` memakai nama unik dan dikirim dengan `Cache-Control: public, max-age=31536000, immutable`.

### Kompresi Respons

Respons JSON besar (di atas 1 KB) dikompres GZip bila `ENABLE_GZIP=true` (default). Matikan lewat env `ENABLE_GZIP=false` bila reverse proxy sudah menangani kompresi.

---

## Laporan Masyarakat

### `POST /api/v1/reports`

Kirim laporan kerusakan/masalah fasilitas publik. Mendukung mode identitas anonim maupun tampilkan nama akun login.

- **Auth:** Opsional (bisa diakses tanpa token via `oauth2_scheme_optional`).
- **Rate limit (NFR-002, BE-26):** maksimal **10 percobaan per 10 menit** per kunci — `user:<id>` bila token valid, selain itu `ip:<klien>` — berbagi hitungan dengan `POST /uploads`. Semua percobaan dihitung (termasuk `400`/`422`); kelebihan → `429` `{"detail": ...}` + header `Retry-After` (sisa detik). Setelan: `RATE_LIMIT_ENABLED`, `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_S`.
- **Foto:** **Wajib** (`foto_url` harus diawali `/uploads/laporan/` dan diverifikasi ada di disk).
- **Koordinat:** Opsional. Jika salah satu diisi (`lat_user` atau `long_user`), keduanya **wajib lengkap**. Rentang latitude `-90..90`, longitude `-180..180`.
- **Validasi lokasi anti fake-GPS (ambang 100 meter):** backend membandingkan jarak Haversine (a) koordinat browser dan (b) koordinat EXIF foto ke koordinat ruang publik tujuan, lalu menentukan `status` di response:
  - **Kedua jarak ada dan <= 100 m** -> `status = "diverifikasi"` (langsung tayang) + timeline kedua "Lolos validasi lokasi".
  - **Selain itu** (EXIF tidak ada, koordinat browser tidak dikirim, ruang publik tanpa koordinat, atau salah satu/kedua jarak > 100 m) -> `status = "menunggu_verifikasi"` (antre moderasi admin).
  - Nilai ambang: `FAKE_GPS_THRESHOLD_M` di `.env` backend (default `100`), disamakan dengan `VITE_FAKE_GPS_THRESHOLD_M` FE (hanya teks bantuan UI).

**Contoh Payload (Anonim):**
```json
{
  "ruang_publik_id": "rth-09107c86114d",
  "fasilitas_id": "seed-ebf61eee35566d78-1",
  "jenis_masalah": "Lampu Mati / Penerangan",
  "deskripsi": "Lampu pedestrian mati sejak semalam, area gelap",
  "mode_identitas": "anonim",
  "foto_url": "/uploads/laporan/9fd34df4046e45458173186dfa329515.jpg",
  "lat_user": -6.192,
  "long_user": 106.823
}
```

**Response Berhasil (201 Created):**
```json
{
  "id": "de3ded9d-1cf2-4964-bc5e-46540f68d011",
  "ruang_publik_id": "rth-09107c86114d",
  "ruang_publik_nama": "Taman Menteng",
  "fasilitas_nama": "Lampu Taman",
  "jenis_masalah": "Lampu Mati / Penerangan",
  "deskripsi": "Lampu pedestrian mati sejak semalam, area gelap",
  "foto_url": "/uploads/laporan/9fd34df4046e45458173186dfa329515.jpg",
  "status": "menunggu_verifikasi",
  "mode_identitas": "anonim",
  "nama_pelapor": null,
  "user_id": null,
  "lat_user": -6.192,
  "long_user": 106.823,
  "lat_exif": null,
  "long_exif": null,
  "jarak_browser_rp": 123.456,
  "jarak_exif_rp": null,
  "created_at": "2026-10-05T19:15:20"
}
```

| Kasus | Skenario | Status | Keterangan |
|---|---|---|---|
| R1 | Anonim tanpa header auth, foto valid, koordinat ada | `201` | `nama_pelapor` & `user_id` null |
| R2 | `mode_identitas=tampilkan_nama` tanpa token | `400` | Silakan login atau pilih mode anonim |
| R3 | `mode_identitas=tampilkan_nama` + Bearer token | `201` | `nama_pelapor` diisi nama DB (anti-spoofing) |
| R4 | Body tanpa `foto_url` | `400` | Foto bukti fisik wajib diunggah |
| R5 | `foto_url` bukan `/uploads/laporan/` atau berkas tidak ada | `400` | Berkas foto tidak valid / tidak ditemukan |
| R6 | Hanya kirim `lat_user` tanpa `long_user` | `400` | Koordinat lokasi harus lengkap |
| R7 | `lat_user` di luar rentang (-90..90) | `422` | Validasi schema Pydantic |
| R8 | Submit tanpa koordinat sama sekali | `201` | Koordinat opsional, tersimpan null, status `menunggu_verifikasi` |
| R9 | EXIF & browser masing-masing <= 100 m dari RP | `201` | `status = diverifikasi` (langsung tayang), timeline 2 entri |
| R10 | EXIF <= 100 m tapi browser > 100 m (atau sebaliknya) | `201` | `status = menunggu_verifikasi` |
| R11 | Foto tanpa EXIF GPS (koordinat browser dekat) | `201` | `status = menunggu_verifikasi` |
| R12 | EXIF dekat tapi koordinat browser tidak dikirim | `201` | `status = menunggu_verifikasi` |
| R13 | Percobaan ke-11 dalam 10 menit (gabungan `/reports` + `/uploads`, per user/IP) | `429` | Rate limit BE-26, ada header `Retry-After` |

### `GET /api/v1/reports`

Daftar laporan masyarakat - **hanya laporan tayang** (`diverifikasi`, `dalam_penanganan`, `selesai`) sejak BE-52, apa pun `?status=` yang dikirim. Antrian moderasi (semua status) ada di `GET /admin/reports`. Parameter query:
- `status`: filter status (`menunggu_verifikasi`, `dalam_penanganan`, `selesai`, `ditolak`)
- `wilayah`: filter kota administrasi Jakarta
- `q`: filter kata kunci pencarian
- `skip`, `limit`: pagination (default limit 100)

### `GET /api/v1/reports/mine`

Riwayat "Laporan Saya" (FEAT-013, BE-50): daftar laporan milik pemanggil, **semua status**
(termasuk `menunggu_verifikasi`/`ditolak`), termasuk laporan anonim yang dibuat sambil login
(identitas tetap tertutup di publik). Parameter query sama dengan `GET /reports` dan tetap
terkombinasi dengan filter pemilik. Admin melihat laporan dia sendiri; semua-laporan-admin ada
di `GET /admin/reports` (BE-52).

| Kasus | Status | Keterangan |
|---|---|---|
| M1 | Token valid, punya beberapa laporan | `200` | Hanya laporan milik pemanggil, urut `created_at` desc |
| M2 | Tanpa header `Authorization` | `401` | Token wajib |
| M3 | Token rusak/kedaluwarsa | `401` | `verify_token` gagal / user tidak aktif |
| M4 | `?status=diverifikasi` + token | `200` | Filter status terkombinasi dengan pemilik |
| M5 | Token admin | `200` | Hanya laporan admin itu sendiri |

### `GET /api/v1/reports/{report_id}`

Detail satu laporan masyarakat lengkap dengan timeline tahapan penanganan fasilitas.

| Kasus | Status | Keterangan |
|---|---|---|
| Pemilik dengan token / admin | `200` | Laporan berpemilik terbuka |
| Token lain / tanpa token, laporan berpemilik | `403` | Hanya pelapor atau admin (BE-52) |
| Laporan anonim penuh (`user_id` null) | `200` | Id UUID = bukti kepemilikan (konsisten BE-24) |
| Id tidak dikenal | `404` | |

### `GET /api/v1/admin/reports`

Antrian tinjauan admin (BE-28 / BE-52) - menggantikan `GET /reports` sebagai daftar moderasi FE.

- **Auth:** wajib admin (`get_current_admin`): `401` tanpa token, `403` bukan admin.
- **Query:** `status` harus salah satu `STATUS_KANONIK` atau `"semua"` (**`422`** untuk nilai asing, mis. `menunggu_tinjauan`), plus `wilayah`, `q`, `skip`, `limit`.
- **Response:** `List[LaporanResponse]` identik dengan `GET /reports`.
- Daftar flagged punya route sendiri `GET /admin/reports/flagged` (BE-31).

| Kasus | Status | Keterangan |
|---|---|---|
| Admin, tanpa filter | `200` | Semua status |
| Admin, `?status=menunggu_verifikasi` | `200` | Hanya antrian tindakan |
| Admin, `?status=menunggu_tinjauan` | `422` | Nilai di luar kanonik |
| Warga / tanpa token | `403` / `401` | Proteksi role admin |

### `GET /api/v1/admin/reports/flagged`

Daftar laporan yang di-flag pengguna lain (BE-31), terpisah dari antrian. Join `laporan` x
`laporan_flag`, urut `flag_count` desc lalu waktu flag terbaru desc. Response
`List[LaporanResponse]` dengan field tambahan `flag_count` (jumlah pelapor berbeda). Pagination
`skip`/`limit` (1..500, default 100); tanpa filter status/wilayah. `flag_count` hanya terisi di
endpoint ini, jalur publik tetap `null`.

| Kasus | Status | Keterangan |
|---|---|---|
| Admin, ada laporan ter-flag | `200` | Terurut flag terbanyak dulu, tiap item ada `flag_count` |
| Admin, belum ada flag | `200` | `[]` |
| Warga / tanpa token | `403` / `401` | Proteksi role admin |

### `POST /api/v1/admin/reports/{report_id}/approve`

Setujui laporan (BE-29): status jadi `diverifikasi` (tayang), baris timeline
berjudul "Laporan disetujui". Body opsional `{ "description": "catatan petugas" }`;
tanpa body memakai deskripsi default `Status diubah menjadi diverifikasi`.
Response `LaporanDetailResponse` (sama dengan `PATCH /{id}/status`).

Guard: hanya laporan `menunggu_verifikasi` atau `ditolak` yang boleh di-approve;
status lain, termasuk yang sudah tayang, `409`. Setelah `200` laporan muncul di
`GET /reports` publik.

| Kasus | Status | Keterangan |
|---|---|---|
| Admin + laporan `menunggu_verifikasi` | `200` | Jadi `diverifikasi` + timeline |
| Admin + laporan `ditolak` | `200` | Boleh disetujui ulang |
| Admin + laporan sudah tayang (`diverifikasi`/`selesai`) | `409` | Tidak bisa di-approve |
| Admin, id tidak dikenal | `404` | |
| Warga / tanpa token | `403` / `401` | Proteksi role admin |

### `POST /api/v1/admin/reports/{report_id}/reject`

Tolak laporan (BE-30): status jadi `ditolak` (hilang dari daftar publik), baris timeline
berjudul "Laporan ditolak". Body **wajib** `{ "alasan": "alasan penolakan" }`; alasan
disimpan di kolom `laporan.alasan_penolakan` **dan** menjadi deskripsi timeline, jadi bisa
ditampilkan ulang di daftar/detail (field `alasan_penolakan` ikut `LaporanResponse`).
Response `LaporanDetailResponse`.

Guard: semua status boleh ditolak, termasuk laporan tayang yang ingin diturunkan;
hanya laporan yang sudah `ditolak` yang `409`. `alasan` kosong/whitespace atau tidak
dikirim → `422`.

| Kasus | Status | Keterangan |
|---|---|---|
| Admin + `alasan` valid | `200` | Jadi `ditolak` + `alasan_penolakan` tersimpan + timeline |
| Admin + laporan tayang | `200` | Diturunkan dari tayang |
| Admin + laporan sudah `ditolak` | `409` | Tidak bisa ditolak ulang |
| Admin + `alasan` kosong / tanpa body | `422` | Alasan wajib |
| Admin, id tidak dikenal | `404` | |
| Warga / tanpa token | `403` / `401` | Proteksi role admin |

### `GET /api/v1/reports/{report_id}/status`

Status ringkas untuk pelapor (FEAT-010, BE-24). Field: `id`, `status`,
`created_at`, `updated_at`, `timeline`. Tidak memuat deskripsi, foto, maupun
nama pelapor.

| Kasus | Status | Keterangan |
|---|---|---|
| Laporan berpemilik + token pemilik | `200` | Pelapor memantau statusnya |
| Laporan berpemilik + token orang lain / tanpa token | `403` | Hanya pelapor atau admin |
| Laporan berpemilik + token pemilik/admin nonaktif | `403` | Akun `is_active = false` |
| Laporan berpemilik + token admin | `200` | Admin boleh melihat semua |
| Laporan anonim penuh (`user_id` null), tanpa token | `200` | Id UUID jadi bukti kepemilikan |
| Id tidak dikenal | `404` | |

```bash
curl http://localhost:8000/api/v1/reports/<id>/status \
  -H "Authorization: Bearer <token>"
```

### `POST /api/v1/reports/{report_id}/flag`

Tandai laporan tayang yang dianggap tidak pantas (FEAT-011, BE-25). Tanpa body,
wajib header `Authorization: Bearer <token>` (login). Response `201`:

```json
{ "laporan_id": "<id>", "flag_count": 1 }
```

`flag_count` = jumlah pengguna berbeda yang menandai laporan ini. Flag **tidak**
mengubah status laporan; admin memutuskan lewat moderasi, daftar hasil flag = BE-31.

| Kasus | Status | Keterangan |
|---|---|---|
| Laporan tayang, pengguna lain, belum pernah flag | `201` | Flag tercatat |
| Pengguna yang sama flag dua kali | `409` | Satu flag per pengguna |
| Pelapor melaporkan laporannya sendiri | `403` | Harus "pengguna lain" |
| Status bukan `diverifikasi`/`dalam_penanganan`/`selesai` | `400` | Hanya laporan tayang |
| Tanpa token / token kedaluwarsa | `401` | |
| Id tidak dikenal | `404` | |

```bash
curl -X POST http://localhost:8000/api/v1/reports/<id>/flag \
  -H "Authorization: Bearer <token>"
```

### `PATCH /api/v1/reports/{report_id}/status`

Pembaruan status laporan oleh admin/petugas (`menunggu_verifikasi` -> `diverifikasi` -> `dalam_penanganan` -> `selesai` / `ditolak`). Membutuhkan header `Authorization: Bearer <admin_token>`.

### `GET /api/v1/reports/stats/moderasi`

Statistik antrian laporan yang menunggu tinjauan dan moderasi petugas. Khusus role `admin`.

### `GET /api/v1/reports/stats/kategori`

Distribusi laporan per `jenis_masalah`, semua status laporan, urut jumlah terbanyak. Khusus role `admin`.

```json
[
  { "kategori": "Lampu Mati / Penerangan", "jumlah": 2 },
  { "kategori": "Fasilitas Rusak / Patah", "jumlah": 1 },
  { "kategori": "Lainnya", "jumlah": 1 }
]
```

Laporan tanpa `jenis_masalah` atau bernilai kosong dikelompokkan sebagai `Lainnya`. Maksimal 5 kategori.

---

## Belum Ada

Endpoint berikut memang dipakai di UI tapi **belum ada** di backend — jangan
dijanjikan ke frontend dulu:

- **Kelola ruang publik** (admin): list `GET /admin/public-spaces` (BE-32) & edit `PATCH /admin/public-spaces/{id}` (BE-33) sudah ada; hapus ruang publik sengaja belum dibuat.
- **Refresh token** — belum ada refresh terpisah; logout (`POST /auth/logout`, BE-55) mencabut token yang ada lewat blacklist `jti`.
