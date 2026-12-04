import { useState } from 'react'
import { Ikon, IKON } from './Ikon'

const BESAR = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const KECIL = 'abcdefghijkmnopqrstuvwxyz'
const ANGKA = '23456789'
const SIMBOL = '!@#$%^&*()-_=+[]{};:,.?'

export function buatSandi(panjang: number, pakai: { besar: boolean; kecil: boolean; angka: boolean; simbol: boolean }): string {
  let kolam = ''
  if (pakai.besar) kolam += BESAR
  if (pakai.kecil) kolam += KECIL
  if (pakai.angka) kolam += ANGKA
  if (pakai.simbol) kolam += SIMBOL
  if (!kolam) kolam = KECIL

  const acak = new Uint32Array(panjang)
  crypto.getRandomValues(acak)
  let hasil = ''
  for (let i = 0; i < panjang; i++) hasil += kolam[acak[i] % kolam.length]
  return hasil
}

type Props = {
  onHasil: (sandi: string) => void
}

/** Generator sandi untuk kategori "Kata sandi": panjang + jenis karakter. */
export function GeneratorSandi({ onHasil }: Props) {
  const [panjang, setPanjang] = useState(20)
  const [pakai, setPakai] = useState({ besar: true, kecil: true, angka: true, simbol: true })
  const [pratinjau, setPratinjau] = useState('')

  const buat = () => {
    const sandi = buatSandi(panjang, pakai)
    setPratinjau(sandi)
    onHasil(sandi)
  }

  const balik = (k: keyof typeof pakai) => {
    // minimal satu jenis karakter tetap menyala
    const berikut = { ...pakai, [k]: !pakai[k] }
    if (!berikut.besar && !berikut.kecil && !berikut.angka && !berikut.simbol) return
    setPakai(berikut)
  }

  return (
    <div className="generator-sandi">
      <div className="generator-atas">
        <span className="label" style={{ margin: 0 }}>
          Buat sandi acak
        </span>
        <button className="btn btn-utama btn-kecil" type="button" onClick={buat}>
          <Ikon ikon={IKON.tambah} size={13} /> Buat
        </button>
      </div>

      <div className="generator-panjang">
        <span className="label" style={{ margin: 0 }}>
          Panjang {panjang}
        </span>
        <input
          type="range"
          min={8}
          max={64}
          value={panjang}
          onChange={(e) => setPanjang(Number(e.target.value))}
        />
      </div>

      <div className="generator-pilihan">
        <label>
          <input type="checkbox" checked={pakai.besar} onChange={() => balik('besar')} /> A-Z
        </label>
        <label>
          <input type="checkbox" checked={pakai.kecil} onChange={() => balik('kecil')} /> a-z
        </label>
        <label>
          <input type="checkbox" checked={pakai.angka} onChange={() => balik('angka')} /> 0-9
        </label>
        <label>
          <input type="checkbox" checked={pakai.simbol} onChange={() => balik('simbol')} /> !@#
        </label>
      </div>

      {pratinjau && (
        <code className="generator-pratinjau" title="Sandi yang baru dibuat">
          {pratinjau}
        </code>
      )}
    </div>
  )
}