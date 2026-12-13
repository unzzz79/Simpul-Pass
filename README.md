# SIMPUL Pass

A local-first password manager for Windows. Bound, not exposed.

Every credential stays on your own device, encrypted with Argon2id +
XChaCha20-Poly1305. No account, no server, no data ever leaves the machine.

**Version 1.0.0** — first stable release.

## The SIMPUL family

SIMPUL is the family name; each application carries its own surname.

| Name | What it holds | Status |
|---|---|---|
| **SIMPUL Pass** | Passwords, 2FA codes, identities, cards, secure notes | **1.0.0 — this release** |
| SIMPUL Money | Personal finance | planned |
| SIMPUL Note | Notes | planned |
| SIMPUL Gallery | Files and media | planned |

The promise is **one key, many applications**: a single vault shared across the
family, unlocked once. That is why the surname exists from the start — renaming
later would mean migrating data for every user.

Application identifier: `com.unzzz.simpul.pass`. The vault deliberately stays at
`%APPDATA%\SIMPUL` so the data path does not move when the identifier changes.

## Repository layout

| Path | Contents |
|---|---|
| `vault-core/` | Rust core: KDF, encryption, key chain, TOTP (RFC 6238). No UI, no network. |
| `src-tauri/` | Tauri v2 application shell and the commands that connect the UI to the core. |
| `app/` | React + Vite interface. |
| `bridge/` | Browser autofill: local native messaging host + browser extension. |
| `docs/DESIGN.md` | Design rules: colour tokens, typography, prohibitions. |
| `archive/` | Archived work, including the earlier native (Kotlin) application. |

## Usage

### 1. Install

Download `SIMPUL Pass_1.0.0_x64-setup.exe` from
[Releases](https://github.com/unzzz79/Simpul-Pass/releases), run it, and follow
the steps. The installer works per user, so no administrator rights are needed.
Windows 10/11 64-bit; WebView2 is installed automatically when missing.

### 2. First run

SIMPUL Pass offers **Create a vault**:

- **Master key**: at least 15 characters, with upper **and** lower case letters,
  a digit **and** a symbol, and **no spaces**. The same rule applies when you
  change the master key later in Settings.
- The master key **cannot be recovered**. There is no reset path, because
  nothing stores a copy. If it is lost, the vault contents are lost.
- After creation you are offered a **recovery phrase** (12 words) to write down
  and use if the master key is ever forgotten.

The vault is stored at:

```
%APPDATA%\SIMPUL\vault.simpul
```

### 3. Adding items

Use the **+** button in the top right and pick a category (23 of them: Login,
Note, Identity, Password, API key, License, Database, Server, SSH, Wi-Fi, Bank,
Card, Crypto, SIM, Medical, Membership, Passport, Gift card, SSN, Contact,
Address, Passkey, Product). Then fill in:

- **Title** — the service name, for example "Google".
- **Email or username** — one field by default; it can be split into two.
- **Password** — with an eye toggle to reveal it and a generator button.
- **2FA code** — paste the TOTP secret; the six-digit code is computed on the
  device (RFC 6238) with no outbound connection.
- **Notes**, an expiry date, and any category-specific fields.

### 4. Vaults, categories, and tags

- **Vault** — a top-level group such as Personal or Work, with a chosen icon.
- **Category** — the item type; it decides which fields appear.
- **Node tag** — a link between items, for example an account that uses a
  particular card. Automatic links are recomputed by the core; manual links can
  be removed with the cross button in the detail panel.

### 5. Locking, copying, and time

- **Auto-lock** — the window locks itself after the interval chosen in Settings.
- **Copy** — passwords and 2FA codes go to the clipboard and are **cleared
  automatically** after a few seconds (configurable). The clipboard is the
  leakiest place in any password manager, so its lifetime is bounded.
- **Monitor** — flags passwords that are short (under 12 characters), reused
  across items, or older than 180 days.

### 6. Backup

Settings → **Back up**. The vault is a single file, so copying it copies
everything. Attachments live in a subfolder next to the vault file, so copy both
when attachments exist.

### 7. Browser autofill (optional, stage 1)

The `bridge/` folder contains a local native messaging host and a browser
extension. The extension talks to the local process over a token, never over the
network. It is not installed by the setup program; see `bridge/install.ps1`.

### 8. Uninstalling

- Remove the application from **Windows Settings → Apps**.
- Removing the application **does not** delete the vault. To remove the data as
  well, delete the `%APPDATA%\SIMPUL` folder.

## Building from source

```bash
# UI only in a browser (demo mode, sample data, nothing is saved)
cd app && npm install && npm run dev      # http://localhost:5178

# Full desktop application (real vault)
cargo build -p simpul --release --features custom-protocol
./target/release/simpul.exe
```

`--features custom-protocol` is required. Without it the `.exe` is built without
the UI assets and tries to load them from the dev server at
`http://localhost:5178`, which only works while `npm run dev` is running — that
is not a standalone application.

To build the installer:

```bash
npm run tauri build -- --bundles nsis
# target/release/bundle/nsis/SIMPUL Pass_1.0.0_x64-setup.exe
```

## Tests

```bash
cargo test -p vault-core   # cryptography + TOTP (official RFC 6238 vectors)
cargo test -p simpul       # full vault flow, without a window
cd app && npx tsc --noEmit -p tsconfig.json
```

The flow test proves: create a vault → add an item → lock → a wrong password is
rejected → unlock again intact → change the master key → the old key stops
working → delete an item. It also checks that the vault file contains neither
passwords nor domains in plain text.

## Security: what is protected, what is not

Protected:

- Vault contents are encrypted with Argon2id + XChaCha20-Poly1305; neither
  passwords nor domain names are stored as plain text.
- There is no outbound connection at all. No telemetry.
- The built-in WebView2 context menu is disabled, and the save, print, and
  view-source shortcuts (Ctrl+S, Ctrl+Shift+S, Ctrl+P, Ctrl+U) are blocked, so
  the screen cannot be written out as a readable HTML file.
- The clipboard clears itself.
- Vault writes are atomic: a failure halfway through does not damage the
  previous contents.
- KDF parameters read from an opened file are range-checked, so a hostile file
  cannot make the device work itself to exhaustion.

Not yet in place:

- **No third-party security audit.** This code has not been reviewed by others.
- No online breach checking in Monitor (it would require an outbound connection,
  which is deliberately absent).
- No import from other password managers, and no Android application (the
  earlier native version is archived in `archive/2026-12-10-native/`).

## License

MIT (c) 2026 Unzzz. Free to use, modify, and redistribute, including for
commercial purposes, as long as the copyright notice and this permission notice
are included. The software is provided as is, without warranty.
