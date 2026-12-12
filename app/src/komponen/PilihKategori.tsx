import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { KATEGORI_BARU } from '../data/kategori'
import { namaKategori, namaKelompok, t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

/**
 * Nama kategori satu baris. Bila tidak muat, teks bergeser sendiri sampai ujung
 * lalu kembali — lebarnya diukur, bukan angka mati.
 */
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
          ? ({ '--lebih-px': `${lebih}px` } as CSSProperties)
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

/** Isi panel kategori saja — dipakai kartu dua langkah. */
export function IsiKategori({ onPilih }: { onPilih: (kategori: string) => void }) {
  return (
    <div className="daftar-kategori">
      {URUTAN.map((grup) => {
        const isi = KATEGORI_BARU.filter((k) => k.kelompok === grup)
        if (!isi.length) return null
        return (
          <section key={grup} className="kelompok-kategori">
            <h4 className="judul-kelompok">{namaKelompok(grup)}</h4>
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
                    /*
                     * Warna diserahkan ke CSS lewat variabel, bukan dipasang
                     * langsung. Latar pastel (#EFF6FF) hampir putih, jadi di
                     * mode gelap ia menyilaukan; CSS mencampurnya ke permukaan
                     * gelap memakai warna kategori itu sendiri.
                     */
                    style={
                      {
                        '--warna-kat': k.warna,
                        '--latar-kat': k.latar,
                      } as CSSProperties
                    }
                  >
                    <k.ikon size={17} strokeWidth={1.9} />
                  </span>
                  <span className="teks-kategori">
                    <NamaKategori teks={namaKategori(k.id, k.nama)} />
                  </span>
                </button>
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/**
 * Panel pilih kategori sebagai kartu mandiri (dipakai bila tidak lewat KartuItem).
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

        <IsiKategori onPilih={onPilih} />
      </div>
    </div>
  )
}