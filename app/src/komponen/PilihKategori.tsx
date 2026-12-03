import { useEffect } from 'react'
import { KATEGORI } from '../data/kategori'
import { MEDAN } from '../data/jenis'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  onPilih: (kategori: string) => void
  onTutup: () => void
}

const URUTAN = ['Umum', 'Identitas', 'Keuangan', 'Crypto', 'Teknologi', 'Kesehatan']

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
        <div className="modal-kepala">
          <div>
            <h3>{t('form.pilih.kategori')}</h3>
            <p className="label" style={{ margin: 0 }}>
              {t('form.pilih.kategori.ket')}
            </p>
          </div>
          <button className="btn-ikon" type="button" onClick={onTutup} aria-label={t('umum.tutup')}>
            <Ikon ikon={IKON.silang} size={16} />
          </button>
        </div>

        <div className="daftar-kategori">
          {URUTAN.map((grup) => {
            const isi = KATEGORI.filter((k) => k.kelompok === grup)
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
                        <span className="nama-kategori">{k.nama}</span>
                        <span className="jumlah-medan">
                          {MEDAN[k.id]?.length
                            ? t('form.isian', { n: MEDAN[k.id].length })
                            : t('form.isian.umum')}
                        </span>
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