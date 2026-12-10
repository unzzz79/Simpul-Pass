# ARSIP — versi native (Kotlin / Compose Multiplatform)

**Status: ditunda pada 10 Desember 2026 atas keputusan Kaka.**
Kode disimpan utuh, tidak dihapus. Desktop dan Android kembali memakai versi
WebView (Tauri + React) yang sudah matang.

## Kenapa ditunda

Bukan karena versi native rusak — ia bisa dibuka, membuka brankas, dan
menampilkan tiga kolom. Yang membuatnya kalah adalah mesin gambarnya:

| | WebView (Chromium) | Native (Compose Desktop) |
|---|---|---|
| Tata letak | subpiksel, pecahan px | dibulatkan ke dp utuh |
| Garis 1 px | `rgba` tipis dan tajam | sering jadi 1 dp gemuk |
| Bayangan | `0 8px 24px -4px` (spread negatif) | hanya `elevation` |
| Huruf | DirectWrite, hinting + subpiksel | rasterisasi abu-abu, lebih lembut |
| Interaksi | hover, fokus, `scale(.96)` | harus ditulis satu per satu |

Versi WebView memakai 6.018 baris CSS dengan 52 transisi dan 58 aturan hover,
ditambah tangga huruf setengah piksel (9 · 9,5 · 10 · 10,5 · 11,5 · 12,5 ·
13 · 14,5 · 15 · 17). Portingan native baru menyentuh sebagian, dan tetap tidak
akan identik.

Alasan Kaka sendiri untuk mempertimbangkan native — teks bisa diblok dan kilau
biru saat diketuk di Android — ternyata **cukup ditambal di sisi WebView**:
30 baris CSS (`app/src/styles/app.css`) plus `MainActivity.kt`
(`docs/android-patch/`). Sudah diuji dan berhasil.

## Isi arsip

```
native/                      proyek Gradle Compose Multiplatform
  composeApp/src/commonMain   UI bersama desktop + Android
  composeApp/src/desktopMain  BrankasDesktop, SinkronDesktop, KlienSinkronJvm
  composeApp/src/androidMain  BrankasAndroid + jniLibs (libvault_bridge.so)
  composeApp/src/jvmMain      BerkasJejak, KlienSinkronJvm
native-migrasi.md            rencana migrasi 5 langkah (WebView → native)
```

Yang **tidak** diarsipkan karena tetap dipakai versi WebView: `vault-core/`,
`vault-bridge/`, `src-tauri/`, `app/`. Keduanya berbagi mesin brankas yang sama,
jadi data tidak terpengaruh.

Build lama (`native/build`, `composeApp/build`, `.gradle`, `.kotlin`) sudah
dihapus — 507 MB menjadi 3,5 MB. Semuanya bisa dibuat ulang.

## Kalau nanti dilanjutkan

Pindahkan kembali ke akar repo:

```powershell
Move-Item arsip/2026-12-10-native/native .\native
Move-Item arsip/2026-12-10-native/native-migrasi.md docs\native-migrasi.md
```

Perintah build (dari memori kerja sebelumnya):

```powershell
cd native
$env:JAVA_HOME = "C:/Users/uzuma/tools/jdk17/jdk-17.0.21.1+2"
$G = "$HOME/.gradle/wrapper/dists/gradle-9.9.2-bin/*/gradle-9.9.2/bin/gradle"

& $G :composeApp:compileKotlinDesktop
& $G :composeApp:ujiDesktop -PkelasUji=id.simpul.app.UjiSinkronKt
& $G :composeApp:createDistributable      # app-image
& $G :composeApp:packageExe               # installer .exe
& $G :composeApp:assembleDebug            # APK
```

Jebakan yang sudah pernah menggigit, jangan diulang:

1. **Jangan menukar `mainClass`** untuk menjalankan uji. Uji lewat
   `:composeApp:ujiDesktop -PkelasUji=`. Menukar `mainClass` ke kelas uji
   membuat paket gagal dengan "Failed to launch JVM".
2. Cek kesehatan paket: `grep -m1 app.mainclass app/SIMPUL.cfg` harus
   `id.simpul.app.MainKt`.
3. Packaging desktop memakai **JDK 17**; kompilasi boleh JDK 21.
4. Ukuran jendela awal tidak boleh melebihi layar (mesin 1080×1920 pernah
   memotong jendela 1240 px).
5. Sebelum build, matikan proses Gradle yang menahan berkas — kalau tidak,
   `Permission denied` saat memindahkan folder.

## Yang sudah selesai di versi native

Buka/buat brankas, daftar item, panel detail, formulir tambah/sunting, Monitor
4 pemeriksaan, Sampah (pulihkan/hapus permanen), Setelan (ganti kunci master),
sinkronisasi desktop↔HP dengan tombstone hapus, 19 jenis item, ikon brankas,
tata letak adaptif ambang 885 px. Uji: sinkron/hapus 23/23, pasangan 17/17.

## Yang belum selesai

Lampiran, tampilan kode 2FA (mesinnya ada), pembuat sandi, impor/ekspor,
cadangkan berkas, modal pilih ikon/warna brankas, filter dan pilih massal,
kolom khusus per jenis, animasi 120–200 ms yang menyeluruh.
