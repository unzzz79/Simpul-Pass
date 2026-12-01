# DESIGN.md — aturan desain SIMPUL

Acuan tunggal untuk warna, huruf, jarak, sudut, dan bayangan.
Kalau ada layar baru, ikuti berkas ini; jangan menulis angka langsung di CSS.

---

## 1. Warna

Hanya lewat token. Warna langsung (`#fff`, `rgba(...)`) dilarang di `app.css`
kecuali di `tokens.css` dan kasus yang ditulis di bagian Pengecualian.

### Permukaan

| token | terang | gelap |
|---|---|---|
| `--latar` | `#f8fafc` | `#0f1219` |
| `--surface` | `#ffffff` | `#161a23` |
| `--sidebar` | `#f8f9fb` | `#12161e` |
| `--surface-2` | `#f1f5f9` | `#1e2430` |
| `--surface-3` | `#e2e8f0` | `#2a3140` |
| `--garis` | `#e5e7eb` | `#262d3a` |
| `--garis-halus` | `#f1f5f9` | `#1e2430` |

### Teks

Urutan kekuatan wajib: `--teks` > `--teks-2` > `--teks-3`.

| token | terang | kontras | gelap | kontras |
|---|---|---|---|---|
| `--teks` | `#111827` | 17.74:1 | `#f1f3f7` | 16.86:1 |
| `--teks-2` | `#6b7280` | 4.83:1 | `#b8c1cf` | 10.32:1 |
| `--teks-3` | `#5d6673` | 5.81:1 | `#9aa4b5` | 7.45:1 |

Catatan: pasangan `--teks-2` dan `--teks-3` di tema terang masih terbalik
(`--teks-3` lebih kuat). Belum diperbaiki, menunggu keputusan.

### Aksen dan status

| token | terang | gelap |
|---|---|---|
| `--aksen` | `#2563eb` | `#3b82f6` |
| `--aksen-tekan` | `#1d4ed8` | `#2563eb` |
| `--aksen-muda` | `#eff6ff` | `#16233b` |
| `--aksen-garis` | `#bfdbfe` | `#2b4a7d` |
| `--aman` | `#059669` | `#34d399` |
| `--bahaya` | `#dc2626` | `#f87171` |
| `--waspada` | `#d97706` | `#fbbf24` (belum dipakai) |

Catatan: spesifikasi awal menyebut `#1F4FD8`. Token memakai `#2563eb`/`#3b82f6`,
sementara `#1F4FD8` masih tersisa sebagai warna bawaan brankas baru.

---

## 2. Huruf

Stack UI:

```
-apple-system, BlinkMacSystemFont, 'SF Pro Display', 'SF Pro Text', 'Inter',
'Segoe UI Variable Text', 'Segoe UI', 'Yu Gothic UI', 'Meiryo',
'Microsoft YaHei', 'PingFang SC', Roboto, sans-serif
```

Stack mono: `ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Cascadia Mono', monospace`.

| token | ukuran | dipakai untuk |
|---|---|---|
| `--huruf-mikro` | 11px | keterangan, jumlah, pintasan, lencana |
| `--huruf-dasar` | 13px | teks UI, label, nama item, isi tombol |
| `--huruf-sedang` | 16px | judul modal, isi nilai penting, kode 2FA |
| `--huruf-besar` | 21px | judul layar (13 × 1.618) |
| `--huruf-judul` | 34px | angka skor keamanan (21 × 1.618) |

Ketebalan: 400, 500, 600. Tidak ada 700 kecuali satu tempat lama.

Aturan: lompatan kecil memakai ±1.2, lompatan besar memakai 1.618. Jangan
memakai 1.618 untuk teks kecil — hasilnya terlalu melompat.

---

## 3. Jarak

Deret Fibonacci, pendekatan 1.618:

| token | nilai | contoh |
|---|---|---|
| `--jarak-1` | 4px | rapat di dalam baris |
| `--jarak-2` | 8px | antar elemen dalam satu grup |
| `--jarak-3` | 13px | antar grup |
| `--jarak-4` | 21px | antar bagian |
| `--jarak-5` | 34px | antar blok besar |

Padding kartu belum dipetakan (masih 15/19/22/24). Langkah berikutnya.

---

## 4. Tinggi dan ukuran tetap

| token | nilai |
|---|---|
| `--tinggi-rapat` | 28px |
| `--tinggi-kontrol` | 34px (input, tombol, nav kaki) |
| `--tinggi-kartu` | 55px (kartu brankas; 55 ÷ 34 = 1.618) |
| `--tinggi-header` | 56px |
| `--lebar-sidebar` | 272px |
| `--lebar-daftar` | 368px |

---

## 5. Sudut

| token | nilai | dipakai untuk |
|---|---|---|
| `--sudut-kontrol` | 8px | tombol, input, kotak ikon, chip |
| `--sudut-panel` | 13px | baris daftar, panel dalam, kartu kecil |
| `--sudut-kartu` | 21px | kartu, modal |
| `--sudut-pil` | 999px | pil, lencana, tombol bulat |

`50%` tetap dipakai untuk yang memang lingkaran (kotak centang, avatar, cincin 2FA).
Radius bertingkat: makin besar elemen, makin besar sudut — 8 → 13 → 21.

---

## 6. Bayangan

| token | terang | gelap |
|---|---|---|
| `--bayang-kartu` | `0 8px 24px -4px rgba(0,0,0,0.06)` | `… 0.45` |
| `--bayang-menu` | `0 12px 32px rgba(15,23,42,0.14), 0 2px 6px rgba(15,23,42,0.06)` | versi gelap |

Lima bayangan ad-hoc masih ada di CSS; belum dipetakan.

---

## 7. Pengecualian yang disengaja

| hal | nilai | alasan |
|---|---|---|
| lencana `2FA` | 9px | di dalam lencana kecil, 11px membuatnya meluber |
| cincin 2FA | `50%` | memang lingkaran |
| garis pemisah | 1px | ketebalan garis, bukan radius |

---

## 8. Belum dikerjakan

1. Urutan `--teks-2` / `--teks-3` di tema terang (terbalik).
2. Satu biru aksen sesuai spesifikasi `#1F4FD8`.
3. Cincin fokus sebagai token `--cincin` untuk dua tema.
4. Padding dipetakan ke `--jarak-*`.
5. Bayangan ad-hoc dipetakan ke token.
6. `--waspada` dipakai atau dihapus.
7. Penjaga otomatis: larangan warna langsung + pemeriksaan kontras 4.5:1.