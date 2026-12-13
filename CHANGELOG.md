# Riwayat perubahan

Format mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/),
versi mengikuti [Semantic Versioning](https://semver.org/lang/id/).

## [1.0.0] — 13 Desember 2026

Rilis stabil pertama, dan sekaligus pergantian nama menjadi **SIMPUL Pass**
(bagian dari keluarga SIMPUL: Pass, Money, Note, Gallery).

### Ditambahkan

- Pemasang Windows (NSIS, per pemakai, tanpa hak administrator).
- Jendela tanpa bingkai: bilah sendiri berisi minimize, maksimalkan, tutup, dan
  kepala jendela bisa dipakai menyeret.
- 23 kategori item — Login, Catatan, Identitas, Kata sandi, Kunci API, Lisensi,
  Basis data, Server, SSH, Wi-Fi, Bank, Kartu, Crypto, SIM, Medis, Keanggotaan,
  Paspor, Hadiah, SSN, Kontak, Alamat, Passkey, Produk.
- Generator sandi, lampiran berkas, frasa pemulihan 12 kata, dan cadangan.
- Tag node: tautan antar item yang dihitung ulang oleh inti; tautan manual bisa
  dilepas dari panel detail.
- Monitor: menandai sandi pendek, ganda, atau lebih dari 180 hari.
- Empat bahasa antarmuka: Indonesia, Inggris, Jepang, Mandarin — termasuk label
  formulir, contoh isian, dan nama bulan.
- Kunci otomatis, dan clipboard yang membersihkan diri setelah beberapa detik.

### Keamanan

- Menu klik-kanan bawaan WebView2 dimatikan. Sebelumnya "Save as..." menulis
  seluruh isi layar menjadi berkas HTML terbaca — termasuk judul item, surel,
  catatan, dan kode 2FA yang sedang tampil.
- Pintasan simpan, cetak, dan lihat sumber (Ctrl+S, Ctrl+Shift+S, Ctrl+P,
  Ctrl+U) diblokir di sisi halaman.
- Nilai setelan dibaca ulang setelah disetel dan ditulis ke
  `%APPDATA%\SIMPUL\menu-klik-kanan.txt` sebagai bukti, bukan asumsi.
- Penulisan brankas bersifat atomik: gagal di tengah jalan tidak merusak isi
  lama, dan tidak meninggalkan berkas sementara.
- Parameter KDF dari berkas yang dibuka diperiksa; berkas dengan nilai di luar
  batas ditolak, sehingga berkas jahat tidak bisa memaksa perangkat bekerja
  sampai kehabisan tenaga.

### Diubah

- Nama produk, judul jendela, dan pemasang menjadi SIMPUL Pass.
- Identifier aplikasi menjadi `com.unzzz.simpul.pass`. Brankas tetap dibaca dari
  `%APPDATA%\SIMPUL\vault.simpul` supaya data lama tidak seolah hilang.
- Aturan kata sandi utama: minimal 15 karakter, huruf besar dan kecil, angka dan
  simbol, tanpa spasi — berlaku juga saat mengganti kata sandi utama.
- Ikon brankas bawaan: Landmark (sebelumnya gunting). Brankas lama dengan ikon
  `kriya` atau `bitcoin` dipetakan ke ikon baru.

### Catatan teknis

- `.cargo/config.toml` memakai `/DEBUG:NONE`. Sejak 13 Desember 2026 penaut
  Windows gagal dengan `LNK1318: Unexpected PDB error` pada proyek ini — juga
  pada kode yang belum disentuh — dan mematikan pembuatan `.pdb` menyelesaikannya.
