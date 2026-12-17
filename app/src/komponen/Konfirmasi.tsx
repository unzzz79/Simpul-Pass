import { useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { useRiwayatLapis } from '../hook/useRiwayatLapis'
import { useSempit } from '../hook/useSempit'
import { Ikon, IKON } from './Ikon'

type Props = {
  judul: string
  pesan: string
  teksYa?: string
  /** tombol ya berwarna bahaya (untuk hapus permanen) */
  bahaya?: boolean
  onYa: () => Promise<void> | void
  onTutup: () => void
}

/** Kartu konfirmasi bergaya SIMPUL — pengganti window.confirm. */
export function Konfirmasi({ judul, pesan, teksYa, bahaya, onYa, onTutup }: Props) {
  const [keluar, setKeluar] = useState(false)
  const [sibuk, setSibuk] = useState(false)

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  const lanjut = async () => {
      setSibuk(true)
      await onYa()
      setSibuk(false)
      tutup()
    }

    /*
     * Konfirmasi adalah LAPISAN RIWAYAT tersendiri.
     *
     * Tanpa pendaftaran ini, tombol BACK Android saat popup konfirmasi terbuka
     * menutup lapisan DI BAWAHNYA (kartu sunting), bukan popup-nya. Gejalanya
     * membingungkan: back seperti tidak berfungsi, atau justru membuang semua
     * yang sedang dikerjakan. Dengan mendaftar di sini, satu tekanan back
     * menutup popup saja - sama seperti tombol Batal di dalamnya.
     */
    const sempit = useSempit()
  useRiwayatLapis({ buka: sempit, onTutup: tutup })

  /* Portal ke body: .halaman memakai animasi yang menyisakan transform,
     dan transform apa pun membuat position:fixed mengikuti elemen itu —
     dialog jadi muncul di luar layar (pernah terjadi: y = 860). */
  return createPortal(
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-konfirmasi ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="kk-kepala">
          <span
            className="kk-lambang"
            style={bahaya ? { background: 'color-mix(in srgb, var(--bahaya) 12%, transparent)', color: 'var(--bahaya)' } : undefined}
          >
            <Ikon ikon={bahaya ? IKON.sampah : IKON.info} size={18} />
          </span>
          <div>
            <h3>{judul}</h3>
            <p className="label" style={{ margin: '2px 0 0' }}>
              {pesan}
            </p>
          </div>
        </div>

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.batal')}
          </button>
          <button
            className={'btn ' + (bahaya ? 'btn-bahaya' : 'btn-utama')}
            type="button"
            disabled={sibuk}
            onClick={() => void lanjut()}
          >
            {teksYa ?? t('umum.lanjut')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}