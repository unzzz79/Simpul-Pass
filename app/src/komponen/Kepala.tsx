import type { ReactNode } from 'react'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'
import { t } from '../lib/bahasa'

type Props = {
  cari: string
  onCari: (nilai: string) => void
  onBuat: () => void
  /** dua tombol pengganti sidebar, hanya tampil di bawah 900px */
  kecil?: ReactNode
}

/** Header: merek, pencarian, tombol tampilan node (belum aktif) dan Buat. */
export function Kepala({ cari, onCari, onBuat, kecil }: Props) {
  return (
    <header className="header">
      <div className="merek">
        <Logo ukuran={22} />
        SIMPUL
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
        <button className="btn btn-sekunder" disabled title={t('kepala.node.menyusul')} style={{ opacity: 0.55 }}>
          <Ikon ikon={IKON.jaringan} size={14} /> {t('kepala.node')}
        </button>
        <button className="btn btn-utama" onClick={onBuat}>
          <Ikon ikon={IKON.tambah} size={14} /> {t('umum.buat')}
        </button>
      </div>
    </header>
  )
}