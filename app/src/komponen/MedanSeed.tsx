import { useEffect, useRef, useState } from 'react'
import * as jb from '../jembatan'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  label: string
  nilai: string
  onSalin: (teks: string) => void
}

const TAHAN_MS = 1500
const TAMPIL_MS = 15000
const JEDA_SALAH_MS = 5000

/**
 * Frasa pemulihan dompet: selalu buram.
 *
 * Lihat sesaat: tahan tombol 1,5 detik, lalu terbuka 15 detik dan menutup
 * sendiri. Salin: harus mengetik kunci master, karena menyalin berarti frasa
 * keluar dari aplikasi — risiko yang berbeda dari sekadar melihat.
 */
export function MedanSeed({ label, nilai, onSalin }: Props) {
  const [tampil, setTampil] = useState(false)
  const [sisa, setSisa] = useState(0)
  const [tahan, setTahan] = useState(false)
  const [minta, setMinta] = useState(false)
  const [sandi, setSandi] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [blokir, setBlokir] = useState(0)
  const coba = useRef(0)
  const jam = useRef<number | null>(null)
  const tahanTimer = useRef<number | null>(null)

  // hitung mundur selama terbuka
  useEffect(() => {
    if (!tampil) return
    const habis = Date.now() + TAMPIL_MS
    jam.current = window.setInterval(() => {
      const s = Math.max(0, Math.ceil((habis - Date.now()) / 1000))
      setSisa(s)
      if (s === 0) {
        window.clearInterval(jam.current ?? undefined)
        setTampil(false)
      }
    }, 250)
    setSisa(Math.ceil(TAMPIL_MS / 1000))
    return () => window.clearInterval(jam.current ?? undefined)
  }, [tampil])

  useEffect(() => {
    if (!blokir) return
    const id = window.setInterval(() => setBlokir((b) => Math.max(0, b - 1)), 1000)
    return () => window.clearInterval(id)
  }, [blokir])

  const mulaiTahan = () => {
    if (tampil) return
    setTahan(true)
    tahanTimer.current = window.setTimeout(() => {
      setTahan(false)
      setTampil(true)
    }, TAHAN_MS)
  }

  const batalTahan = () => {
    setTahan(false)
    if (tahanTimer.current) window.clearTimeout(tahanTimer.current)
  }

  const salin = async () => {
    if (blokir > 0) return
    setSibuk(true)
    setGalat('')
    try {
      const benar = await jb.periksaKunci(sandi)
      if (benar) {
        onSalin(nilai)
        setMinta(false)
        setSandi('')
        coba.current = 0
      } else {
        coba.current += 1
        if (coba.current >= 3) {
          coba.current = 0
          setBlokir(JEDA_SALAH_MS / 1000)
          setGalat(t('seed.salah.blokir'))
        } else {
          setGalat(t('seed.salah'))
        }
      }
    } catch (e) {
      setGalat(e instanceof Error ? e.message : t('seed.salah'))
    } finally {
      setSibuk(false)
    }
  }

  const kata = nilai.trim().split(/\s+/).filter(Boolean)

  return (
    <div className="field field-seed">
      <span className="ikon-field">
        <Ikon ikon={IKON.kunci} size={17} />
      </span>
      <div className="isi-field">
        <div className="label">
          {label}
          {tampil && <span className="seed-sisa">{sisa}s</span>}
        </div>

        <div className={tampil ? 'seed-kata terbuka' : 'seed-kata'}>
          {kata.map((k, i) => (
            <span className="seed-kotak" key={`${k}-${i}`}>
              <em>{i + 1}</em>
              {tampil ? k : '••••'}
            </span>
          ))}
        </div>

        <div className="aksi-field seed-aksi">
          {!tampil ? (
            <button
              className={'btn btn-sekunder tahan' + (tahan ? ' menahan' : '')}
              onMouseDown={mulaiTahan}
              onMouseUp={batalTahan}
              onMouseLeave={batalTahan}
              onTouchStart={mulaiTahan}
              onTouchEnd={batalTahan}
              type="button"
            >
              <span className="isi-tahan" />
              {t('seed.tahan')}
            </button>
          ) : (
            <button
              className="btn btn-sekunder"
              type="button"
              onClick={() => {
                setTampil(false)
                window.clearInterval(jam.current ?? undefined)
              }}
            >
              {t('seed.sembunyi')}
            </button>
          )}

          <button className="btn-ikon" type="button" onClick={() => setMinta(true)} aria-label={t('seed.salin')}>
            <Ikon ikon={IKON.salin} size={15} />
          </button>
        </div>
      </div>

      {minta && (
        <div className="tirai" onClick={() => setMinta(false)}>
          <div className="modal modal-kecil" onClick={(e) => e.stopPropagation()}>
            <div className="modal-kepala">
              <div>
                <h3>{t('seed.salin.judul')}</h3>
                <p className="label" style={{ margin: 0 }}>
                  {t('seed.salin.ket')}
                </p>
              </div>
              <button className="btn-ikon" type="button" onClick={() => setMinta(false)} aria-label={t('umum.tutup')}>
                <Ikon ikon={IKON.silang} size={16} />
              </button>
            </div>

            <label className="label">{t('seed.kunci.master')}</label>
            <input
              className="input"
              type="password"
              autoFocus
              value={sandi}
              onChange={(e) => setSandi(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void salin()}
              placeholder="••••••••••••"
            />
            {galat && <p className="galat">{galat}</p>}

            <div className="modal-kaki">
              <button className="btn btn-sekunder" type="button" onClick={() => setMinta(false)}>
                {t('umum.batal')}
              </button>
              <button
                className="btn btn-utama"
                type="button"
                disabled={sibuk || blokir > 0 || sandi.length === 0}
                onClick={() => void salin()}
              >
                {blokir > 0 ? `${t('seed.tunggu')} ${blokir}s` : t('seed.salin')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}