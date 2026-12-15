# Tambalan Android yang harus disalin ulang

`src-tauri/gen/` masuk `.gitignore`, jadi berkas di dalamnya **tidak ikut
tersimpan di git**. Kalau `npx tauri android init` dijalankan ulang (atau folder
`gen/` dihapus), `MainActivity.kt` kembali ke bawaan dan tambalan di sini hilang
tanpa peringatan — ikon bilah status akan kembali hitam di tema gelap.

## Setelah `tauri android init` (atau setelah `gen/` dibuat ulang)

```bash
cp src-tauri/android-patch/MainActivity.kt \
   src-tauri/gen/android/app/src/main/java/com/unzzz/simpul/pass/MainActivity.kt
```

## Isi tambalannya

1. `JembatanBilah` — kelas kecil ber-`@JavascriptInterface` dengan satu metode
   `atur(gelap: Boolean)` yang memanggil
   `WindowCompat.getInsetsController(...)` lalu menyetel
   `isAppearanceLightStatusBars` / `isAppearanceLightNavigationBars`.
2. `onWebViewCreate` di `MainActivity` — memasang jembatan itu sebagai
   `window.SimpulBilah` sebelum halaman dimuat.

Sisi JS: `app/src/lib/bilah.ts`, dipanggil dari `hook/useTema.ts` pada efek yang
menulis `data-tema`, jadi keadaan awal, tombol tema, dan perubahan dari setelan
sistem semuanya tertangani.

## Kenapa native

Warna ikon bilah status dan bilah navigasi diatur sistem Android lewat
`WindowInsetsControllerCompat`, bukan CSS. Tidak ada jalan dari sisi web.