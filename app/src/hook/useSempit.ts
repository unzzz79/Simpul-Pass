import { useEffect, useState } from 'react'
import { DI_EKSTENSI } from '../jembatan'

/**
 * Apakah jendela sedang selebar ponsel (<= 700px).
 *
 * Dipakai untuk MEMILIH komponen, bukan untuk mengubah gayanya: ponsel memakai
 * komponen di `komponen/ponsel/`, desktop tetap memakai versi lamanya. Dengan
 * begitu tidak ada satu pun cabang tampilan di dalam komponen desktop.
 *
 * Ambangnya 700px - sama dengan ambang seluruh CSS ponsel - supaya JavaScript
 * dan CSS tidak pernah berbeda pendapat soal "ini ponsel atau bukan".
 *
 * CATATAN UJI: `matchMedia('(hover: none), (pointer: coarse)')` TIDAK bisa
 * dipalsukan di jendela uji Windows (lihat references/ponsel-android-ui.md),
 * sedangkan `(max-width: 700px)` bisa lewat `Emulation.setDeviceMetricsOverride`.
 * Karena itu ambang lebar yang dipakai di sini, bukan jenis penunjuk.
 */
export function useSempit() {
  const [sempit, setSempit] = useState(
    /*
     * Jendela ekstensi TIDAK pernah memakai tata letak ponsel (26 Des 2026).
     *
     * Popup 784px masih di atas ambang 700px, tetapi jendela bisa dipersempit
     * dan saat itu seluruh lembar ponsel (kepala ponsel, nav bawah, lembar
     * detail penuh) muncul — tata letak yang tidak dipakai di peramban dan
     * hanya menambah kode yang harus ikut dirawat. Kaka meminta tampilan
     * Android dihilangkan dari ekstensi, jadi di sini selalu `false`.
     */
    () => (DI_EKSTENSI ? false : (window.matchMedia?.('(max-width: 700px)').matches ?? false)),
  )

  useEffect(() => {
    if (DI_EKSTENSI) return
    const mq = window.matchMedia?.('(max-width: 700px)')
    if (!mq) return
    const dengar = () => setSempit(mq.matches)
    mq.addEventListener('change', dengar)
    return () => mq.removeEventListener('change', dengar)
  }, [])

  return sempit
}