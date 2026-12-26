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
    /*
     * Ekstensi TIDAK berdetak tiap detik (26 Des 2026).
     *
     * Di popup, setiap detik `sisa` berubah -> BarisTotp dirender ulang -> cincin
     * SVG (strokeDashoffset) dilukis ulang. Saat daftar digulir, lukis ulang
     * itu bertabrakan dengan guliran dan terasa sebagai kedet-kedet — hanya
     * muncul kalau panel detail menampilkan TOTP. Kaka minta animasinya hilang.
     *
     * Jadi di sini kode hanya diambil ulang saat jendela 30 detik habis, lewat
     * satu setTimeout. Nol render per detik; angka dan cincinnya disembunyikan
     * lewat CSS (`ekstensi.css`).
     */
    if (jb.DI_EKSTENSI) {
      let jadwal = 0
      const putar = async () => {
        await ambil()
        if (!hidup) return
        jadwal = window.setTimeout(() => void putar(), (Number(sisaDetik()) + 0.5) * 1000)
      }
      jadwal = window.setTimeout(() => void putar(), (Number(sisaDetik()) + 0.5) * 1000)
      return () => {
        hidup = false
        window.clearTimeout(jadwal)
      }
    }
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