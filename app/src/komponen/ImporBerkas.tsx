import { useRef, useState } from 'react'
import { t } from '../lib/bahasa'
import * as jb from '../jembatan'
import { Ikon, IKON } from './Ikon'

/** Nama jenis yang ditampilkan di pratinjau, mengikuti kategori tiap baris. */
const JENIS: Record<string, string> = {
  login: 'impor.jenis.login',
  kartu: 'impor.jenis.kartu',
  identitas: 'impor.jenis.identitas',
  catatan: 'impor.jenis.catatan',
}

type Props = {
  onSelesai: () => Promise<void>
  onTutup: () => void
}

/** Kartu impor sandi dari berkas CSV peramban. */
export function ImporBerkas({ onSelesai, onTutup }: Props) {
  const [teks, setTeks] = useState('')
  const [nama, setNama] = useState('')
  const [pratinjau, setPratinjau] = useState<jb.PratinjauImpor | null>(null)
  const [pilih, setPilih] = useState<number[]>([])
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [hasil, setHasil] = useState('')
  const [keluar, setKeluar] = useState(false)
  // ringkasan rapikan item lama: null = belum diperiksa
  const [ringkas, setRingkas] = useState<jb.RingkasPindah | null>(null)
  const [pesanRapikan, setPesanRapikan] = useState('')
  const [sibukRapikan, setSibukRapikan] = useState(false)
  const berkas = useRef<HTMLInputElement>(null)

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 180)
  }

  const bacaBerkas = async (f: File) => {
    setGalat('')
    setHasil('')
    setNama(f.name)
    try {
      const isi = await f.text()
      const p = await jb.pratinjauImpor(isi)
      setTeks(isi)
      setPratinjau(p)
      setRingkas(null)
      setPesanRapikan('')
      // baris yang belum ada di brankas langsung dicentang
      setPilih(p.baris.filter((b) => !b.duplikat).map((b) => b.indeks))
    } catch (e) {
      setPratinjau(null)
      setGalat(jb.pesanError(e))
    }
  }

  const toggle = (i: number) =>
    setPilih((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))

  const semua = pratinjau?.baris.filter((b) => !b.duplikat).map((b) => b.indeks) ?? []
  const semuaTerpilih = semua.length > 0 && semua.every((i) => pilih.includes(i))

  const jalankan = async () => {
    if (!teks || pilih.length === 0) return
    setSibuk(true)
    setGalat('')
    try {
      const h = await jb.jalankanImpor(teks, pilih)
      setHasil(
        t('impor.hasil', { masuk: h.masuk, lewat: h.dilewati }) +
          (h.digabung ? ' ' + t('impor.digabung.hasil', { n: h.digabung }) : ''),
      )
      await onSelesai()
      setPratinjau(null)
      setTeks('')
      setPilih([])
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  const periksaRapikan = async () => {
    if (!teks) return
    setSibukRapikan(true)
    setPesanRapikan('')
    try {
      setRingkas(await jb.pindahkanImpor(teks, true))
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibukRapikan(false)
    }
  }

  const jalankanRapikan = async () => {
    if (!teks) return
    setSibukRapikan(true)
    setPesanRapikan('')
    try {
      const h = await jb.pindahkanImpor(teks, false)
      setRingkas(h)
      setPesanRapikan(t('impor.rapikan.selesai', { n: h.cocok }))
      await onSelesai()
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibukRapikan(false)
    }
  }

  return (
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-impor ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="kb-kepala">
          <div>
            <h3>{t('impor.judul')}</h3>
            <p className="label" style={{ margin: 0 }}>
              {t('impor.ket')}
            </p>
          </div>
          <button className="btn-ikon" type="button" onClick={tutup} aria-label={t('umum.tutup')}>
            <Ikon ikon={IKON.silang} size={16} />
          </button>
        </div>

        <div className="impor-pilih">
          <button className="btn btn-sekunder" type="button" onClick={() => berkas.current?.click()}>
            <Ikon ikon={IKON.dokumen} size={14} /> {t('impor.pilih')}
          </button>
          <span className="label">{nama || t('impor.belum')}</span>
          <input
            ref={berkas}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void bacaBerkas(f)
              e.target.value = ''
            }}
          />
        </div>

        {pratinjau && (
          <>
            <div className="impor-ringkas">
              <span>{t('impor.jumlah', { n: pratinjau.baris.length })}</span>
              {pratinjau.duplikat > 0 && (
                <span className="kb-galat">{t('impor.duplikat', { n: pratinjau.duplikat })}</span>
              )}
              {(pratinjau.duplikat_beda ?? 0) > 0 && (
                <span>{t('impor.digabung', { n: pratinjau.duplikat_beda ?? 0 })}</span>
              )}
              {pratinjau.dilewati > 0 && <span>{t('impor.dilewati', { n: pratinjau.dilewati })}</span>}
            </div>

            <div className="impor-tabel">
              <div className="impor-kepala">
                <button
                  type="button"
                  className="impor-centang"
                  onClick={() => setPilih(semuaTerpilih ? [] : semua)}
                  title={t('impor.pilih.semua')}
                >
                  <span className={'kotak-pilih' + (semuaTerpilih ? ' isi' : '')} />
                </button>
                <span>{t('impor.kolom.judul')}</span>
                <span>{t('impor.kolom.pengguna')}</span>
                <span>{t('impor.kolom.domain')}</span>
                <span>{t('impor.kolom.jenis')}</span>
              </div>
              {pratinjau.baris.map((b) => (
                <div className={'impor-baris' + (b.duplikat ? ' lewat' : '')} key={b.indeks}>
                  <button
                    type="button"
                    className="impor-centang"
                    disabled={b.duplikat}
                    onClick={() => toggle(b.indeks)}
                  >
                    <span className={'kotak-pilih' + (pilih.includes(b.indeks) ? ' isi' : '')} />
                  </button>
                  <span className="impor-sel">{b.judul}</span>
                  <span className="impor-sel mono">{b.pengguna || '·'}</span>
                  <span className="impor-sel">{b.domain.join(', ') || '·'}</span>
                  <span className="impor-sel">
                    <span className="impor-jenis">
                      {t(JENIS[b.kategori] ?? 'impor.jenis.lain')}
                    </span>
                    {b.duplikat_beda && (
                      <span className="impor-jenis impor-jenis-gabung" title={t('impor.digabung.ket')}>
                        {t('impor.jenis.gabung')}
                      </span>
                    )}
                  </span>
                </div>
              ))}
            </div>

          </>
        )}

        {pratinjau && (
          <div className="impor-rapikan">
            <div className="impor-rapikan-teks">
              <strong>{t('impor.rapikan')}</strong>
              <span className="label">{t('impor.rapikan.ket')}</span>
            </div>
            {ringkas && (
              <p className="label" style={{ margin: 0 }}>
                {ringkas.total === 0
                  ? t('impor.rapikan.kosong')
                  : t('impor.rapikan.hasil', {
                      cocok: ringkas.cocok,
                      total: ringkas.total,
                      tidak: ringkas.tidak_cocok,
                    })}
              </p>
            )}
            {pesanRapikan && <p className="impor-hasil">{pesanRapikan}</p>}
            <div className="impor-rapikan-aksi">
              <button
                className="btn btn-sekunder"
                type="button"
                disabled={sibukRapikan}
                onClick={() => void periksaRapikan()}
              >
                {t('impor.rapikan.cek')}
              </button>
              {ringkas && ringkas.cocok > 0 && (
                <button
                  className="btn btn-utama"
                  type="button"
                  disabled={sibukRapikan}
                  onClick={() => void jalankanRapikan()}
                >
                  {t('impor.rapikan.jalan', { n: ringkas.cocok })}
                </button>
              )}
            </div>
          </div>
        )}

        {galat && <p className="kb-galat">{galat}</p>}
        {hasil && <p className="impor-hasil">{hasil}</p>}

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.tutup')}
          </button>
          <button
            className="btn btn-utama"
            type="button"
            disabled={!pratinjau || pilih.length === 0 || sibuk}
            onClick={() => void jalankan()}
          >
            {sibuk ? t('impor.mengimpor') : t('impor.tombol', { n: pilih.length })}
          </button>
        </div>
      </div>
    </div>
  )
}