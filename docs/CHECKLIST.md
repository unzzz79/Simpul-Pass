# Checklist before commit and before release

Written after the incident of 14 December 2026: the public repository contained
the owner's real email address, phone number, and home Wi-Fi name inside demo
data and tests. They had been there since 28 November and went public when the
repository did. Nothing caught it, because every audit looked at something else.

Run the mechanical part first, then walk this list.

```bash
python3 scripts/periksa-sebelum-rilis.py            # fast, whole tracked tree
python3 scripts/periksa-sebelum-rilis.py --riwayat  # also scan git history
python3 scripts/periksa-sebelum-rilis.py --rilis    # fmt, clippy, tests, CSS audit
```

The pre-commit hook (`.githooks/pre-commit`) runs the fast pass and blocks the
commit on a `GAGAL`. Enable it once per clone:

```bash
git config core.hooksPath .githooks
```

## Before every commit

- [ ] `python3 scripts/periksa-sebelum-rilis.py` reports `gagal 0`
- [ ] No personal data: real email addresses, phone numbers, Wi-Fi names, account
      handles, absolute paths such as `C:\Users\<name>`
- [ ] Demo and test data use reserved values: `contoh@example.com`,
      `081200000000`, `WiFi-Rumah`, `contoh.pengguna`
- [ ] No secrets: private keys, tokens, `.env`, `*.simpul`, `*.key`, `*.pem`
- [ ] No build output or binaries (`app/dist`, `target`, `*.exe`, `*.apk`)
- [ ] `git status` reviewed file by file; `git add -A` does not sweep in
      untracked binaries inside a deleted folder
- [ ] Comment and naming language matches the file being edited
- [ ] If the change is visible in the UI: screenshotted and measured, not guessed

## Before making the repository public

- [ ] Everything above, plus `--riwayat` clean
- [ ] `git ls-files | wc -l` matches what the project should contain
- [ ] Screenshots and images inspected for personal data before publishing
- [ ] `LICENSE`, `README`, and the repository description agree

## Before a release

- [ ] `python3 scripts/periksa-sebelum-rilis.py --rilis` reports `gagal 0`
- [ ] Version bumped in all eight manifests (`--rilis` prints the version it found)
- [ ] `CHANGELOG.md` has an entry for the version
- [ ] Installer built, installed, and opened; window title and metadata checked
      on the installed executable with `Get-Item ... .VersionInfo`
- [ ] SHA-256 of the uploaded asset recomputed from a fresh download and
      compared to the local build
- [ ] Release notes contain description, usage, and what changed; no internal
      roadmap, no personal data
- [ ] GitHub Actions green on the release commit (both jobs, not just the run)
- [ ] Pre-release copy kept: tagged commit plus the built installer copied outside
      `target/`

## After publishing

- [ ] Download the published asset once and compare its hash
- [ ] Check the release is marked Latest and the asset name is the one the docs
      mention (GitHub turns spaces into dots)
- [ ] Record what went wrong, if anything, in the skill notes so the same mistake
      is caught next time