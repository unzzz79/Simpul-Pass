import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../../lib/bahasa'

/**
 * Kartu detail yang naik dari bawah (bottom sheet) di ponsel.
 *
 * Tiga keadaan: tersembunyi, setengah layar, dan penuh. Tarik tangkai pil ke
 * atas untuk memaksimalkan, ke bawah untuk menutup — jarak 60px sudah cukup
 * untuk memutuskan arah, jadi pemakaian tidak perlu tarikan panjang.
 *
 * Di desktop komponen ini transparan (`display: contents`), sehingga panel
 * detail tetap menjadi anak grid seperti sebelumnya.
 */

type Keadaan = 'setengah' | 'penuh'

const AMBANG = 60
/* bagian kartu yang terlihat saat keadaan setengah: 52% tinggi layar */
const TINGGI_SETENGAH = 0.52

export function LembarDetail({
  terbuka,
  onTutup,
  children,
}: {
  terbuka: boolean
  onTutup: () => void
  children: React.ReactNode
}) {
  const [keadaan, setKeadaan] = useState<Keadaan>('setengah')
  const [seret, setSeret] = useState<number | null>(null)
  const sarung = useRef<HTMLDivElement>(null)
  /* titik sentuh pertama disimpan di ref: state akan terlambat satu frame */
  const awalY = useRef<number | null>(null)
  /* jarak terakhir juga di ref: `lepas` bisa berjalan sebelum render ulang,
     sehingga state `seret` masih bernilai lama */
  const jarakY = useRef(0)

  /* setiap kali item berganti, kartu kembali ke setengah layar */
  useEffect(() => {
    if (terbuka) setKeadaan('setengah')
  }, [terbuka])

  const geserKe = useCallback((delta: number) => {
    /* delta positif = menjauh ke bawah */
    if (delta > AMBANG) {
      if (keadaan === 'penuh') setKeadaan('setengah')
      else onTutup()
      return
    }
    if (delta < -AMBANG) setKeadaan('penuh')
    else if (keadaan === 'penuh') setKeadaan('setengah')
  }, [keadaan, onTutup])

  const mulai = (e: React.PointerEvent) => {
    /*
     * Penangkapan pointer bisa ditolak (mis. pointer sudah lepas, atau event
     * sintetis saat diuji). Kegagalan itu tidak boleh membatalkan penyeretan,
     * jadi dibungkus dan diabaikan.
     */
    try {
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    } catch {
      /* tanpa penangkapan, seret tetap jalan selama jari di elemen ini */
    }
    awalY.current = e.clientY
    jarakY.current = 0
    setSeret(0)
  }

  const gerak = (e: React.PointerEvent) => {
    if (awalY.current === null) return
    jarakY.current = e.clientY - awalY.current
    setSeret(jarakY.current)
  }

  const lepas = () => {
    if (awalY.current === null) return
    const delta = jarakY.current
    awalY.current = null
    jarakY.current = 0
    setSeret(null)
    geserKe(delta)
  }

  const tinggi = `calc(${keadaan === 'penuh' ? 0.94 : TINGGI_SETENGAH} * 100%)`
  /* saat diseret, kartu mengikuti jari tanpa animasi */
  const gaya: React.CSSProperties = {
    ['--tinggi-lembar' as string]: tinggi,
    ['--seret' as string]: seret === null ? '0px' : `${seret}px`,
  }

  return (
    <div
      className="sarung-detail"
      ref={sarung}
      data-buka={terbuka ? '1' : '0'}
      data-keadaan={keadaan}
      data-seret={seret === null ? '0' : '1'}
      style={gaya}
    >
      <div className="pon-tirai" onClick={onTutup} role="presentation" />

      <div className="detail-lembar">
        {/* tangkai: satu-satunya pegangan tarik, sekaligus tombol tutup */}
        <div
          className="pon-tangkai-zona"
          onPointerDown={mulai}
          onPointerMove={gerak}
          onPointerUp={lepas}
          onPointerCancel={lepas}
          role="button"
          tabIndex={0}
          aria-label={t('pon.detail.tarik')}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp') setKeadaan('penuh')
            if (e.key === 'ArrowDown') {
              if (keadaan === 'penuh') setKeadaan('setengah')
              else onTutup()
            }
            if (e.key === 'Escape') onTutup()
          }}
        >
          <span className="pon-tangkai" />
        </div>

        <div className="detail-isi-gulir">{children}</div>
      </div>
    </div>
  )
}