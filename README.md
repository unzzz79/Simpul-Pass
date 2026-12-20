# SIMPUL Pass

![SIMPUL Pass — Your passwords stay in your hands.](docs/readme/banner.png)

### Bound, never exposed.

Categories, vaults, TOTP, pinned items, security monitor and backups — on Windows and Android, from a single vault file.

<table>
  <tr>
    <td align="center"><h2>0</h2>accounts, ads, telemetry<br><sub>no network calls</sub></td>
    <td align="center"><h2>1</h2>encrypted vault file<br><sub>simpul-vault v2</sub></td>
    <td align="center"><h2>4</h2>interface languages<br><sub>ID · EN · 日本語 · 中文</sub></td>
    <td align="center"><h2>2</h2>platforms, one core<br><sub>Windows · Android</sub></td>
  </tr>
</table>

<p>
  <img alt="version 1.0.3" src="https://img.shields.io/badge/version-1.0.3-1f4fd8?style=flat-square">
  <img alt="platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11%20%C2%B7%20Android%20arm64-232326?style=flat-square">
  <img alt="license MIT" src="https://img.shields.io/badge/license-MIT-232326?style=flat-square">
  <img alt="no account, no ads" src="https://img.shields.io/badge/privacy-no%20account%20%C2%B7%20no%20ads-2c8a5b?style=flat-square">
</p>

<p align="center">
  <a href="https://github.com/unzzz79/Simpul-Pass/releases"><img alt="GitHub Releases" src="docs/readme/btn-releases.png" height="52"></a>
  <a href="https://unzzz79.github.io/Simpul-Pass/"><img alt="Website" src="docs/readme/btn-website.png" height="52"></a>
  <a href="https://github.com/unzzz79/Simpul-Pass/releases/download/v1.0.3/SIMPUL-Pass-1.0.3-arm64.apk"><img alt="Download for Android" src="docs/readme/btn-android.png" height="52"></a>
</p>

| | | |
| --- | --- | --- |
| **Local-first.** The vault file lives on your device; no server, no account, no forced sync. | **Standard encryption.** Argon2id for keys and XChaCha20-Poly1305 for contents, in the simpul-vault v2 format. | **Two faces.** Desktop with sidebar and node canvas; Android with fingerprint unlock and system autofill. |

| | | |
| --- | --- | --- |
| **Items & categories.** Logins, cards, identities, notes; tags, TOTP, attachments. | **Vaults & pins.** Colored vaults, quick pins on phone (up to 5 chips) and desktop. | **Monitor & security.** Weak and duplicate password checks, missing 2FA, auto-lock, clipboard clearing. |

## Also in your pocket

![SIMPUL Pass on Android](docs/readme/android.png)

## Usage

### Install (Windows)

Download `SIMPUL.Pass_1.0.3_x64-setup.exe` from
[Releases](https://github.com/unzzz79/Simpul-Pass/releases), run it, and follow
the steps. The installer works per user, so no administrator rights are needed.
Windows 10/11 64-bit; WebView2 is installed automatically when missing.

### Install (Android)

Download `SIMPUL-Pass-1.0.3-arm64.apk` from
[Releases](https://github.com/unzzz79/Simpul-Pass/releases) and open it. Because
the build is not from an app store, Android asks you to allow installs from this
source the first time. Android 7.0 or newer, arm64.

The vault is stored in the app's private storage. Fingerprint unlock and system
autofill can be enabled in Settings.

### Windows will warn you the first time

This release is not code-signed, so Windows SmartScreen shows "Windows protected
your PC" when you run the installer. That warning means Windows does not
recognise the publisher yet; it is not a sign that the file is damaged.

Before choosing **More info → Run anyway**, check that the file is the one that
was published. Every release page lists its SHA-256. In PowerShell:

```powershell
Get-FileHash "SIMPUL.Pass_1.0.3_x64-setup.exe" -Algorithm SHA256
```

If the hash matches the release page, the file has not been altered. A
code-signing certificate costs money and is not in place yet; until it is, the
checksum is how you verify the download.

### First run

SIMPUL Pass offers **Create a vault**:

- **Master key**: at least 15 characters, with upper **and** lower case letters,
  a digit **and** a symbol, and **no spaces**. The same rule applies when you
  change the master key later in Settings.
- The master key **cannot be recovered**. There is no reset path, because
  nothing stores a copy. If it is lost, the vault contents are lost.
- After creation you are offered a **recovery phrase** (12 words) to write down
  and use if the master key is ever forgotten.

The vault is stored at `%APPDATA%\SIMPUL\vault.simpul` on Windows, and in the
app's private storage (`/data/user/0/com.unzzz.simpul.pass/vault.simpul`) on
Android.

### Adding items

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

### Vaults, categories, and tags

- **Vault** — a top-level group such as Personal or Work, with a chosen icon and
  color.
- **Category** — the item type; it decides which fields appear.
- **Node tag** — a link between items, for example an account that uses a
  particular card. Automatic links are recomputed by the core; manual links can
  be removed with the cross button in the detail panel.

### Locking, copying, and time

- **Auto-lock** — the window locks itself after the interval chosen in Settings.
- **Copy** — passwords and 2FA codes go to the clipboard and are **cleared
  automatically** after a few seconds (configurable).
- **Monitor** — flags passwords that are short (under 12 characters), reused
  across items, or older than 180 days.
- **Fingerprint (Android)** — unlocks the vault with the Android keystore; when
  enabled, it is also required before changing the master key.

### Backup

Settings → **Back up**. The vault is a single file, so copying it copies
everything. Attachments live in a subfolder next to the vault file, so copy both
when attachments exist. On Android the backup is written to
`Documents/SIMPUL-cadangan-<date>.simpul` without a file dialog.

### Browser autofill (desktop, optional, stage 1)

The `bridge/` folder contains a local native messaging host and a browser
extension. The extension talks to the local process over a token, never over the
network. It is not installed by the setup program; see `bridge/install.ps1`.

On Android, autofill works through the system Autofill framework: enable SIMPUL
Pass in **Settings → Passwords & autofill**.

### Uninstalling

Remove the application from **Windows Settings → Apps**. Removing the
application **does not** delete the vault; to remove the data as well, delete the
`%APPDATA%\SIMPUL` folder.

## What's new in 1.0.0

First stable release.

- Windows installer (NSIS, per user, no administrator rights).
- Frameless window with its own title bar.
- 23 item categories, password generator, file attachments, 12-word recovery
  phrase, and backup.
- Node tags: links between items, recomputed by the core.
- Monitor: flags passwords that are short, reused, or older than 180 days.
- Four interface languages: Indonesian, English, Japanese, Chinese.
- Auto-lock, and a clipboard that clears itself.
- The built-in WebView2 context menu is disabled and the save, print, and
  view-source shortcuts are blocked, so screen contents cannot be written out as
  a readable file.
- Vault writes are atomic, and KDF parameters read from an opened file are
  range-checked.

Licensed under MIT (c) 2026 Unzzz; see [LICENSE](LICENSE).
