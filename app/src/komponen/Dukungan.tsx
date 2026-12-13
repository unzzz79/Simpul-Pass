import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { salin } from '../lib/klip'
import { bukaTautan } from '../jembatan'
import { TAUTAN_DUKUNGAN } from '../lib/dukungan'
import { Ikon, IKON } from './Ikon'
import qrDukungan from '../assets/dukungan-qr.svg'

type Props = {
  onTutup: () => void
}

/**
 * Kartu dukungan: QR untuk dipindai dari ponsel, dan tautan yang bisa disalin.
 *
 * QR dipakai lebih dulu karena pemakainya sedang di desktop: memindai dari
 * ponsel jauh lebih cepat daripada mengetik alamat. Tautan tetap disediakan
 * untuk yang membuka SIMPUL di komputer yang sama dengan peramban.
 */
export function Dukungan({ onTutup }: Props) {
  const [keluar, setKeluar] = useState(false)
  const [tersalin, setTersalin] = useState(false)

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

  const salinTautan = async () => {
    await salin(TAUTAN_DUKUNGAN)
    setTersalin(true)
    window.setTimeout(() => setTersalin(false), 2000)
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

        <div className="dukungan-qr">
          <img src={qrDukungan} alt={t('dukung.qr.alt')} />
        </div>

        <p className="dukungan-tautan" title={TAUTAN_DUKUNGAN}>
          {TAUTAN_DUKUNGAN}
        </p>

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.tutup')}
          </button>
          <button className="btn btn-sekunder" type="button" onClick={() => void bukaTautan(TAUTAN_DUKUNGAN)}>
            <Ikon ikon={IKON.bagikan} size={14} /> {t('dukung.buka')}
          </button>
          <button className="btn btn-utama" type="button" onClick={() => void salinTautan()}>
            <Ikon ikon={IKON.salin} size={14} /> {tersalin ? t('dukung.tersalin') : t('dukung.salin')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}