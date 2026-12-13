# ARCHIVE: native version (Kotlin / Compose Multiplatform)

**Status: postponed on 10 December 2026 by Kaka's decision.**
The code is kept whole, not deleted. Desktop and Android go back to the mature
WebView version (Tauri + React).

## Why it was postponed

Not because the native version is broken: it opens, unlocks the vault, and shows
three columns. What defeated it is its drawing engine:

| | WebView (Chromium) | Native (Compose Desktop) |
|---|---|---|
| Layout | subpixel, fractional px | rounded to whole dp |
| 1 px lines | thin, sharp `rgba` | often a fat 1 dp |
| Shadows | `0 8px 24px -4px` (negative spread) | `elevation` only |
| Text | DirectWrite, hinting + subpixel | grayscale rasterisation, softer |
| Interaction | hover, focus, `scale(.96)` | must be written one by one |

The WebView version uses 6,018 lines of CSS with 52 transitions and 58 hover
rules, plus a half-pixel type scale (9 · 9.5 · 10 · 10.5 · 11.5 · 12.5 ·
13 · 14.5 · 15 · 17). The native port only touched part of it, and would still
not be identical.

Kaka's own reason for considering native (text can be blocked and the blue glow
when tapped on Android) turned out to be **patched well enough on the WebView
side**: 30 lines of CSS (`app/src/styles/app.css`) plus `MainActivity.kt`
(`docs/android-patch/`). It has been tested and works.

## Archive contents

```
native/                      Gradle Compose Multiplatform project
  composeApp/src/commonMain   shared UI for desktop + Android
  composeApp/src/desktopMain  BrankasDesktop, SinkronDesktop, KlienSinkronJvm
  composeApp/src/androidMain  BrankasAndroid + jniLibs (libvault_bridge.so)
  composeApp/src/jvmMain      BerkasJejak, KlienSinkronJvm
native-migration.md          5-step migration plan (WebView → native)
```

What is **not** archived because the WebView version still uses it: `vault-core/`,
`vault-bridge/`, `src-tauri/`, `app/`. Both share the same vault engine, so the
data is unaffected.

The old build (`native/build`, `composeApp/build`, `.gradle`, `.kotlin`) has been
deleted: 507 MB down to 3.5 MB. Everything can be rebuilt.

## If it is resumed later

Move it back to the repository root:

```powershell
Move-Item archive/2026-12-10-native/native .\native
Move-Item archive/2026-12-10-native/native-migration.md docs\native-migration.md
```

Build commands (from earlier working memory):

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

Pitfalls that have bitten before, do not repeat them:

1. **Do not swap `mainClass`** to run a test. Test through
   `:composeApp:ujiDesktop -PkelasUji=`. Swapping `mainClass` to a test class
   makes packaging fail with "Failed to launch JVM".
2. Check package health: `grep -m1 app.mainclass app/SIMPUL.cfg` must be
   `id.simpul.app.MainKt`.
3. Desktop packaging uses **JDK 17**; compilation may use JDK 21.
4. The initial window size must not exceed the screen (a 1080×1920 machine once
   clipped a 1240 px window).
5. Before building, kill the Gradle process holding the files, otherwise
   `Permission denied` when moving the folder.

## What is done in the native version

Open/create vault, item list, detail panel, add/edit form, Monitor with 4 checks,
Trash (restore/delete permanently), Settings (change master key), desktop↔phone
sync with delete tombstones, 19 item types, vault icons, adaptive layout at an
885 px threshold. Tests: sync/delete 23/23, pairing 17/17.

## What is not done

Attachments, the 2FA code view (the engine exists), password generator,
import/export, file backup, the vault icon/colour picker modal, filtering and
bulk select, per-type custom fields, and the full set of 120–200 ms animations.