# Changelog

All notable changes to this project are documented here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and
versioning follows [Semantic Versioning](https://semver.org/).

## [1.1.1] — 2026-12-30

### Fixed

- **The 2FA camera scanner could close before it was seen.** The overlay swapped
  animation names to play its closing keyframe, and Android's WebView does not
  start a new animation on an element that has already finished animating, so
  the card disappeared the moment it was removed. It now uses a single visible
  state with CSS transitions, and releases the component on `transitionend`
  with a timer only as a fallback.
- **The scanner was confined to the edit sheet.** That sheet carries a
  transform for its pull gesture, which makes it the reference box for any
  fixed-position child. The overlay is now rendered through a portal on the
  body, so the scrim covers the window while the form keeps its state.
- **Back closed the edit page instead of the scanner.** The overlay now
  registers with the layer history used by every other sheet.
- **Tapping the dimmed area did nothing on the phone.** It listened for mouse
  events only, and touch does not always produce them; it now uses pointer
  events on every surface.
- The camera restarted on every render because the parent passes an inline
  callback; the handler is held in a ref.

### Changed

- The backdrop blur, the sweeping scan line and the viewfinder box are gone —
  only the edges are darkened. The blur forced the browser to recompute
  everything behind the overlay each frame, which made the transition heavy.
- Scrim and card both run 340 ms on a single curve, entering and leaving. Entry
  fades and slides up, exit fades and slides down.

## [1.1.0] — 2026-12-30

### Added

- **Scan a 2FA QR code with the camera.** The seed field now has a camera button
  that opens a live preview; the `otpauth://` QR is decoded in the page with
  `jsQR` and only the `secret` parameter lands in the field. Nothing is uploaded:
  frames are drawn to a 480 px canvas, decoded in memory, and the camera stops
  the moment a code is read. Desktop grants camera permission through Tauri's
  permission handler; Android declares `CAMERA` in the manifest. Four languages
  included.

### Fixed

- **Restoring a `.simpul` backup failed on Android.** The file input filtered by
  extension, and Android picks files by MIME type — `.simpul` has none, so the
  backup never appeared in the picker and could not be chosen at all. The picker
  now accepts any file and the contents are validated instead. Reading also goes
  through `TextDecoder` rather than `File.text()`, whose encoding guess is not
  reliable in the Android WebView.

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
