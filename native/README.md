# SIMPUL — aplikasi native

Satu kode Kotlin (Compose Multiplatform) untuk **desktop** dan **Android**.
Mesin brankas tetap di Rust (`../vault-core`), dipanggil lewat `../vault-bridge`
(UniFFI). Aplikasi WebView lama tidak disentuh; ia dipakai sebagai acuan
tampilan sampai versi native ini setara.

## Susunan berkas

```
composeApp/src/
├── commonMain/kotlin/id/simpul/app/
│   ├── App.kt                     akar: keadaan bersama + pilihan susunan
│   ├── data/
│   │   ├── Model.kt               Item, Tab
│   │   ├── BrankasApi.kt          kontrak tampilan ↔ mesin
│   │   ├── AturanSandi.kt         aturan sandi (satu tempat)
│   │   ├── Contoh.kt              data contoh sementara
│   │   └── Platform.kt            expect: penyedia BrankasApi
│   └── ui/
│       ├── StatusBrankas.kt       pemegang keadaan untuk tampilan
│       ├── tema/                  Palet.kt (token warna), Tema.kt
│       ├── komponen/              potongan kecil: Kepala, NavBawah,
│       │                          BarisItem, SisiBrankas, PanelDetail, Syarat
│       └── layar/                 LayarKunci, Beranda, LayarBuat,
│                                  LayarMonitor, LayarPengaturan
├── desktopMain/kotlin/id/simpul/app/
│   ├── Main.kt                    titik masuk jendela (1240x820, min 865x580)
│   ├── data/BrankasDesktop.kt     penerapan BrankasApi: JNA + berkas di disk
│   ├── UjiBrankas.kt              uji lapisan data tanpa antarmuka
│   ├── UjiJembatan.kt             uji jembatan mentah (UniFFI)
│   └── uniffi/                    binding hasil uniffi-bindgen (jangan diedit)
└── androidMain/                   manifest, MainActivity, tema
```

Aturan yang dijaga:

- Berkas di `ui/layar` hanya berbicara lewat `StatusBrankas`, tidak pernah
  memanggil `BrankasApi` langsung.
- Aturan sandi hanya ada di `data/AturanSandi.kt`; layar tidak boleh menulis
  ulang syaratnya sendiri.
- `uniffi/` adalah hasil generate. Kalau `vault-bridge/src/lib.rs` berubah,
  bangkitkan ulang, jangan sunting manual.

## Susunan mengikuti lebar

```
< 700dp    satu kolom + bilah tab bawah        (Android, jendela sempit)
>= 700dp   kolom brankas + daftar + rincian    (desktop)
```

## Perintah

```bash
G=~/.gradle/wrapper/dists/gradle-9.9.2-bin/*/gradle-9.9.2/bin/gradle
export JAVA_HOME="C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"

$G :composeApp:run                 # jalankan aplikasi
$G :composeApp:compileKotlinDesktop
```

Uji tanpa antarmuka: ubah `mainClass` di `composeApp/build.gradle.kts` menjadi
`id.simpul.app.UjiBrankasKt`, jalankan `:composeApp:run`, lalu kembalikan ke
`id.simpul.app.MainKt`.

Bangkitkan ulang binding setelah `lib.rs` berubah:

```bash
cd ..
cargo build -p vault-bridge --release
cargo run -q -p vault-bridge --bin uniffi-bindgen -- generate \
  --library target/release/vault_bridge.dll --language kotlin \
  --out-dir native/composeApp/src/desktopMain/kotlin
```

## Berkas data

`%APPDATA%/SIMPUL-native/brankas.simpul` — sengaja berbeda nama dari versi
WebView supaya pekerjaan di sini tidak bisa merusak brankas yang sedang dipakai.