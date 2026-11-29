import { useState } from 'react'
import * as jb from '../jembatan'
import { Ikon, IKON } from './Ikon'

type Props = {
  mode: 'buat' | 'buka'
  onKirim: (sandi: string) => void
  galat: string
  sibuk: boolean
}

/** Layar buat / buka brankas. */
export function Gerbang({ mode, onKirim, galat, sibuk }: Props) {
  const [sandi, setSandi] = useState('')
  const [ulang, setUlang] = useState('')
  const cocok = mode === 'buat' ? sandi.length >= 10 && sandi === ulang : sandi.length > 0

  return (
    <div className="buka">
      <div className="merek" style={{ marginBottom: 6 }}>
        <span className="tanda">
          <Ikon path={IKON.simpul} size={16} />
        </span>
        SIMPUL
      </div>
      <p className="sub">
        {mode === 'buat'
          ? 'Buat brankas baru. Kata sandi ini tidak bisa dipulihkan siapa pun.'
          : 'Terenkripsi ujung ke ujung · tidak ada data yang dikirim'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (cocok && !sibuk) onKirim(sandi)
        }}
      >
        <input
          className="input"
          type="password"
          autoFocus
          placeholder="Kata sandi utama"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />
        {mode === 'buat' && (
          <input
            className="input"
            type="password"
            placeholder="Ulangi kata sandi"
            value={ulang}
            onChange={(e) => setUlang(e.target.value)}
          />
        )}
        <button className="btn btn-utama" type="submit" disabled={!cocok || sibuk}>
          {sibuk && <span className="spin" aria-hidden="true" />}
          {sibuk ? 'Memproses…' : mode === 'buat' ? 'Buat brankas' : 'Buka brankas'}
        </button>
      </form>
      {mode === 'buat' && (
        <p className="sub">Minimal 10 karakter. Empat sampai enam kata lebih kuat daripada satu kata rumit.</p>
      )}
      {galat && (
        <p className="sub" style={{ color: 'var(--bahaya)' }}>
          {galat}
        </p>
      )}
      {!jb.DI_TAURI && <p className="sub">Mode contoh di browser — data tidak disimpan.</p>}
    </div>
  )
}