import { useEffect, useMemo, useState } from 'react'
import { KATEGORI, cariKategori } from '../data/kategori'
import { medanKategori, medanUmum } from '../data/jenis'
import type { Item } from '../hook/useVault'
import * as jb from '../jembatan'
import { pecahDaftar } from '../lib/format'
import { bacaIkon } from '../lib/ikon'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { LampiranMedan } from './Lampiran'
import { GeneratorSandi } from './GeneratorSandi'
import { Tile } from './Tile'

type Props = {
  awal: Item
  brankasList: string[]
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
  /** dipanggil setiap kali status "ada isian belum disimpan" berubah */
  onKotor?: (kotor: boolean) => void
  /** true saat kartu induk sedang menyembunyikan formulir */
  nonaktif?: boolean
}

/**
 * Isi formulir item — tanpa tirai dan tanpa kartu sendiri.
 *
 * Dipakai `KartuItem` sebagai langkah kedua, supaya panel kategori dan
 * formulir berada dalam satu kartu yang sama.
 */
export function IsiForm({ awal, brankasList, onTutup, onSimpan, onKotor, nonaktif }: Props) {
  const [kategori, setKategori] = useState(awal.kategori || 'login')
  const [f, setF] = useState({
    brankas: awal.brankas || brankasList[0] || '',
    judul: awal.judul,
    email: awal.email ?? '',
    sandi: awal.sandi ?? '',
    domain: awal.domain.join(', '),
    catatan: awal.catatan ?? '',
    totp: awal.totp ?? '',
    tags: awal.tags.join(', '),
  })
  const [tambahan, setTambahan] = useState<Record<string, string>>({ ...awal.tambahan })
  const [ikon, setIkon] = useState(awal.ikon)
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const ubah = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  const ubahTambahan = (kunci: string, nilai: string) =>
    setTambahan((p) => ({ ...p, [kunci]: nilai }))

  const umum = medanUmum(kategori)

  /* ada isian yang belum disimpan? bandingkan dengan nilai awal */
  const kotor = useMemo(() => {
    const asal = awal.tambahan ?? {}
    const semua = new Set([...Object.keys(asal), ...Object.keys(tambahan)])
    for (const k of semua) {
      if ((asal[k] ?? '') !== (tambahan[k] ?? '')) return true
    }
    return (
      kategori !== (awal.kategori || 'login') ||
      f.brankas !== (awal.brankas || brankasList[0] || '') ||
      f.judul !== awal.judul ||
      f.email !== (awal.email ?? '') ||
      f.sandi !== (awal.sandi ?? '') ||
      f.domain !== awal.domain.join(', ') ||
      f.catatan !== (awal.catatan ?? '') ||
      f.totp !== (awal.totp ?? '') ||
      f.tags !== awal.tags.join(', ') ||
      ikon !== awal.ikon
    )
  }, [kategori, f, tambahan, ikon, awal, brankasList])

  useEffect(() => {
    onKotor?.(kotor)
  }, [kotor, onKotor])

  const pilihIkon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0]
    if (!berkas) return
    try {
      setIkon(await bacaIkon(berkas))
      setGalat('')
    } catch (err) {
      setGalat(err instanceof Error ? err.message : t('form.gagal.gambar'))
    } finally {
      e.target.value = ''
    }
  }

  return (
    <form
      className="form-grid"
      aria-hidden={nonaktif ? true : undefined}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!f.judul.trim()) {
          setGalat('Judul belum diisi.')
          return
        }
        if (kategori === 'login' && !f.email.trim()) {
          setGalat('Email wajib diisi untuk Login.')
          return
        }
        const kurang = medanKategori(kategori).filter(
          (m) => m.wajib && !(tambahan[m.kunci] ?? '').trim(),
        )
        if (kurang.length) {
          setGalat(`Wajib diisi: ${kurang.map((m) => m.label).join(', ')}`)
          return
        }
        setSibuk(true)
        setGalat('')
        try {
          await onSimpan({
            ...awal,
            kategori,
            brankas: f.brankas,
            judul: f.judul.trim(),
            email: f.email.trim() || null,
            sandi: f.sandi || null,
            domain: pecahDaftar(f.domain),
            catatan: f.catatan.trim() || null,
            totp: f.totp.trim() || null,
            tags: pecahDaftar(f.tags),
            tambahan,
            ikon,
          })
        } catch (err) {
          setGalat(jb.pesanError(err))
        } finally {
          setSibuk(false)
        }
      }}
    >
      <label className="label">{t('form.brankas')}</label>
      <select
        className="input"
        value={f.brankas}
        onChange={(e) => setF((p) => ({ ...p, brankas: e.target.value }))}
      >
        {brankasList.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </select>

      <label className="label">{t('form.jenis')}</label>
      <select className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
        {KATEGORI.map((k) => (
          <option key={k.id} value={k.id}>
            {k.nama}
          </option>
        ))}
      </select>

      <label className="label">{t('form.judul')}</label>
      <input
        className="input"
        autoFocus
        value={f.judul}
        onChange={ubah('judul')}
        placeholder="mis. GitHub"
      />

      {(umum.has('pengguna') || umum.has('email')) && (
        <>
          <label className="label">{t('form.pengguna')}</label>
          <input
            className="input"
            value={f.email}
            onChange={ubah('email')}
            placeholder="nama@contoh.id"
          />
        </>
      )}

      {kategori === 'katasandi' && (
        <GeneratorSandi onHasil={(sandi) => setF((p) => ({ ...p, sandi }))} />
      )}

      {umum.has('sandi') && (
        <>
          <label className="label">{t('form.sandi')}</label>
          <input
            className="input mono"
            value={f.sandi}
            onChange={ubah('sandi')}
            placeholder="boleh dikosongkan"
          />
        </>
      )}

      {/* isian khas jenis item, dikelompokkan per bagian */}
      {[...new Set(medanKategori(kategori).map((m) => m.bagian ?? ''))].map((bagian) => (
        <div key={bagian || 'utama'} className="medan-bagian">
          {bagian && <h4 className="judul-bagian-form">{bagian}</h4>}
          {medanKategori(kategori)
            .filter((m) => (m.bagian ?? '') === bagian)
            .map((m) => (
              <div key={m.kunci} className="medan-satu">
                <label className="label">
                  {m.label}
                  {m.wajib && <span className="tanda-wajib"> *</span>}
                </label>
                {m.panjang ? (
                  <textarea
                    className="input area-panjang"
                    rows={4}
                    value={tambahan[m.kunci] ?? ''}
                    onChange={(e) => ubahTambahan(m.kunci, e.target.value)}
                    placeholder={m.placeholder}
                  />
                ) : (
                  <input
                    className="input"
                    type={m.rahasia ? 'password' : (m.jenis ?? 'text')}
                    value={tambahan[m.kunci] ?? ''}
                    onChange={(e) => ubahTambahan(m.kunci, e.target.value)}
                    placeholder={m.placeholder}
                  />
                )}
              </div>
            ))}
        </div>
      ))}

      {umum.has('situs') && (
        <>
          <label className="label">{t('form.situs')}</label>
          <input
            className="input"
            value={f.domain}
            onChange={ubah('domain')}
            placeholder="github.com, gist.github.com"
          />
        </>
      )}

      {umum.has('seed') && (
        <>
          <label className="label">{t('form.seed')}</label>
          <input
            className="input mono"
            value={f.totp}
            onChange={ubah('totp')}
            placeholder="JBSWY3DPEHPK3PXP"
          />
        </>
      )}

      <LampiranMedan nilai={tambahan['lampiran']} onChange={(json) => ubahTambahan('lampiran', json)} />

      <label className="label">{t('form.catatan')}</label>
      <input className="input" value={f.catatan} onChange={ubah('catatan')} />

      <label className="label">{t('form.tag')}</label>
      <input className="input" value={f.tags} onChange={ubah('tags')} placeholder="kerja, kode" />

      <label className="label">{t('form.ikon')}</label>
      <div className="ikon-baris">
        <Tile kategori={kategori} ikon={ikon} domain={pecahDaftar(f.domain)[0]} />
        <div style={{ display: 'grid', gap: 4 }}>
          <label className="btn btn-sekunder" style={{ cursor: 'pointer' }}>
            <Ikon ikon={IKON.tambah} size={13} /> {t('form.unggah.ikon')}
            <input type="file" accept="image/*" onChange={pilihIkon} style={{ display: 'none' }} />
          </label>
          {ikon && (
            <button type="button" className="btn btn-sekunder" onClick={() => setIkon('')}>
              {t('form.favicon')}
            </button>
          )}
        </div>
        <span className="label" style={{ maxWidth: 210 }}>
          {t('form.ikon.ket')}
        </span>
      </div>

      {galat && (
        <p className="form-galat" key={galat} role="alert">
          {galat}
        </p>
      )}

      <div className="kaki-form">
        <button type="button" className="btn btn-sekunder" onClick={onTutup}>
          {t('umum.batal')}
        </button>
        <button className="btn btn-utama" type="submit" disabled={sibuk || !f.judul.trim()}>
          {sibuk ? t('umum.menyimpan') : t('umum.simpan')}
        </button>
      </div>
    </form>
  )
}

/** Nama kategori untuk kepala kartu. */
export function judulKategori(kategori: string) {
  return cariKategori(kategori)?.nama ?? kategori
}
