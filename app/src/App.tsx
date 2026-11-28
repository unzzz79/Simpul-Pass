import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ikon, IKON } from './components/Ikon'
import { KATEGORI, cariKategori } from './data/kategori'
import { ITEM as ITEM_DEMO, sisaDetik, totpTiruan } from './data/contoh'
import * as jb from './jembatan'

type Item = jb.Item

/* ---------- splash ---------- */

function Splash({ keluar }: { keluar: boolean }) {
  return (
    <div className={'splash' + (keluar ? ' keluar' : '')}>
      <div className="tanda">
        <Ikon path={IKON.simpul} size={26} />
      </div>
      <div className="nama">SIMPUL</div>
    </div>
  )
}

/* ---------- gerbang: buat / buka vault ---------- */

function Gerbang({
  mode,
  onKirim,
  galat,
  sibuk,
}: {
  mode: 'buat' | 'buka'
  onKirim: (sandi: string) => void
  galat: string
  sibuk: boolean
}) {
  const [sandi, setSandi] = useState('')
  const [ulang, setUlang] = useState('')
  const cocok = mode === 'buat' ? sandi.length >= 10 && sandi === ulang : sandi.length > 0

  return (
    <div className="buka">
      <h1>SIMPUL</h1>
      <p className="sub">
        {mode === 'buat'
          ? 'Buat vault baru. Kata sandi ini tidak bisa dipulihkan siapa pun.'
          : 'Terenkripsi ujung ke ujung · tidak ada data yang dikirim'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (cocok && !sibuk) onKirim(sandi)
        }}
      >
        <input
          className="input mono"
          type="password"
          autoFocus
          placeholder="Kata sandi utama"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />
        {mode === 'buat' && (
          <input
            className="input mono"
            type="password"
            placeholder="Ulangi kata sandi"
            value={ulang}
            onChange={(e) => setUlang(e.target.value)}
          />
        )}
        <button className="btn btn-utama" type="submit" disabled={!cocok || sibuk}>
          {sibuk ? 'Memproses…' : mode === 'buat' ? 'Buat vault' : 'Buka vault'}
        </button>
      </form>
      {mode === 'buat' && (
        <p className="sub">
          Minimal 10 karakter. Passphrase 4–6 kata lebih baik daripada satu kata rumit.
        </p>
      )}
      {galat && (
        <p className="sub" style={{ color: 'var(--bahaya)' }}>
          {galat}
        </p>
      )}
      {!jb.DI_TAURI && <p className="sub">Mode demo di browser — data contoh, tidak disimpan.</p>}
    </div>
  )
}

/* ---------- modal: pilih kategori lalu isi form ---------- */

const KOSONG = { judul: '', email: '', sandi: '', domain: '', catatan: '', totp: '', tags: '' }

function TambahItem({
  onTutup,
  onSimpan,
}: {
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
}) {
  const [kategori, setKategori] = useState<string | null>(null)
  const [f, setF] = useState({ ...KOSONG })
  const [sibuk, setSibuk] = useState(false)
  const [galat, setGalat] = useState('')

  const ubah = (k: keyof typeof KOSONG) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }))

  if (!kategori) {
    return (
      <div className="tirai" onClick={onTutup}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <h3>Pilih kategori</h3>
          <div className="grid-kategori">
            {KATEGORI.map((k) => (
              <button key={k.id} className="kartu-kategori" onClick={() => setKategori(k.id)}>
                <Ikon path={k.ikon} size={22} />
                {k.nama}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const kategoriNama = cariKategori(kategori)?.nama ?? kategori

  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
        <h3>Item baru · {kategoriNama}</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault()
            if (!f.judul.trim()) return
            setSibuk(true)
            setGalat('')
            try {
              await onSimpan({
                id: '',
                kategori,
                judul: f.judul.trim(),
                email: f.email.trim() || null,
                sandi: f.sandi || null,
                domain: f.domain
                  .split(',')
                  .map((d) => d.trim())
                  .filter(Boolean),
                catatan: f.catatan.trim() || null,
                tags: f.tags
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
                totp: f.totp.trim() || null,
                diubah: '',
              })
            } catch (err) {
              setGalat(jb.pesanError(err))
            } finally {
              setSibuk(false)
            }
          }}
          style={{ display: 'grid', gap: 10 }}
        >
          <label className="label">Judul</label>
          <input className="input" autoFocus value={f.judul} onChange={ubah('judul')} placeholder="mis. GitHub" />

          <label className="label">Email</label>
          <input className="input" value={f.email} onChange={ubah('email')} placeholder="nama@contoh.id" />

          <label className="label">Kata sandi</label>
          <input className="input mono" value={f.sandi} onChange={ubah('sandi')} placeholder="boleh dikosongkan" />

          <label className="label">Domain (pisahkan dengan koma)</label>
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

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 }}>
            <button type="button" className="btn btn-sekunder" onClick={() => setKategori(null)}>
              Kembali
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

/* ---------- detail ---------- */

function Detail({
  item,
  kode,
  sisa,
  onHapus,
}: {
  item: Item | null
  kode: string | null
  sisa: number
  onHapus: (item: Item) => Promise<void>
}) {
  const [tampilSandi, setTampilSandi] = useState(false)

  useEffect(() => {
    setTampilSandi(false)
  }, [item?.id])

  // sandi tersembunyi lagi setelah 30 detik (DESIGN.md 3.2)
  useEffect(() => {
    if (!tampilSandi) return
    const t = setTimeout(() => setTampilSandi(false), 30000)
    return () => clearTimeout(t)
  }, [tampilSandi])

  if (!item) return <div className="kosong-panel">Pilih satu akun untuk melihat detail</div>

  const kategori = cariKategori(item.kategori)
  const salin = (teks: string) => navigator.clipboard?.writeText(teks)

  return (
    <div className="detail">
      <div className="isi-detail">
        <div className="kepala">
          <div
            style={{
              width: 40,
              height: 40,
              display: 'grid',
              placeItems: 'center',
              background: 'var(--surface-2)',
              borderRadius: 10,
            }}
          >
            <Ikon path={kategori?.ikon ?? IKON.simpul} size={20} />
          </div>
          <div>
            <h2>{item.judul}</h2>
            <div className="jenis">{kategori?.nama}</div>
          </div>
        </div>

        {item.email && (
          <div className="field">
            <div className="label">Email</div>
            <div className="nilai">
              {item.email}
              <button className="btn-ikon" onClick={() => salin(item.email!)} aria-label="Salin email">
                <Ikon path={IKON.salin} />
              </button>
            </div>
          </div>
        )}

        <div className="field">
          <div className="label">Kata sandi</div>
          {item.sandi ? (
            <div className="nilai mono">
              {tampilSandi ? item.sandi : '••••••••'}
              <button className="btn-ikon" onClick={() => setTampilSandi((v) => !v)} aria-label="Tampilkan sandi">
                <Ikon path={IKON.mata} />
              </button>
              <button className="btn-ikon" onClick={() => salin(item.sandi!)} aria-label="Salin sandi">
                <Ikon path={IKON.salin} />
              </button>
            </div>
          ) : (
            <div className="nilai kosong">Item ini tidak menyimpan kata sandi</div>
          )}
        </div>

        {item.domain.length > 0 && (
          <div className="field">
            <div className="label">Domain</div>
            <div className="nilai">{item.domain.join(' · ')}</div>
          </div>
        )}

        {item.totp && kode && (
          <div className="field">
            <div className="label">2FA / TOTP</div>
            <div className="nilai">
              <span className="totp">
                {kode.slice(0, 3)} {kode.slice(3)}
              </span>
              <span className="sisa">{sisa}s</span>
              <button className="btn-ikon" onClick={() => salin(kode)} aria-label="Salin kode 2FA">
                <Ikon path={IKON.salin} />
              </button>
            </div>
          </div>
        )}

        {item.catatan && (
          <div className="field">
            <div className="label">Catatan</div>
            <div className="nilai">{item.catatan}</div>
          </div>
        )}

        {item.tags.length > 0 && (
          <div className="field">
            <div className="label">Tag node</div>
            <div className="nilai" style={{ gap: 8, flexWrap: 'wrap' }}>
              {item.tags.map((t) => (
                <span key={t} className="chip">
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {item.diubah && (
          <div className="field">
            <div className="label">Terakhir diubah</div>
            <div className="nilai" style={{ color: 'var(--teks-3)' }}>
              {item.diubah}
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 18 }}>
          <button
            className="btn btn-sekunder"
            style={{ color: 'var(--bahaya)' }}
            onClick={async () => {
              if (window.confirm(`Hapus "${item.judul}"? Tindakan ini tidak bisa dibatalkan.`)) {
                await onHapus(item)
              }
            }}
          >
            Hapus item
          </button>
        </div>
      </div>
    </div>
  )
}

/* ---------- aplikasi ---------- */

export default function App() {
  const [splash, setSplash] = useState<'tampil' | 'keluar' | 'selesai'>('tampil')
  const [gerbang, setGerbang] = useState<'buat' | 'buka' | null>('buka')
  const [items, setItems] = useState<Item[]>([])
  const [kategoriAktif, setKategoriAktif] = useState<string | null>(null)
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [modal, setModal] = useState(false)
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [kode, setKode] = useState<string | null>(null)
  const [sisa, setSisa] = useState(sisaDetik())

  // splash 600 ms lalu fade 160 ms (DESIGN.md 4.5)
  useEffect(() => {
    const a = setTimeout(() => setSplash('keluar'), 600)
    const b = setTimeout(() => setSplash('selesai'), 760)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])

  // tentukan gerbang: buat vault baru, buka, atau langsung masuk
  useEffect(() => {
    if (!jb.DI_TAURI) return
    jb.statusVault()
      .then((s) => setGerbang(s.terbuka ? null : s.ada_file ? 'buka' : 'buat'))
      .catch(() => setGerbang('buat'))
  }, [])

  const muat = useCallback(async () => {
    if (jb.DI_TAURI) setItems(await jb.daftarItem())
    else setItems(ITEM_DEMO as Item[])
  }, [])

  useEffect(() => {
    if (gerbang === null) void muat()
  }, [gerbang, muat])

  const kirimGerbang = async (sandi: string) => {
    setSibuk(true)
    setGalat('')
    try {
      if (jb.DI_TAURI) {
        if (gerbang === 'buat') await jb.buatVault(sandi)
        else await jb.bukaVault(sandi)
      }
      setGerbang(null)
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  const itemAktif = items.find((i) => i.id === dipilih) ?? items[0] ?? null

  // kode 2FA: dari Rust kalau di Tauri, tiruan kalau di browser
  useEffect(() => {
    let hidup = true
    const seed = itemAktif?.totp
    if (!seed) {
      setKode(null)
      return
    }
    const ambil = async () => {
      if (jb.DI_TAURI) {
        try {
          const r = await jb.kode2fa(seed)
          if (!hidup) return
          setKode(r.kode)
          setSisa(Number(r.sisa))
        } catch {
          if (hidup) setKode(null)
        }
      } else {
        setKode(totpTiruan(seed))
        setSisa(sisaDetik())
      }
    }
    void ambil()
    const t = setInterval(() => {
      setSisa((s) => {
        if (s <= 1) {
          void ambil()
          return 30
        }
        return s - 1
      })
    }, 1000)
    return () => {
      hidup = false
      clearInterval(t)
    }
  }, [itemAktif?.id, itemAktif?.totp])

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return items.filter((i) => {
      if (kategoriAktif && i.kategori !== kategoriAktif) return false
      if (!q) return true
      return (
        i.judul.toLowerCase().includes(q) ||
        (i.email ?? '').toLowerCase().includes(q) ||
        i.domain.some((d) => d.toLowerCase().includes(q))
      )
    })
  }, [items, kategoriAktif, cari])

  const jumlah = (id: string) => items.filter((i) => i.kategori === id).length

  if (splash !== 'selesai') return <Splash keluar={splash === 'keluar'} />
  if (gerbang !== null)
    return <Gerbang mode={gerbang} onKirim={kirimGerbang} galat={galat} sibuk={sibuk} key={gerbang} />

  return (
    <div className="jendela">
      <header className="header">
        <div className="merek">
          <Ikon path={IKON.simpul} size={16} />
          SIMPUL
        </div>
        <div className="cari">
          <input
            className="input"
            placeholder="Cari akun, email, atau domain…   (Ctrl+K)"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
        </div>
        <div className="mode" role="tablist" aria-label="Mode tampilan">
          <button className="aktif" role="tab" aria-selected="true">
            Daftar
          </button>
          <button title="Mode Node — desktop, fase 4" disabled style={{ opacity: 0.45 }}>
            Node
          </button>
        </div>
        <button
          className="btn btn-sekunder"
          onClick={async () => {
            if (jb.DI_TAURI) await jb.kunciVault()
            setItems([])
            setGerbang('buka')
          }}
        >
          Kunci
        </button>
        <button className="btn btn-utama" onClick={() => setModal(true)}>
          <Ikon path={IKON.tambah} size={14} /> Buat
        </button>
      </header>

      <div className="isi">
        <nav className="kategori">
          <div className="judul">Brankas</div>
          <button className={kategoriAktif === null ? 'aktif' : ''} onClick={() => setKategoriAktif(null)}>
            <Ikon path={IKON.simpul} /> Semua item <span className="jumlah">{items.length}</span>
          </button>
          <div className="judul">Kategori</div>
          {KATEGORI.map((k) => (
            <button
              key={k.id}
              className={kategoriAktif === k.id ? 'aktif' : ''}
              onClick={() => setKategoriAktif(k.id)}
            >
              <Ikon path={k.ikon} />
              {k.nama}
              <span className="jumlah">{jumlah(k.id) || ''}</span>
            </button>
          ))}
        </nav>

        <section className="daftar">
          <div className="atas">
            <span style={{ fontSize: 12, color: 'var(--teks-3)' }}>
              {daftar.length} item{kategoriAktif ? ` · ${cariKategori(kategoriAktif)?.nama}` : ''}
            </span>
          </div>
          {daftar.map((i) => (
            <button
              key={i.id}
              className={'baris' + (itemAktif?.id === i.id ? ' aktif' : '')}
              onClick={() => setDipilih(i.id)}
            >
              <span className="ikon">{i.judul.slice(0, 1).toUpperCase()}</span>
              <span className="teks">
                <div className="nama">{i.judul}</div>
                <div className="meta">{i.email ?? i.domain[0] ?? cariKategori(i.kategori)?.nama}</div>
              </span>
              <span className="titik aman" style={{ opacity: 0.3 }} />
            </button>
          ))}
          {daftar.length === 0 && (
            <div style={{ padding: 24, color: 'var(--teks-3)', fontSize: 13 }}>
              {items.length === 0 ? 'Belum ada item. Tekan Buat untuk menambah.' : 'Tidak ada yang cocok.'}
            </div>
          )}
        </section>

        <Detail
          item={itemAktif}
          kode={kode}
          sisa={sisa}
          onHapus={async (item) => {
            if (jb.DI_TAURI) {
              await jb.hapusItem(item.id)
              setDipilih(null)
              await muat()
            } else {
              setItems((p) => p.filter((x) => x.id !== item.id))
            }
          }}
        />
      </div>

      {modal && (
        <TambahItem
          onTutup={() => setModal(false)}
          onSimpan={async (item) => {
            if (jb.DI_TAURI) {
              await jb.tambahItem(item)
              await muat()
            } else {
              setItems((p) => [...p, { ...item, id: String(Date.now()), diubah: '2026-11-28' }])
            }
            setModal(false)
          }}
        />
      )}
    </div>
  )
}