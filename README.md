# SIMPUL Pass

Pengelola sandi lokal. Terikat, bukan terbuka.

Semua kredensial disimpan di perangkat sendiri, terenkripsi dengan Argon2id +
XChaCha20-Poly1305. Tidak ada akun, tidak ada server, tidak ada data yang
dikirim ke mana pun.

**Versi 1.0.0** — rilis stabil pertama.

## Keluarga SIMPUL

SIMPUL adalah nama keluarga; setiap aplikasi memakai nama belakangnya sendiri.

| Nama | Isi | Status |
|---|---|---|
| **SIMPUL Pass** | Sandi, kode 2FA, identitas, kartu, catatan rahasia | **1.0.0 — rilis ini** |
| SIMPUL Money | Keuangan pribadi | rencana |
| SIMPUL Note | Catatan | rencana |
| SIMPUL Gallery | Berkas dan media | rencana |

Janji keluarganya: **satu kunci, banyak aplikasi**. Satu brankas, dipakai
bersama; buka sekali, semua aplikasi SIMPUL terbuka. Karena itu nama belakang
dipasang sejak sekarang — mengganti nama di kemudian hari berarti memindahkan
data setiap pemakai.

## Isi repo

| Folder | Isi |
|---|---|
| `vault-core/` | Inti Rust: KDF, enkripsi, rantai kunci, TOTP (RFC 6238). Tanpa UI, tanpa jaringan. |
| `src-tauri/` | Cangkang aplikasi Tauri v2 + perintah yang menghubungkan UI ke inti. |
| `app/` | Antarmuka React + Vite. |
| `jembatan/` | Isi otomatis dari peramban: host lokal + ekstensi. |
| `docs/DESIGN.md` | Aturan desain: token warna, tipe, larangan. |

Identifier aplikasi: `com.unzzz.simpul.pass`. Brankas tetap disimpan di
`%APPDATA%\SIMPUL` supaya alamatnya tidak berubah walau identifier berganti.

## Cara pakai

### 1. Pasang

Unduh `SIMPUL Pass_1.0.0_x64-setup.exe`, jalankan, ikuti langkahnya. Pemasangan
per pemakai (`currentUser`), jadi tidak perlu hak administrator. Windows 10/11
64-bit; WebView2 dipasang otomatis bila belum ada.

### 2. Buka pertama kali

Saat pertama dibuka, SIMPUL Pass menawarkan **Buat brankas**:

- **Kata sandi utama** minimal 15 karakter, harus ada huruf besar **dan** huruf
  kecil, harus ada angka **dan** simbol, dan **tidak boleh ada spasi**.
- Aturan ini berlaku juga saat mengganti kata sandi utama di Pengaturan.
- Kata sandi utama **tidak bisa dipulihkan**. Tidak ada jalur reset, karena
  tidak ada yang menyimpan salinannya. Lupa berarti isi brankas hilang.
- Setelah dibuat, tersedia **frasa pemulihan** (12 kata) yang bisa dicatat untuk
  memulihkan akses bila kata sandi utama hilang.

Brankas disimpan di:

```
%APPDATA%\SIMPUL\vault.simpul
```

### 3. Menambah item

Tombol **+** di kanan atas. Pilih kategori (23 pilihan: Login, Catatan,
Identitas, Kata sandi, Kunci API, Lisensi, Basis data, Server, SSH, Wi-Fi, Bank,
Kartu, Crypto, SIM, Medis, Keanggotaan, Paspor, Hadiah, SSN, Kontak, Alamat,
Passkey, Produk), lalu isi:

- **Judul** — nama layanan, misalnya "Google".
- **Email atau nama pengguna** — satu kolom; bisa dipisah jadi dua bila perlu.
- **Kata sandi** — ada tombol mata untuk melihat, dan tombol generator.
- **Kode 2FA** — tempel kunci TOTP, kode 6 angka dihitung sendiri oleh aplikasi
  (RFC 6238), tanpa koneksi keluar.
- **Catatan**, tanggal kedaluwarsa, dan isian tambahan sesuai kategori.

### 4. Brankas, kategori, dan tag

- **Brankas** = kelompok besar (mis. Pribadi, Kerja). Bisa ditambah, diganti
  ikonnya, dan dibuka/ditutup.
- **Kategori** = jenis item, menentukan isian apa yang muncul.
- **Tag node** = tautan antar item, misalnya akun yang memakai satu kartu
  kredit. Tautan otomatis dihitung ulang oleh inti; tautan manual bisa dilepas
  dengan tombol silang di panel detail.

### 5. Kunci, salin, dan waktu

- **Kunci otomatis** — jendela terkunci sendiri setelah durasi yang dipilih di
  Pengaturan.
- **Salin** — sandi dan kode 2FA disalin ke clipboard lalu **dibersihkan
  sendiri** setelah beberapa detik (durasi diatur di Pengaturan). Clipboard
  adalah tempat paling bocor di pengelola sandi, karena itu umurnya dibatasi.
- **Monitor** — menandai sandi yang pendek (kurang dari 12 karakter), dipakai di
  lebih dari satu item, atau lebih dari 180 hari tidak diganti.

### 6. Cadangan

Pengaturan → **Cadangkan**. Brankas adalah satu berkas; menyalinnya sama dengan
menyalin seluruh isi. Lampiran disimpan di subfolder di sebelah berkas brankas,
jadi salin keduanya bila ada lampiran.

### 7. Isi otomatis dari peramban (opsional)

Folder `jembatan/` berisi host lokal dan ekstensi peramban. Ekstensi memanggil
proses lokal lewat token, bukan lewat jaringan. Belum dipasang otomatis oleh
pemasang.

### 8. Menghapus

- Hapus aplikasi lewat **Pengaturan Windows → Aplikasi**.
- Menghapus aplikasi **tidak** menghapus brankas. Untuk menghapus datanya juga,
  hapus folder `%APPDATA%\SIMPUL`.

## Menjalankan dari kode

```bash
# UI saja di browser (mode demo, data contoh, tidak disimpan)
cd app && npm install && npm run dev      # http://localhost:5178

# Aplikasi desktop lengkap (vault sungguhan)
cargo build -p simpul --release --features custom-protocol
./target/release/simpul.exe
```

`--features custom-protocol` wajib. Tanpa itu, `.exe` dibuat tanpa aset UI di
dalamnya dan mencoba memuat dari server dev `http://localhost:5178` — jalan
hanya kalau `npm run dev` sedang hidup, dan itu bukan aplikasi mandiri.

Membuat pemasang:

```bash
npm run tauri build -- --bundles nsis
# target/release/bundle/nsis/SIMPUL Pass_1.0.0_x64-setup.exe
```

## Uji

```bash
cargo test -p vault-core   # kriptografi + TOTP (vektor resmi RFC 6238)
cargo test -p simpul       # alur vault penuh, tanpa jendela
cd app && npx tsc --noEmit -p tsconfig.json
```

Uji alur membuktikan: buat vault → tambah item → kunci → sandi salah ditolak →
buka lagi utuh → ganti kata sandi utama → sandi lama mati → hapus item. Termasuk
pemeriksaan bahwa berkas vault tidak memuat sandi maupun domain dalam bentuk teks.

## Keamanan: apa yang dilindungi, apa yang belum

Dilindungi:

- Isi brankas terenkripsi Argon2id + XChaCha20-Poly1305; tidak ada sandi atau
  nama domain yang tersimpan sebagai teks.
- Tidak ada koneksi keluar sama sekali. Tidak ada telemetri.
- Menu klik-kanan bawaan WebView2 dimatikan, dan pintasan simpan/cetak/sumber
  (Ctrl+S, Ctrl+Shift+S, Ctrl+P, Ctrl+U) diblokir — supaya isi layar tidak bisa
  disimpan menjadi berkas HTML terbaca.
- Clipboard dibersihkan sendiri.

Belum ada:

- **Audit keamanan pihak ketiga.** Kode ini belum diperiksa orang lain.
- Pemeriksaan kebocoran daring di Monitor (memerlukan koneksi keluar, sengaja
  tidak disertakan).
- Impor dari peramban, dan aplikasi Android (versi native lama diarsipkan di
  `arsip/2026-12-10-native/`).

## Lisensi

MIT (c) 2026 Unzzz. Bebas dipakai, diubah, dan disebarkan, termasuk untuk
keperluan komersial, selama keterangan hak cipta dan izin ini disertakan.
Perangkat lunak diberikan apa adanya, tanpa jaminan.
