# Tambalan Android — MainActivity.kt

Berkas ini **bukan** yang dipakai gradle. Yang dipakai ada di:

```
src-tauri/gen/android/app/src/main/java/id/simpul/app/MainActivity.kt
```

Folder `src-tauri/gen/android` masuk `.gitignore` (dibuat oleh `tauri android init`),
sehingga tambalan di dalamnya tidak ikut git. Salinan di folder ini adalah
cadangan supaya tambalannya tidak hilang.

## Kapan salinan ini dipakai

Setelah `tauri android init` ulang, atau ketika folder `gen/android` dihapus dan
dibuat lagi. Salin berkas ini ke `gen/android/app/src/main/java/id/simpul/app/`,
lalu build APK seperti biasa.

Perintah salin (PowerShell):

```powershell
Copy-Item docs/android-patch/MainActivity.kt `
  src-tauri/gen/android/app/src/main/java/id/simpul/app/MainActivity.kt -Force
```

## Yang ditambal dan kenapa

WebView Android punya perilaku bawaan yang tidak pantas untuk aplikasi brankas:

| Perilaku bawaan | Akibatnya | Ditambal dengan |
|---|---|---|
| Tekan lama memunculkan menu | Muncul "Salin / Pilih semua" + gagang seleksi biru | `isLongClickable = false`, `setOnLongClickListener { true }` |
| Getar saat tahan | Terasa seperti teks bisa dipegang | `isHapticFeedbackEnabled = false` |
| Pantulan saat digeser | Kilau biru di ujung daftar | `overScrollMode = OVER_SCROLL_NEVER` |
| Cubit untuk zoom | Tata letak bisa diperbesar tak terkendali | `settings.setSupportZoom(false)` + zoom controls mati |

Sisi CSS menangani hal yang sama untuk desktop (`app/src/styles/app.css`):

```css
html, body {
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  overscroll-behavior: none;
}
input, textarea, [contenteditable='true'] { user-select: text; }
```

Keduanya perlu: CSS mengatur isi halaman, `MainActivity` mengatur lapisan
sistem WebView yang tidak terjangkau CSS.

## Catatan teknis

- Pemindaian pohon tampilan (`rapikan`) dipakai karena WebView dibuat Tauri
  sesudah `onCreate`, dengan 20 percobaan ulang tiap 150 ms.
- `input` dan `textarea` tetap bisa disunting — hanya teks tampilan yang mati.
- Tombol "Salin" di aplikasi tidak terpengaruh; ia memakai
  `navigator.clipboard`, bukan seleksi teks.