"""Pemeriksa aturan CSS yang hilang.

Kenapa ada: satu kali, aturan `.baris { display: flex }` ikut terhapus saat
memangkas blok CSS dengan potongan string. Akibatnya seluruh daftar item
berubah dari menyamping menjadi ikon di atas judul, dan tidak ketahuan karena
`npm run build` tetap lolos — CSS yang salah tetap CSS yang sah.

Cara pakai:
    python app/audit_css.py            # bandingkan dengan git HEAD
    python app/audit_css.py --dasar v1 # bandingkan dengan acuan lain

Keluaran: daftar pemilih (selector) yang ada di acuan tetapi hilang di berkas
sekarang. Keluar dengan kode 1 kalau ada yang hilang.
"""

from __future__ import annotations

import argparse
import pathlib
import re
import subprocess
import sys

AKAR = pathlib.Path(__file__).resolve().parent
BERKAS = "app/src/styles/app.css"


def blok(teks: str) -> dict[str, str]:
    """Petakan pemilih -> isi aturan, termasuk yang bersarang di @media."""
    teks = re.sub(r"/\*.*?\*/", "", teks, flags=re.S)
    hasil: dict[str, str] = {}

    def jelajah(isi: str, awalan: str = "") -> None:
        i, n = 0, len(isi)
        while i < n:
            j = isi.find("{", i)
            if j < 0:
                break
            sel = isi[i:j].strip()
            if not sel:
                i = j + 1
                continue
            kedalaman, k = 1, j + 1
            while k < n and kedalaman:
                if isi[k] == "{":
                    kedalaman += 1
                elif isi[k] == "}":
                    kedalaman -= 1
                k += 1
            badan = isi[j + 1 : k - 1]
            if sel.startswith("@"):
                if sel.startswith(("@media", "@supports", "@container")):
                    jelajah(badan, awalan + sel + " ")
            else:
                nama = re.sub(r"\s+", " ", sel)
                hasil[awalan + nama] = re.sub(r"\s+", " ", badan).strip()
            i = k

    jelajah(teks)
    return hasil


def baca_dari_git(acuan: str) -> str:
    return subprocess.run(
        ["git", "show", f"{acuan}:{BERKAS}"],
        cwd=AKAR.parent,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    ).stdout


def main() -> int:
    pikul = argparse.ArgumentParser()
    pikul.add_argument("--dasar", default="HEAD", help="acuan pembanding (default HEAD)")
    arg = pikul.parse_args()

    lama = blok(baca_dari_git(arg.dasar))
    baru = blok((AKAR.parent / BERKAS).read_text(encoding="utf-8"))

    hilang = sorted(set(lama) - set(baru))
    if not hilang:
        print(f"aman: {len(baru)} aturan, tidak ada yang hilang dari {arg.dasar}")
        return 0

    print(f"PERINGATAN: {len(hilang)} aturan hilang dari {arg.dasar}")
    for sel in hilang:
        print(f"  - {sel}")
        print(f"      {lama[sel][:90]}")
    return 1


if __name__ == "__main__":
    sys.exit(main())