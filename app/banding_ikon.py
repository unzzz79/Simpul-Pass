"""Menyusun lembar perbandingan set ikon, SVG ditanam sebagai data URI.

Sumber diambil dari jsDelivr, bukan api.iconify.design: layanan terakhir
menolak dengan Cloudflare 1015 setelah beberapa permintaan beruntun.

Setiap konsep punya daftar nama percobaan per set; nama yang tidak ada
dibiarkan kosong, tidak diganti ikon lain supaya perbandingan tetap jujur.
"""

import base64
import pathlib
import subprocess

JSD = "https://cdn.jsdelivr.net/npm"
SUMBER = {
    "lucide": f"{JSD}/lucide-static@0.469.0/icons/{{nama}}.svg",
    "ph": f"{JSD}/@phosphor-icons/core@2.1.1/assets/fill/{{nama}}.svg",
    "hero": f"{JSD}/heroicons@2.1.5/24/solid/{{nama}}.svg",
    "mat": f"{JSD}/@material-symbols/svg-400@0.29.0/rounded/{{nama}}.svg",
}

SET = [
    ("Lucide — garis", "lucide"),
    ("Phosphor Fill", "ph"),
    ("Heroicons Solid", "hero"),
    ("Material Symbols", "mat"),
]

KONSEP = [
    ("Rumah", {"lucide": ["house"], "ph": ["house-fill"], "hero": ["home"], "mat": ["home-fill"]}),
    ("Uang", {"lucide": ["banknote"], "ph": ["money-fill", "bank-fill"],
              "hero": ["banknotes"], "mat": ["payments-fill", "attach_money-fill"]}),
    ("Kartu", {"lucide": ["credit-card"], "ph": ["credit-card-fill"],
               "hero": ["credit-card"], "mat": ["credit_card-fill"]}),
    ("Hati", {"lucide": ["heart"], "ph": ["heart-fill"], "hero": ["heart"], "mat": ["favorite-fill"]}),
    ("Kamera", {"lucide": ["camera"], "ph": ["camera-fill"], "hero": ["camera"],
                "mat": ["photo_camera-fill"]}),
    ("Palet", {"lucide": ["palette"], "ph": ["palette-fill"], "hero": ["swatch"],
               "mat": ["palette-fill"]}),
    ("Bumi", {"lucide": ["globe"], "ph": ["globe-hemisphere-west-fill"], "hero": ["globe-alt"],
              "mat": ["public-fill"]}),
    ("Gamepad", {"lucide": ["gamepad-2"], "ph": ["game-controller-fill"], "hero": ["puzzle-piece"],
                 "mat": ["sports_esports-fill"]}),
]


def unduh(url: str):
    hasil = subprocess.run(
        ["curl", "-sSL", "--max-time", "25", "-H", "User-Agent: Mozilla/5.0", url],
        capture_output=True,
        timeout=40,
    )
    isi = hasil.stdout
    # lucide-static menaruh komentar lisensi sebelum <svg>, jadi dipotong dulu
    pos = isi.find(b"<svg")
    return isi[pos:] if pos >= 0 else None


def cari(kunci: str, nama_nama):
    for nama in nama_nama:
        isi = unduh(SUMBER[kunci].format(nama=nama))
        if isi:
            return "data:image/svg+xml;base64," + base64.b64encode(isi).decode()
    return None


baris = []
hilang = 0
for label, peta in KONSEP:
    sel = []
    for _, kunci in SET:
        data = cari(kunci, peta[kunci])
        if data:
            sel.append(f'<td><div class="tile"><img src="{data}" alt=""></div></td>')
        else:
            hilang += 1
            sel.append('<td><div class="tile kosong"></div></td>')
    baris.append(f"<tr><td>{label}</td>{''.join(sel)}</tr>")

kepala = "".join(f"<th>{n}</th>" for n, _ in SET)

html = f"""<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>Perbandingan set ikon</title>
<style>
  :root {{ --teks:#111622; --teks2:#4A5468; --garis:#E2E8F2; --surface:#fff; --latar:#F7F9FC; }}
  body {{ margin:0; padding:30px 34px; background:var(--latar); color:var(--teks);
          font-family:Inter,"Segoe UI",system-ui,sans-serif; }}
  h1 {{ font-size:21px; margin:0 0 6px; font-weight:650; letter-spacing:-0.01em; }}
  p.sub {{ margin:0 0 24px; font-size:13px; color:var(--teks2); }}
  table {{ border-collapse:separate; border-spacing:0; background:var(--surface);
           border:1px solid var(--garis); border-radius:14px; overflow:hidden; }}
  th, td {{ padding:12px 16px; text-align:center; border-bottom:1px solid var(--garis); }}
  thead th {{ font-size:12.5px; font-weight:600; color:var(--teks2); background:#FBFCFE; }}
  td:first-child, thead th:first-child {{ text-align:left; width:110px; font-size:13px; color:var(--teks2); }}
  tbody tr:last-child td {{ border-bottom:none; }}
  .tile {{ width:48px; height:48px; border-radius:11px; background:#F3F7FC; display:grid;
           place-items:center; margin:0 auto; }}
  .tile img {{ width:24px; height:24px; display:block; }}
  .tile.kosong {{ background:repeating-linear-gradient(45deg,#F3F7FC,#F3F7FC 4px,#EAEFF7 4px,#EAEFF7 8px); }}
  .catatan {{ margin-top:20px; font-size:12.5px; color:var(--teks2); line-height:1.65; max-width:920px; }}
  .catatan b {{ color:var(--teks); font-weight:600; }}
</style></head><body>
<h1>Set ikon yang benar-benar punya versi isi</h1>
<p class="sub">Ikon sama, ukuran sama (24 px di dalam kotak 48 px). Kotak bergaris miring berarti set itu tidak punya ikon tersebut.</p>
<table><thead><tr><th>Ikon</th>{kepala}</tr></thead><tbody>{''.join(baris)}</tbody></table>
<p class="catatan">
<b>Lucide</b> hanya menggambar garis — tidak ada versi isi. <b>Phosphor</b>, <b>Heroicons</b>, dan
<b>Material Symbols</b> menggambar versi isi secara terpisah, sehingga lubang seperti lensa kamera,
lubang jempol palet, dan benua pada bumi tetap terbuka. Kolom Gamepad pada Heroicons dibiarkan
kosong karena set itu memang tidak punya ikon gamepad.
</p>
</body></html>"""

pathlib.Path(r"C:/Users/uzuma/AppData/Local/Temp/banding-ikon.html").write_text(html, encoding="utf-8")
print("ditulis | ikon tidak tersedia:", hilang, "dari", len(KONSEP) * len(SET))