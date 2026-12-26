import type { ReactNode } from 'react'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'
import { BilahJendela } from './BilahJendela'
import { t } from '../lib/bahasa'

type Props = {
  cari: string
  onCari: (nilai: string) => void
  /** tombol Buat. Kosong = tidak ditampilkan (ekstensi hanya membaca,
   *  26 Des 2026) */
  onBuat?: () => void
  /** pindah ke tampilan node (kanvas). Kosong = tombolnya tidak ditampilkan
   *  (jendela ekstensi, 26 Des 2026) */
  onNode?: () => void
  /** dua tombol pengganti sidebar, hanya tampil di bawah 900px */
  kecil?: ReactNode
}

/** Header: merek, pencarian, tombol tampilan node, dan Buat. */
export function Kepala({ cari, onCari, onBuat, onNode, kecil }: Props) {
  /*
   * `deep` = seluruh kepala bisa dipakai menyeret jendela, kecuali elemen yang
   * memang bisa diklik (input, tombol). Tauri sendiri yang memeriksa itu,
   * termasuk klik ganda untuk maksimalkan.
   */
  return (
    <header className="header" data-tauri-drag-region="deep">
      <div className="merek">
        <Logo ukuran={22} />
        SIMPUL Pass
      </div>

      {kecil && <div className="merek-kecil">{kecil}</div>}

      <div className="cari">
        <span className="kaca">
          <Ikon ikon={IKON.cari} size={15} />
        </span>
        <input
          className="input"
          placeholder={t('kepala.cari')}
          value={cari}
          onChange={(e) => onCari(e.target.value)}
        />
      </div>

      <div className="aksi">
        {onNode && (
          <button className="btn btn-sekunder" onClick={onNode} title={t('kepala.node')}>
            <Ikon ikon={IKON.simpul} size={14} /> {t('kepala.node')}
          </button>
        )}
        {onBuat && (
          <button className="btn btn-utama" onClick={onBuat}>
            <Ikon ikon={IKON.tambah} size={14} /> {t('umum.buat')}
          </button>
        )}
      </div>

      <BilahJendela />
    </header>
  )
}