import { useEffect, useRef, useState } from 'react'
import { Ikon, IKON } from './Ikon'
import * as jb from '../jembatan'
import { t } from '../lib/bahasa'

export type Lampiran = {
  /** id berkas terenkripsi; kosong untuk lampiran bentuk lama yang belum dipindah */
  id?: string
  nama: string
  ukuran: number
  tipe: string
  /** ada thumbnail terpisah (hanya gambar) */
  kecil?: boolean
  /** data URL; hanya ada pada lampiran bentuk lama atau mode demo */
  data?: string
}

const MAKS_BERKAS = 5
const MAKS_UKURAN = 2 * 1024 * 1024
const MAKS_TINJAU_TEKS = 200 * 1024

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

function gambar(tipe: string, nama: string): boolean {
  return tipe.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(nama)
}

function teks(tipe: string, nama: string): boolean {
  return tipe.startsWith('text/') || /\.(txt|md|csv|json|log|ini|yml|yaml)$/i.test(nama)
}

/**
 * Thumbnail dibuat di sisi tampilan supaya Rust tidak perlu membawa dekoder
 * gambar. Hasilnya disegel bersama berkas aslinya.
 */
async function kecilkan(dataUrl: string, tipe: string): Promise<string | undefined> {
  if (!tipe.startsWith('image/')) return undefined
  try {
    const img = await new Promise<HTMLImageElement>((selesai, gagal) => {
      const el = new Image()
      el.onload = () => selesai(el)
      el.onerror = () => gagal(new Error('gambar tidak terbaca'))
      el.src = dataUrl
    })
    const sisi = 320
    const rasio = Math.min(sisi / img.width, sisi / img.height, 1)
    const kanvas = document.createElement('canvas')
    kanvas.width = Math.max(1, Math.round(img.width * rasio))
    kanvas.height = Math.max(1, Math.round(img.height * rasio))
    const ctx = kanvas.getContext('2d')
    if (!ctx) return undefined
    ctx.drawImage(img, 0, 0, kanvas.width, kanvas.height)
    return kanvas.toDataURL('image/webp', 0.8)
  } catch {
    return undefined
  }
}

/**
 * Pindahkan lampiran formulir (masih data URL) menjadi berkas terenkripsi
 * terpisah. Mengembalikan JSON metadata baru, atau null bila tidak ada yang
 * perlu dipindah.
 */
export async function pindahkanLampiran(itemId: string, json?: string): Promise<string | null> {
  const daftar = bacaLampiran(json)
  if (!daftar.some((l) => l.data)) return null
  const hasil: Lampiran[] = []
  for (const l of daftar) {
    if (!l.data) {
      hasil.push(l)
      continue
    }
    const kecil = await kecilkan(l.data, l.tipe)
    const meta = await jb.tambahLampiran(itemId, l.nama, l.data, kecil)
    hasil.push({
      id: meta.id,
      nama: meta.nama,
      ukuran: meta.ukuran,
      tipe: meta.tipe,
      kecil: meta.kecil,
    })
  }
  return JSON.stringify(hasil)
}

/** Unggah lampiran pada formulir: dikumpulkan dulu, dipindah setelah item tersimpan. */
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
        setGalat(t('lampiran.batas.jumlah', { n: MAKS_BERKAS }))
        break
      }
      if (f.size > MAKS_UKURAN) {
        setGalat(t('lampiran.batas.ukuran', { nama: f.name }))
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
          {t('lampiran.judul')}
        </span>
        <button
          className="btn btn-sekunder btn-kecil"
          type="button"
          disabled={sibuk || daftar.length >= MAKS_BERKAS}
          onClick={() => berkas.current?.click()}
        >
          <Ikon ikon={IKON.tambah} size={13} />{' '}
          {sibuk ? t('lampiran.membaca') : t('lampiran.tambah')}
        </button>
        <input ref={berkas} type="file" multiple hidden onChange={(e) => void pilih(e)} />
      </div>

      {daftar.length === 0 ? (
        <p className="label lampiran-kosong">{t('lampiran.kosong', { n: MAKS_BERKAS })}</p>
      ) : (
        <ul className="lampiran-daftar">
          {daftar.map((l, i) => (
            <li key={`${l.id ?? l.nama}-${i}`}>
              <Ikon ikon={IKON.dokumen} size={14} />
              <span className="lampiran-nama" title={l.nama}>
                {l.nama}
              </span>
              <span className="lampiran-ukuran">{ukuranTeks(l.ukuran)}</span>
              <button
                className="btn-ikon"
                type="button"
                onClick={() => buang(i)}
                aria-label={`${t('lampiran.hapus')} ${l.nama}`}
              >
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

/**
 * Isi lampiran: base64 tanpa awalan, plus tipe dari metadata item.
 * Tipe tidak ditebak dari isi — berkas teks tidak punya tanda pengenal dan
 * akan salah tebak sebagai octet-stream.
 */
async function ambil(l: Lampiran): Promise<{ tipe: string; b64: string }> {
  if (l.id) {
    try {
      return { tipe: l.tipe, b64: await jb.bacaLampiran(l.id) }
    } catch {
      return { tipe: l.tipe, b64: '' }
    }
  }
  const mentah = l.data ?? ''
  const koma = mentah.indexOf(',')
  return {
    tipe: l.tipe || mentah.slice(5, Math.max(5, koma)).split(';')[0],
    b64: koma >= 0 ? mentah.slice(koma + 1) : mentah,
  }
}

function dataUrl(tipe: string, b64: string): string {
  if (!b64) return ''
  return `data:${tipe || 'application/octet-stream'};base64,${b64}`
}

/** Base64 → teks UTF-8, untuk pratinjau berkas teks. */
function keTeks(b64: string): string {
  try {
    const biner = atob(b64)
    const bytes = new Uint8Array(biner.length)
    for (let i = 0; i < biner.length; i++) bytes[i] = biner.charCodeAt(i)
    return new TextDecoder('utf-8').decode(bytes)
  } catch {
    return ''
  }
}

function unduh(tipe: string, b64: string, nama: string) {
  const isi = dataUrl(tipe, b64)
  if (!isi) return
  const a = document.createElement('a')
  a.href = isi
  a.download = nama
  a.click()
}

/** Daftar lampiran pada panel detail: pratinjau di dalam aplikasi, unduh bila perlu. */
export function LampiranDaftar({ nilai }: { nilai?: string }) {
  const daftar = bacaLampiran(nilai)
  const [tinjau, setTinjau] = useState<{ nama: string; tipe: string; b64: string } | null>(null)
  const [sibuk, setSibuk] = useState('')

  useEffect(() => {
    if (!tinjau) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setTinjau(null)
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [tinjau])

  if (!daftar.length) return null

  const lihat = async (l: Lampiran) => {
    const kunci = l.id ?? l.nama
    setSibuk(kunci)
    const { tipe, b64 } = await ambil(l)
    setSibuk('')
    if (!b64) return
    setTinjau({ nama: l.nama, tipe, b64 })
  }

  return (
    <div className="lampiran-medan lampiran-detail">
      <span className="label">{t('lampiran.judul')}</span>
      <ul className="lampiran-daftar">
        {daftar.map((l, i) => (
          <li key={`${l.id ?? l.nama}-${i}`}>
            <Ikon ikon={IKON.dokumen} size={14} />
            {gambar(l.tipe, l.nama) || teks(l.tipe, l.nama) ? (
              <button
                className="lampiran-nama lampiran-buka"
                type="button"
                onClick={() => void lihat(l)}
                title={`${t('lampiran.lihat')} ${l.nama}`}
              >
                {l.nama}
              </button>
            ) : (
              <span className="lampiran-nama" title={l.nama}>
                {l.nama}
              </span>
            )}
            <span className="lampiran-ukuran">{ukuranTeks(l.ukuran)}</span>
            <button
              className="btn-ikon"
              type="button"
              title={t('lampiran.unduh')}
              aria-label={`${t('lampiran.unduh')} ${l.nama}`}
              disabled={sibuk === (l.id ?? l.nama)}
              onClick={async () => {
                const kunci = l.id ?? l.nama
                setSibuk(kunci)
                const { tipe, b64 } = await ambil(l)
                setSibuk('')
                unduh(tipe, b64, l.nama)
              }}
            >
              <Ikon ikon={IKON.unduh} size={13} />
            </button>
          </li>
        ))}
      </ul>

      {tinjau && (
        <div className="tinjau-latar" onClick={() => setTinjau(null)} role="presentation">
          <div
            className="tinjau-kotak"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label={tinjau.nama}
          >
            <div className="tinjau-kepala">
              <span className="label" style={{ margin: 0 }}>
                {tinjau.nama}
              </span>
              <button
                className="btn-ikon"
                type="button"
                onClick={() => setTinjau(null)}
                aria-label={t('umum.tutup')}
              >
                <Ikon ikon={IKON.silang} size={14} />
              </button>
            </div>
            {gambar(tinjau.tipe, tinjau.nama) ? (
              <img
                className="tinjau-gambar"
                src={dataUrl(tinjau.tipe || 'image/png', tinjau.b64)}
                alt={tinjau.nama}
              />
            ) : (
              <pre className="tinjau-teks">{keTeks(tinjau.b64).slice(0, MAKS_TINJAU_TEKS)}</pre>
            )}
          </div>
        </div>
      )}
    </div>
  )
}