# Riwayat perubahan SIMPUL

Catatan setiap build: apa yang berubah, apa yang diperbaiki, dan apa yang masih
terbuka. Urutan terbaru di atas.

Berkas installer selalu `docs/SIMPUL-0.1.0-x64-setup.exe` — nama berkas tidak
berganti, jadi versi diukur dari commit terakhir.

---

## Build 09 Des 2026 · 12:xx — aplikasi Android berjalan

APK pertama berhasil dipasang dan dipakai di emulator (Android 15, x86_64).

- NDK 27 + target Rust Android + JDK 21 disiapkan
- `src-tauri/gen/android` dibuat; brankas memakai `app_data_dir()` di Android,
  desktop tetap `%APPDATA%\SIMPULault.simpul` supaya brankas lama tidak
  "hilang"
- tata letak ponsel (<=700px): satu kolom, daftar bergantian dengan detail,
  tombol kembali di kepala detail
- jembatan ekstensi tidak dijalankan di Android

Teruji di emulator: buat brankas -> frasa pemulihan -> daftar -> tambah
"Akun Android" -> detail tampil, daftar `display: none`, tombol kembali
tampil. Argon2id 128 MiB butuh ~30 detik di emulator saat membuat brankas.

**Belum ada sinkronisasi.** Rancangan ada di `docs/sinkronisasi.md`, kode
belum ditulis.

---

## Build 09 Des 2026 · 10:xx — kolom kustom selaras dengan kolom bawaan

Kotak bergaris putus-putus dengan dua kolom sejajar (nama | isi) diganti:
tiap kolom kustom sekarang berbentuk sama dengan Email / Nama pengguna.

- nama kolom ditulis di tempat label; garis putus-putus saat disorot
  menandakan bisa diketik
- isian selebar formulir; tombol hapus (x) DI DALAM isian sisi kanan,
  seperti tombol mata di kolom sandi
- tombol "+ Buat kolom kustom" selebar isian, di bawah semua kolom

Terukur (formulir Login): label kiri 335 lebar 560 font 12.5px, isian kiri
335 lebar 560 tinggi 38 — sama dengan kolom Email. Simpan, sunting ulang,
dan hapus baris semuanya bekerja.

---

## Build 09 Des 2026 · 09:xx — popup ekstensi jadi dua kolom

Popup berpindah layar (daftar -> rincian -> kembali). Sekarang berdampingan:
**daftar | rincian**, lebar 760px.

- setiap kolom `min-height: 0`; tanpa itu daftar panjang mendorong popup
  melewati batas tinggi 560px
- kolom kanan punya keadaan kosong "Belum ada yang dipilih"
- baris yang terbuka ditandai `.dipilih`; tombol kembali dihapus, Escape
  mengosongkan pilihan
- animasi geser diganti pudar 150ms — geser terasa berkedip kalau kolom
  kanan berganti tiap klik

Terukur: peti `380px 380px`, body 760x560 tanpa luber, 11 akun, sandi
`••••••••••`, baris `.dipilih` = 1.

---

## Build 08 Des 2026 · 04:xx — perbaikan: kelas `buka` bentrok dengan layar kunci

**Commit kode:** `d3b77e4`

Kelas keadaan terbuka untuk kartu lipat Aca namai `buka` — padahal `buka`
sudah dipakai layar kunci (`Gerbang`). Setiap kartu yang terbuka ikut
mendapat aturan layar kunci:

```css
.buka { display: grid; align-content: center; justify-items: center }
.buka::before, .buka::after  →  pola logo SIMPUL 360×360, opacity .07,
                                rotate -12deg, mask radial
```

Gejalanya persis seperti yang Kaka lihat:

```
kartu berlatar pola logo berulang (watermark)
isi kartu ke tengah, bukan rata kiri
```

Perbaikan: kelas diganti `terbuka` (`.lipat.terbuka`, `.panah-lipat.terbuka`).

Terukur: elemen berlatar bergambar di panel detail **8 → 0**; kartu jadi
`display:block`; `baris-meta` kembali `flex` rata kiri; animasi lipat tetap
jalan (`0px → 29px`, opacity `0 → 1`).

**Pelajaran:** nama kelas keadaan harus khas. `buka`, `aktif`, `terbuka` di
proyek ini sudah punya arti lain.

---

## Build 08 Des 2026 · 07:xx — dropdown: pola bayangan + pilihan yang butuh 2–3 klik

**Commit kode:** `c55e5f5`

Dua bug pada dropdown **Kunci otomatis** dan **Bersihkan clipboard**, dan
keduanya berbeda akar.

### 1. Bayangan pola di tombol
Sama persis dengan watermark kartu lipat: kelas keadaan bernama `buka`, padahal
`.buka` milik layar kunci (`display:grid`, `align-content:center`, pola logo di
`::before`/`::after`). Tombol dropdown ikut mendapat pola itu.

Perbaikan: kelas `buka-panel` (`.pilih-tombol.buka-panel`).

Terukur: `className` → `pilih-tombol buka-panel`; `backgroundImage` `none`;
`::before` `none`.

### 2. Ganti nilai butuh 2–3 kali percobaan
Panel dropdown dilukis lewat `createPortal` ke `<body>`, jadi ia **bukan
keturunan** `akar`. Penangan klik-luar hanya memeriksa:

```js
if (!akar.current?.contains(e.target)) tutupPanel()
```

Mousedown pada opsi dianggap "klik di luar" → panel langsung menutup sebelum
event `click` sempat jalan → pilihan tidak tersimpan. Kadang berhasil hanya
kalau `click` kebetulan selesai lebih dulu. **Itu sebabnya butuh diulang.**

Perbaikan: tambah pemeriksaan kedua.

```js
const diPanel = Boolean(sasaran?.closest?.('.pilih-menu'))
if (!diPanel && !akar.current?.contains(sasaran)) tutupPanel()
```

Terukur: `5 menit → 30 menit` berubah pada **klik pertama**, dan lima percobaan
berurutan (5, 15, Mati, 3, 30) semuanya berubah sekali klik.

**Pola yang berulang dua kali hari ini:** nama kelas umum yang sudah dipakai
bagian lain. `buka` merusak kartu lipat, lalu merusak dropdown.

---

## Build 08 Des 2026 · 06:xx — halaman lebar: ditengahkan, kartu menyesuaikan

**Commit kode:** `ac7a5bc`

`.halaman` terkunci `max-width: 980px` dan menempel ke kiri. Terukur di jendela
1650px: sisa kanan **384px**, sisa kiri **0px** — ruang kosong menumpuk di satu
sisi, itu yang terasa janggal (bukan semata "sempit").

```css
.halaman { max-width: 1180px; margin-inline: auto; width: 100%; }
.stat-grid { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
```

Tidak dibuat selebar jendela: di 1920px baris teks mencapai ~1600px dan mata
sulit berpindah baris.

Terukur:

```
Monitor 1240   halaman 944    sisa 0/10      kolom stat 4
Monitor 1650   halaman 1180   sisa 87/97     kolom stat 4 (271px tiap kartu)
Monitor 1920   halaman 1180   sisa 222/232   kolom stat 4
Sampah  1920   halaman 1180   sisa 227/227
```

Catatan percobaan `minmax`: **190px** → 5 kolom (kartu menyempit tanpa guna,
isinya cuma 4); **240px** → 3 kolom di 1240 (malah turun). **200px** memberi 4
kolom stabil dari 1240 sampai 1920.

---

## Build 08 Des 2026 · 05:xx — sisa jarak judul saat kartu terlipat

**Commit kode:** `bf4d969`

Kaka melihat judul kartu terlipat seperti "terlalu ke atas" dengan ruang kosong
di bawah. Terukur: kartu **63px** untuk judul setinggi 17px — jarak atas 16px,
jarak bawah **30px** (16px padding + 14px margin bawah `<h4>`).

Penyebabnya `.kartu h4 { margin-bottom: 14px }`, yaitu jarak antara judul dan
isi. Saat isi dilipat tingginya 0, jarak itu tetap ada.

```css
.kartu:has(> .lipat:not(.terbuka)) h4 { margin-bottom: 0 }
```

`:has()` dipakai supaya aturan ini hanya berlaku pada kartu yang punya bagian
lipat — kartu kredensial dan metadata tidak terpengaruh. `margin-bottom` juga
diberi transisi 260ms agar menyusut bersama tinggi isi.

Terukur sesudah: kartu `63px → 49px`, jarak atas 16px dan bawah 16px
(simetris); selama animasi bertahap (0,70px pada 150ms), tidak melompat.

---

## Build 08 Des 2026 · 03:xx — tag node: klik, lipat, modal sendiri

**Commit kode:** `eadd904`

### 1. Pil node membuka item terkait
Sebelumnya pil hanya hiasan. Kini `<button>` yang memanggil `onBukaNode(judul)`;
App mencari item dengan judul itu (tanpa beda huruf besar/kecil) lalu
memilihnya. Judul tidak dijamin unik, jadi dipilih yang pertama cocok — sama
seperti perilaku pencarian.

Terukur: klik pil `Facebook` → panel detail berganti ke Facebook.

### 2. Tambah tag tidak lagi memakai `window.prompt`
Dialog bawaan peramban berjudul **"tauri.localhost says"** — tidak mengikuti
tema, tidak bisa digayakan, dan terbaca seperti galat sistem, bukan bagian
aplikasi.

Komponen baru `MasukanTeks.tsx`: kartu bergaya SIMPUL (portal ke body seperti
`Konfirmasi`), ikon tag, input dengan fokus otomatis, tombol Batal/Simpan,
Enter menyimpan, Escape menutup, tombol Simpan mati saat kosong. Tag ganda
ditolak dengan kabar "Tag itu sudah ada."

Terukur: modal muncul, fokus di input, simpan `kerja` → pil `kerja` tampil,
modal tertutup, `window.prompt` tidak pernah dipanggil.

### 3. Kartu Tag Node dan Info selengkapnya bisa dilipat
Keduanya memakai mekanisme yang sama: **`grid-template-rows: 0fr → 1fr`**,
bukan `display: none` atau `max-height`. Tinggi mengikuti isi sebenarnya, jadi
animasinya mulus berapa pun jumlah barisnya. Ditambah pudar 200ms dan panah
berputar 180° dalam 260ms.

Terukur pada kartu info: `0px → 110px` (100ms) → `151px` (300ms); panah ikut
berputar; `aria-expanded` berganti `true`/`false`.

Kepala kartu kini `<button>` selebar kartu dengan `aria-expanded`/`aria-controls`.

Build: `tsc` bersih, `npm build` 17,06s, `cargo build` ok, `cek:bahasa` 0 kunci
mati. Sketsa `177-tag-modal-terang`, `178-tag-modal-gelap`.

---

## Build 08 Des 2026 · 01:xx — lampiran: latar, unduh, jendela pratinjau, node

**Commit kode:** `07acf6d`

Empat permintaan Kaka sekaligus, dan semuanya berakar pada hal yang berbeda.

### 1. Latar kotak lampiran
`--surface-2` (#f1f5f9) → `--latar` (#f8fafc), sama dengan `.kotak-catatan`.
Sebelumnya lampiran terlihat **lebih gelap** dari kotak catatan di bawahnya,
padahal keduanya kotak isi di dalam kartu yang sama.

Terukur: `getComputedStyle(...).backgroundColor` → `rgb(248, 250, 252)`.

### 2. Tombol unduh tidak bekerja
**Akar masalah:** jendela Tauri tidak punya mesin unduh. `<a download>` dengan
`href="data:..."` lalu `.click()` tidak menulis apa pun — tombol tampak
bekerja, tanpa galat, tanpa berkas.

**Perbaikan:** perintah Rust `simpan_lampiran` menulis sendiri dengan
`std::fs::write` ke folder Unduhan; nama bentrok diberi akhiran `(1)`, `(2)`.

Terukur: klik unduh → `Downloads/contoh-gambar.png`, **2.595 byte**, awalan
`\x89PNG\r\n\x1a\n` (PNG asli, bukan berkas kosong).

### 3. Panel pratinjau jadi jendela terpisah
Perintah `buka_pratinjau_lampiran` + komponen `PratinjauLampiran`. Jendela bisa
dipindah ke monitor lain dan tetap terbuka.

Isi berkas **tidak** lewat URL: jendela memanggil `info_pratinjau` lalu
`baca_lampiran` sendiri, jadi tidak ada sandi berpindah antar jendela.

Tiga jalan buntu sebelum berhasil — semuanya terbukti saat diuji:

```
a. WebviewUrl::App("index.html?x=1")   query string dibuang → about:blank
b. initialization_script               tidak terpasang pada jendela yang
                                       dibuat saat aplikasi sudah berjalan
c. membangun jendela di badan perintah  jendela berjudul benar tetapi
                                       about:blank; tidak ada skrip berjalan
                                       (log: info_pratinjau hanya untuk "main")
```

Jawaban akhir: `run_on_main_thread` + state Rust + perintah pembaca.

### 4. Tag node otomatis tidak berfungsi
**Akar masalah:** aturan "domain item = domain surel" tidak pernah terpenuhi
pada data nyata. Terukur **209 item → 0 node**, padahal
`contoh@example.com` dipakai di **68 item**. Item Gmail disimpan dengan
domain `accounts.google.com` / `google.com`, bukan `gmail.com`.

**Perbaikan:** tabel `PENYEDIA` (gmail→google/youtube, proton→
account.proton.me, outlook→live/microsoft, yahoo, icloud) **plus** jalur kedua
lewat judul item ("Gmail", "Proton") yang hanya berlaku bila surel memang milik
penyedia itu. Domain tak dikenal tetap memakai aturan lama, jadi surel kantor
tetap benar dan item Facebook dengan surel gmail tetap bukan akun surel.

5 uji baru (11 total). Build: `tsc` bersih, `npm build` 6,00s, `cargo build` ok,
`cargo test` 51 + 7 + 5 + 7 lulus. Sketsa `175-dua-jendela`,
`176-pratinjau-jendela`.

---

## Build 07 Des 2026 · 22:xx — popup ekstensi seperti aplikasi kecil

**Commit kode:** `545df2c`

Klik ikon ekstensi sekarang membuka **jendela 360×560 berisi daftar akun**,
bukan cuma ikon kecil yang menempel di kolom sandi halaman.

```
┌──────────────────────────────┐
│ [logo] SIMPUL        [↗]     │
│        Brankas terbuka       │
├──────────────────────────────┤
│ Untuk situs ini  contoh.id   │
│ [🔍 Cari akun              ] │
├──────────────────────────────┤
│ (A) Audit Satu               │
│     satu@contoh.id           │
│ (G) Gmail Uzumaki   situs ini│
│     contoh@example.com        │
│ (T) TeraBox                  │
│     contoh@example.com        │
├──────────────────────────────┤
│ ● 10 akun                    │
└──────────────────────────────┘
```

### Yang ada di popup
- status brankas di kepala; tombol ↗ membuka aplikasi
- domain tab aktif — **hanya domain web**; `chrome-extension://` dan
  `chrome://` tidak ditampilkan karena id ekstensi tidak berarti bagi pemakai
- kotak cari menyaring judul, nama pengguna, dan domain
- lencana `situs ini` untuk akun yang domainnya cocok, `2FA` untuk yang punya seed
- panah atas/bawah + Enter, tidak wajib pakai mouse
- bila aplikasi mati atau brankas terkunci: panel penjelasan + tombol buka

### Sandi tidak lewat popup
Popup hanya meminta aksi `daftar` — **tanpa sandi**. Setelah pemakai memilih,
popup menyuruh content script mengisi lewat pesan `simpul-popup`; sandi
berpindah dari aplikasi langsung ke halaman, tidak pernah singgah di popup.

### Aksi jembatan baru
```rust
"daftar" => { ... }   // semua item + penyaring "kata", tanpa sandi
```
`cocokDomain` dihitung terhadap domain tab supaya akun relevan naik ke atas.
Host juga dapat aksi `buka` — satu-satunya yang **tidak** diteruskan ke
aplikasi, karena justru aplikasinya yang belum jalan.

### Bug yang ditemukan saat menguji
1. **`[hidden]` kalah oleh `.konteks { display: flex }`** — aturan kelas
   mengalahkan `display:none` bawaan peramban, jadi panel konteks tampil
   padahal `hidden`. Ditambah `[hidden] { display: none !important }`.
2. **Judul dan nama pengguna menyambung** jadi `contoh@example.com`.
   Keduanya `<span>` (inline) di dalam `<button>`; `.akun-teks` dijadikan
   `flex-direction: column`.
3. **Instance kedua mematikan jembatan instance pertama.** Instance baru
   menimpa `jembatan.json` dengan port-nya, gagal membuka brankas, lalu
   keluar — dan `PenjagaBerkas` menghapus berkas yang kini menunjuk port
   instance pertama. Kini penjaga hanya menghapus berkas **yang tokennya
   miliknya**, dan `mulai()` berhenti bila sudah ada jembatan hidup.

Terukur: popup 10 akun; cari `gmail` → 5 hasil (cocok lewat email juga);
klik Gmail Uzumaki → halaman login uji terisi `contoh@example.com` +
`Rahasia#2026kuat`; sketsa `173-popup-terang`, `174-popup-gelap`.

---

## Build 07 Des 2026 · 09:xx — kolom identitas bisa dibelah (gaya Proton Pass)

**Commit kode:** `2810c4a`

Satu kolom "Email atau nama pengguna" sebagai default, dengan tombol **+** di
dalam kolom untuk membelahnya jadi **Email** + **Nama pengguna**. Tombol **×**
menggabungkan kembali.

### Perilaku
- `BISA_PISAH = ['login', 'apikey']`. Kategori lain tidak diberi tombol karena
  sudah punya medan "Pengguna" sendiri (Server, Kunci SSH, WiFi).
- Saat membelah, isi ditebak: ada `@` → tetap di Email; tidak ada → pindah ke
  Nama pengguna. Jadi tidak perlu mengetik ulang.
- Menggabung **ditolak** bila dua kolom terisi, dengan pesan
  "Kosongkan salah satu dulu untuk menggabungkan." — kalau dibiarkan, aplikasi
  harus menebak mana yang dipakai.
- Item lama yang sudah punya `tambahan['pengguna']` langsung terbuka dalam
  keadaan terbelah.

### Panel detail
Dua baris terpisah: **Nama pengguna** (ikon tag) dan **Email** (ikon surat).
Label email berubah sesuai keadaan: `Email` bila terbelah, `Email atau nama
pengguna` bila menyatu. Baris nama pengguna hanya muncul kalau terisi.

### Migrasi warisan DIHAPUS
Migrasi `pengguna` → `email` yang dibuat sebelumnya harus dibuang. Ia berjalan
setiap brankas dibuka dan memindahkan `tambahan.pengguna` yang **sekarang sah
disimpan** oleh fitur ini, sehingga data hilang begitu aplikasi dibuka ulang.

Terukur: item baru dengan dua kolom → panel detail menampilkan
`Nama pengguna dua.unzzz` + `Email dua@gmail.com` setelah aplikasi dijalankan
ulang. Sebelum migrasi dihapus, hasilnya hanya `Email`.

---

## Build 07 Des 2026 · 07:xx — kolom "Username" ganda di form Login dihapus

**Commit kode:** `35498f4`

Formulir Login punya **dua tempat mengisi hal yang sama**:

```
1. kolom inti      "Nama pengguna / email"   (form.pengguna)
2. medan tambahan  "Username"                (data/jenis.ts, login)
                   placeholder-nya pun "aku@contoh.id"
```

Medan tambahan itu dihapus, bukan dipisah. Alasannya: hampir semua situs
memakai email atau username di satu kolom yang sama. Memisah jadi dua kolom
membuat pengguna harus menebak, dan kalau salah tempat tombol isi-otomatis di
peramban tidak menemukannya.

```
data/jenis.ts     login: []  (dengan catatan alasannya)
lib/bahasa.ts     'Email atau nama pengguna' (4 bahasa)
```

Kategori **Server, Kunci SSH, WiFi, API Key tidak disentuh** — di sana
"Pengguna" memang istilah yang tepat (admin, root, bukan email).

### Migrasi data lama
`vault-core/src/warisan.rs` (baru): `bersihkan_warisan()` memindahkan isi
`pengguna` ke email **hanya bila email masih kosong**, lalu membuang kuncinya
dari peta `tambahan`. Kalau email sudah terisi, isi warisan dibuang tanpa
menimpa — pengguna sudah pindah ke kolom yang benar.

`migrasi_warisan_login()` dipanggil sekali saat brankas dibuka, idempoten.

6 uji baru: email kosong terisi, email terisi tidak ditimpa, spasi dipangkas,
username kosong tidak mengisi email, kategori lain tidak disentuh, medan lain
(seperti `lampiran`) tetap utuh.

Terukur di aplikasi: form Login 7 label tanpa "Username"; form Server tetap
punya "Pengguna".

---

## Build 07 Des 2026 · 05:xx — fase keluar untuk modal-item dan toast

**Commit kode:** `9428e20`

Audit animasi dulu dijalankan: 21 keyframes, semuanya terpakai. Yang ternyata
belum punya fase keluar: modal-item, PilihKategori, PilihBrankas, pratinjau
lampiran, kalender, toast, dan pindah halaman.

Dikerjakan dua yang paling terasa, sesuai saran: modal-item (paling sering
dipakai) dan toast (paling murah).

### useTutupHalus (baru, `app/src/hook/useTutupHalus.ts`)
Satu sumber kebenaran untuk tutup beranimasi. Sebelumnya pola
`useState(keluar)` + `setTimeout(onTutup, 160)` + kelas `masuk`/`keluar`
disalin di enam komponen; menambah dialog ketujuh berarti menambah salinan.
Mengubah durasi berarti menyunting enam tempat — pasti ada yang terlewat.

Penanda "telah ditutup" disimpan di **ref**, bukan di dalam updater `setState`:
melempar `setTimeout` ke dalam updater membuatnya terpanggil dua kali di
StrictMode dan dialog bisa tertutup sebelum animasinya jalan.

### Modal-item
Terukur: Escape → kelas `tirai keluar`, modal masih ada pada 120 ms, hilang pada
180 ms. Sebelumnya hilang < 50 ms.

### Toast `.kabar`
`lib/kabar.ts` kini dua fase: tandai `pergi`, tunggu 180 ms, baru lepas dari
daftar. Terukur opasitas: 1.00 → 0.84 → 0.39 → hilang. Sebelumnya dipotong
seketika.

### pointer-events
`.tirai.keluar` dan `.kabar.pergi` mendapat `pointer-events: none`. Letaknya di
**luar** blok `prefers-reduced-motion` karena jeda 160/180 ms tetap ada walau
animasinya dimatikan — tanpa ini, klik kedua masih masuk selama jeda itu.

### Tidak dikerjakan (sengaja)
Pindah halaman, PilihKategori, PilihBrankas, pratinjau, dan kalender. Alasan
tertulis di bagian saran: animasi keluar pada pindah halaman terasa lambat,
bukan halus.

---

## Build 07 Des 2026 · 03:xx — lima perbaikan (galat, dropdown, node otomatis)

**Commit kode:** `87b1696`

### 1. Galat mengikuti bahasa antarmuka
`pesanError()` dulu mengembalikan teks Indonesia keras, jadi salah sandi
menampilkan "Kata sandi salah" walau antarmuka Inggris. Sekarang semua cabang
memanggil `t('galat.*')`; 10 kunci baru × 4 bahasa. Pesan Rust yang tidak
dikenali tidak lagi ditampilkan mentah — diganti kalimat umum.

Terukur: `Wrong password. Try again.` / `パスワードが違います。もう一度お試しください。` /
`密码错误，请重试。` / `Kata sandi salah. Coba lagi.`

### 2. Deskripsi frasa pemulihan
Jadi dua baris: kalimat utama + catatan kecil "Frasa tidak tersimpan di berkas
mana pun, jadi simpan dengan baik di tempat yang aman."

### 3. Bayangan di dropdown
Penyebabnya bukan panel tembus pandang: cincin fokus `box-shadow: 0 0 0 3px`
pada `.pilih-tombol.buka` menempel ke tepi dalam border sehingga terbaca sebagai
bayangan biru di dalam kotak. Dihapus. Animasi panel juga tidak lagi memakai
`scale(0.985)` — teks sempat buram sesaat saat diperkecil lalu dibesarkan.

Terukur: `boxShadow` tombol terbuka `none`; opsi tergambar normal.

### 4. URL di samping nama pengguna dihapus
`Nama pengguna • terabox.com` → `Nama pengguna`. Domain tetap disimpan; masih
dipakai ikon situs, pencocokan isi otomatis, dan kolom Situs web.

### 5. Node otomatis
`vault-core/src/node.rs` (baru). Item dianggap akun surel bila domain itemnya
sama dengan domain surelnya; item seperti itu mendapat node berisi judul item
lain yang memakai surel sama.

Alasannya: kalau semua item yang memakai surel saling menandai, kartu tag
berubah jadi daftar panjang tanpa guna. Dengan aturan ini, item Gmail
mendapat node "Facebook" dan "TeraBox", sedangkan item Facebook tidak mendapat
node apa pun.

- Disimpan di medan `nodes`, terpisah dari `tags` buatan pemakai — tag manual
  tidak pernah tertimpa.
- Dihitung ulang saat tambah/ubah/buang/pulihkan/hapus permanen, dan sekali
  saat brankas dibuka supaya item lama ikut terisi.
- Surel dinormalkan (huruf kecil, spasi dibuang) dan domain dinormalkan
  (skema, `www.`, garis miring dibuang) sebelum dicocokkan.
- Pil node bergaris tepi tipis penuh, beda dari tombol "Add tag" yang putus-putus.

Terukur di aplikasi: Gmail Uzumaki → `Facebook`, `TeraBox` (2 Connected);
item Facebook → 0 node. 6 uji baru lulus, termasuk beda huruf/spasi, `www.`,
dan node ganda.

---

## Build 07 Des 2026 · 01:xx — ikon mata di kolom ulangi sandi

**Commit kode:** `a798882`

Kolom "ulangi kata sandi" di layar buat brankas memakai `type="password"` tanpa
`TombolMata`, jadi sandi yang baru diketik tidak bisa diperiksa — padahal kolom
pertama punya. Sekarang keduanya punya ikon mata, dengan state terpisah: membuka
kolom pertama tidak ikut membuka kolom kedua.

`TombolMata` juga mendapat `aria-pressed` supaya pembaca layar tahu keadaan
tombol, bukan hanya label yang berubah.

Terukur: `aria-pressed` awal `['false','false']` → klik kolom 1 →
`['true','false']`, tipe input `['text','password']`.

### Catatan bug yang belum diperbaiki
Layar kosong ("Semua item" saat belum ada isi) menampilkan `daftar.kosong.judul`
dan `daftar.kosong.impor` sebagai teks mentah. Empat kunci itu ikut terhapus di
commit `62c5d5f` sebagai "kunci mati", padahal `DaftarItem.tsx` memakainya.
`cek:bahasa` tidak menangkapnya karena kunci dihapus di commit yang sama —
skrip hanya memeriksa kunci yang masih ada. Kaka memilih memperbaiki ini nanti.

---

## Build 07 Des 2026 · 00:xx — deskripsi menu Setelan diseragamkan

**Commit kode:** `edde081`

Setiap baris di Setelan sekarang punya satu kalimat keterangan dengan pola yang
sama, dan fakta teknis dipisah ke baris kecil di bawahnya.

### Ditulis ulang
- Kunci otomatis: "Brankas terkunci jika tidak ada aktivitas."
- Bersihkan clipboard: "Isi clipboard dihapus otomatis setelah disalin."
- Frasa pemulihan: "Jalan masuk bila kunci master lupa." (catatan: frasa tidak
  tersimpan di berkas mana pun, hanya kunci turunannya)
- Tema: "Mengubah warna tampilan antarmuka Anda."
- Bahasa: "Pilih bahasa untuk antarmuka Anda."
- Impor CSV: "Masukkan sandi dari Chrome, Edge, Brave, atau Firefox lewat berkas CSV."
- Lokasi brankas: "Tempat berkas brankas disimpan di perangkat ini." (sebelumnya
  tidak punya keterangan sama sekali)
- Cadangkan: "Salinan brankas disimpan ke folder Documents dalam keadaan terenkripsi."
- Pulihkan: "Isi brankas diganti dengan isi berkas cadangan." (catatan: berkas lama
  disimpan sebagai vault.simpul.sebelum-pulih)
- Ganti kunci master: "Mengubah kunci master tanpa mengenkripsi ulang item."
- Hapus brankas: "Berkas brankas dihapus dari perangkat ini." (catatan: tanpa
  cadangan isinya tidak bisa dipulihkan)

### Gaya
- Satu kalimat per menu, diakhiri titik, tanpa singkatan.
- Kata ganti "Anda", bukan "anda" atau "kamu".
- "Mengubah", bukan "merubah" (bentuk tidak baku).
- Kalimat pelengkap memakai kelas `.set-catatan`: 12 px, `--teks-3`, jarak 2 px.

---

## Build 06 Des 2026 · 13:xx — lampiran keluar dari item

**Commit kode:** (lihat `git log`)

### Diubah
- **Lampiran tidak lagi disimpan di dalam item.** Sebelumnya data URL base64
  masuk ke `item.fields["lampiran"]`: foto 2 MB menjadi 2,7 MB di JSON, seluruh
  vault didekripsi saat buka kunci, dan setiap simpan menulis ulang berkas
  sebesar itu. Sekarang tiap berkas disegel sendiri di `<folder vault>/lampiran/<id>.enc`
  (XChaCha20-Poly1305 + AAD `simpul:lampiran:v1`); item hanya menyimpan
  metadata `id`, `nama`, `tipe`, `ukuran`, `kecil`.
  Terukur: vault 3.076 byte untuk item berlampiran 3,5 KB + thumbnail 1,9 KB.
- **Migrasi otomatis saat vault dibuka.** Lampiran bentuk lama dipindah ke
  berkas terpisah sekali, lalu metadata ditulis ulang. Migrasi kedua tidak
  mengulang apa pun (diuji).
- **Pratinjau di dalam aplikasi.** Gambar tampil sebagai `<img>` dari data URL
  di memori (tanpa berkas sementara di disk); teks (txt/md/csv/json/log/ini/yml/yaml)
  ditampilkan sebagai `<pre>` maksimal 200 KB pertama. PDF/DOCX/XLSX tetap
  unduh saja. Tutup lewat X, klik latar, atau Escape.
- **Thumbnail 320 px** dibuat di sisi tampilan (canvas → WebP 0,8) dan disegel
  bersama berkas aslinya, supaya daftar lampiran tidak perlu mendekripsi foto
  penuh.
- **Hapus lampiran ikut menghapus berkas.** Menghapus di formulir memanggil
  `hapus_lampiran`; membuang item permanen memanggil `hapus_lampiran_item`
  sehingga tidak ada berkas yatim.
- **Tombol unduh** per berkas di panel detail (ikon unduh), terpisah dari nama
  berkas yang kini berfungsi sebagai pembuka pratinjau.

### Diperbaiki
- **Semua placeholder menampilkan `umum.contoh`.** Pembersihan 43 kunci mati
  ikut menghapus kunci yang dipakai helper `contoh()` di dalam `bahasa.ts`.
  Kunci dipulihkan; `cek-bahasa.mjs` sekarang memeriksa `bahasa.ts` sebagai
  pemakai juga (bukan hanya sebagai daftar kunci), sehingga kesalahan ini
  tertangkap otomatis.
- **Pratinjau teks menampilkan data URL mentah.** Perintah `baca_lampiran`
  menebak tipe dari isi dan memberi `application/octet-stream` untuk berkas
  teks. Sekarang perintah mengembalikan base64 saja; tipe diambil dari metadata
  item, dan teks diurai UTF-8 di tampilan.

### Terukur
- `cargo test --workspace --release`: semua lulus, termasuk 5 uji baru
  (`vault-core/tests/lampiran_test.rs`).
- Uji aplikasi: unggah PNG 240×160 → berkas `.enc` 3.531 B + `.kecil.enc` 1.855 B;
  pratinjau gambar 240×160; pratinjau teks `catatan-uji.txt` menampilkan tiga
  baris apa adanya; Escape menutup; tema terang dan gelap sama.
- `tsc --noEmit` bersih; `npm run cek:bahasa` 283 kunci, 0 mati.

---

## Build 06 Des 2026 · 11:xx — audit menyeluruh, tujuh perbaikan

**Commit kode:** `62c5d5f`

### Diperbaiki
- **Kontras tombol "Hapus permanen" saat nonaktif.** Warna campuran bahaya 55%
  ditimpa `opacity: .55` dari `.btn:disabled` → 1.2:1, teks nyaris hilang.
  Sekarang warna 78% bahaya + 22% teks dan `opacity: 1`.
  Terukur: terang 6.78:1, gelap 7.61:1.
- **Jumlah item/brankas tidak ikut bahasa.** `Pengaturan.tsx:311` menulis
  `{jumlahItem} item · {jumlahBrankas} brankas` langsung. Kunci baru
  `setelan.item.1/.n` dan `setelan.brankas.1/.n` memberi bentuk jamak.
  Terukur: `2 item · 1 brankas` / `2 items · 1 vault` / `2 件 · 1 保管庫` /
  `2 项 · 1 保险库`.
- **Tanggal selalu Indonesia.** `lib/format.ts` memakai nama bulan tetap.
  Sekarang ikut `bahasaSekarang()`: bulan singkat untuk id/en, bentuk angka
  untuk jp/cn. Terukur: `6 Des 2026` / `6 Dec 2026` / `2026年12月6日`.
- **Kata konfirmasi hapus tetap "HAPUS" di semua bahasa.** Kunci baru
  `hapus.kata` (HAPUS / DELETE / 削除 / 删除); perbandingan memakai `trim()`.
  Placeholder jadi `Type DELETE to enable`, `输入删除以启用`.
- **"Aku sudah mencatat frasa ini…"** diganti `Frasa ini sudah dicatat di
  tempat aman` — aplikasi publik tidak memakai kata ganti orang pertama.
- **Judul halaman lebih tebal dari judul detail.** `.halaman-kepala h2` tidak
  punya `font-weight` sehingga mewarisi 700; sekarang 600, sama dengan
  `.detail-kepala h2`. Terukur `22px/600`.
- **Komponen dan kunci mati.** `FormItem.tsx` (245 baris, 0 pemakai) dihapus;
  43 kunci bahasa tanpa pemakai dihapus (302 → 273). Ditambah penjaga
  `npm run cek:bahasa` (`app/scripts/cek-bahasa.mjs`) yang gagal bila ada
  kunci mati. Terukur: kunci mati 0.

### Terukur lain
- `cargo test --workspace --release`: 66 lulus, 0 gagal.
- `tsc --noEmit` bersih, `npm run build` ok.
- Uji fungsional aplikasi (buat item, detail, sunting, simpan, kunci, buka):
  5/5 lulus, tanpa galat konsol.

---

## Build 06 Des 2026 · 08:5x — satu ikon per kolom, cocokkan domain satu merek

**Commit kode:** `a13503b`
**Installer:** `f8f22cf` (1,41 MiB)

### Diperbaiki
- **Ikon dobel di kolom email Apple.** Apple menaruh dua `<input type=email>`
  bertumpuk di titik yang sama (satu untuk efek label melayang). Keduanya lolos
  filter sehingga masing-masing dapat ikon. Sekarang kolom yang berimpit >50%
  dilewati, plus jaring kedua membuang ikon yang menempati titik persis sama.
  Terukur di halaman kembar: 2 input email bertumpuk → 2 ikon total
  (1 email, 1 sandi), bukan 3.
- **"Tidak ada akun untuk idmsa.apple.com" padahal item `www.icloud.com` ada.**
  Pencocokan domain kini dua tingkat: `akar_merek` (label sebelum akhiran
  publik) dan `satu_merek` (pasangan merek dikenal: apple/icloud,
  google/gmail/youtube, microsoft/live/outlook/office, twitter/x).
  Terukur di aplikasi terpasang: `www.icloud.com` → persis,
  `idmsa.apple.com` → keluarga, `accounts.apple.com` → keluarga,
  `lain.com` → kosong.
- Panel ekstensi menampilkan domain item bila kecocokannya "keluarga", supaya
  pemakai tahu akun mana yang sedang dipakai di halaman itu.
- Uji Rust `sambungan`: 4 lulus (`akar_merek_mengabaikan_akhiran`,
  `keluarga_sama_untuk_subdomain_berbeda`, `domain_dibersihkan`,
  `domain_cocok_untuk_subdomain`).

---

## Build 06 Des 2026 · 02:xx — isi otomatis di peramban (tahap 1)

**Commit kode:** `a638c71`

### Ditambahkan
- **Jembatan isi otomatis** untuk Brave/Chrome/Edge, model *klik ikon di kolom*
  (bukan isi otomatis). Rantainya: ekstensi MV3 → `simpul-host.exe` (native
  messaging) → TCP `127.0.0.1:<port acak>` → aplikasi.
- `src-tauri/src/sambungan.rs`: aksi `status`, `cari`, `isi`. Token 64
  heksadesimal ditulis ke `%APPDATA%\SIMPUL\jembatan.json` saat mulai dan
  dihapus saat keluar; sandi hanya keluar bila brankas terbuka.
- `jembatan/ekstensi`: ikon **logo SIMPUL** 20px di dalam kolom sandi **dan**
  kolom email/nama pengguna, panel pilih akun,
  pengisian email + sandi + kode 2FA lewat setter native (kompatibel React).
  ID ekstensi dipatok `enjifmknnbbfpbmehdppkkabgacghbgj` lewat `key`.
- `jembatan/pasang.ps1` dan `copot.ps1`: daftar/cabut registri HKCU untuk tiga
  peramban, tanpa admin.
- `docs/jembatan-isi-otomatis.md`: cara pasang, model keamanan, dan batas.

### Diperbaiki (ditemukan saat uji jembatan)
- **Kolom Situs web dan 2FA tidak pernah muncul di formulir item.** Gerbangnya
  memakai `umum.has('situs')` dan `umum.has('seed')`, sedangkan `UMUM`
  menyimpan `'domain'` dan `'totp'`. Akibatnya tidak ada item baru yang bisa
  punya domain atau seed 2FA — dan isi otomatis tidak akan menemukan apa pun.
- **Kolom sandi inti tampil sebagai teks biasa** tanpa tombol mata. Sekarang
  `type="password"` + `TombolMata` (terukur: `password` → `text` saat diklik).

### Terukur
- `cargo test -p simpul --lib sambungan`: 2 lulus, termasuk penolakan
  `contoh.id.evil.com` sebagai domain `contoh.id`.
- E2E lewat TCP: `cari contoh.id` dan `cari https://login.contoh.id/masuk`
  menemukan item; `cari lain.id` kosong; `isi` mengembalikan pengguna, sandi
  12 karakter, dan kode `578730`; token salah → `token tidak sah`; setelah
  brankas dikunci → `brankas terkunci`.
- `content.js` di halaman login tiruan: ikon berada di dalam batas kolom sandi,
  panel berisi 2 akun, pemilihan akun mengisi 3 kolom dan memicu 3 event input.

### Diperbaiki setelah uji Brave
- Ikon diganti dari gembok Lucide ke **logo SIMPUL** (4 path, disisipkan
  langsung; tidak butuh `web_accessible_resources`).
- Ikon juga dipasang di kolom email/nama pengguna, baik saat berpasangan dengan
  kolom sandi maupun saat berdiri sendiri (langkah pertama sebelum sandi).
- `ikonKolom` memakai `WeakMap` yang tidak bisa diiterasi sehingga `pindai()`
  melempar `ikonKolom.entries is not a function` setiap kali dipanggil; diganti
  `Map` dengan pemangkasan entri yang kolomnya sudah hilang.

### Masih terbuka
- Ekstensi perlu dimuat manual di peramban Kaka (langkah manual: `pasang.ps1`,
  lalu Muat yang belum dikemas).
- Belum ada tawaran simpan/ubah sandi setelah berhasil masuk.
- Passkey belum didukung.

---

## Build 05 Des 2026 · 23:5x — kotak catatan & frasa seed menyatu dengan panel

**Commit kode:** `ed51ab1` + `af35949`
**Installer:** `4bb3bd0` (1,40 MiB)

### Diperbaiki
- **Kotak catatan di panel detail** berlatar sendiri (`--surface-2`) sehingga
  terlihat sebagai kotak gelap di dalam kartu. Sekarang memakai `--latar`
  (`#f8fafc` di tema terang, `#0f1219` di tema gelap) — warna latar halaman
  detail, bukan warna kartu (`--surface` `#ffffff`). Padding 8/10px
  dikembalikan supaya tetap terbaca sebagai kotak.
  Terukur terang: kotak `rgb(248,250,252)` = latar halaman, kartu
  `rgb(255,255,255)`, padding `8px 10px`. Terukur gelap: kotak
  `rgb(15,18,25)` = latar halaman, kartu `rgb(22,26,35)`.
  Kotak catatan juga diberi tepi `1px solid var(--garis)` seperti kotak
    ID Item, supaya batasnya tetap terbaca meski latarnya hanya berbeda tipis.
- **Frasa seed dompet crypto** pada panel detail punya kasus yang sama:
  tiap kata memakai latar `--surface-2` + tepi. Latarnya kini `--latar`,
  tepi tetap dipertahankan sebagai pemisah antar kata.
  Terukur terang: kotak `rgb(248,250,252)` di atas kartu `rgb(255,255,255)`,
  tepi `rgb(229,231,235)`, 12 kata. Terukur gelap: kotak `rgb(15,18,25)`
  di atas kartu `rgb(22,26,35)`.
- **Contoh isi Wallet crypto salah tempat**: kolom Alamat berisi contoh alamat
  jalan (`Jl. Melati 5`) dan Kunci pribadi berisi contoh kunci SSH. Keduanya
  kini memakai contoh crypto (`0xabc123…`).

### Tidak diubah
- Frasa pemulihan 12/24 kata pada layar penuh (`.frasa-kata`) tetap memakai
  latar sendiri. Kotak itu duduk langsung di atas latar halaman, bukan di
  dalam kartu, jadi kasusnya berbeda; menghilangkan latarnya membuat kisi
  kata kehilangan batas.

---

## Build 05 Des 2026 · 23:1x — contoh isi, kalender sendiri, catatan berbaris

**Commit kode:** `contoh isi semua kolom` → `catatan berbaris + contoh`
**Ukuran installer:** 1,40 MiB

### Ditambahkan
- **Kalender sendiri** (`app/src/komponen/Kalender.tsx`) menggantikan kalender
  bawaan peramban. Kalender bawaan tidak bisa diatur: ikonnya selalu hitam
  sehingga hilang di tema gelap, sudutnya kotak, tombolnya berbahasa Inggris.
- Kunci bahasa baru: `umum.contoh`, `umum.pilih.tanggal`, `umum.kosongkan`,
  `umum.hari.ini`, `umum.bulan.sebelum`, `umum.bulan.sesudah`.
- Fungsi `contoh()` di `app/src/lib/bahasa.ts` — awalan contoh isian mengikuti
  bahasa aktif (`contoh` / `e.g.` / `例:` / `例如`).

### Diperbaiki
- **Kolom Catatan tidak bisa Enter.** Penyebabnya kolom itu memakai `<input>`,
  bukan `<textarea>`. Sekarang `<textarea>` 4 baris, bisa diubah tingginya, dan
  baris baru tersimpan serta tampil di panel detail (`white-space: pre-wrap`).
- **Contoh isian memakai kata "mis."** Diganti kata "contoh" sesuai bahasa.
  Sebanyak 72 awalan `mis.` dibuang dari data; awalannya kini diberikan saat
  render, bukan disimpan di data.
- **Contoh isian terlalu mirip teks asli.** Placeholder dibuat lebih samar
  (`--teks-3` dengan campuran transparan 12%) dan bobot huruf diturunkan.
- **Panel detail menampilkan kolom yang tidak dimiliki kategori.** Catatan
  tidak lagi menampilkan Nama pengguna, Kata sandi, Situs web, atau tulisan
  "Tidak ada".
- **`Kadaluarsa` pada Produk** masih teks bebas; sekarang memakai kalender.
- **Placeholder Alamat pada Kontak** berisi contoh crypto (`0xabc123…`);
  diperbaiki menjadi contoh alamat.

### Terukur
- Placeholder: `contoh GitHub`, `contoh aku@contoh.id`, `contoh kerja, kode`.
- Catatan: 3 baris tersimpan, tinggi kotak 67 px, `white-space: pre-wrap`.
- Panel detail Catatan: label `['Catatan', 'ID Item', 'ID Brankas']`,
  elemen "Tidak ada" = 0.
- Panel detail Identitas: tetap menampilkan Email dan Situs web di kelompok
  `Detail pribadi` dan `Detail kontak` — tidak ada data yang hilang.
- Kalender: radius 13 px, 42 sel, hari Sen–Min, tombol Kosongkan / Hari ini,
  `input[type=date]` = 0.

### Masih terbuka
- Passkey belum dibuat; filter Passkey akan kosong sampai ada item passkey.
- Graf node di aplikasi belum ada.
- NDK Android belum terpasang.

---

## Build 05 Des 2026 · 23:06 — contoh isi semua kolom

**Commit kode:** `e599702`
**Installer:** `411eb9f`

- 66 kolom formulir mendapat contoh isi (identitas, teknologi, keuangan,
  crypto, dokumen, kontak, alamat, produk).
- `Kadaluarsa` pada kategori Produk dijadikan jenis tanggal.
- Placeholder Alamat pada Kontak dibetulkan.
- Tag: `kerja, kode` → contoh isi.

Terukur per kategori: Identitas 19 kolom, SIM 8, Akun bank 8, Kartu kredit 7,
Basis data 9 — semuanya berisi contoh.

---

## Build 05 Des 2026 · 22:39 — kalender sendiri, detail hanya kolom formulir

**Commit kode:** `3da9608`
**Installer:** `76f3c4f`

- `Kalender.tsx` dibuat: nama bulan Indonesia, minggu mulai Senin, 42 sel,
  isian manual (`5/12/2026`, `05-12-2026`, `2026-12-05`), kaki Kosongkan /
  Hari ini, Esc dan klik luar menutup.
- CSS `.kalender-*`: popup 292 px, radius panel, z-index 40, input diberi
  ruang kanan 42 px.
- Panel detail: blok hanya muncul bila kolom ada di formulir kategori dan
  terisi.

---

## Build 05 Des 2026 · 21:53 — setelan, saringan, pil brankas

**Commit kode:** `8c34ed9`
**Installer:** `8f05ea3`

- Garis tepi merah pada kolom konfirmasi hapus brankas saat salah ketik.
- Label saringan diperjelas: Semua (Tanpa Filter), 2FA (Akun dengan seed TOTP
  aktif), Diubah, Baru (3 hari terakhir), Passkey.
- Pil brankas pada panel detail dirapikan; warna judul mengikuti warna ikon.
- Label dan ikon brankas di bawah judul dirapikan.
- Kolom formulir yang tidak diisi tidak ditampilkan di panel detail.

---

## Build 05 Des 2026 · 20:50 — 2FA otpauth

**Commit kode:** `23c8734`
**Installer:** `7dae358`

- Seed 2FA menerima format `otpauth://` selain base32 biasa.
- Seed rusak tidak lagi gagal diam: muncul pesan galat yang jelas.
- Perbaikan bug: kode 2FA tidak bisa disalin dan nomornya tidak terlihat.

---

## Build 05 Des 2026 · 20:27 — ikon domain

**Commit kode:** `92c80d4`
**Installer:** `44938c4`

- Ikon dari domain memakai pelat putih netral + cincin abu (`.tile-gambar`).
- Alasan: dari 15 favicon yang diukur, 6 berwarna hitam dan hilang di tile
  gelap; hanya 2 yang putih. Pelat putih lolos 8 dari 13 contoh.

---

## Build 05 Des 2026 · 18:57 — impor tanpa pilih brankas

**Commit kode:** `ce67881`
**Installer:** `328cd36`

- Dialog impor tidak lagi menanyakan brankas tujuan; semua item masuk
  "Semua item".

---

## Build 05 Des 2026 · 18:29 — brankas awal

**Commit kode:** `8cdcdc7`
**Installer:** `fd5a88c`

- Brankas baru langsung berisi satu brankas "Pribadi" dengan ikon hati.
- Berlaku juga untuk brankas hasil pemulihan frasa dan brankas yang dibuat
  ulang setelah dihapus.
- Uji `vault-core`: 36 + 7 + 7 + 10 + 1 lulus.

---

## Cara membaca catatan ini

- **Commit kode** — commit di branch `master` yang berisi perubahan aplikasi.
- **Installer** — commit yang menambahkan berkas `.exe` hasil build.
- **Terukur** — angka yang benar-benar dibaca dari aplikasi atau uji, bukan
  perkiraan.
- **Masih terbuka** — hal yang diketahui belum selesai, supaya tidak terlupa.