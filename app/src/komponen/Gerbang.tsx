import { useState } from 'react'
import * as jb from '../jembatan'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'
import { TombolMata } from './TombolMata'
import { KriteriaSandi, periksaSandi, sandiLulus } from './KriteriaSandi'

type Props = {
  mode: 'buat' | 'buka'
  onKirim: (sandi: string, jumlahKata: number) => void
  onPulih: (frasa: string) => void
  galat: string
  sibuk: boolean
}

/** Layar buat / buka brankas. */
export function Gerbang({ mode, onKirim, onPulih, galat, sibuk }: Props) {
  const [sandi, setSandi] = useState('')
  const [ulang, setUlang] = useState('')
  const [tampil, setTampil] = useState(false)
  const [jumlahKata, setJumlahKata] = useState(12)
  const [pulih, setPulih] = useState(false)
  const [pulihTutup, setPulihTutup] = useState(false)
  const [frasa, setFrasa] = useState('')
  const cocok =
    mode === 'buat'
      ? sandiLulus(periksaSandi(sandi)) && sandi === ulang
      : sandi.length > 0

  // panel pulih ditutup dengan animasi dulu, baru dilepas dari layar
  const tutupPulih = () => {
    setPulihTutup(true)
    window.setTimeout(() => {
      setPulih(false)
      setPulihTutup(false)
    }, 180)
  }

  return (
    <div className="buka">
      <div className="buka-isi">
        <Logo ukuran={104} />

        <h1>{mode === 'buat' ? 'Buat brankas SIMPUL' : 'Buka kunci SIMPUL sekarang'}</h1>
        <p className="sub">
          {mode === 'buat'
            ? 'Kunci master mengunci seluruh isi brankas di perangkat ini.'
            : 'Masukan kunci master Anda'}
        </p>

        {!pulih && (
          <form
            className="masuk"
            onSubmit={(e) => {
              e.preventDefault()
              if (cocok && !sibuk) onKirim(sandi, jumlahKata)
            }}
          >
            <div className="input-pil">
              <input
                className="input pil"
                type={tampil ? 'text' : 'password'}
                autoFocus
                placeholder="Kunci master"
                value={sandi}
                onChange={(e) => setSandi(e.target.value)}
              />
              <TombolMata tampil={tampil} onKlik={() => setTampil((v) => !v)} />
            </div>

            {mode === 'buat' && (
              <>
                <input
                  className="input pil"
                  type="password"
                  placeholder="Ulangi kunci master"
                  value={ulang}
                  onChange={(e) => setUlang(e.target.value)}
                />
                <KriteriaSandi sandi={sandi} />

                <div className="pilih-kata">
                  <span className="sub kecil">Frasa pemulihan</span>
                  <div className="segmen" role="group" aria-label="Jumlah kata frasa pemulihan">
                    {[12, 24].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={'segmen-item' + (jumlahKata === n ? ' aktif' : '')}
                        onClick={() => setJumlahKata(n)}
                      >
                        {n} kata
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button className="btn btn-utama pil" type="submit" disabled={!cocok || sibuk}>
              {sibuk && <span className="spin" aria-hidden="true" />}
              {sibuk ? 'Memproses…' : mode === 'buat' ? 'Buat brankas' : 'Lanjutkan'}
            </button>
          </form>
        )}

        {mode === 'buka' && !pulih && (
          <button className="tautan-biru masuk" type="button" onClick={() => setPulih(true)}>
            Lupa kunci master?
          </button>
        )}

        {pulih && (
          <div className={'pulih-panel ' + (pulihTutup ? 'keluar' : 'masuk')}>
            <div className="pulih-kepala">
              <Ikon ikon={IKON.perisai} size={16} />
              <span>Pulihkan dengan frase pemulihan</span>
            </div>
            <p className="sub kecil" style={{ textAlign: 'left' }}>
              Masukan 12 atau 24 kata yang Kaka catat saat membuat brankas. Frase ini membuka kunci
              tanpa perlu kunci master.
            </p>
            <textarea
              className="input pil-kotak"
              rows={3}
              placeholder="kata pertama kata kedua kata ketiga …"
              spellCheck={false}
              value={frasa}
              onChange={(e) => setFrasa(e.target.value)}
            />
            <button
              className="btn btn-utama pil"
              type="button"
              disabled={sibuk || frasa.trim().split(/\s+/).filter(Boolean).length === 0}
              onClick={() => onPulih(frasa)}
            >
              {sibuk ? 'Membuka…' : 'Pulihkan brankas'}
            </button>
            <button className="tautan-biru" type="button" onClick={tutupPulih}>
              Kembali ke kunci master
            </button>
          </div>
        )}

        {galat && (
          <p className="sub" style={{ color: 'var(--bahaya)' }}>
            {galat}
          </p>
        )}

        {!jb.DI_TAURI && (
          <p className="sub kecil">Mode contoh di browser — data tidak disimpan.</p>
        )}
      </div>
    </div>
  )
}
