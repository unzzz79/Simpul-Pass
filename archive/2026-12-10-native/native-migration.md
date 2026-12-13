# Migrating SIMPUL to a native application

Decision: **Compose Multiplatform (Kotlin)**. One UI codebase for Android and
Windows desktop, drawn directly by the system, with no WebView.

The old version (React inside a WebView) is kept in the **`webview-lama`** branch,
not deleted, so it can be compared or restored.

## Why not the others

- **Flutter** is native too, but the Rust engine (`vault-core`) would have to be
  bridged through hand-written FFI. Compose has UniFFI, which generates the
  Kotlin bindings automatically.
- **Android Compose + a separate desktop** is the most native on each system, but
  it means two UI codebases and twice the work for every change.

## The part that is NOT rewritten

`vault-core` (Rust, 2,259 lines, 58 functions) remains the single place for
crypto and the vault format:

- Argon2id 128 MiB + XChaCha20-Poly1305
- the `vault.simpul` format
- the 12/24-word recovery phrase
- TOTP, attachments, password policy

The native application calls it through **UniFFI**: one `.udl` file/annotation
generates the Kotlin bindings, and the dynamic library is built for Windows
(`.dll`) and Android (`libsimpul_core.so` per ABI).

If the crypto were rewritten in Kotlin, old vault files would risk becoming
unreadable. That is an unnecessary loss to take.

## What is rewritten

The 6,341-line React UI → Compose. This is the main work, not an extra.

## Order

1. **Skeleton**: Gradle, colour theme, lock screen, list, bottom navigation. **Done.**
2. **Rust bridge**: `uniffi` in `vault-core`, Kotlin bindings, load the `.dll` on
   desktop and the `.so` on Android. **Done.**
3. **Real data flow**: open/create vault, list, detail, save, delete. **Done.**
4. **Full features**: item form, custom fields, attachments, tags, Monitor,
   Trash, Settings, password generator. **Partial**: the basic item form is done;
   the rest is not.
5. **Android**: the second target, with the adjustments Kaka mentioned: screen
   size, safe area, and the bottom sheet drag following native gestures.
   **Partial**: the target and the APK work; fingerprint, safe area, and the back
   button are not done.

An addition beyond the original plan: **sync** (`docs/sync.md`), with the
desktop as host and the phone as client. Tested on one machine, not yet across
devices.

## Current state

`native/` already uses real crypto and storage: a vault encrypted by `vault-core`
through `vault-bridge`, with files in the application's private folder. Saved
items survive a reopen, a wrong password is rejected, and no plaintext password
is found inside the file (checked by the `UjiJembatan` and `UjiBrankas` tests).

What is **not** there yet, so do not rely on it: custom fields, attachments, tags,
Monitor, Trash, password generator, Android fingerprint, and proof of cross-device
sync.

The build commands and their pitfalls are in `references/build-native.md` in the
`simpul-desktop` skill.

## Decision: native replaces the desktop as well

Kaka decided the native version is used for **desktop and phone**; the WebView is
no longer the main application. The move is deliberately not done now, because
master may only switch after native is proven:

1. two-device sync is proven (the two-vault test already exists: `UjiDuaPerangkat`)
2. the missing features from steps 4 and 5 are completed
3. only then: `master` becomes native, the WebView version is moved to the
   `webview-lama` branch + tag, and the `README` is updated
4. rollback at any time: the vault format is the same (`vault-core`), so no data
   export/import is needed

While steps 1-2 are not finished, the WebView stays whole and stays usable.

## Android adjustments (step 5)

- `WindowInsets` for the status bar and the gesture bar
- the bottom sheet drag uses Compose's built-in `AnchoredDraggable`, not manual
  pointer arithmetic
- the system back button closes the sheet before leaving the application
- fingerprint through `BiometricPrompt`