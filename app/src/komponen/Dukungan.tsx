import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { salin } from '../lib/klip'
import { bukaTautan } from '../jembatan'
import { DUKUNGAN } from '../lib/dukungan'
import { Ikon, IKON } from './Ikon'

type Props = {
  onTutup: () => void
}

/**
 * Kartu dukungan: dua QR berdampingan, masing-masing dengan tautannya.
 *
 * QR dipakai lebih dulu karena pemakainya sedang di desktop: memindai dari
 * ponsel jauh lebih cepat daripada mengetik alamat. Tautan tetap disediakan
 * untuk yang membuka SIMPUL di komputer yang sama dengan peramban.
 */
export function Dukungan({ onTutup }: Props) {
  const [keluar, setKeluar] = useState(false)
  /** nama layanan yang tautannya baru disalin, untuk umpan balik singkat */
  const [tersalin, setTersalin] = useState('')

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  // Esc menutup, sama seperti kartu konfirmasi lain di aplikasi ini.
  useEffect(() => {
    const tekan = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', tekan)
    return () => window.removeEventListener('keydown', tekan)
  })

  const salinTautan = async (nama: string, tautan: string) => {
    await salin(tautan)
    setTersalin(nama)
    window.setTimeout(() => setTersalin(''), 2000)
  }

  /* Portal ke body: `.halaman` memakai animasi yang menyisakan transform, dan
     transform apa pun membuat position:fixed mengikuti elemen itu. */
  return createPortal(
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-dukungan ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t('dukung.judul')}
      >
        <div className="kk-kepala">
          <span className="kk-lambang dukungan-lambang">
            <Ikon ikon={IKON.dukung} size={18} />
          </span>
          <div>
            <h3>{t('dukung.judul')}</h3>
            <p className="label" style={{ margin: '2px 0 0' }}>
              {t('dukung.pesan')}
            </p>
          </div>
        </div>

        <div className="dukungan-baris">
          {DUKUNGAN.map((d) => (
            <div className="dukungan-kotak" key={d.nama}>
              <img src={d.qr} alt={t('dukung.qr.alt', { nama: d.nama })} />
              <div className="dukungan-nama">{d.nama}</div>
              <div className="dukungan-tautan" title={d.tautan}>
                {d.tautan}
              </div>
              <div className="dukungan-aksi">
                <button
                  className="btn btn-sekunder btn-kecil"
                  type="button"
                  title={t('dukung.buka')}
                  onClick={() => void bukaTautan(d.tautan)}
                >
                  <Ikon ikon={IKON.bagikan} size={13} />
                </button>
                <button
                  className="btn btn-sekunder btn-kecil"
                  type="button"
                  onClick={() => void salinTautan(d.nama, d.tautan)}
                >
                  <Ikon ikon={IKON.salin} size={13} />
                  {tersalin === d.nama ? t('dukung.tersalin') : t('umum.salin')}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="kb-kaki">
          <button className="btn btn-utama" type="button" onClick={tutup}>
            {t('umum.tutup')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}