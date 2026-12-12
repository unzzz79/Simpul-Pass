import { useCallback, useEffect, useState } from 'react'

export type Pengaturan = {
  /** menit diam sebelum vault terkunci otomatis; 0 = mati */
  autoKunci: number
  /** detik sebelum isi clipboard dibersihkan; 0 = tidak dibersihkan */
  klipDetik: number
  /** cara memandang brankas: baris item, atau kanvas node */
  tampilan: 'daftar' | 'node'
}

const KUNCI = 'simpul-pengaturan'
const BAWAAN: Pengaturan = { autoKunci: 5, klipDetik: 30, tampilan: 'daftar' }

function baca(): Pengaturan {
  try {
    const mentah = localStorage.getItem(KUNCI)
    if (!mentah) return BAWAAN
    const isi = JSON.parse(mentah) as Partial<Pengaturan>
    return {
      autoKunci: typeof isi.autoKunci === 'number' ? isi.autoKunci : BAWAAN.autoKunci,
      klipDetik: typeof isi.klipDetik === 'number' ? isi.klipDetik : BAWAAN.klipDetik,
      tampilan: isi.tampilan === 'node' ? 'node' : 'daftar',
    }
  } catch {
    return BAWAAN
  }
}

/** Pengaturan aplikasi yang tidak perlu disimpan di dalam vault. */
export function usePengaturan() {
  const [nilai, setNilai] = useState<Pengaturan>(baca)

  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify(nilai))
  }, [nilai])

  const ubah = useCallback((ubahan: Partial<Pengaturan>) => {
    setNilai((p) => ({ ...p, ...ubahan }))
  }, [])

  return { pengaturan: nilai, ubah }
}

/** Detik pembersihan clipboard, dibaca dari localStorage oleh helper salin. */
export function klipDetikSekarang(): number {
  return baca().klipDetik
}