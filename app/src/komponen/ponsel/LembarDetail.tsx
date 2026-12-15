import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../../lib/bahasa'
import { Ikon, IKON } from '../Ikon'

/**
 * Detail item sebagai HALAMAN PENUH di ponsel, bukan kartu yang naik dari bawah.
 *
 * Kenapa diubah: Kaka menilai detail berbentuk kartu (bottom sheet) tidak
 * cocok - isinya panjang, jadi separuh layar selalu sesak dan harus ditarik
 * dulu untuk dibaca. Sekarang detail menempati seluruh layar.
 *
 * Kenapa lewat PORTAL, bukan dirender di tempat: halaman ini memakai
 * `position: fixed`, dan leluhurnya (`.isi`) ternyata membentuk containing
 * block (transform identitas dari animasi), sehingga layarnya hanya setinggi
 * 744px dari 844px dan bergeser ke bawah. Portal ke `document.body` melepasnya
 * dari leluhur itu. Sudah diukur: 744px -> 844px setelah portal.
 *
 * Di desktop tidak berubah: komponen ini hanya pembungkus `display: contents`,
 * jadi panel detail tetap anak kisi di samping daftar.
 */
function usePonsel() {
  const [ponsel, setPonsel] = useState(
    () => window.matchMedia?.('(hover: none), (pointer: coarse)').matches ?? false,
  )

  useEffect(() => {
    const mq = window.matchMedia?.('(hover: none), (pointer: coarse)')
    if (!mq) return
    const dengar = () => setPonsel(mq.matches)
    mq.addEventListener('change', dengar)
    return () => mq.removeEventListener('change', dengar)
  }, [])

  return ponsel
}

export function LembarDetail({
  terbuka,
  onTutup,
  children,
}: {
  terbuka: boolean
  onTutup: () => void
  children: React.ReactNode
}) {
  const ponsel = usePonsel()

  useEffect(() => {
    if (!ponsel || !terbuka) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [ponsel, terbuka, onTutup])

  if (!ponsel) {
    /* Desktop: tetap anak kisi, tidak ada lapisan penuh. */
    return (
      <div className="sarung-detail" data-buka={terbuka ? '1' : '0'}>
        {children}
      </div>
    )
  }

  if (!terbuka) return null

  return createPortal(
    <div className="pon-lembar-penuh pon-detail-layar" role="dialog" aria-modal="true">
      <div className="pon-detail-bilah">
        <button
          type="button"
          className="btn-ikon"
          onClick={onTutup}
          aria-label={t('pon.detail.tarik')}
          title={t('pon.detail.tarik')}
        >
          <Ikon ikon={IKON.kiri} size={17} />
        </button>
      </div>

      <div className="pon-detail-isi">{children}</div>
    </div>,
    document.body,
  )
}
