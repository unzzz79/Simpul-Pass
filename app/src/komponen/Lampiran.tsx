import { useRef, useState } from 'react'
import { Ikon, IKON } from './Ikon'

export type Lampiran = {
  nama: string
  ukuran: number
  tipe: string
  /** data URL, ikut terenkripsi bersama isi vault */
  data: string
}

const MAKS_BERKAS = 5
const MAKS_UKURAN = 2 * 1024 * 1024

export function bacaLampiran(json?: string): Lampiran[] {
  if (!json) return []
  try {
    const isi = JSON.parse(json)
    return Array.isArray(isi) ? (isi as Lampiran[]) : []
  } catch {
    return []
  }
}

export function ukuranTeks(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

/** Unggah lampiran: disimpan sebagai data URL di dalam item, bukan di luar vault. */
export function LampiranMedan({
  nilai,
  onChange,
}: {
  nilai?: string
  onChange: (json: string) => void
}) {
  const daftar = bacaLampiran(nilai)
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const berkas = useRef<HTMLInputElement>(null)

  const pilih = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const semua = Array.from(e.target.files ?? [])
    e.target.value = ''
    if (!semua.length) return
    setGalat('')
    setSibuk(true)
    const hasil = [...daftar]
    for (const f of semua) {
      if (hasil.length >= MAKS_BERKAS) {
        setGalat(`Maksimal ${MAKS_BERKAS} lampiran.`)
        break
      }
      if (f.size > MAKS_UKURAN) {
        setGalat(`${f.name} lebih dari 2 MB.`)
        continue
      }
      const data = await new Promise<string>((selesai) => {
        const r = new FileReader()
        r.onload = () => selesai(String(r.result ?? ''))
        r.readAsDataURL(f)
      })
      hasil.push({ nama: f.name, ukuran: f.size, tipe: f.type || 'application/octet-stream', data })
    }
    onChange(JSON.stringify(hasil))
    setSibuk(false)
  }

  const buang = (i: number) => {
    const hasil = daftar.filter((_, j) => j !== i)
    onChange(JSON.stringify(hasil))
  }

  return (
    <div className="lampiran-medan">
      <div className="lampiran-kepala">
        <span className="label" style={{ margin: 0 }}>
          Lampiran
        </span>
        <button
          className="btn btn-sekunder btn-kecil"
          type="button"
          disabled={sibuk || daftar.length >= MAKS_BERKAS}
          onClick={() => berkas.current?.click()}
        >
          <Ikon ikon={IKON.tambah} size={13} /> {sibuk ? 'Membaca…' : 'Tambah berkas'}
        </button>
        <input ref={berkas} type="file" multiple hidden onChange={(e) => void pilih(e)} />
      </div>

      {daftar.length === 0 ? (
        <p className="label lampiran-kosong">Belum ada lampiran. Maksimal 5 berkas, 2 MB per berkas.</p>
      ) : (
        <ul className="lampiran-daftar">
          {daftar.map((l, i) => (
            <li key={`${l.nama}-${i}`}>
              <Ikon ikon={IKON.dokumen} size={14} />
              <span className="lampiran-nama" title={l.nama}>
                {l.nama}
              </span>
              <span className="lampiran-ukuran">{ukuranTeks(l.ukuran)}</span>
              <button className="btn-ikon" type="button" onClick={() => buang(i)} aria-label={`Hapus ${l.nama}`}>
                <Ikon ikon={IKON.silang} size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {galat && <p className="galat">{galat}</p>}
    </div>
  )
}

/** Daftar lampiran pada panel detail: hanya unduh, tidak bisa diubah. */
export function LampiranDaftar({ nilai }: { nilai?: string }) {
  const daftar = bacaLampiran(nilai)
  if (!daftar.length) return null
  return (
    <div className="lampiran-medan lampiran-detail">
      <span className="label">Lampiran</span>
      <ul className="lampiran-daftar">
        {daftar.map((l, i) => (
          <li key={`${l.nama}-${i}`}>
            <Ikon ikon={IKON.dokumen} size={14} />
            <a className="lampiran-nama" href={l.data} download={l.nama} title={`Unduh ${l.nama}`}>
              {l.nama}
            </a>
            <span className="lampiran-ukuran">{ukuranTeks(l.ukuran)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}