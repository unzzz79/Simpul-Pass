# DESIGN.md — SIMPUL

> Sumber kebenaran untuk tampilan. Kalau kode dan file ini berbeda, **file ini yang benar** — kode yang salah, bukan dokumennya.
>
> Semua keputusan di file ini sudah ditetapkan. Kalau ingin mengubah, ubah **di sini dulu** — kode mengikuti dokumen, bukan sebaliknya.

---

## 1. Prinsip

Tiga kalimat yang menentukan semua keputusan di bawah:

1. **Tenang, bukan ramai.** Aplikasi keamanan harus terasa seperti ruang rapi, bukan ruang kendali. Tidak ada yang berkedip, memantul, atau berteriak minta perhatian.
2. **Hierarki lewat huruf, bukan kotak.** Ukuran dan berat teks yang memisahkan hal penting — bukan bayangan, gradient, atau bingkai.
3. **Warna hanya untuk arti.** Satu aksen (biru) untuk tindakan. Merah, kuning, hijau khusus status risiko. Tidak ada warna dekoratif.

---

## 2. Token

### 2.1 Warna

```css
:root {
  /* permukaan */
  --bg:            #FFFFFF;
  --surface:       #F7F9FC;
  --surface-2:     #EEF2F8;
  --border:        #E2E8F2;
  --border-kuat:   #C9D3E4;

  /* teks */
  --teks:          #111622;
  --teks-2:        #4A5468;
  --teks-3:        #6B7385;
  --teks-di-aksen: #FFFFFF;

  /* aksen — biru: kejujuran & keamanan */
  --aksen:         #1F4FD8;
  --aksen-hover:   #1A44B8;
  --aksen-tekan:   #16389A;
  --aksen-lembut:  #EAF0FE;

  /* status */
  --aman:          #2E7D5B;
  --lemah:         #B4762A;
  --bahaya:        #A33A34;
  --aman-lembut:   #E9F4EF;
  --lemah-lembut:  #FAF1E4;
  --bahaya-lembut: #F8EAE9;

  /* kanvas graf */
  --grid-titik:    #E2E7F0;
  --node-akun:     #1F4FD8;
  --node-domain:   #8A94A6;
  --node-tag:      #FFFFFF;
  --node-bahaya:   #A33A34;
}

[data-tema="gelap"] {
  --bg:            #0F1219;
  --surface:       #161A23;
  --surface-2:     #1D222D;
  --border:        #262D3B;
  --border-kuat:   #364052;

  --teks:          #EDEFF4;
  --teks-2:        #B4BCCB;
  --teks-3:        #8A94A6;

  --aksen:         #4F79F0;
  --aksen-hover:   #6A8FF5;
  --aksen-tekan:   #3E63CC;
  --aksen-lembut:  #1A2340;

  --aman:          #4CAF87;
  --lemah:         #D9A05B;
  --bahaya:        #D9695F;
  --aman-lembut:   #14251D;
  --lemah-lembut:  #2A2114;
  --bahaya-lembut: #2A1715;

  --grid-titik:    #232A36;
  --node-domain:   #6E7789;
  --node-tag:      #0F1219;
}
```

**Kontras minimum**: teks utama di atas latar ≥ 7:1, teks sekunder ≥ 4,5:1, teks di atas aksen ≥ 4,5:1.

### 2.2 Tipografi

| Peran | Font | Ukuran | Berat | Line-height |
|---|---|---|---|---|
| Judul layar | Instrument Sans | 24 px | 600 | 1.25 |
| Judul bagian | Instrument Sans | 18 px | 600 | 1.3 |
| Isi | Instrument Sans | 14 px | 400 | 1.55 |
| Label kecil | Instrument Sans | 12 px | 500 | 1.4 |
| **Angka & password** | JetBrains Mono | 14 px | 500 | 1.5 |
| Kode 2FA | JetBrains Mono | 28 px | 600 | 1.2 |

Alasan mono untuk angka dan password: `l` dan `1`, `O` dan `0` tidak boleh tertukar saat dibaca cepat.

Skala ukuran: `12 · 14 · 16 · 18 · 24 · 32`. Tidak ada 13, 15, atau 17.

### 2.3 Spasi

Kelipatan 4 px saja.

```css
--sp-1: 4px;  --sp-2: 8px;   --sp-3: 12px;  --sp-4: 16px;
--sp-5: 24px; --sp-6: 32px;  --sp-7: 48px;  --sp-8: 64px;
```

### 2.4 Radius, border, bayangan

```css
--r-kecil: 6px;    /* input, tombol kecil */
--r-sedang: 10px;  /* kartu, panel */
--r-penuh: 999px;  /* pil, node */

--border-w: 1px;
--bayang-1: 0 1px 2px rgba(17, 22, 34, 0.06);
--bayang-2: 0 8px 24px rgba(17, 22, 34, 0.10);
```

Bayangan hanya untuk elemen yang benar-benar melayang (popup, menu). Bukan untuk kartu di dalam halaman.

---

## 3. Komponen

Isi kolom "Keputusan" saat Kaka sudah menentukan. Kolom "Bawaan Aca" adalah usulan — boleh ditimpa.

### 3.1 Tombol

| Varian | Latar | Teks | Border | Pemakaian |
|---|---|---|---|---|
| Utama | `--aksen` | `--teks-di-aksen` | – | satu per layar, aksi paling penting |
| Sekunder | transparan | `--teks` | `--border-kuat` | aksi pendukung |
| Bahaya | `--bahaya` | putih | – | hapus vault, hapus item permanen |
| Teks | transparan | `--aksen` | – | aksi ringan di dalam baris |

- Tinggi 36 px (kecil 28 px), padding horizontal 16 px, radius `--r-kecil`
- Keadaan: normal · hover (gelap 8%) · aktif (gelap 16%) · fokus (cincin 2 px `--aksen` + offset 2 px) · nonaktif (opasitas 40%) · memuat (teks diganti, lebar tetap)
- **Keputusan:** tombol ikon saja hanya untuk aksi sekunder (salin, mata, menu). Aksi utama selalu bertulisan.

### 3.2 Input

- Tinggi 36 px, radius `--r-kecil`, border `--border`, latar `--bg`
- Fokus: border `--aksen` + cincin 2 px `--aksen-lembut`
- Error: border `--bahaya`, pesan 12 px di bawah
- Field rahasia: teks tampil sebagai `••••••••`, tombol mata di kanan
- **Keputusan:** field rahasia tersembunyi lagi setelah **30 detik**, atau segera saat fokus pindah.

### 3.3 Baris item (daftar akun)

```
[ikon 20]  Judul akun                     ●
           email@domain.com
```

- Tinggi 56 px (padat: 44 px)
- Titik status di kanan: hijau aman, oranye lemah, merah dipakai ulang
- Hover: latar `--surface`, tanpa border
- **Keputusan:** email dipotong di tengah dengan `…` kalau lebih dari 32 karakter.

### 3.4 Panel detail

- Judul + ikon domain di atas, aksi (salin, ubah, hapus) di kanan atas
- Field disusun vertikal, label 12 px `--teks-3` di atas nilai
- Field rahasia: nilai `••••••••` + tombol mata + tombol salin
- **Keputusan:** urutan field mengikuti template dan tetap. Field tambahan selalu di bawah.

### 3.5 Pemilih kategori (setelah menekan `+`)

- Grid 3 kolom (desktop) / 2 kolom (mobile), 13 kategori
- Tiap sel: ikon 24 px + nama, tinggi 88 px
- Kotak pencarian di atas grid
- **Keputusan:** ikon **Lucide**, stroke 1,5 px, konsisten dan sumber terbuka.

### 3.6 Popup node graf

- Lebar 260 px, latar `--bg`, `--bayang-2`, radius `--r-sedang`
- Isi: ikon domain, judul, email, password (masked + mata), kode 2FA kalau ada, daftar domain
- Tombol: "Buka detail", "Salin password"
- **Keputusan:** panel kanan tetap. Popup hanya ringkasan saat kursor berhenti 400 ms di node.

---

## 4. Layar

ASCII cukup. Kalau Kaka punya sketsa tangan, foto saja dan taruh di `docs/sketsa/`.

### 4.0 Mode tampilan — Daftar dan Node

**Keputusan 28 Nov 2026:** mode Node **hanya di desktop**. Android cukup mode Daftar; node menyusul di pembaruan berikutnya kalau memang terbukti dipakai.

Satu data, dua cara memandang. Bukan dua aplikasi.

```
┌──────────────────────────────────────────────┐
│  SIMPUL          [ Daftar | Node ]      ⋯    │  ← header bersama
└──────────────────────────────────────────────┘
```

- **Pemilih mode** ada di header, bentuk segmented control dua tombol. Bukan menu di dalam menu.
- **Pilihan disimpan per perangkat** — kalau Kaka terakhir memakai mode Node, aplikasi terbuka di mode Node.
- **Bawaan: Daftar.** Alasan: tugas harian adalah mencari dan menyalin password, dan daftar lebih cepat untuk itu. Node untuk melihat hubungan, bukan untuk menggali akun.
- **Pintasan**: `Ctrl+1` Daftar, `Ctrl+2` Node. Di mobile cukup sentuh tombolnya.

**Yang dibagi kedua mode**

| Bagian | Mode Daftar | Mode Node |
|---|---|---|
| Header + pencarian | ada | ada |
| Panel detail | kolom kanan tetap | panel kanan yang bisa ditutup |
| Tombol `+` tambah | ada | ada |
| Pilihan item | baris tersorot | node bercahaya |
| Filter risiko | di kolom kategori | di atas kanvas |

**Saling mengikuti, bukan terpisah.** Kalau satu akun dipilih di daftar lalu mode diganti ke Node, node akun itu langsung **bercahaya dan terpusat**. Sebaliknya, node yang diklik lalu pindah ke Daftar akan membuka baris akun itu. Tanpa ini, dua mode terasa seperti dua aplikasi berbeda.

**Keputusan:** kamera mengikuti akun terpilih. Kalau tidak ada yang dipilih, tampil penuh.

### 4.1 Buka vault

```
┌────────────────────────────────────────┐
│                                        │
│                  ◉                     │
│                SIMPUL                  │
│                                        │
│        ┌──────────────────────┐        │
│        │ Password             │        │
│        └──────────────────────┘        │
│              [ Buka ]                  │
│                                        │
│        Pakai sidik jari  ·  Recovery   │
└────────────────────────────────────────┘
```

**Keputusan:** teks saja + satu ikon simpul kecil. Tanpa ilustrasi.

### 4.2 Mode Daftar — tiga kolom

```
┌──────────┬─────────────────┬───────────────────────────┐
│ Kategori │ Cari…      [+]  │  GitHub              ⋯    │
│          │                 │  github.com               │
│ Semua 41 │ ● GitHub        │                           │
│ Login 22 │ ● Gmail         │  Email                    │
│ Bank   4 │ ○ Jago          │  rizky@contoh.id          │
│ Kartu  2 │ ○ SeaBank       │                           │
│ WiFi   3 │ ○ WiFi Rumah    │  Password                 │
│ Crypto 2 │ ● Binance       │  ••••••••  👁  ⧉          │
│ …        │                 │                           │
│          │                 │  2FA   123 456            │
│ Pengatur │                 │                           │
└──────────┴─────────────────┴───────────────────────────┘
```

- Di bawah header bersama (lihat 4.0). Kolom 1: 220 px, kolom 2: 360 px, kolom 3: sisa
- **Keputusan:** kategori di kolom kiri; susunan tiga kolom dipertahankan.

### 4.3 Mode Node — kanvas

```
┌────────────────────────────────────────────────────────┐
│  ← Akun    Graf                     [semua] [risiko]   │
│  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│      ·  ·  ·  ·  ·●·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ·╱   ╲·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  · ●      ●─●  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ╲    ╱  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
│  ·  ·  ·  ·  ·●·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  │
└────────────────────────────────────────────────────────┘
```

- Latar: dot grid 24 px, radius titik 1 px
- Node akun biru, domain abu, tag putih bergaris, bahaya merah
- Label hanya saat hover atau zoom > 1.2
- **Keputusan:** tag tampil sebagai bola kecil bergaris, lebih kecil dari bola akun. Bukan cincin — cincin akan menyamarkan tepi password-reuse yang justru paling penting.

### 4.4 Mobile

Hanya mode Daftar. Tidak ada toggle Daftar/Node, tidak ada kanvas graf.

```
┌──────────────────┐
│  Akun        [+] │
│  Cari…           │
│  ● GitHub        │
│  ● Gmail         │
│  ○ Jago          │
│                  │
│ ──────────────── │
│ Akun  Monitor  ⚙ │
└──────────────────┘
```

Navigasi bawah tiga tab: **Akun · Monitor · Setelan**. Tab "Password" (generator) dipindah ke dalam layar Akun sebagai tombol, karena generator dipakai *saat* menambah atau mengganti sandi — bukan tujuan tersendiri.

**Keputusan:** generator jadi tombol di header Akun. Tiga tab tetap.

### 4.5 Splash screen

Muncul **hanya saat aplikasi dibuka dari keadaan mati** (cold start). Kalau aplikasi cuma dipindah ke belakang lalu dibuka lagi, splash dilewati — animasi yang muncul berulang justru jadi gangguan.

```
┌──────────────────┐
│                  │
│        ◉         │   ikon simpul 48 px, biru
│      SIMPUL      │   nama, 18 px, 600
│                  │
└──────────────────┘
```

**Aturan**
- Latar `--bg` penuh, tanpa gradient, tanpa ilustrasi, tanpa slogan
- Isi hanya dua: ikon simpul dan tulisan `SIMPUL`
- **Durasi 400–600 ms**, atau sampai vault siap dibaca — mana yang lebih lama, maksimal 1.200 ms
- Tidak ada progress bar dan tidak ada teks "memuat…" — kalau terasa perlu progress bar, berarti ada yang lambat dan harus diperbaiki, bukan ditutupi
- Tidak ada tombol, tidak ada apa pun yang bisa ditekan

**Gerak**
- Masuk: opacity 0 → 1 dan skala 0,96 → 1 dalam **120 ms**, ease-out
- Keluar: fade 160 ms bersamaan dengan layar buka vault muncul
- `prefers-reduced-motion` → tanpa skala, hanya fade 0 ms

**Android**: pakai `windowBackground` bertema sama supaya tidak ada kilatan putih sebelum aplikasi siap. Tanpa itu, pengguna melihat layar putih sebentar — lebih buruk daripada tidak ada splash.

---

## 5. Gerak

| Kejadian | Durasi | Kurva | Catatan |
|---|---|---|---|
| Buka/tutup panel | 160 ms | ease-out | transform + opacity |
| Salin berhasil | 120 ms | ease-out | ikon berubah, tanpa toast besar |
| Hover node | 140 ms | ease-out | radius dan glow |
| Item masuk daftar | 180 ms | ease-out | geser 4 px + fade |
| Ganti tema | 200 ms | linear | hanya warna |

Dilarang: memantul (bounce), memutar tanpa akhir, animasi lebih dari 300 ms, gerak yang menunda aksi pengguna.

**Keputusan:** ada splash singkat (lihat 4.5), hanya saat aplikasi dibuka dari keadaan mati.

---

## 6. Aksesibilitas

- Fokus keyboard selalu terlihat (cincin 2 px, bukan menghapus outline)
- Semua aksi bisa dicapai tanpa mouse
- Kontras minimum AA, teks utama AAA
- Ukuran sentuh minimum 44×44 px di mobile
- `prefers-reduced-motion` → semua animasi jadi 0 ms

---

## 7. Yang dilarang

- Gradien sebagai latar utama
- Glassmorphism, blur dekoratif
- Ikon emoji sebagai ikon UI
- Ilustrasi maskot di keadaan kosong
- Hero besar dengan tagline
- Kartu besar berisi 4 item per layar
- Warna dekoratif selain aksen dan status

---

## 8. Cara memakai file ini

**Logo & ikon aplikasi: BELUM DITETAPKAN** (28 Nov 2026). Sampai ada logo final, Aca memakai placeholder: lingkaran biru `--aksen` dengan ikon simpul garis putih.

Logo wajib ada **sebelum fase 5** (build `.exe` butuh `.ico`, fase 6 butuh ikon `.apk` 512×512 + adaptive icon). Placeholder boleh dipakai untuk build internal, tidak boleh dirilis.

- Setiap warna di kode **wajib** memakai variabel dari bagian 2, bukan nilai hex langsung
- Komponen baru → tambahkan ke bagian 3 dulu, baru tulis kodenya
- Kalau ada yang tidak tercakup, tanya — jangan mengarang lalu diam-diam menyimpang

Status: **ditetapkan 28 Nov 2026** — token, komponen, dan layar sudah final.
