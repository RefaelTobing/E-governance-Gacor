# 03 — Brand Guidelines

Identitas visual RuangTerbuka.

**Keputusan yang mengikat:** brand, palet dasar, dan font **tidak diganti** dalam redesign ini. Yang dirombak adalah layout, hierarki, dan komponen (`04-design-system.md`). Dokumen ini menetapkan apa yang tidak boleh bergeser, supaya rebuild layout tidak diam-diam mengubah identitas.

---

## 1. Nama

| Konteks | Penulisan baku |
|---|---|
| Nama tampil di UI | **RuangTerbuka** (satu kata, R dan T kapital) |
| Dengan lokasi | **RuangTerbuka Jakarta** |
| Tagline pendukung | *Direktori Ruang Publik & Kondisi Fasilitas Jakarta* |
| Sub-baris logo | **JAKARTA** (huruf kapital semua, tracking lebar) |

**Dilarang muncul di UI:** Raku, Raku Jakarta, RUKA, RuangWarga, ruangterbuka (huruf kecil), Ruang Terbuka (dua kata) di dalam logo, dan nama placeholder.

Nama teknis `Raku Jakarta` masih dipakai di `README.md`, `docs/PRD.md`, dan `docs/Structure.md` sebagai nama proyek internal (judul dokumen, nama repo, PRD). Itu tidak berubah. Aturan audit hanya berlaku untuk apa pun yang bisa dilihat pengguna: teks, `title`, `meta`, alt, email, dokumen ekspor.

Audit sebelum menutup pekerjaan:

```powershell
Select-String -Path "apps\web\src\**\*.jsx","apps\web\index.html" -Pattern "Raku|RUKA|RuangWarga|Ruang Terbuka"
```

Kemunculan yang sah hanya komentar kode yang menyebut nama proyek internal; semua yang tampil ke pengguna harus `RuangTerbuka`.

---

## 2. Logo

### 2.1 Aset

| File | Ukuran | Pakai untuk |
|---|---|---|
| `public/LogoRuka-128.webp` | 128 × 128 | `1x` di semua ukuran tampil |
| `public/LogoRuka-256.webp` | 256 × 256 | `2x` (layar retina) |
| `public/favicon.ico` | 16–48 | tab browser |

Komponen: `src/components/Logo.jsx`. Ukuran tampil: `sm` 30 px, `md` 38 px, `lg` 48 px. Jangan menambahkan file logo baru; dua WebP ini cukup (optimasi 2026-11-04: 552 KB → 5/11 KB).

### 2.2 Konstruksi lockup

Logo = ikon persegi di kiri + dua baris teks di kanan.

- Baris 1: `Ruang` (warna `--color-text-main`) + `Terbuka` (`--color-primary`), berat 800, tracking −0.025em.
- Baris 2: `JAKARTA`, 9–12 px, `--color-text-muted`, berat 700, tracking 0.12em, kapital.
- Jarak ikon ke teks: 10 / 12 / 14 px (sm / md / lg).

### 2.3 Aturan pakai

- **Clear space:** minimal setinggi huruf `R` di semua sisi. Jangan letakkan menu, border, atau gambar lain lebih dekat dari itu.
- **Latar terang:** versi penuh (baris 1 memakai `--color-text-main`).
- **Latar gelap:** token otomatis berganti lewat `[data-theme="dark"]`; jangan memakaikan `background: white` manual di belakang logo dalam gambar atau banner.
- **Ukuran minimum:** 24 px tinggi ikon. Di bawah itu, pakai ikon saja (tanpa teks) dan sertakan `aria-label="RuangTerbuka"`.
- **Dilarang:** merentangkan (stretch), memiringkan, menambahkan bayangan/glow, mengubah warna baris teks menjadi warna selain token, menaruh logo di atas foto tanpa scrim gelap.

---

## 3. Warna

Enam peran warna. Nilai aktual ada di `src/index.css` `:root`; dokumen ini menetapkan **fungsi**-nya, karena itulah yang menentukan pemakaian.

| Peran | Token | Nilai terang | Fungsi |
|---|---|---|---|
| **Primary** | `--color-primary` | `#0F766E` teal | Aksi utama, tautan, state aktif, aksen brand, ikon di nav |
| **Accent** | `--color-accent` | `#F59E0B` amber | Sorotan, penanda peran kedua, elemen "suara warga". **Bukan** untuk tombol sekunder berteks putih |
| **Info** | `--color-info` | `#0284C7` sky | Status menunggu tindakan, elemen edukasi |
| **Success** | `--color-success` | `#10B981` | Kondisi baik, laporan selesai |
| **Warning** | `--color-warning` | `#EAB308` | Perlu perhatian, menunggu verifikasi (ikon+teks wajib) |
| **Danger** | `--color-danger` | `#EF4444` | Fasilitas rusak, laporan ditolak, aksi destruktif |
| Netral | `--color-text-main`, `--color-text-muted`, `--color-border`, `--color-bg-main`, `--color-surface` | slate | Teks, border, latar |

### 3.1 Aturan kontras (mengikat)

| Kombinasi | Status | Aturan |
|---|---|---|
| Teks putih di `--color-primary` | Lolos | Pakai untuk tombol primary |
| `--color-on-primary` di `--color-primary` (gelap: `#042F2C`) | Lolos | Gunakan token, jangan `#fff` hardcode |
| Teks putih di `--color-accent` | **Gagal** (~2.2:1) | Dilarang. Tombol amber memakai `--color-on-accent` |
| Teks putih di `--color-success` | **Gagal** (~2.5:1) | Dilarang sebagai latar teks; pakai `--color-success-light` + `--color-success-text` |
| Teks putih di `--color-danger` | **Gagal** (~3.8:1) | Pakai `--color-danger-solid` (`#DC2626`) untuk latar berteks putih |
| Teks di foto | Tidak dijamin | Wajib diberi scrim gradien gelap atau kotak latar semi-gelap |

### 3.2 Warna sebagai sinyal, bukan dekorasi

- Warna status **selalu** ditemani ikon dan teks. Tidak ada lencana yang hanya berwarna.
- Maksimal satu warna sinyal per blok informasi. Kartu dengan badge hijau, tombol oranye, dan tautan biru di dalam satu area dianggap pelanggaran (`04` §6).
- Amber adalah aksen, bukan warna kedua primer. Kalau sebuah layar butuh menandai lebih dari dua hal, urutkan prioritas, jangan mewarnai semuanya.

---

## 4. Tipografi

Font tunggal: **Plus Jakarta Sans**, fallback `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`. Dimuat lewat CSS aplikasi; tidak ada font kedua untuk heading maupun aksen.

| Peran | Ukuran | Berat | Line-height | Pakai |
|---|---|---|---|---|
| Display | 32–40 px | 700 | 1.2 | `<h1>` beranda, detail ruang publik |
| H1 halaman | 28–32 px | 700 | 1.25 | Judul halaman lain |
| H2 section | 22–24 px | 700 | 1.3 | Judul section |
| H3 sub-section | 18–20 px | 600 | 1.4 | Judul blok, nama fasilitas |
| Body | 16 px | 400 | 1.6 | Paragraf |
| Body small | 14 px | 400 | 1.5 | Teks bantu, label |
| Caption | 12 px | 400/600 | 1.4 | Timestamp, format file |

Aturan:

- Ukuran judul ditetapkan lewat kelas (`h1`, `h2`, `h3`, `.text-display`), **bukan** `style={{ fontSize: '18px' }}`. Aturan ini menutup masalah datar di `02` §3.4.
- Huruf kecil kapital hanya untuk label pendek dan sub-baris logo. Jangan `text-transform: uppercase` pada kalimat panjang.
- Panjang baris teks isi: 60–75 karakter. Di desktop, lebar maksimum paragraf ~680 px.
- Angka yang dibandingkan (jarak, jam, jumlah) memakai `font-variant-numeric: tabular-nums` bila berada dalam daftar.

---

## 5. Ikonografi

- Library tunggal: `lucide-react` (sudah terpasang). Jangan mencampur Font Awesome, Bootstrap Icons, atau SVG tangan.
- Ukuran: 16 px (dalam teks), 20 px (tombol), 24 px (navigasi), 32 px (ilustrasi empty state).
- `stroke-width` 2 (bawaan lucide). Jangan mengubah satu ikon saja.
- Ikon yang berdiri sendiri (tanpa label teks) wajib punya `aria-label` atau `title`.
- Ikon warna mengikuti `currentColor`; jangan menetapkan `fill` dan `stroke` berbeda dari induk, kecuali ikon ilustratif di empty state.
- Ikon fasilitas (area bermain, jalur lari, toilet, parkir) wajib dipetakan di satu modul (`features/ruang-publik/fasilitasIkon.js`) supaya jenis fasilitas yang sama tampil dengan ikon sama di daftar, detail, dan admin.

---

## 6. Fotografi & gambar

| Jenis | Rasio | Ukuran | Catatan |
|---|---|---|---|
| Kartu ruang publik | 4:3 | ≤ 640 px lebar | `loading="lazy"`, `width`/`height` wajib |
| Hero | 16:9 atau 21:9 | ≤ 1600 px lebar | Hanya gambar pertama `eager`; sisanya `lazy` |
| Galeri detail | 1:1 dan 4:3 campuran | ≤ 1200 px | Slider/lightbox, jangan auto-play |
| Foto laporan | 4:3 | Sesuai unggahan | Maksimum upload 5 MB, JPEG/PNG/WebP |

Aturan:

- Format WebP untuk aset milik aplikasi. Foto unggahan warga diterima apa adanya.
- Setiap foto kondisi ruang publik menampilkan sumber: **Data resmi** atau **Unggahan warga**. Foto generik/dummy dari data resmi diberi label, jangan dipalsukan sebagai kondisi aktual.
- Wajib `alt` deskriptif. Foto dekoratif pakai `alt=""`.
- Scrim gelap 20–40% di bawah teks yang menumpang di atas foto.
- Dilarang memakai foto stok generik kota untuk mempercantik layar kosong; kalau tidak ada foto, tampilkan `FotoRuangPlaceholder` dengan label "Belum ada foto".

---

## 7. Nada visual

RuangTerbuka terdengar dan terlihat seperti **layanan kota yang dibuat orang yang peduli**, bukan perusahaan.

| Lakukan | Hindari |
|---|---|
| Ruang lega, garis seperlunya, satu aksen teal per layar | Gradien berlapis, glassmorphism, glow |
| Sudut membulat sedang (8–16 px) pada kartu, pill pada tombol & chip | Sudut 0 px kaku atau radius 24 px+ pada semua elemen |
| Bayangan tipis untuk elevasi | Bayangan besar berlapis sebagai dekorasi |
| Foto ruang publik jadi latar kontekstual | Ilustrasi 3D, maskot, emoji di UI |
| Kepadatan tinggi hanya di area admin | Kepadatan tinggi di halaman warga |
| Gerak halus 150–250 ms sebagai umpan balik | Animasi dekoratif, parallax, auto-carousel tanpa kontrol |

Kesan yang dikirim ke pengguna: *tenang, jujur, mudah dipindai*. Kalau sebuah layar terasa "menjual sesuatu", itu di luar nada brand.

---

## 8. Suara merek (ringkas)

Detail aturan kalimat ada di `06-content-guidelines.md`. Yang perlu diingat di lapisan visual:

- Label tombol adalah tindakan: "Cari ruang publik", "Kirim laporan", "Lihat rute". Bukan "Submit" atau "OK".
- Berbicara ke warga sebagai "Anda", bukan "user" atau "pengguna terdaftar".
- Jangan mengklaim status resmi ("Platform resmi", "terintegrasi penuh") yang tidak bisa dibuktikan.
