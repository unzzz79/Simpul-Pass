# Browser autofill

Status: **stage 1**: fills the username, password, and 2FA code when you click
the icon in the password field. There is no "save new password" prompt yet, and
no passkey support yet.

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
- Passkeys are not supported yet.

## Tests already run

- `cargo test -p simpul --lib sambungan` → 2 pass (domain cleanup, subdomain
  matching including rejection of `contoh.id.evil.com`).
- TCP bridge: open/locked status, a wrong token is rejected (`token tidak sah`),
  and `isi` is rejected while the vault is locked.
- Content script on a mock login page: the 24px icon sits inside the password
  field bounds, the panel shows two accounts, and picking an account fills the
  email + password + 2FA code and fires 3 `input` events (React-compatible).