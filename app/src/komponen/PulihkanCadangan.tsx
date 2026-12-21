import { useRef, useState } from 'react'
import { t } from '../lib/bahasa'
import * as jb from '../jembatan'
import { Ikon, IKON } from './Ikon'

type Props = {
  onSelesai: () => Promise<void>
  onTutup: () => void
}

/** Kartu pulihkan: pilih berkas cadangan, periksa, lalu ganti brankas. */
export function PulihkanCadangan({ onSelesai, onTutup }: Props) {
  const [teks, setTeks] = useState('')
  const [nama, setNama] = useState('')
  const [info, setInfo] = useState<jb.InfoCadangan | null>(null)
  const [sandi, setSandi] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [keluar, setKeluar] = useState(false)
  const berkas = useRef<HTMLInputElement>(null)

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 180)
  }

  const baca = async (f: File) => {
    setGalat('')
    setInfo(null)
    setNama(f.name)
    try {
      const isi = await f.text()
      setTeks(isi)
      setInfo(await jb.periksaCadangan(isi))
    } catch (e) {
      setTeks('')
      setGalat(jb.pesanError(e))
    }
  }

  const jalankan = async () => {
    if (!teks || !sandi) return
    setSibuk(true)
    setGalat('')
    try {
      await jb.pulihkanCadangan(teks, sandi)
      await onSelesai()
      tutup()
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  return (
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-konfirmasi ' + (keluar ? 'keluar' : 'masuk')}
        style={{ width: 480 }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="kb-kepala">
          <div>
            <h3>{t('pulih.judul')}</h3>
            <p className="label" style={{ margin: 0 }}>
              {t('pulih.ket')}
            </p>
          </div>
          <button className="btn-ikon" type="button" onClick={tutup} aria-label={t('umum.tutup')}>
            <Ikon ikon={IKON.silang} size={16} />
          </button>
        </div>

        <div className="impor-pilih">
          <button className="btn btn-sekunder" type="button" onClick={() => berkas.current?.click()}>
            <Ikon ikon={IKON.dokumen} size={14} /> {t('pulih.pilih')}
          </button>
          <span className="label">{nama || t('impor.belum')}</span>
          <input
            ref={berkas}
            type="file"
            accept=".simpul,.txt,.json"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void baca(f)
              e.target.value = ''
            }}
          />
        </div>

        {info && (
          <div className="pulih-info">
            <div className="baris-meta">
              <span className="label-meta">{t('pulih.versi')}</span>
              <span className="nilai-meta ada">v{info.versi}</span>
            </div>
            <div className="baris-meta">
              <span className="label-meta">{t('pulih.jumlah')}</span>
              <span className="nilai-meta ada">{info.jumlah}</span>
            </div>
            {info.lampiran !== undefined && (
              <div className="baris-meta">
                <span className="label-meta">{t('pulih.lampiran')}</span>
                <span className="nilai-meta ada">{info.lampiran}</span>
              </div>
            )}
          </div>
        )}

        <input
          className="input"
          type="password"
          placeholder={t('pulih.sandi')}
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />

        <p className="kb-galat" style={{ margin: 0 }}>
          {galat}
        </p>

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.batal')}
          </button>
          <button
            className="btn btn-utama"
            type="button"
            disabled={!teks || !sandi || sibuk}
            onClick={() => void jalankan()}
          >
            {sibuk ? t('pulih.memulihkan') : t('pulih.tombol')}
          </button>
        </div>
      </div>
    </div>
  )
}