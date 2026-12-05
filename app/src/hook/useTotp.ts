import { useEffect, useState } from 'react'
import { sisaDetik, totpTiruan } from '../data/contoh'
import * as jb from '../jembatan'

/**
 * Kode TOTP untuk satu seed.
 *
 * Di aplikasi sungguhan kode dihitung di Rust (`kode_2fa`); di browser dipakai
 * tiruan supaya tampilan tetap hidup. Hitung mundur berjalan tiap detik dan
 * kode diambil ulang saat jendela 30 detik habis.
 */
export function useTotp(seed: string | null | undefined) {
  const [kode, setKode] = useState<string | null>(null)
  const [sisa, setSisa] = useState(sisaDetik())
  /** alasan kode tidak bisa dihitung; kosong = tidak ada masalah */
  const [galat, setGalat] = useState('')

  useEffect(() => {
    let hidup = true
    if (!seed) {
      setKode(null)
      setGalat('')
      return
    }

    const ambil = async () => {
      if (jb.DI_TAURI) {
        try {
          const r = await jb.kode2fa(seed)
          if (!hidup) return
          setKode(r.kode)
          setSisa(Number(r.sisa))
          setGalat('')
        } catch (e) {
          if (!hidup) return
          setKode(null)
          // dulu galat ditelan diam-diam: kode tampil "••• •••" tanpa sebab
          setGalat(jb.pesanError(e) || 'Seed 2FA tidak dikenali')
        }
      } else {
        setKode(totpTiruan(seed))
        setSisa(sisaDetik())
        setGalat('')
      }
    }

    void ambil()
    const t = setInterval(() => {
      setSisa((s) => {
        if (s <= 1) {
          void ambil()
          return 30
        }
        return s - 1
      })
    }, 1000)

    return () => {
      hidup = false
      clearInterval(t)
    }
  }, [seed])

  return { kode, sisa, galat }
}