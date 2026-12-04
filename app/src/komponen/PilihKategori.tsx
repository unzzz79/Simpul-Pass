import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { KATEGORI_BARU } from '../data/kategori'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

/** Nama kategori satu baris; berjalan hanya bila terpotong dan kursor di atasnya. */
function NamaKategori({ teks }: { teks: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [lebih, setLebih] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ukur = () => setLebih(Math.max(0, el.scrollWidth - el.clientWidth))
    ukur()
    const ro = new ResizeObserver(ukur)
    ro.observe(el)
    return () => ro.disconnect()
  }, [teks])

  return (
    <span
      ref={ref}
      className={'nama-kategori' + (lebih > 0 ? ' lebih' : '')}
      style={
        lebih > 0
          ? ({
              '--lebih-px': `${lebih}px`,
              '--durasi-jalan': `${Math.min(9, Math.max(2.5, lebih / 28)).toFixed(1)}s`,
            } as CSSProperties)
          : undefined
      }
    >
      {teks}
    </span>
  )
}


type Props = {
  onPilih: (kategori: string) => void
  onTutup: () => void
}

const URUTAN = ['Umum', 'Teknologi', 'Keuangan', 'Pribadi']

/**
 * Panel pilih kategori sebelum formulir item terbuka.
 *
 * Kategori dikelompokkan supaya 13 pilihan tidak tampil sebagai satu grid
 * panjang tanpa arah. Tiap kartu memakai ikon dan warna kategorinya sendiri.
 */
export function PilihKategori({ onPilih, onTutup }: Props) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onTutup])

  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal modal-kategori" onClick={(e) => e.stopPropagation()}>
        <div className="modal-kepala kepala-kategori">
          <button className="btn-ikon tombol-balik" type="button" onClick={onTutup} aria-label={t('umum.batal')}>
            <Ikon ikon={IKON.kiri} size={17} />
          </button>
          <h3>{t('form.pilih.kategori')}</h3>
        </div>

        <div className="daftar-kategori">
          {URUTAN.map((grup) => {
            const isi = KATEGORI_BARU.filter((k) => k.kelompok === grup)
            if (!isi.length) return null
            return (
              <section key={grup} className="kelompok-kategori">
                <h4 className="judul-kelompok">{grup}</h4>
                <div className="grid-kategori">
                  {isi.map((k) => (
                    <button
                      key={k.id}
                      type="button"
                      className="kartu-kategori-pilih"
                      onClick={() => onPilih(k.id)}
                    >
                      <span
                        className="ikon-kategori"
                        style={{ background: k.latar, color: k.warna }}
                      >
                        <k.ikon size={17} strokeWidth={1.9} />
                      </span>
                      <span className="teks-kategori">
                        <NamaKategori teks={k.nama} />
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )
          })}
        </div>
      </div>
    </div>
  )
}