import { useState } from 'react'
import * as jb from '../jembatan'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'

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
  const [pulih, setPulih] = useState(false)
  const cocok = mode === 'buat' ? sandi.length >= 10 && sandi === ulang : sandi.length > 0

  return (
    <div className="buka">
      <Logo ukuran={104} />

      <h1>{mode === 'buat' ? 'Buat brankas SIMPUL' : 'Buka kunci SIMPUL sekarang'}</h1>
      <p className="sub">
        {mode === 'buat'
          ? 'Kunci master mengunci seluruh isi brankas di perangkat ini.'
          : 'Masukan kunci master Anda'}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (cocok && !sibuk) onKirim(sandi)
        }}
      >
        <input
          className="input pil"
          type="password"
          autoFocus
          placeholder="Kunci master"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />
        {mode === 'buat' && (
          <>
            <input
              className="input pil"
              type="password"
              placeholder="Ulangi kunci master"
              value={ulang}
              onChange={(e) => setUlang(e.target.value)}
            />
            <p className="sub kecil">Minimal 10 karakter. Empat sampai enam kata lebih kuat.</p>
          </>
        )}
        <button className="btn btn-utama pil" type="submit" disabled={!cocok || sibuk}>
          {sibuk && <span className="spin" aria-hidden="true" />}
          {sibuk ? 'Memproses…' : mode === 'buat' ? 'Buat brankas' : 'Buka brankas'}
        </button>
      </form>

      {mode === 'buka' && !pulih && (
        <button className="tautan-biru" type="button" onClick={() => setPulih(true)}>
          Lupa kunci master?
        </button>
      )}

      {pulih && (
        <div className="pulih-panel">
          <div className="pulih-kepala">
            <Ikon ikon={IKON.perisai} size={16} />
            <span>Pulihkan dengan frase pemulihan</span>
          </div>
          <p className="sub kecil" style={{ textAlign: 'left' }}>
            Masukan 12 kata frase yang Kaka catat saat membuat brankas. Frase ini membuka kunci
            tanpa perlu kunci master.
          </p>
          <textarea
            className="input pil-kotak"
            rows={3}
            placeholder="kata pertama, kata kedua, …"
            spellCheck={false}
          />
          <p className="sub kecil" style={{ textAlign: 'left', color: 'var(--waspada)' }}>
            Pemulihan belum aktif: brankas versi ini belum menyimpan kunci pemulihan. Aca
            mengerjakannya sebagai langkah berikutnya.
          </p>
          <button className="tautan-biru" type="button" onClick={() => setPulih(false)}>
            Kembali ke kunci master
          </button>
        </div>
      )}

      {galat && (
        <p className="sub" style={{ color: 'var(--bahaya)' }}>
          {galat}
        </p>
      )}

      {!jb.DI_TAURI && <p className="sub kecil">Mode contoh di browser — data tidak disimpan.</p>}
    </div>
  )
}