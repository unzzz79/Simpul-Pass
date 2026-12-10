# Migrasi SIMPUL ke aplikasi native

Keputusan: **Compose Multiplatform (Kotlin)**. Satu kode UI untuk Android dan
desktop Windows, digambar langsung oleh sistem — tanpa WebView.

Versi lama (React di dalam WebView) disimpan di branch **`webview-lama`**, tidak
dihapus, supaya bisa dibandingkan atau dikembalikan.

## Kenapa bukan yang lain

- **Flutter** juga native, tetapi mesin Rust (`vault-core`) harus dijembatani
  lewat FFI tulisan sendiri. Compose punya UniFFI yang menghasilkan binding
  Kotlin otomatis.
- **Android Compose + desktop terpisah** paling asli di masing-masing sistem,
  tetapi berarti dua kode UI dan dua kali kerja untuk setiap perubahan.

## Bagian yang TIDAK ditulis ulang

`vault-core` (Rust, 2.259 baris, 58 fungsi) tetap menjadi satu-satunya tempat
kripto dan format brankas:

- Argon2id 128 MiB + XChaCha20-Poly1305
- format `vault.simpul`
- frasa pemulihan 12/24 kata
- TOTP, lampiran, kebijakan sandi

Aplikasi native memanggilnya lewat **UniFFI**: satu berkas `.udl`/anotasi
menghasilkan binding Kotlin, dan pustaka dinamis dibangun untuk Windows
(`.dll`) serta Android (`libsimpul_core.so` per ABI).

Kalau kripto ditulis ulang di Kotlin, berkas brankas lama berisiko tidak
terbaca. Itu kerugian yang tidak perlu diambil.

## Yang ditulis ulang

UI React 6.341 baris → Compose. Ini pekerjaan utama, bukan tambahan.

## Urutan

1. **Kerangka** — Gradle, tema warna, layar kunci, daftar, navigasi bawah. **Selesai.**
2. **Jembatan Rust** — `uniffi` di `vault-core`, binding Kotlin, muat `.dll`
   di desktop dan `.so` di Android. **Selesai.**
3. **Alur data nyata** — buka/buat brankas, daftar, detail, simpan, hapus. **Selesai.**
4. **Fitur lengkap** — formulir item, kolom kustom, lampiran, tag, Monitor,
   Sampah, Setelan, pembuat sandi. **Sebagian**: formulir item dasar sudah;
   sisanya belum.
5. **Android** — target kedua, dengan penyesuaian yang Kaka sebut: ukuran
   layar, safe-area, dan tarikan kartu bawah yang mengikuti gestur asli.
   **Sebagian**: target dan APK jalan; sidik jari, safe-area, tombol kembali
   belum.

Tambahan di luar rancangan awal: **sinkronisasi** (`docs/sinkronisasi.md`) —
desktop menjadi tuan rumah, HP klien. Teruji di satu mesin, belum lintas
perangkat.

## Keadaan sekarang

`native/` sudah memakai kripto dan penyimpanan sungguhan: brankas terenkripsi
`vault-core` lewat `vault-bridge`, berkas di folder privat aplikasi. Item yang
disimpan bertahan setelah dibuka ulang, sandi salah ditolak, dan sandi mentah
tidak ditemukan di dalam berkas (diperiksa uji `UjiJembatan` dan `UjiBrankas`).

Yang **belum** ada, jadi jangan diandalkan: kolom kustom, lampiran, tag,
Monitor, Sampah, pembuat sandi, sidik jari Android, dan bukti sinkronisasi
lintas perangkat.

Perintah build dan jebakannya ada di `references/build-native.md` pada skill
`simpul-desktop`.

## Keputusan: native menggantikan desktop juga

Kaka memutuskan versi native dipakai untuk **desktop dan HP**; WebView tidak
lagi jadi aplikasi utama. Urutan pemindahan sengaja tidak dilakukan sekarang,
karena master baru boleh pindah setelah native terbukti:

1. sinkron dua perangkat terbukti (uji dua brankas sudah ada: `UjiDuaPerangkat`)
2. fitur langkah 4 dan 5 yang masih kurang dilengkapi
3. setelah itu baru: `master` menjadi native, versi WebView dipindah ke branch
   `webview-lama` + tag, dan `README` diperbarui
4. rollback kapan saja: format brankas sama (`vault-core`), jadi tidak perlu
   ekspor-impor data

Selama langkah 1-2 belum tuntas, WebView tetap utuh dan tetap bisa dipakai.

## Penyesuaian Android (langkah 5)

- `WindowInsets` untuk bar notifikasi dan bar gestur
- tarikan kartu bawah memakai `AnchoredDraggable` bawaan Compose, bukan
  hitungan pointer manual
- tombol kembali sistem menutup kartu sebelum keluar aplikasi
- sidik jari lewat `BiometricPrompt`