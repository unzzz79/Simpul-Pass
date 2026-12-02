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

Urutan sudah diperbaiki: `--teks-2` `#565f6b` (6.47:1) lebih kuat dari
`--teks-3` `#6b7280` (4.83:1). Diperiksa otomatis oleh `npm run periksa-desain`.

### Aksen dan status

| token | terang | gelap |
|---|---|---|
| `--aksen-latar` | `#1f4fd8` | `#1f4fd8` |
| `--aksen-teks` | `#1f4fd8` | `#5b82e8` |
| `--aksen-tekan` | `#173fb0` | `#4c7be8` |
| `--aksen-muda` | `#eef2fe` | `#182142` |
| `--aksen-garis` | `#c3d0f7` | `#2e4585` |
| `--aman` | `#059669` | `#34d399` |
| `--bahaya` | `#dc2626` | `#f87171` |
| `--waspada` | `#d97706` | `#fbbf24` (belum dipakai) |

Satu biru sesuai spesifikasi: `#1F4FD8` (6.63:1 di atas putih).

Aksen dipisah dua peran karena satu nilai tidak bisa memenuhi keduanya:

| peran | tema gelap | alasan |
|---|---|---|
| `--aksen-latar` (latar tombol, item aktif) | `#1F4FD8` | teks putih di atasnya 6.63:1 |
| `--aksen-teks` (tautan, ikon, kode 2FA) | `#5B82E8` | 4.81:1 di atas `#161A23`; `#1F4FD8` hanya 2.63:1 |

`#5B82E8` adalah rona yang sama (224° vs 223°) yang dinaikkan terangnya.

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

## 7. Penanda kekuatan sandi

Ikon perisai di samping ikon mata pada baris Kata sandi di panel detail.
Bukan tombol — hanya penanda, tidak bisa diklik.

| warna | status | syarat |
|---|---|---|
| merah `--bahaya` | Sandi lemah | kurang dari 12 karakter |
| kuning `--waspada` | Perlu diperhatikan | 12–15 karakter, dipakai di item lain, atau lebih dari 180 hari |
| biru `--aksen-teks` | Sandi kuat | 16 karakter ke atas, unik, dan masih segar |

Alasan ditampilkan sebagai tooltip, mis. "Sandi lemah · 6 karakter".
Ambang 12 karakter dan 180 hari mengikuti SIMPUL Monitor supaya tidak ada
dua definisi berbeda.

## 8. Pengecualian yang disengaja

| hal | nilai | alasan |
|---|---|---|
| lencana `2FA` | 9px | di dalam lencana kecil, 11px membuatnya meluber |
| cincin 2FA | `50%` | memang lingkaran |
| garis pemisah | 1px | ketebalan garis, bukan radius |

---

## 9. Status

Sudah dikerjakan:

1. ~~Urutan `--teks-2` / `--teks-3`~~ — dibetulkan, dijaga otomatis.
2. ~~Satu biru aksen `#1F4FD8`~~ — dipakai di dua tema.
3. ~~Cincin fokus~~ — token `--cincin` per tema, semua `:focus-visible`.
4. ~~Bayangan ad-hoc~~ — 6 nilai dipetakan ke `--bayang-naik`.
5. ~~Padding kartu/modal~~ — token `--pad-kartu`, `--pad-modal`.
6. ~~Penjaga otomatis~~ — `npm run periksa-desain`.

Belum:

7. Padding di luar kartu dan modal masih angka langsung.
8. `--waspada` belum dipakai (kandidat: sandi lemah dan sandi tua).
9. Tombol ikon 32-34px di bawah sasaran sentuh 44px untuk versi Android.
10. Kolom daftar 368px belum diuji pada rasio emas 440px.