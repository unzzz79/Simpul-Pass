#!/usr/bin/env python3
"""Ceklis sebelum commit dan sebelum rilis.

Kenapa ada: pada 14 Des 2026 repo publik ternyata memuat surel, nomor HP, dan
SSID asli pemilik — tertanam di berkas data contoh dan tes sejak 28 Nov, ikut
terbit saat repo dijadikan publik. Tidak ada audit yang menangkapnya karena
semuanya memeriksa hal lain. Skrip ini memeriksa hal yang itu.

Pakai:

    python3 scripts/periksa-sebelum-rilis.py            # sebelum commit (cepat)
    python3 scripts/periksa-sebelum-rilis.py --rilis    # sebelum rilis (lengkap)
    python3 scripts/periksa-sebelum-rilis.py --riwayat  # sisir seluruh riwayat git

Kode keluar 1 bila ada temuan GAGAL; PERINGATAN tidak menggagalkan.

Nilai yang memang boleh muncul ditaruh di `.daftar-pribadi.txt` (satu pola per
baris, di-ignore git), jadi tidak perlu mengubah skrip ini.
"""
import argparse
import pathlib
import re
import subprocess
import sys

AKAR = pathlib.Path(__file__).resolve().parent.parent

EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")

# Domain contoh aman; surel di penyedia nyata dicurigai.
DOMAIN_CONTOH = {"example.com", "example.org", "example.net", "contoh.id", "kantor.id", "domain.com"}
PENYEDIA_NYATA = {
    "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.id", "outlook.com",
    "hotmail.com", "live.com", "proton.me", "protonmail.com", "icloud.com",
}

# Bagian lokal yang jelas contoh pada domain penyedia nyata: dipakai fixture tes,
# karena beberapa uji memang perlu domain gmail/proton supaya logikanya teruji.
LOKAL_CONTOH = {
    "aku", "uji", "contoh", "test", "tes", "nama", "satu", "dua", "tiga",
    "kerja", "lain", "akun", "email", "pengguna", "user", "admin", "foo", "bar",
}

TELEPON = re.compile(r"(?<![\d.])0?8[1-9]\d{6,11}(?![\d.])")
PATH_PENGGUNA = re.compile(r"[A-Za-z]:\\+Users\\+([A-Za-z0-9._-]+)")
PATH_AMAN = {"public", "default", "user", "uzuma", "runner", "administrator"}

RAHASIA = [
    ("token GitHub", re.compile(r"gh[pousr]_[A-Za-z0-9]{20,}")),
    ("token OpenAI", re.compile(r"sk-[A-Za-z0-9]{20,}")),
    ("kunci AWS", re.compile(r"AKIA[0-9A-Z]{16}")),
]
PENANDA_KUNCI_PRIVAT = re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")
BASE64_PANJANG = re.compile(r"^[A-Za-z0-9+/]{40,}={0,2}$")

BINER = (".exe", ".apk", ".dll", ".msi", ".zip", ".7z", ".idsig", ".pdb")
BESAR = 1_000_000  # 1 MB

# Nomor telepon hanya dicari di berkas yang dibaca pemakai, bukan di tes.
BERKAS_PUBLIK = (".md", ".tsx", ".ts", ".html", ".json", ".mjs", ".yml")

MANIFES = {
    "src-tauri/tauri.conf.json": r'"version"\s*:\s*"([^"]+)"',
    "src-tauri/Cargo.toml": r'(?m)^version\s*=\s*"([^"]+)"',
    "app/package.json": r'"version"\s*:\s*"([^"]+)"',
    "package.json": r'"version"\s*:\s*"([^"]+)"',
    "vault-core/Cargo.toml": r'(?m)^version\s*=\s*"([^"]+)"',
    "vault-bridge/Cargo.toml": r'(?m)^version\s*=\s*"([^"]+)"',
    "bridge/host/Cargo.toml": r'(?m)^version\s*=\s*"([^"]+)"',
    "bridge/extension/manifest.json": r'"version"\s*:\s*"([^"]+)"',
}

WAJIB_IGNORE = ["*.simpul", "*.vault", "*.key", "*.pem", ".env", "node_modules", "target"]


def git(*argumen):
    return subprocess.run(["git", *argumen], cwd=AKAR, capture_output=True).stdout


def berkas_terlacak():
    keluaran = git("ls-files", "-z").decode("utf-8", "replace")
    return [AKAR / n for n in keluaran.split("\0") if n]


def terbaca(jalur):
    try:
        isi = jalur.read_bytes()
    except OSError:
        return None
    if b"\0" in isi[:8192]:
        return None
    return isi.decode("utf-8", "replace")


def daftar_pengecualian():
    berkas = AKAR / ".daftar-pribadi.txt"
    if not berkas.exists():
        return []
    return [
        b.strip()
        for b in berkas.read_text(encoding="utf-8").splitlines()
        if b.strip() and not b.startswith("#")
    ]


def periksa_pribadi(daftar, boleh):
    temuan = []
    for jalur in daftar:
        teks = terbaca(jalur)
        if teks is None:
            continue
        relatif = jalur.relative_to(AKAR).as_posix()
        publik = relatif.endswith(BERKAS_PUBLIK) and "/tests/" not in relatif

        for no, baris in enumerate(teks.splitlines(), 1):
            if any(b in baris for b in boleh):
                continue

            for surel in EMAIL.findall(baris):
                domain = surel.rsplit("@", 1)[-1].lower()
                lokal = surel.rsplit("@", 1)[0].lower().split("+")[0]
                if surel.startswith("git@") or domain in DOMAIN_CONTOH:
                    continue
                if domain in PENYEDIA_NYATA and lokal in LOKAL_CONTOH:
                    temuan.append(("PERINGATAN", relatif, no, f"fixture surel di penyedia nyata: {surel}"))
                    break
                label = "GAGAL" if domain in PENYEDIA_NYATA else "PERINGATAN"
                temuan.append((label, relatif, no, f"surel bukan contoh: {surel}"))
                break

            for nama in PATH_PENGGUNA.findall(baris):
                if nama.lower() in PATH_AMAN:
                    continue
                temuan.append(("PERINGATAN", relatif, no, f"jalur pengguna: {nama}"))
                break

            if publik:
                for nomor in TELEPON.findall(baris):
                    if re.fullmatch(r"0?8\d{2}0{6,}", nomor):
                        continue
                    temuan.append(("PERINGATAN", relatif, no, f"nomor telepon: {nomor}"))
                    break
    return temuan


def periksa_rahasia(daftar):
    temuan = []
    for jalur in daftar:
        teks = terbaca(jalur)
        if teks is None:
            continue
        relatif = jalur.relative_to(AKAR).as_posix()
        baris_semua = teks.splitlines()

        for label, pola in RAHASIA:
            for no, baris in enumerate(baris_semua, 1):
                if pola.search(baris):
                    temuan.append(("GAGAL", relatif, no, f"{label} terlihat di berkas"))

        # Penanda kunci privat baru dianggap temuan bila ada isi base64 di bawahnya;
        # teks penanda sendirian biasanya placeholder formulir.
        if PENANDA_KUNCI_PRIVAT.search(teks):
            if any(BASE64_PANJANG.match(b.strip()) for b in baris_semua):
                temuan.append(("GAGAL", relatif, 0, "kunci privat beserta isinya ada di repo"))
    return temuan


def periksa_biner(daftar):
    temuan = []
    for jalur in daftar:
        relatif = jalur.relative_to(AKAR).as_posix()
        if relatif.endswith(BINER):
            temuan.append(("GAGAL", relatif, 0, "berkas biner masuk repo"))
            continue
        try:
            ukuran = jalur.stat().st_size
        except OSError:
            continue
        if ukuran > BESAR:
            temuan.append(("PERINGATAN", relatif, 0, f"{ukuran / 1e6:.1f} MB — pindahkan ke Releases"))
    return temuan


def periksa_versi():
    temuan, versi = [], {}
    for nama, pola in MANIFES.items():
        jalur = AKAR / nama
        if not jalur.exists():
            temuan.append(("PERINGATAN", nama, 0, "manifes tidak ditemukan"))
            continue
        cocok = re.search(pola, jalur.read_text(encoding="utf-8"))
        if not cocok:
            temuan.append(("PERINGATAN", nama, 0, "versi tidak terbaca"))
            continue
        versi[nama] = cocok.group(1)
    unik = set(versi.values())
    if len(unik) > 1:
        for nama, angka in versi.items():
            temuan.append(("GAGAL", nama, 0, f"versi {angka}, seharusnya sama di semua manifes"))
    return temuan, (unik.pop() if len(unik) == 1 else "?")


def periksa_ignore():
    jalur = AKAR / ".gitignore"
    if not jalur.exists():
        return [("GAGAL", ".gitignore", 0, "tidak ada")]
    isi = jalur.read_text(encoding="utf-8")
    return [("GAGAL", ".gitignore", 0, f"pola wajib hilang: {p}") for p in WAJIB_IGNORE if p not in isi]


def periksa_riwayat(boleh):
    """Sisir seluruh riwayat: nilai di daftar pribadi dan surel penyedia nyata."""
    temuan = []
    for pola in boleh:
        keluaran = git("log", "--all", "-S", pola, "--oneline", "--format=%h").decode().strip()
        if keluaran:
            n = len(keluaran.splitlines())
            temuan.append(("GAGAL", "riwayat git", 0, f"nilai pribadi masih ada di {n} commit: {pola}"))
    for domain in sorted(PENYEDIA_NYATA):
        keluaran = git("log", "--all", f"-S@{domain}", "--oneline", "--format=%h").decode().strip()
        if keluaran:
            n = len(keluaran.splitlines())
            temuan.append(("PERINGATAN", "riwayat git", 0, f"surel @{domain} pernah masuk riwayat ({n} commit)"))
    return temuan


def perintah(nama, argumen):
    hasil = subprocess.run(argumen, cwd=AKAR, capture_output=True, text=True)
    if hasil.returncode == 0:
        return []
    pesan = (hasil.stderr or hasil.stdout).strip().splitlines()
    return [("GAGAL", nama, 0, (pesan[-1] if pesan else "gagal")[:160])]


def main():
    p = argparse.ArgumentParser(description="Ceklis sebelum commit / rilis SIMPUL Pass")
    p.add_argument("--rilis", action="store_true", help="tambah pemeriksaan berat (fmt, clippy, tes, CSS)")
    p.add_argument("--riwayat", action="store_true", help="sisir riwayat git untuk nilai pribadi")
    p.add_argument("--senyap", action="store_true", help="hanya tampilkan temuan")
    arg = p.parse_args()

    daftar = berkas_terlacak()
    boleh = daftar_pengecualian()

    temuan = []
    temuan += periksa_pribadi(daftar, boleh)
    temuan += periksa_rahasia(daftar)
    temuan += periksa_biner(daftar)
    temuan_versi, versi = periksa_versi()
    temuan += temuan_versi
    temuan += periksa_ignore()
    if arg.riwayat or arg.rilis:
        temuan += periksa_riwayat(boleh)

    if arg.rilis:
        temuan += perintah("cargo fmt --check", ["cargo", "fmt", "--all", "--", "--check"])
        temuan += perintah("clippy", ["cargo", "clippy", "--workspace", "--all-targets", "--", "-D", "warnings"])
        temuan += perintah("tes inti", ["cargo", "test", "-p", "vault-core"])
        if (AKAR / "app" / "audit_css.py").exists():
            temuan += perintah("audit CSS", [sys.executable, "app/audit_css.py", "--dasar", "HEAD"])

    gagal = [t for t in temuan if t[0] == "GAGAL"]
    ingat = [t for t in temuan if t[0] == "PERINGATAN"]

    if not arg.senyap:
        print(f"berkas diperiksa : {len(daftar)}")
        print(f"versi manifes    : {versi}")
        print()

    for label, jalur, no, pesan in temuan:
        letak = f"{jalur}:{no}" if no else jalur
        print(f"[{label}] {letak} — {pesan}")

    if not temuan and not arg.senyap:
        print("bersih: tidak ada data pribadi, rahasia, atau biner besar yang terlacak")

    print()
    print(f"gagal {len(gagal)} · peringatan {len(ingat)}")
    return 1 if gagal else 0


if __name__ == "__main__":
    sys.exit(main())