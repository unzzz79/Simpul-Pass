import { useEffect, useRef, useState } from 'react'
import jsQR from 'jsqr'
import { Ikon, IKON } from './Ikon'
import { t } from '../lib/bahasa'

/**
 * Pindai QR 2FA lewat kamera.
 *
 * Kenapa di aplikasi, bukan di ekstensi: membuka kamera hanya masuk akal di
 * aplikasi yang punya jendela sendiri. Ekstensi tetap memakai jalur lama.
 *
 * Yang dibaca hanya teks QR. Kalau isinya `otpauth://`, parameter `secret`
 * yang diambil; selain itu teksnya dipakai apa adanya kalau bentuknya base32.
 * Tidak ada gambar yang dikirim ke mana pun - semuanya diproses di memori
 * halaman ini dan berhenti begitu kode terbaca.
 */

/** Ambil seed dari isi QR. Mengembalikan null bila tidak ada yang masuk akal. */
export function seedDariQr(teks: string): string | null {
  const isi = (teks || '').trim()
  if (!isi) return null
  if (/^otpauth:\/\//i.test(isi)) {
    try {
      const u = new URL(isi)
      const s = u.searchParams.get('secret') ?? ''
      const bersih = s.replace(/\s+/g, '').toUpperCase()
      return /^[A-Z2-7]+=*$/.test(bersih) && bersih.length >= 8 ? bersih : null
    } catch {
      return null
    }
  }
  const polos = isi.replace(/\s+/g, '').toUpperCase()
  return /^[A-Z2-7]{8,}=*$/.test(polos) ? polos : null
}

type Props = {
  onHasil: (seed: string) => void
  onTutup: () => void
}

export function PindaiQr({ onHasil, onTutup }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const kanvas = useRef<HTMLCanvasElement | null>(null)
  const henti = useRef<(() => void) | null>(null)
  const [galat, setGalat] = useState('')
  const [siap, setSiap] = useState(false)
  const [keluar, setKeluar] = useState(false)

  const tutup = () => {
    henti.current?.()
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  useEffect(() => {
    let hidup = true
    let jam = 0
    const mulai = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Kamera tidak tersedia di perangkat ini.')
        }
        const aliran = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (!hidup) {
          aliran.getTracks().forEach((tr) => tr.stop())
          return
        }
        const v = video.current
        if (!v) return
        v.srcObject = aliran
        await v.play().catch(() => {})
        setSiap(true)

        if (!kanvas.current) kanvas.current = document.createElement('canvas')
        const k = kanvas.current
        const ctx = k.getContext('2d', { willReadFrequently: true })

        const pindai = () => {
          if (!hidup) return
          jam = window.requestAnimationFrame(pindai)
          if (!ctx || !v.videoWidth) return
          /* Diperkecil ke maksimal 480 px: cukup untuk QR, jauh lebih ringan
             daripada membaca bingkai kamera penuh 60 kali per detik. */
          const skala = Math.min(1, 480 / Math.max(v.videoWidth, v.videoHeight))
          const lw = Math.round(v.videoWidth * skala)
          const lh = Math.round(v.videoHeight * skala)
          if (k.width !== lw || k.height !== lh) {
            k.width = lw
            k.height = lh
          }
          ctx.drawImage(v, 0, 0, lw, lh)
          const data = ctx.getImageData(0, 0, lw, lh)
          const hasil = jsQR(data.data, lw, lh, { inversionAttempts: 'dontInvert' })
          if (!hasil) return
          const seed = seedDariQr(hasil.data)
          if (!seed) return
          hidup = false
          henti.current?.()
          onHasil(seed)
          tutup()
        }
        jam = window.requestAnimationFrame(pindai)

        henti.current = () => {
          hidup = false
          window.cancelAnimationFrame(jam)
          aliran.getTracks().forEach((tr) => tr.stop())
          v.srcObject = null
        }
      } catch (e) {
        if (!hidup) return
        const pesan = (e as Error)?.name === 'NotAllowedError'
          ? t('pindai.galat.izin')
          : (e as Error)?.message || t('pindai.galat.umum')
        setGalat(pesan)
      }
    }
    void mulai()
    return () => {
      hidup = false
      window.cancelAnimationFrame(jam)
      henti.current?.()
    }
  }, [onHasil])

  return (
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div className={'pindai-kartu ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={(e) => e.stopPropagation()}>
        <div className="kb-kepala">
          <div>
            <h3>{t('pindai.judul')}</h3>
            <p className="label" style={{ margin: 0 }}>
              {t('pindai.ket')}
            </p>
          </div>
          <button className="btn-ikon" type="button" onClick={tutup} aria-label={t('umum.tutup')}>
            <Ikon ikon={IKON.silang} size={16} />
          </button>
        </div>

        <div className="pindai-bingkai" data-siap={siap ? '1' : '0'}>
          <video ref={video} className="pindai-video" playsInline muted />
          <div className="pindai-bidik" aria-hidden="true" />
          {!siap && !galat && <div className="pindai-tunggu">{t('pindai.memulai')}</div>}
        </div>

        {galat && <p className="kb-galat">{galat}</p>}
        <p className="label">{t('pindai.petunjuk')}</p>
      </div>
    </div>
  )
}
