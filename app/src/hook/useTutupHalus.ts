import { useCallback, useEffect, useRef, useState } from 'react'

/** Lama animasi keluar. Harus sama dengan durasi di app.css. */
const DURASI_KELUAR = 160

/**
 * Tutup beranimasi: satu sumber kebenaran untuk semua dialog.
 *
 * Sebelumnya pola ini disalin di enam komponen (`useState(keluar)` +
 * `setTimeout(onTutup, 160)` + kelas `masuk`/`keluar`). Menambah dialog baru
 * berarti menambah salinan ketujuh, dan mengubah durasi berarti menyunting
 * enam tempat — pasti ada yang terlewat.
 *
 * Pemakaian:
 *
 * ```tsx
 * const { kelas, tutup, sedangKeluar } = useTutupHalus(onTutup)
 * <div className={'tirai ' + kelas} />        // tirai juga ikut
 * ```
 *
 * `sedangKeluar` dipakai untuk memasang `pointer-events: none` supaya klik
 * kedua tidak masuk selama animasi keluar berjalan.
 */
export function useTutupHalus(onTutup: () => void) {
  const [keluar, setKeluar] = useState(false)
  const sudah = useRef(false)
  const pewaktu = useRef<number | undefined>(undefined)

  const tutup = useCallback(() => {
    // Penanda disimpan di ref, bukan di dalam updater setState: melempar
    // setTimeout ke dalam updater membuatnya terpanggil dua kali di StrictMode
    // sehingga dialog bisa tertutup sebelum animasinya sempat jalan.
    if (sudah.current) return
    sudah.current = true
    setKeluar(true)
    pewaktu.current = window.setTimeout(onTutup, DURASI_KELUAR)
  }, [onTutup])

  useEffect(() => {
    return () => {
      if (pewaktu.current) window.clearTimeout(pewaktu.current)
    }
  }, [])

  return {
    kelas: keluar ? 'keluar' : 'masuk',
    tutup,
    sedangKeluar: keluar,
  }
}