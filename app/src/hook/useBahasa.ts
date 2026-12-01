import { useState } from 'react'
import { bahasaSekarang, bahasaTersimpan, setBahasa as simpanBahasa } from '../lib/bahasa'
import type { Bahasa } from '../lib/bahasa'

/**
 * Bahasa antarmuka.
 *
 * Pilihan disimpan di localStorage dan dipasang ke modul `bahasa` saat dibaca,
 * sehingga `t()` di komponen mana pun langsung memakai bahasa yang benar.
 * Komponen yang memanggil hook ini ikut render ulang saat bahasa diganti.
 */
export function useBahasa() {
  const [bahasa, setLokal] = useState<Bahasa>(() => {
    const tersimpan = bahasaTersimpan()
    simpanBahasa(tersimpan)
    return tersimpan
  })

  const ganti = (b: Bahasa) => {
    simpanBahasa(b)
    setLokal(b)
    // pastikan modul memakai nilai terbaru walau state belum sempat render
    if (bahasaSekarang() !== b) simpanBahasa(b)
  }

  return { bahasa, ganti }
}