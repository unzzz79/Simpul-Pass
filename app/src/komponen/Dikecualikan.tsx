import { t } from '../lib/bahasa'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

/**
 * Halaman "Dikecualikan dari Monitor" (blacklist) — Kaka, 22 Des 2026.
 * Akun login yang ditandai lewat menu titik tiga tidak ikut penilaian risiko;
 * halaman ini mendaftarnya dan memberi tombol untuk mengembalikannya.
 */
export function Dikecualikan({
  items,
  onKembali,
  onPulihkan,
}: {
  items: Item[]
  onKembali: () => void
  onPulihkan: (item: Item) => void
}) {
  const daftar = items.filter((i) => i.kecuali_monitor)

  return (
    <div className="halaman hitam-halaman">
      <div className="halaman-kepala">
        <div className="halaman-judul">
          <button
            className="btn-ikon"
            type="button"
            title={t('umum.kembali')}
            onClick={onKembali}
          >
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>{t('hitam.judul')}</h2>
            <p className="label" style={{ margin: 0 }}>
              {t('hitam.sub', { n: daftar.length })}
            </p>
          </div>
        </div>
      </div>

      {daftar.length === 0 ? (
        <div className="kartu auth-kosong">
          <Ikon ikon={IKON.perisaiAman} size={26} />
          <p>{t('hitam.kosong')}</p>
        </div>
      ) : (
        <>
          <p className="label auth-ket">{t('hitam.ket')}</p>
          <div className="kartu daftar-auth">
            {daftar.map((it) => (
              <div className="auth-baris hitam-baris" key={it.id}>
                <Tile kategori={it.kategori} ikon={it.ikon} domain={it.domain?.[0]} />
                <span className="rinci-teks">
                  <span className="rinci-nama">{it.judul}</span>
                  <span className="rinci-meta">{it.email || it.brankas}</span>
                </span>
                <button
                  className="pil hitam-pulih"
                  type="button"
                  onClick={() => onPulihkan(it)}
                >
                  {t('hitam.pulih')}
                </button>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
