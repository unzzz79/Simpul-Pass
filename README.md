# SIMPUL Pass

**Terikat, bukan terbuka.**

A local-first password manager for Windows. Every credential stays on your own
device, encrypted with Argon2id + XChaCha20-Poly1305. No account, no server, no
data ever leaves the machine.

Website: <https://unzzz79.github.io/Simpul-Pass/>

## Usage

### Install

Download `SIMPUL.Pass_1.0.3_x64-setup.exe` from
[Releases](https://github.com/unzzz79/Simpul-Pass/releases), run it, and follow
the steps. The installer works per user, so no administrator rights are needed.
Windows 10/11 64-bit; WebView2 is installed automatically when missing.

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

The vault is stored at `%APPDATA%\SIMPUL\vault.simpul`.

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

- **Vault** — a top-level group such as Personal or Work, with a chosen icon.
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

### Backup

Settings → **Back up**. The vault is a single file, so copying it copies
everything. Attachments live in a subfolder next to the vault file, so copy both
when attachments exist.

### Browser autofill (optional, stage 1)

The `bridge/` folder contains a local native messaging host and a browser
extension. The extension talks to the local process over a token, never over the
network. It is not installed by the setup program; see `bridge/install.ps1`.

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
