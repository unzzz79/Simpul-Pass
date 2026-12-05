# Isi otomatis di peramban

Status: **tahap 1** — mengisi nama pengguna, kata sandi, dan kode 2FA lewat klik
ikon di kolom sandi. Belum ada tawaran "simpan sandi baru", belum ada passkey.

## Cara kerja

Peramban tidak mengizinkan aplikasi luar membaca halaman web. Jadi jalurnya
tiga lapis:

```
Brave / Chrome / Edge
  └─ ekstensi SIMPUL (manifest V3)
       ├─ content script: cari kolom sandi, tahu domain halaman
       └─ chrome.runtime.sendNativeMessage()
            └─ simpul-host.exe        (native messaging, stdio)
                 └─ TCP 127.0.0.1:<port acak>
                      └─ aplikasi SIMPUL (brankas harus terbuka)
```

Aplikasi menulis `%APPDATA%\SIMPUL\jembatan.json` berisi port dan token acak
setiap kali dijalankan, lalu menghapusnya saat ditutup.

## Keamanan

| Lapisan | Yang dijaga |
| --- | --- |
| Hanya `127.0.0.1` | tidak bisa dijangkau dari jaringan |
| Port acak tiap jalan | tidak bisa ditebak proses lain |
| Token 32 heksadesimal (128 bit) | permintaan tanpa token ditolak |
| Brankas harus terbuka | sandi tidak keluar saat terkunci |
| `allowed_origins` | hanya ekstensi dengan ID SIMPUL yang boleh memanggil host |
| Domain dicocokkan di aplikasi | sandi bank tidak bisa dikirim ke domain lain |

Yang **tidak** dijaga: proses milik pengguna yang sama bisa membaca
`jembatan.json` dan memanggil jembatan selama brankas terbuka. Ini sama dengan
Bitwarden dan KeePassXC — pengguna yang sama memang sudah bisa membaca berkas
brankas.

## Pemasangan

```powershell
# 1. bangun host (sekali)
cargo build -p simpul-host --release

# 2. daftarkan ke tiga peramban (tanpa admin)
powershell -ExecutionPolicy Bypass -File jembatan\pasang.ps1
```

Lalu di peramban:

1. buka `brave://extensions` (atau `chrome://extensions`, `edge://extensions`)
2. nyalakan **Mode pengembang**
3. **Muat yang belum dikemas** → pilih folder `jembatan/ekstensi`
4. tutup dan buka ulang peramban

ID ekstensi harus `enjifmknnbbfpbmehdppkkabgacghbgj` (dipatok lewat `key` di
`manifest.json`). Kalau berbeda, jalankan ulang:

```powershell
powershell -ExecutionPolicy Bypass -File jembatan\pasang.ps1 -EkstensiId <id yang tampil>
```

Mencopot:

```powershell
powershell -ExecutionPolicy Bypass -File jembatan\copot.ps1
```

## Pemakaian

1. Aplikasi SIMPUL terbuka dan brankasnya sudah dibuka kuncinya
2. Buka halaman login
3. Ikon logo SIMPUL muncul di dalam kolom email/nama pengguna **dan** kolom sandi
4. Klik → daftar akun untuk domain itu → pilih satu
5. Nama pengguna, kata sandi, dan kode 2FA (kalau ada) terisi

Kalau brankas terkunci, ikon menampilkan pesan bahwa brankas perlu dibuka dulu.

## Batas yang diketahui

- Hanya `http://` dan `https://`; `file://` tidak punya domain sehingga tidak
  ada akun yang cocok.
- Kolom di dalam iframe ikut dipindai, tetapi ikon muncul di dalam iframe itu
  (posisinya relatif terhadap iframe, bukan halaman induk).
- Situs yang menggambar kolom login dengan `contenteditable` atau shadow DOM
  sendiri tidak terdeteksi.
- Pada halaman yang memisahkan langkah email dan sandi (mis. Google), ikon di
  kolom email hanya mengisi email; sandi menyusul di langkah berikutnya.
- Belum ada tawaran menyimpan sandi baru setelah berhasil masuk.
- Passkey belum didukung.

## Uji yang sudah dijalankan

- `cargo test -p simpul --lib sambungan` → 2 lulus (pembersihan domain,
  pencocokan subdomain termasuk penolakan `contoh.id.evil.com`).
- Jembatan TCP: status terbuka/terkunci, token salah ditolak
  (`token tidak sah`), dan `isi` ditolak saat brankas terkunci.
- Content script di halaman login tiruan: ikon 24px berada di dalam batas kolom
  sandi, panel menampilkan dua akun, dan memilih akun mengisi email + sandi +
  kode 2FA serta memicu 3 event `input` (kompatibel React).