# Android patch: MainActivity.kt

This file is **not** the one used by Gradle. The one in use is at:

```
src-tauri/gen/android/app/src/main/java/id/simpul/app/MainActivity.kt
```

The `src-tauri/gen/android` folder is in `.gitignore` (created by `tauri android
init`), so a patch inside it is not tracked by git. The copy in this folder is a
backup so the patch is not lost.

## When this copy is used

After running `tauri android init` again, or when the `gen/android` folder is
deleted and recreated. Copy this file to
`gen/android/app/src/main/java/id/simpul/app/`, then build the APK as usual.

Copy command (PowerShell):

```powershell
Copy-Item docs/android-patch/MainActivity.kt `
  src-tauri/gen/android/app/src/main/java/id/simpul/app/MainActivity.kt -Force
```

## What is patched and why

The Android WebView has default behaviour that is unsuitable for a vault
application:

| Default behaviour | Consequence | Patched with |
|---|---|---|
| Long press opens a menu | "Copy / Select all" appears + blue selection handles | `isLongClickable = false`, `setOnLongClickListener { true }` |
| Haptic feedback on hold | Feels as if the text can be grabbed | `isHapticFeedbackEnabled = false` |
| Bounce when scrolled | Blue glow at the end of the list | `overScrollMode = OVER_SCROLL_NEVER` |
| Pinch to zoom | The layout can be zoomed without limit | `settings.setSupportZoom(false)` + zoom controls off |

The CSS side handles the same thing for the desktop (`app/src/styles/app.css`):

```css
html, body {
  user-select: none;
  -webkit-touch-callout: none;
  -webkit-tap-highlight-color: transparent;
  overscroll-behavior: none;
}
input, textarea, [contenteditable='true'] { user-select: text; }
```

Both are needed: the CSS controls the page content, `MainActivity` controls the
WebView system layer that CSS cannot reach.

## Technical notes

- The view tree scan (`rapikan`) is used because the WebView is created by Tauri
  after `onCreate`, with 20 retries every 150 ms.
- `input` and `textarea` remain editable: only display text is disabled.
- The "Copy" button in the application is unaffected; it uses
  `navigator.clipboard`, not a text selection.