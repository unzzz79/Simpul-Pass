# Browser autofill

Status: **stage 1**: fills the username, password, and 2FA code when you click
the icon in the password field. There is no "save new password" prompt yet, and
no passkey support yet.

## The extension window is the application itself

The toolbar popup is not a separate screen. It loads `bridge/extension/aplikasi/`,
which is the React application built straight from `app/src` — the same
`App.tsx`, the same components, the same `app.css`. Cards, buttons, spacing, and
typography are identical to the desktop window because they *are* the desktop
window, only narrowed to 780×580 (the Chromium popup limit).

```powershell
cd app
npm run build:ekstensi      # regenerate bridge/extension/aplikasi
```

How the application runs outside Tauri: `app/src/ekstensi/jembatan.ts` installs a
stand-in `window.__TAURI_INTERNALS__` before the application module is evaluated.
Every `invoke('…')` from `jembatan.ts` is then forwarded as
`{aksi:'perintah', perintah, args}` over native messaging, and answered by
`jalankan_izin()` in `src-tauri/src/sambungan.rs` using the same `*_inti`
functions as the desktop window.

Commands that need a real Tauri window or a file on disk (vault backup, attachment
preview, passkey proxy, vault creation) are refused there with a plain message;
everything else — listing, revealing, editing, trash, import, 2FA — is the same
code path.

The extension-only strip at the bottom (connection status, Passkey toggle, "Isi di
situs ini") is the single addition; it lives in `app/src/styles/ekstensi.css` and
adds no styling rules that override application components.

## How it works

The browser does not allow an outside application to read a web page. So the path
has three layers:

```
Brave / Chrome / Edge
  └─ SIMPUL extension (manifest V3)
       ├─ content script: find the password field, know the page domain
       └─ chrome.runtime.sendNativeMessage()
            └─ simpul-host.exe        (native messaging, stdio)
                 └─ TCP 127.0.0.1:<random port>
                      └─ SIMPUL application (vault must be open)
```

The application writes `%APPDATA%\SIMPUL\jembatan.json` containing the port and a
random token every time it runs, then deletes it when it closes.

## Security

| Layer | What is protected |
| --- | --- |
| `127.0.0.1` only | cannot be reached from the network |
| Random port each run | cannot be guessed by another process |
| 32-hexadecimal token (128 bit) | requests without the token are rejected |
| Vault must be open | passwords do not leave while locked |
| `allowed_origins` | only the extension with the SIMPUL ID may call the host |
| Domain matched in the application | a bank password cannot be sent to another domain |

What is **not** protected: a process belonging to the same user can read
`jembatan.json` and call the bridge while the vault is open. This is the same as
Bitwarden and KeePassXC: the same user can already read the vault file.

## Installation

```powershell
# 1. build the host (once)
cargo build -p simpul-host --release

# 2. register with the three browsers (no admin)
powershell -ExecutionPolicy Bypass -File bridge\install.ps1
```

Then in the browser:

1. open `brave://extensions` (or `chrome://extensions`, `edge://extensions`)
2. turn on **Developer mode**
3. **Load unpacked** → pick the `bridge/extension` folder
   (run `npm run build:ekstensi` inside `app/` first, so `aplikasi/` exists)
4. close and reopen the browser

The extension ID must be `enjifmknnbbfpbmehdppkkabgacghbgj` (pinned through the
`key` in `manifest.json`). If it differs, run again:

```powershell
powershell -ExecutionPolicy Bypass -File bridge\install.ps1 -ExtensionId <the ID shown>
```

To remove:

```powershell
powershell -ExecutionPolicy Bypass -File bridge\uninstall.ps1
```

## Usage

1. The SIMPUL application is open and its vault is unlocked
2. Open the login page
3. The SIMPUL logo icon appears inside the email/username field **and** the
   password field
4. Click → the list of accounts for that domain → pick one
5. The username, password, and 2FA code (if any) are filled in

If the vault is locked, the icon shows a message that the vault must be opened
first.

## Known limits

- Only `http://` and `https://`; `file://` has no domain, so no account matches.
- Fields inside an iframe are scanned too, but the icon appears inside that
  iframe (its position is relative to the iframe, not the parent page).
- Sites that draw the login field with `contenteditable` or their own shadow DOM
  are not detected.
- On pages that split the email and password steps (e.g. Google), the icon in
  the email field only fills the email; the password follows in the next step.
- There is no prompt to save a new password after a successful sign-in.
- Passkeys only partly: the toggle appears, but the proxy path is still untested
  against a real relying party.
- The extension window cannot create a new vault, restore a backup, or preview
  attachments — those need the desktop window and say so.

## Tests already run

- `cargo test -p simpul --lib sambungan` → 2 pass (domain cleanup, subdomain
  matching including rejection of `contoh.id.evil.com`).
- TCP bridge: open/locked status, a wrong token is rejected (`token tidak sah`),
  and `isi` is rejected while the vault is locked.
- Content script on a mock login page: the 24px icon sits inside the password
  field bounds, the panel shows two accounts, and picking an account fills the
  email + password + 2FA code and fires 3 `input` events (React-compatible).