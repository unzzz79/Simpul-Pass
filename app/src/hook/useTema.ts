import { useEffect, useState } from 'react'

export type Tema = 'terang' | 'gelap'

const KUNCI = 'simpul-tema'

function temaAwal(): Tema {
  const tersimpan = localStorage.getItem(KUNCI)
  if (tersimpan === 'terang' || tersimpan === 'gelap') return tersimpan
  return 'terang'
}

/** Tema terang/gelap: disimpan di localStorage, dipasang sebagai data-tema di <html>. */
export function useTema() {
  const [tema, setTema] = useState<Tema>(temaAwal)

  useEffect(() => {
    document.documentElement.dataset.tema = tema
    localStorage.setItem(KUNCI, tema)
  }, [tema])

  const balik = () => setTema((t) => (t === 'gelap' ? 'terang' : 'gelap'))

  return { tema, balik }
}