import { useState } from 'react'
import { Ikon, IKON } from './Ikon'

type Props = {
  frasa: string
  onSelesai: () => void
  judul?: string
  teksTombol?: string
}

/**
 * Menampilkan frasa pemulihan sekali, dengan hitungan kata dan paksaan
 * "sudah kucatat". Tanpa centang itu tombol lanjut tetap mati, supaya frasa
 * tidak lewat begitu saja.
 */
export function FrasePemulihan({ frasa, onSelesai, judul, teksTombol }: Props) {
  const [catat, setCatat] = useState(false)
  const [salin, setSalin] = useState<'diam' | 'jadi'>('diam')
  const kata = frasa.split(' ').filter(Boolean)

  const salinFrasa = async () => {
    try {
      await navigator.clipboard.writeText(frasa)
      setSalin('jadi')
      window.setTimeout(() => setSalin('diam'), 1600)
    } catch {
      setSalin('diam')
    }
  }

  return (
    <div className="buka">
      <div className="buka-isi">
        <div className="pulih-kepala" style={{ justifyContent: 'center' }}>
          <Ikon ikon={IKON.kunci} size={18} />
          <span>{judul ?? 'Frasa pemulihan brankas'}</span>
        </div>

        <p className="sub" style={{ maxWidth: 460 }}>
          {kata.length} kata ini satu-satunya jalan masuk bila kunci master lupa. Tidak tersimpan
          di mana pun — begitu layar ini ditutup, Aca juga tidak bisa menampilkannya lagi.
        </p>

        <div className="frasa-kisi">
          {kata.map((k, i) => (
            <span className="frasa-kata" key={`${k}-${i}`}>
              <span className="frasa-nomor">{i + 1}</span>
              {k}
            </span>
          ))}
        </div>

        <button className="btn btn-halus pil" type="button" onClick={salinFrasa}>
          {salin === 'jadi' ? 'Tersalin' : 'Salin frasa'}
        </button>

        <label className="syarat-baris tutup-catat" style={{ color: 'var(--teks-2)' }}>
          <input
            type="checkbox"
            className="kotak-centang"
            checked={catat}
            onChange={(e) => setCatat(e.target.checked)}
          />
          <span className="syarat-teks">Aku sudah mencatat frasa ini di tempat aman</span>
        </label>

        <button className="btn btn-utama pil" type="button" disabled={!catat} onClick={onSelesai}>
          {teksTombol ?? 'Masuk ke brankas'}
        </button>
      </div>
    </div>
  )
}