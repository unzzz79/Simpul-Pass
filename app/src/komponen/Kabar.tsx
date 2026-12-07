import { useEffect, useState } from 'react'
import { dengarKabar, kabarSekarang, type Kabar } from '../lib/kabar'
import { Ikon, IKON } from './Ikon'

/** Tumpukan kabar di pojok kanan bawah. */
export function Kabar() {
  const [daftar, setDaftar] = useState<Kabar[]>(kabarSekarang())

  useEffect(() => dengarKabar(() => setDaftar(kabarSekarang())), [])

  if (daftar.length === 0) return null

  return (
    <div className="kabar-tumpuk" role="status" aria-live="polite">
      {daftar.map((k) => (
        <div className={'kabar kabar-' + k.jenis + (k.pergi ? ' pergi' : '')} key={k.id}>
          <Ikon
            ikon={k.jenis === 'aman' ? IKON.centang : k.jenis === 'bahaya' ? IKON.silang : IKON.info}
            size={14}
            tebal={2.4}
          />
          <span>{k.teks}</span>
        </div>
      ))}
    </div>
  )
}