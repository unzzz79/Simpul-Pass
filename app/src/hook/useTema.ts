import { useEffect, useState } from 'react'

export type Tema = 'terang' | 'gelap' | 'sistem'

const KUNCI = 'simpul-tema'

function temaAwal(): Tema {
  const tersimpan = localStorage.getItem(KUNCI)
  if (tersimpan === 'terang' || tersimpan === 'gelap' || tersimpan === 'sistem') return tersimpan
  return 'terang'
}

function temaSistem(): 'terang' | 'gelap' {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

/**
 * Tema tampilan: terang, gelap, atau mengikuti setelan sistem.
 * Pilihan disimpan di localStorage; yang dipasang ke <html> selalu 'terang'
 * atau 'gelap' saja supaya CSS tidak perlu tahu soal "sistem".
 */
export function useTema() {
  const [pilihan, setPilihan] = useState<Tema>(temaAwal)
  const [sistem, setSistem] = useState<'terang' | 'gelap'>(temaSistem)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const dengar = () => setSistem(mq.matches ? 'gelap' : 'terang')
    mq.addEventListener('change', dengar)
    return () => mq.removeEventListener('change', dengar)
  }, [])

  const tema = pilihan === 'sistem' ? sistem : pilihan

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    localStorage.setItem(KUNCI, pilihan)
  }, [tema, pilihan])

  const balik = () => setPilihan(tema === 'gelap' ? 'terang' : 'gelap')

  return { tema, pilihan, setPilihan, balik }
}