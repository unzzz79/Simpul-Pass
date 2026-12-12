# Rencana: tampilan Node (kanvas graf)

Status: **rencana saja — belum ada kode yang ditulis.**
Acuan desain: `docs/DESIGN.md` §4.0 (mode tampilan), §4.3 (kanvas), §3.6 (popup node).

---

## 1. Apa yang dibangun

Satu data brankas, dua cara memandang:

| | Mode Daftar (sudah ada) | Mode Node (baru) |
|---|---|---|
| Bentuk | tiga kolom, baris item | kanvas graf |
| Tujuan | mencari & menyalin sandi | melihat sebaran akun |
| Pilihan | baris tersorot | node bercahaya |

Pemilih mode di header (segmented control), `Ctrl+1` / `Ctrl+2`, pilihan disimpan per
perangkat. Bawaan tetap **Daftar**. Desktop saja; Android menyusul.

---

## 2. Bentuk data nyata (bukan perkiraan)

Dihitung dari ekspor Proton Pass Kaka (237 baris, 225 login):

```
surel unik (calon hub)          57
item yang memakai surel         165
hub terbesar                    72 item  (contoh@example.com)
hub dengan >= 10 satelit        1
```

Artinya datanya **berbentuk bintang**: satu akun surel di tengah, puluhan situs
mengelilinginya. Hanya ada satu hub raksasa; sisanya kecil (1–7 satelit).

**Konsekuensi penting:** graf "semua sekaligus" dengan 165 node akan jadi gumpalan
tak terbaca, karena satu hub menarik 72 garis. Rencana ini karena itu **tidak**
memulai dari graf penuh.

---

## 3. Keputusan yang Aca usulkan

### 3.1 Tata letak: radial per akun, bukan force-directed

```
        ● situs            tampilan: akun terpilih di tengah,
     ●      ╲              satelitnya mengelilingi pada cincin
   ●    ◉────●   ◉ akun    yang dibagi per kelompok (brankas atau
     ●      ╱              abjad), bukan menumpuk acak
        ● situs
```

Alasan:

- Sesuai bentuk data (bintang), bukan memaksa data jadi gumpalan.
- **Tanpa pustaka baru.** `package.json` sekarang hanya React + lucide; menambah
  d3-force berarti ketergantungan baru untuk satu layar.
- Posisi **deterministik**: akun yang sama selalu tampil di tempat sama. Graf
  force-directed bergoyang tiap kali dibuka, dan itu melelahkan untuk dilihat.
- Biaya render kecil, bisa SVG biasa.

Bila belum ada akun terpilih: tampilkan **daftar hub** (lingkaran akun surel
berjajar, ukuran mengikuti jumlah satelit), bukan graf penuh. Menekan salah
satunya membuka radialnya.

> Ini menyimpang dari DESIGN §4.0 yang menyebut "kalau tidak ada yang dipilih,
> tampil penuh". Aca usulkan disimpang karena data Kaka punya satu hub 72 item
> yang akan menelan seluruh layar. Perlu persetujuan Kaka.

### 3.2 Apa yang jadi node dan garis

| Jenis | Sumber data | Warna |
|---|---|---|
| Akun surel | item dengan `nodes` tidak kosong (dihitung Rust) | `--node-akun` biru |
| Situs/akun | judul di `item.nodes` atau `item.tautan` | `--node-domain` abu |
| Tag | `item.tags` | `--node-tag` putih bergaris |
| Bahaya | item dengan sandi dipakai ulang (dari Monitor) | `--node-bahaya` merah |

Token warna ini sudah ada di `DESIGN.md` §2 tetapi **belum ada di `tokens.css`** —
perlu ditambahkan lebih dulu.

### 3.3 Interaksi

- Klik node → pilih item → panel detail kanan terbuka (komponen yang sudah ada).
- Hover 400 ms → popup ringkasan (DESIGN §3.6): judul, surel, sandi bertopeng,
  2FA, tombol Buka detail / Salin.
- Ganti mode membawa pilihan: daftar → node menyorot akun itu; node → daftar
  membuka barisnya.
- Zoom dan geser kanvas: roda tetikus + seret. Label hanya muncul saat hover
  atau zoom > 1.2 (agar tidak berdesakan).
- `prefers-reduced-motion` → transisi node 0 ms.

---

## 4. Tahapan

Tiap tahap berhenti di titik yang bisa dilihat dan dinilai, bukan setengah jadi.

| Tahap | Isi | Selesai bila |
|---|---|---|
| **0. Siapkan** | token warna kanvas di `tokens.css`; `modeTampilan` di `usePengaturan` | token terbaca di kedua tema, pilihan mode bertahan setelah aplikasi ditutup |
| **1. Pemilih mode** | segmented control di header + `Ctrl+1/2` | berpindah mode tanpa kehilangan pilihan item |
| **2. Daftar hub** | lingkaran akun surel, ukuran ikut jumlah satelit | 57 hub tampil, yang terbesar terlihat paling besar |
| **3. Radial** | satu akun + satelitnya pada cincin | 72 satelit Gmail tampil tanpa tumpang tindih, label muncul saat hover |
| **4. Sambung panel** | klik node → detail; hover → popup | pilihan berpindah dua arah antara mode |
| **5. Rapi** | zoom/geser, filter risiko, reduced-motion, audit | audit CSS bersih, uji di 4 ukuran jendela |

---

## 5. Yang Aca tidak kerjakan tanpa izin

- Menambah pustaka graf (d3, cytoscape, vis). Rencana ini tanpa itu.
- Mengubah perhitungan `nodes` di Rust (`vault-core/src/node.rs`). Kanvas hanya
  membaca hasilnya.
- Menyentuh `PanelDetail` lebih dari menambah satu prop untuk menyorot node.

---

## 6. Risiko yang sudah terlihat

1. **Hub 72 satelit** — cincin tunggal akan terlalu padat; perlu dua-tiga cincin
   berlapis (mis. 24 per cincin). Perlu diukur, bukan ditebak.
2. **Judul kembar** — `bukaNode()` sekarang memilih item pertama yang cocok.
   Di kanvas ini bisa salah buka; perlu id, bukan judul.
3. **Tag sebagai node** bisa membuat graf melebar tak terkendali kalau item punya
   banyak tag. Usul: tag **tidak** jadi node pada tahap 3, hanya penanda di
   popup. Bisa ditambahkan nanti kalau memang perlu.
4. **Kinerja** — 165 node SVG masih ringan; tapi kalau nanti 1000 item, perlu
   kanvas `<canvas>`. Rencana ini berhenti di SVG selama jumlah node < 500.

---

## 7. Pertanyaan untuk Kaka

1. Setuju menyimpang dari DESIGN §4.0: **tanpa akun terpilih = daftar hub**,
   bukan graf penuh?
2. Tag perlu jadi node di kanvas, atau cukup penanda di popup?
3. Node bahaya (sandi dipakai ulang) mau ditampilkan sejak tahap 3, atau
   menyusul setelah bentuk dasarnya disetujui?

---

## 8. Keputusan yang Aca ambil sendiri (Kaka belum menjawab)

Ditulis apa adanya supaya mudah dibatalkan. Semua bisa diubah tanpa membongkar
tahapan lain.

| # | Pertanyaan | Keputusan Aca | Alasan |
|---|---|---|---|
| 1 | Graf penuh atau daftar hub | **Daftar hub**, dengan tombol "Lihat semua" sebagai jalan keluar | Graf 165 node dengan satu hub 72 garis tidak terbaca; tombol "Lihat semua" tetap memenuhi keinginan DESIGN §4.0 tanpa menjadikannya tampilan awal |
| 2 | Tag jadi node | **Tidak** — penanda di popup saja | Satu item bisa punya banyak tag; sebagai node grafnya melebar tanpa batas |
| 3 | Node bahaya | **Menyusul**, setelah radial dasar disetujui | Menambah warna merah sejak awal menyulitkan penilaian bentuk dasar: mata tertuju ke merah, bukan ke tata letak |

Bila Kaka tidak setuju, cukup sebut nomornya — Aca ubah dokumen ini dulu sebelum
menyentuh kode.
