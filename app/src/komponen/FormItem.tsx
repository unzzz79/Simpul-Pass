import { useState } from 'react'
import { KATEGORI, cariKategori } from '../data/kategori'
import type { Item } from '../hook/useVault'
import * as jb from '../jembatan'
import { pecahDaftar } from '../lib/format'

type Props = {
  awal: Item
  brankasList: string[]
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
}

/** Modal tambah/sunting item. Satu form untuk dua keperluan. */
export function FormItem({ awal, brankasList, onTutup, onSimpan }: Props) {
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
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const ubah = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  const kategoriNama = cariKategori(awal.kategori)?.nama ?? awal.kategori

  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>{awal.id ? 'Sunting item' : `Item baru · ${kategoriNama}`}</h3>
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault()
            if (!f.judul.trim()) return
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
              })
            } catch (err) {
              setGalat(jb.pesanError(err))
            } finally {
              setSibuk(false)
            }
          }}
        >
          <label className="label">Brankas</label>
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

          <label className="label">Jenis item</label>
          <select className="input" value={kategori} onChange={(e) => setKategori(e.target.value)}>
            {KATEGORI.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>

          <label className="label">Judul</label>
          <input className="input" autoFocus value={f.judul} onChange={ubah('judul')} placeholder="mis. GitHub" />

          <label className="label">Email / pengguna</label>
          <input className="input" value={f.email} onChange={ubah('email')} placeholder="nama@contoh.id" />

          <label className="label">Kata sandi</label>
          <input className="input mono" value={f.sandi} onChange={ubah('sandi')} placeholder="boleh dikosongkan" />

          <label className="label">Situs web (pisahkan dengan koma)</label>
          <input
            className="input"
            value={f.domain}
            onChange={ubah('domain')}
            placeholder="github.com, gist.github.com"
          />

          <label className="label">Seed 2FA (base32, opsional)</label>
          <input className="input mono" value={f.totp} onChange={ubah('totp')} placeholder="JBSWY3DPEHPK3PXP" />

          <label className="label">Catatan</label>
          <input className="input" value={f.catatan} onChange={ubah('catatan')} />

          <label className="label">Tag (pisahkan dengan koma)</label>
          <input className="input" value={f.tags} onChange={ubah('tags')} placeholder="kerja, kode" />

          {galat && <p style={{ color: 'var(--bahaya)', fontSize: 12, margin: 0 }}>{galat}</p>}

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 6 }}>
            <button type="button" className="btn btn-sekunder" onClick={onTutup}>
              Batal
            </button>
            <button className="btn btn-utama" type="submit" disabled={sibuk || !f.judul.trim()}>
              {sibuk ? 'Menyimpan…' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
