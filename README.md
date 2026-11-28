# SIMPUL

Password manager lokal. Terikat, bukan terbuka.

Semua kredensial disimpan di perangkat sendiri, terenkripsi dengan Argon2id +
XChaCha20-Poly1305. Tidak ada akun, tidak ada server, tidak ada data yang dikirim.

## Isi repo

| Folder | Isi |
|---|---|
| `vault-core/` | Inti Rust: KDF, enkripsi, rantai kunci, TOTP (RFC 6238). Tanpa UI, tanpa jaringan. |
| `src-tauri/` | Cangkang aplikasi Tauri v2 + perintah yang menghubungkan UI ke inti. |
| `app/` | Antarmuka React + Vite. |
| `docs/DESIGN.md` | Aturan desain: token warna, tipe, larangan. |

## Menjalankan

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

Vault pertama dibuat dari layar awal: masukkan kata sandi utama minimal 10
karakter, ulangi, lalu **Buat vault**.

- Lokasi vault: `%APPDATA%\SIMPUL\vault.simpul`
- Kata sandi utama **tidak bisa dipulihkan** — tidak ada jalur reset, karena
  tidak ada yang menyimpan salinannya.
- Ingin mulai dari nol: tutup aplikasi, hapus berkas vault itu, jalankan lagi.

## Uji

```bash
cargo test -p vault-core   # kriptografi + TOTP (vektor resmi RFC 6238)
cargo test -p simpul       # alur vault penuh, tanpa jendela
cd app && npx tsc --noEmit -p tsconfig.json
```

Uji alur membuktikan: buat vault → tambah item → kunci → sandi salah ditolak →
buka lagi utuh → ganti kata sandi utama → sandi lama mati → hapus item. Termasuk
pemeriksaan bahwa berkas vault tidak memuat sandi maupun domain dalam bentuk teks.

## Yang belum ada

Impor dari browser, recovery key, generator sandi, graf node, installer, dan
aplikasi Android (NDK belum dipasang). Rencana lengkap ada di planner Obsidian
`Project/Planner/SIMPUL-Password-Manager.md`.