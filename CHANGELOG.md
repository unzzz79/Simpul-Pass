# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
versioning follows [Semantic Versioning](https://semver.org/).

## [1.0.6] — 2026-12-28

### Fixed

- **Animasi tab ponsel tetap terasa patah setelah 1.0.5.** Dua sebab di sisi
  JavaScript, bukan CSS: (1) kelas `.ganti` dipasang lewat `useEffect`, yang
  berjalan SETELAH bingkai pertama dilukis, jadi halaman baru sempat tampil
  penuh lalu melompat ke opacity 0 untuk memulai animasi; (2) kalau tab
  ditekan lagi sebelum 340 ms habis, kelasnya masih terpasang dan menambahkannya
  kembali tidak memulai animasi baru, sehingga halaman muncul tanpa fade.
  Sekarang kelas dipasang di `useLayoutEffect` (sebelum bingkai pertama) dan
  selalu dilepas lalu dipasang lagi dengan paksaan reflow.
  Terukur: tiap perpindahan punya `halaman-masuk:running` dengan
  `currentTime 0`, termasuk saat dua tab ditekan berurutan dalam 100 ms.

## [1.0.5] — 2026-12-28

### Fixed

- **Animasi pindah tab di Android terasa kasar saat berpindah antara Dukung,
  Monitor, dan Setelan.** Sebabnya fade bertumpuk tiga lapis pada elemen
  bersarang: `.kolom-penuh` (340 ms), `.halaman` di dalamnya (`muncul` 200 ms
  plus `translateY` 4px), dan di halaman Dukung setiap anak `.pon-lembar-isi`
  ikut beranimasi 340 ms. Opacity anak dikalikan opacity induk, jadi terangnya
  naik dua-tiga kali dengan laju berbeda dan kurvanya patah. Halaman daftar
  hanya kena satu lapis, itulah sebabnya transisi dari daftar terasa halus.
  Sekarang saat `.ganti` aktif hanya lapis terluar yang beranimasi; animasi
  masuk lembar detail tidak terpengaruh karena `.ganti` hanya dipasang saat
  pindah halaman.

## [1.0.4] — 2026-12-28

### Added

- **Pembaruan aplikasi.** Kartu "Pembaruan tersedia" muncul di pojok kanan
  bawah setiap kali brankas dibuka dan ada versi lebih baru. Tombol Abaikan
  menutupnya untuk sesi itu saja; centang "Jangan tampilkan lagi sampai
  pembaruan berikutnya" menyimpan versi yang diabaikan sehingga versi
  berikutnya tetap muncul. Baris Versi di Setelan > Tentang jadi rumah
  utamanya, lengkap dengan tombol Perbarui dan keterangan versi yang tersedia.
  Pemeriksaan memakai plugin updater Tauri: `latest.json` dibaca dari GitHub
  Releases, unduhan diverifikasi tanda tangan minisign.
- Halaman rilis untuk Android: tombol Perbarui membuka halaman unduhan karena
  APK dipasang manual.

### Fixed

- **Passkey akun tertukar.** Login sebagai akun B bisa memakai passkey akun A
  bila keduanya berada di domain yang sama. Dua cadangan yang mengabaikan akun
  dicabut: `cariPasskey` tidak lagi jatuh ke "passkey apa pun yang domainnya
  cocok" ketika situs menyebut kredensial tertentu (atau daftar kosong yang
  tetap berarti permintaan spesifik), dan `cariLoginPasangan` tidak lagi
  menempelkan passkey baru ke item tunggal di domain itu ketika situs menyebut
  akun yang tidak cocok. Kasus daftar benar-benar kosong kini jatuh ke tebakan
  domain hanya bila kandidatnya tepat satu; lebih dari satu berarti ambigu dan
  permintaan ditolak dengan pesan jelas alih-alih menebak.

### Changed

- Tombol "Tampilan node" dicabut dari kepala jendela desktop; kanvas tetap ada
  di kode tetapi tidak punya jalan masuk dari antarmuka. 

## [1.0.3] — 2026-12-14

### Changed

- Installer metadata: publisher and copyright are now filled in, and the
  description is in English. Previously the copyright field was empty and the
  publisher appeared in lower case.
- README explains the Windows SmartScreen warning and how to verify the
  download with its SHA-256.

## [1.0.2] — 2026-12-14

### Added

- A support card behind the "Support SIMPUL" entry in the sidebar: two QR codes
  side by side (Saweria and Buy Me a Coffee), each with its own link, copy
  button, and open-in-browser button. The entry only appears when at least one
  destination is configured.

## [1.0.1] — 2026-12-14

### Fixed

- The built-in WebView2 context menu could still appear on right click, even
  though the setting that disables it read back as `false`. The menu is now
  cancelled through the `ContextMenuRequested` event, which fires before the
  menu is drawn.
- Attachment preview windows have their own webview and were not covered by the
  context menu fix. Every window created now gets the same treatment.

### Changed

- The "All items" entry in the sidebar uses the SIMPUL logo as a single colour
  icon: it follows the accent colour, and turns white when the entry is
  selected.
- The pinned marker in the item list is a solid star instead of an outline.
- Settings, Monitor, and Trash have a back arrow next to the title.
- The search field stretches the full width between the brand and the action
  buttons.
- Documentation, folder names, and installer scripts are in English.

## [1.0.0] — 2026-12-13

First stable release.

### Added

- Windows installer (NSIS, per user, no administrator rights required).
- Frameless window with its own title bar: minimise, maximise, close, and a
  draggable header.
- 23 item categories: Login, Note, Identity, Password, API key, License,
  Database, Server, SSH, Wi-Fi, Bank, Card, Crypto, SIM, Medical, Membership,
  Passport, Gift card, SSN, Contact, Address, Passkey, Product.
- Password generator, file attachments, 12-word recovery phrase, and backup.
- Node tags: links between items recomputed by the core, with manual links
  removable from the detail panel.
- Monitor: flags passwords that are short, reused, or older than 180 days.
- Four interface languages: Indonesian, English, Japanese, Chinese — including
  form labels, example values, and month names.
- Auto-lock, and a clipboard that clears itself after a few seconds.

### Security

- The built-in WebView2 context menu is disabled, and the save, print, and
  view-source shortcuts are blocked, so screen contents cannot be written out as
  a readable file.
- The setting is read back after being applied and recorded in
  `%APPDATA%\SIMPUL\menu-klik-kanan.txt`, so it can be verified from outside the
  application instead of assumed.
- Vault writes are atomic: a failure halfway through does not damage the previous
  contents and leaves no temporary file behind.
- KDF parameters read from an opened file are range-checked; a file with values
  outside the allowed bounds is rejected, so a hostile file cannot force the
  device to work itself to exhaustion.

### Changed

- Product name, window title, and installer are now SIMPUL Pass.
- Application identifier is `com.unzzz.simpul.pass`. The vault is still read from
  `%APPDATA%\SIMPUL\vault.simpul` so existing data does not appear to vanish.
- Master key rules: at least 15 characters, upper and lower case, a digit and a
  symbol, no spaces — enforced both at creation and when changing the key.
- Default vault icon is Landmark (previously scissors). Vaults stored with the
  older `kriya` or `bitcoin` icons are mapped to the new one.
- Documentation, folder names, and installer scripts are in English.

### Removed

- Build artifacts (`*.exe`, `*.apk`, `*.idsig`) were removed from the repository
  history. They belong in Releases, not in Git.

### Notes

- `.cargo/config.toml` sets `/DEBUG:NONE`. From 13 December 2026 the Windows
  linker fails on this project with `LNK1318: Unexpected PDB error`, including on
  code that has not been touched; disabling PDB generation resolves it.
