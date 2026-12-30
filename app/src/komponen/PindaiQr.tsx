import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import jsQR from 'jsqr'
import { Ikon, IKON } from './Ikon'
import { t } from '../lib/bahasa'
import { useSempit } from '../hook/useSempit'
import { useRiwayatLapis } from '../hook/useRiwayatLapis'

/**
 * Pindai QR 2FA lewat kamera.
 *
 * Dua wajah, satu perilaku:
 *   - desktop dan ekstensi: kartu putih di tengah di atas tirai gelap
 *   - ponsel: lembar naik dari bawah
 *
 * Yang dibaca hanya teks QR. Kalau isinya `otpauth://`, parameter `secret`
 * yang diambil; selain itu teksnya dipakai apa adanya kalau bentuknya base32.
 * Tidak ada gambar yang dikirim ke mana pun — semuanya diproses di memori
 * halaman ini dan berhenti begitu kode terbaca.
 */

/** Lama transisi masuk/keluar; harus sama dengan `pindai.css`. */
const DURASI = 340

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
  const sudahTutup = useRef(false)
  /*
   * `onHasil` dari induk adalah panah inline, jadi identitasnya berubah tiap
   * render. Kalau dipakai sebagai dependensi efek kamera, setiap render
   * menghentikan kamera lalu menyalakannya lagi — di HP itu terlihat seperti
   * pratinjau yang berkedip. Disimpan di ref supaya efeknya hanya jalan sekali.
   */
  const hasilRef = useRef(onHasil)
  hasilRef.current = onHasil
  const [galat, setGalat] = useState('')
  const [siap, setSiap] = useState(false)
  /* `tampil` memulai dari false lalu dinyalakan satu bingkai kemudian, supaya
     transisi pertama benar-benar dijalankan peramban. */
  const [tampil, setTampil] = useState(false)
  const sempit = useSempit()

  useEffect(() => {
    const r = requestAnimationFrame(() => setTampil(true))
    return () => cancelAnimationFrame(r)
  }, [])

  /*
   * Penutupan.
   *
   * Dulu memakai `animation` dan mengganti nama keyframes saat menutup. Di
   * WebView Android itu tidak jalan: elemen yang animasinya sudah selesai tidak
   * memulai animasi baru saat nama keyframes ditukar (terukur: `opacity` tetap
   * 1 setelah kelas `keluar` dipasang), jadi kartunya hilang seketika. Sekarang
   * memakai `transition` dengan satu keadaan `tampil`; mematikannya selalu
   * dianimasikan dan `transitionend` yang melepas komponen.
   */
  const tutup = useCallback(() => {
    henti.current?.()
    setTampil(false)
  }, [])

  const lepas = useCallback(() => {
    if (sudahTutup.current) return
    sudahTutup.current = true
    onTutup()
  }, [onTutup])

  /* Jaring pengaman: kalau `transitionend` tidak datang (transisi dimatikan
     sistem), komponen tetap dilepas. */
  useEffect(() => {
    if (tampil) return
    const jd = window.setTimeout(lepas, DURASI + 160)
    return () => window.clearTimeout(jd)
  }, [tampil, lepas])

  useRiwayatLapis({ buka: true, onTutup: tutup })

  useEffect(() => {
    let hidup = true
    let jam = 0
    const mulai = async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error(t('pindai.galat.umum'))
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
          hasilRef.current(seed)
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
  }, [tutup])

  /* ESC menutup — kebiasaan desktop, tidak mengganggu ponsel. */
  useEffect(() => {
    const dengar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', dengar)
    return () => window.removeEventListener('keydown', dengar)
  }, [tutup])

  /*
   * Digambar langsung di <body>, bukan di dalam formulir.
   *
   * Lembar sunting punya `transform` (tarikan `--tarik-ujung`), dan menurut
   * aturan CSS itu menjadikannya acuan bagi anak yang `position: fixed`.
   * Akibatnya tirai dan kartunya terkurung di dalam kartu sunting, bukan
   * menutupi layar. Portal mengeluarkannya dari pohon itu tanpa memindahkan
   * state formulir, jadi isian yang sudah diketik tetap utuh.
   *
   * Tidak ada tombol X: tombol Batal di bawah sudah menutup kartu, dan dua
   * jalan keluar di satu kartu kecil membuat kepala sesak.
   */
  return createPortal(
    <div
      className={'pindai-tirai' + (tampil ? ' tampil' : '')}
      onPointerDown={tutup}
    >
      <div
        className={
          (sempit ? 'pindai-lembar' : 'pindai-kartu') + (tampil ? ' tampil' : '')
        }
        role="dialog"
        aria-modal="true"
        aria-label={t('pindai.judul')}
        onPointerDown={(e) => e.stopPropagation()}
        onTransitionEnd={(e) => {
          /* Hanya transisi milik elemen ini (bukan anak-anaknya) yang melepas,
             dan hanya saat menutup. */
          if (e.target === e.currentTarget && !tampil) lepas()
        }}
      >
        {sempit && <div className="pindai-pegangan" aria-hidden="true" />}

        <div className="pindai-kepala">
          <h3>{t('pindai.judul')}</h3>
          <p>{t('pindai.ket')}</p>
        </div>

        <div className="pindai-bingkai" data-siap={siap ? '1' : '0'}>
          <video ref={video} className="pindai-video" playsInline muted />
          <div className="pindai-gelap" aria-hidden="true" />
          {!siap && !galat && <div className="pindai-tunggu">{t('pindai.memulai')}</div>}
        </div>

        {galat ? (
          <p className="pindai-galat">{galat}</p>
        ) : (
          <p className="pindai-petunjuk">
            <span className="pindai-titik" aria-hidden="true" />
            {t('pindai.petunjuk')}
          </p>
        )}

        <button className="pindai-batal" type="button" onClick={tutup}>
          {t('umum.batal')}
        </button>
      </div>
    </div>,
    document.body,
  )
}
