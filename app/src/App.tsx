import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ikon, IKON } from './components/Ikon'
import { KATEGORI, cariKategori } from './data/kategori'
import { ITEM_DEMO, sisaDetik, totpTiruan } from './data/contoh'
import * as jb from './jembatan'

type Item = jb.Item

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** "2026-11-28" → "28 Nov 2026" (tanggal dari Rust selalu ISO). */
function tanggalIndo(iso: string): string {
  const bagian = iso.trim().split('-')
  if (bagian.length !== 3) return iso || "—"
  const [y, m, d] = bagian
  const bulan = BULAN[Number(m) - 1]
  if (!bulan) return iso || "—"
  return `${Number(d)} ${bulan} ${y}`
}

const WARNA_PIL = [
  { bg: '#E0F2FE', fg: '#1D4ED8', dot: '#2563EB' },
  { bg: '#EDE9FE', fg: '#6D28D9', dot: '#7C3AED' },
  { bg: '#DCFCE7', fg: '#047857', dot: '#059669' },
  { bg: '#FEF3C7', fg: '#B45309', dot: '#D97706' },
]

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

/* ---------- gerbang ---------- */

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
      <div className="merek" style={{ marginBottom: 6 }}>
        <span className="tanda">
          <Ikon path={IKON.simpul} size={16} />
        </span>
        SIMPUL
      </div>
      <p className="sub">
        {mode === 'buat'
          ? 'Buat brankas baru. Kata sandi ini tidak bisa dipulihkan siapa pun.'
          : 'Terenkripsi ujung ke ujung · tidak ada data yang dikirim'}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (cocok && !sibuk) onKirim(sandi)
        }}
      >
        <input
          className="input"
          type="password"
          autoFocus
          placeholder="Kata sandi utama"
          value={sandi}
          onChange={(e) => setSandi(e.target.value)}
        />
        {mode === 'buat' && (
          <input
            className="input"
            type="password"
            placeholder="Ulangi kata sandi"
            value={ulang}
            onChange={(e) => setUlang(e.target.value)}
          />
        )}
        <button className="btn btn-utama" type="submit" disabled={!cocok || sibuk}>
          {sibuk ? 'Memproses…' : mode === 'buat' ? 'Buat brankas' : 'Buka brankas'}
        </button>
      </form>
      {mode === 'buat' && (
        <p className="sub">Minimal 10 karakter. Empat sampai enam kata lebih kuat daripada satu kata rumit.</p>
      )}
      {galat && (
        <p className="sub" style={{ color: 'var(--bahaya)' }}>
          {galat}
        </p>
      )}
      {!jb.DI_TAURI && <p className="sub">Mode contoh di browser — data tidak disimpan.</p>}
    </div>
  )
}

/* ---------- form item ---------- */

function FormItem({
  awal,
  brankasList,
  onTutup,
  onSimpan,
}: {
  awal: Item
  brankasList: string[]
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
}) {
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
                domain: f.domain
                  .split(',')
                  .map((d) => d.trim())
                  .filter(Boolean),
                catatan: f.catatan.trim() || null,
                totp: f.totp.trim() || null,
                tags: f.tags
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean),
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

/* ---------- pilih brankas ---------- */

function PilihBrankas({
  judul,
  daftar,
  onTutup,
  onPilih,
}: {
  judul: string
  daftar: string[]
  onTutup: () => void
  onPilih: (nama: string) => void
}) {
  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <h3>{judul}</h3>
        {daftar.length === 0 ? (
          <p className="label">Belum ada brankas.</p>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            {daftar.map((b) => (
              <button key={b} className="nav-item" onClick={() => onPilih(b)}>
                <span className="ikon-kat">
                  <Ikon path={IKON.pindah} size={16} />
                </span>
                {b}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- panel detail ---------- */

function Tile({ kategori, judul, besar }: { kategori: string; judul: string; besar?: boolean }) {
  const k = cariKategori(kategori)
  return (
    <span
      className={besar ? 'tile-besar' : 'tile'}
      style={{
        background: k?.latar ?? '#EFF6FF',
        color: k?.warna ?? '#2563EB',
        width: besar ? 44 : undefined,
        height: besar ? 44 : undefined,
      }}
    >
      <Ikon path={k?.ikon ?? IKON.simpul} size={besar ? 22 : 16} />
    </span>
  )
}

function Detail({
  item,
  kode,
  sisa,
  idBrankas,
  onSunting,
  onHapus,
  onSemat,
  onGandakan,
  onPindah,
  onTag,
}: {
  item: Item | null
  kode: string | null
  sisa: number
  idBrankas: string
  onSunting: () => void
  onHapus: () => void
  onSemat: () => void
  onGandakan: () => void
  onPindah: () => void
  onTag: () => void
}) {
  const [menu, setMenu] = useState(false)
  const [tampilSandi, setTampilSandi] = useState(false)
  const [infoBuka, setInfoBuka] = useState(true)

  useEffect(() => {
    setTampilSandi(false)
    setMenu(false)
  }, [item?.id])

  useEffect(() => {
    if (!tampilSandi) return
    const t = setTimeout(() => setTampilSandi(false), 30000)
    return () => clearTimeout(t)
  }, [tampilSandi])

  if (!item) {
    return <div className="kosong-panel">Pilih satu item untuk melihat detail</div>
  }

  const salin = (teks: string) => navigator.clipboard?.writeText(teks)
  const domainUtama = item.domain[0] ?? ''

  return (
    <div className="detail">
      <div className="detail-kepala">
        <Tile kategori={item.kategori} judul={item.judul} besar />
        <div style={{ minWidth: 0 }}>
          <h2>{item.judul}</h2>
          <div className="sub-baris">
            {domainUtama && (
              <span>
                <Ikon path={IKON.dunia} size={13} />
                {domainUtama}
              </span>
            )}
            <span>
              <Ikon path={IKON.pindah} size={13} />
              {item.brankas || 'tanpa brankas'}
            </span>
            <span>
              <Ikon path={IKON.kunci} size={13} />
              Lokal · terenkripsi
            </span>
            {item.semat && (
              <span style={{ color: 'var(--aksen)' }}>
                <Ikon path={IKON.bintang} size={13} />
                Disematkan
              </span>
            )}
          </div>
        </div>

        <div className="tombol-baris">
          <button className="btn btn-sekunder" onClick={onSunting}>
            <Ikon path={IKON.pensil} size={14} /> Sunting
          </button>
          <button
            className="btn-ikon"
            title="Bagikan — belum ada di versi ini"
            disabled
            style={{ opacity: 0.45 }}
          >
            <Ikon path={IKON.bagikan} size={16} />
          </button>
          <button className="btn-ikon" onClick={() => setMenu((v) => !v)} aria-label="Menu lain">
            <Ikon path={IKON.titik3} size={16} tebal={2.5} />
          </button>

          {menu && (
            <div className="menu">
              <button onClick={() => { setMenu(false); onPindah() }}>
                <Ikon path={IKON.pindah} size={15} /> Pindahkan ke brankas lain
              </button>
              <button onClick={() => { setMenu(false); onGandakan() }}>
                <Ikon path={IKON.duplikat} size={15} /> Gandakan
              </button>
              <button disabled title="Butuh ekstensi peramban — belum ada">
                <Ikon path={IKON.tautan} size={15} /> Tulis otomatis
              </button>
              <button onClick={() => { setMenu(false); onSemat() }}>
                <Ikon path={IKON.bintang} size={15} /> {item.semat ? 'Lepas sematan' : 'Sematkan item'}
              </button>
              <hr />
              <button className="bahaya" onClick={() => { setMenu(false); onHapus() }}>
                <Ikon path={IKON.sampah} size={15} /> Pindahkan ke Sampah
              </button>
              <button disabled title="Pemantauan kebocoran belum ada">
                <Ikon path={IKON.mata} size={15} /> Kecualikan dari pemantauan
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="kartu">
        <div className="field">
          <span className="ikon-field">
            <Ikon path={IKON.surat} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">Nama pengguna{domainUtama ? ` • ${domainUtama}` : ''}</div>
            {item.email ? (
              <div className="nilai">
                {item.email}
                <span className="aksi-field">
                  <button className="btn-ikon" onClick={() => salin(item.email!)} aria-label="Salin nama pengguna">
                    <Ikon path={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            ) : (
              <div className="nilai kosong">Tidak ada</div>
            )}
          </div>
        </div>

        <div className="field">
          <span className="ikon-field">
            <Ikon path={IKON.kunciKecil} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">Kata sandi</div>
            {item.sandi ? (
              <div className="nilai mono">
                {tampilSandi ? item.sandi : '••••••••••'}
                <span className="aksi-field">
                  <button
                    className="btn-ikon"
                    onClick={() => setTampilSandi((v) => !v)}
                    aria-label="Tampilkan sandi"
                  >
                    <Ikon path={IKON.mata} size={15} />
                  </button>
                  <button className="btn-ikon" onClick={() => salin(item.sandi!)} aria-label="Salin sandi">
                    <Ikon path={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            ) : (
              <div className="nilai kosong">Tidak ada</div>
            )}
          </div>
        </div>

        <div className="field">
          <span className="ikon-field">
            <Ikon path={IKON.dunia} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">Situs web</div>
            {item.domain.length ? (
              <div>
                {item.domain.map((d) => {
                  const url = d.includes('://') ? d : `https://${d}`
                  return (
                    <div key={d} className="situs-baris">
                      <span className="nilai" style={{ fontSize: 14 }}>
                        {url}
                      </span>
                      <button
                        className="btn-ikon"
                        onClick={() => salin(url)}
                        aria-label={`Salin ${url}`}
                        style={{ marginLeft: 'auto' }}
                      >
                        <Ikon path={IKON.salin} size={15} />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="nilai kosong">Tidak ada</div>
            )}
          </div>
        </div>

        {item.totp && (
          <div className="field">
            <span className="ikon-field">
              <Ikon path={IKON.jam} size={17} />
            </span>
            <div className="isi-field">
              <div className="label">2FA / TOTP</div>
              <div className="nilai">
                <span className="mono" style={{ fontSize: 17, letterSpacing: '0.06em' }}>
                  {kode ? `${kode.slice(0, 3)} ${kode.slice(3)}` : '— — —'}
                </span>
                <span style={{ fontSize: 11.5, color: 'var(--teks-3)' }}>{sisa}s</span>
                <span className="aksi-field">
                  <button
                    className="btn-ikon"
                    onClick={() => kode && salin(kode)}
                    aria-label="Salin kode 2FA"
                  >
                    <Ikon path={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            </div>
          </div>
        )}

        <div className="field">
          <span className="ikon-field">
            <Ikon path={IKON.dokumen} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">Catatan</div>
            {item.catatan ? (
              <div className="kotak-catatan">{item.catatan}</div>
            ) : (
              <div className="nilai kosong">Tidak ada</div>
            )}
          </div>
        </div>
      </div>

      <div className="kartu">
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon path={IKON.tautan} size={14} /> Pengisian otomatis terakhir
          </span>
          <span className="nilai-meta">Tidak pernah</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon path={IKON.pensil} size={14} /> Terakhir diubah
          </span>
          <span className="nilai-meta ada">{tanggalIndo(item.diubah)}</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon path={IKON.kilat} size={14} /> Dibuat
          </span>
          <span className="nilai-meta ada">{tanggalIndo(item.dibuat)}</span>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon path={IKON.tag} size={15} /> Tag Node
          <span className="kanan">{item.tags.length} Terhubung</span>
        </h4>
        <div className="pil-baris">
          {item.tags.map((t, i) => {
            const w = WARNA_PIL[i % WARNA_PIL.length]
            return (
              <span key={t} className="pil" style={{ background: w.bg, color: w.fg }}>
                <span className="dot" style={{ background: w.dot }} />
                {t}
              </span>
            )
          })}
          <button className="pil pil-tambah" onClick={onTag}>
            <Ikon path={IKON.tambah} size={12} /> Tambah Tag
          </button>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon path={IKON.info} size={15} /> Info selengkapnya
          <button
            className="kanan"
            onClick={() => setInfoBuka((v) => !v)}
            style={{ background: 'none' }}
            aria-label={infoBuka ? 'Tutup info' : 'Buka info'}
          >
            <Ikon path={IKON.panah} size={14} />
          </button>
        </h4>
        {infoBuka && (
          <>
            <div className="baris-meta">
              <span className="label-meta">Dimodifikasi</span>
              <span className="nilai-meta ada">{item.ubah_kali} kali</span>
            </div>
            <div style={{ paddingTop: 8 }}>
              <div className="label">ID Item</div>
              <div className="id-mono" title={item.id}>
                {item.id || '—'}
              </div>
            </div>
            <div style={{ paddingTop: 8 }}>
              <div className="label">ID Brankas</div>
              <div className="id-mono" title={idBrankas}>
                {idBrankas || '—'}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/* ---------- aplikasi ---------- */

export default function App() {
  const [splash, setSplash] = useState<'tampil' | 'keluar' | 'selesai'>('tampil')
  const [gerbang, setGerbang] = useState<'buat' | 'buka' | null>('buka')
  const [items, setItems] = useState<Item[]>([])
  const [idBrankas, setIdBrankas] = useState('')
  const [brankasAktif, setBrankasAktif] = useState<string | null>(null)
  const [brankasList, setBrankasList] = useState<string[]>([])
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [urutNaik, setUrutNaik] = useState(true)
  const [form, setForm] = useState<Item | null>(null)
  const [pindah, setPindah] = useState<Item | null>(null)
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [kode, setKode] = useState<string | null>(null)
  const [sisa, setSisa] = useState(sisaDetik())

  useEffect(() => {
    const a = setTimeout(() => setSplash('keluar'), 600)
    const b = setTimeout(() => setSplash('selesai'), 760)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])

  const muat = useCallback(async () => {
    if (jb.DI_TAURI) {
      const [isi, br, st] = await Promise.all([
        jb.daftarItem(),
        jb.daftarBrankas(),
        jb.statusVault(),
      ])
      setItems(isi)
      setBrankasList(br)
      setIdBrankas(st.id_brankas)
    } else {
      setItems(ITEM_DEMO)
      setBrankasList([...new Set(ITEM_DEMO.map((i) => i.brankas))])
      setIdBrankas('demo-brankas-0000')
    }
  }, [])

  useEffect(() => {
    if (!jb.DI_TAURI) return
    jb.statusVault()
      .then((s) => {
        setIdBrankas(s.id_brankas)
        setGerbang(s.terbuka ? null : s.ada_file ? 'buka' : 'buat')
      })
      .catch(() => setGerbang('buat'))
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
    const cocok = items.filter((i) => {
      if (brankasAktif && i.brankas !== brankasAktif) return false
      if (!q) return true
      return (
        i.judul.toLowerCase().includes(q) ||
        (i.email ?? '').toLowerCase().includes(q) ||
        i.domain.some((d) => d.toLowerCase().includes(q))
      )
    })
    return cocok.sort((a, b) =>
      urutNaik ? a.judul.localeCompare(b.judul) : b.judul.localeCompare(a.judul),
    )
  }, [items, brankasAktif, cari, urutNaik])

  const sematan = items.filter((i) => i.semat)
  const jumlahBrankas = (nama: string) => items.filter((i) => i.brankas === nama).length

  const brankasBaru = async () => {
    const nama = window.prompt('Nama brankas baru (mis. Game, Kerja)')
    if (!nama?.trim()) return
    try {
      if (jb.DI_TAURI) setBrankasList(await jb.buatBrankas(nama.trim()))
      else {
        const bersih = nama.trim()
        if (!brankasList.some((b) => b.toLowerCase() === bersih.toLowerCase())) {
          setBrankasList((p) => [...p, bersih])
        }
      }
    } catch (e) {
      window.alert(jb.pesanError(e))
    }
  }

  const simpanItem = async (item: Item) => {
    if (jb.DI_TAURI) {
      if (item.id) await jb.ubahItem(item.id, item)
      else await jb.tambahItem(item)
      await muat()
    } else {
      setItems((p) =>
        item.id
          ? p.map((x) => (x.id === item.id ? item : x))
          : [...p, { ...item, id: String(Date.now()), dibuat: '2026-11-28', diubah: '2026-11-28' }],
      )
    }
    setForm(null)
  }

  const buang = async (item: Item) => {
    if (!window.confirm(`Pindahkan "${item.judul}" ke Sampah? Tidak bisa dibatalkan.`)) return
    if (jb.DI_TAURI) {
      await jb.hapusItem(item.id)
      setDipilih(null)
      await muat()
    } else {
      setItems((p) => p.filter((x) => x.id !== item.id))
    }
  }

  const sematkan = async (item: Item) => {
    const baru = { ...item, semat: !item.semat }
    if (jb.DI_TAURI) {
      await jb.ubahItem(item.id, baru)
      await muat()
    } else {
      setItems((p) => p.map((x) => (x.id === item.id ? baru : x)))
    }
  }

  const gandakan = async (item: Item) => {
    const salinan: Item = {
      ...item,
      id: '',
      judul: `${item.judul} (salinan)`,
      ubah_kali: 0,
      semat: false,
    }
    if (jb.DI_TAURI) {
      await jb.tambahItem(salinan)
      await muat()
    } else {
      setItems((p) => [...p, { ...salinan, id: String(Date.now()) }])
    }
  }

  const tambahTag = async (item: Item) => {
    const nama = window.prompt('Nama tag baru')
    if (!nama?.trim()) return
    const baru = { ...item, tags: [...item.tags, nama.trim()] }
    if (jb.DI_TAURI) {
      await jb.ubahItem(item.id, baru)
      await muat()
    } else {
      setItems((p) => p.map((x) => (x.id === item.id ? baru : x)))
    }
  }

  const pindahkan = async (item: Item, brankas: string) => {
    const baru = { ...item, brankas }
    if (jb.DI_TAURI) {
      await jb.ubahItem(item.id, baru)
      await muat()
    } else {
      setItems((p) => p.map((x) => (x.id === item.id ? baru : x)))
    }
    setPindah(null)
  }

  if (splash !== 'selesai') return <Splash keluar={splash === 'keluar'} />
  if (gerbang !== null)
    return <Gerbang mode={gerbang} onKirim={kirimGerbang} galat={galat} sibuk={sibuk} key={gerbang} />

  return (
    <div className="jendela">
      <header className="header">
        <div className="merek">
          <span className="tanda">
            <Ikon path={IKON.simpul} size={15} />
          </span>
          SIMPUL
        </div>

        <div className="cari">
          <span className="kaca">
            <Ikon path={IKON.cari} size={15} />
          </span>
          <input
            className="input"
            placeholder="Cari di semua item…"
            value={cari}
            onChange={(e) => setCari(e.target.value)}
          />
          <span className="pintasan">Ctrl K</span>
        </div>

        <div className="aksi">
          <button className="btn btn-sekunder" disabled title="Mode node menyusul" style={{ opacity: 0.55 }}>
            <Ikon path={IKON.grid} size={14} /> Tampilan Node
          </button>
          <button
            className="btn btn-utama"
            onClick={async () => {
              if (brankasList.length === 0) {
                await brankasBaru()
                return
              }
              setForm(jb.itemKosong('login', brankasAktif ?? brankasList[0]))
            }}
          >
            <Ikon path={IKON.tambah} size={14} /> Buat
          </button>
        </div>
      </header>

      <div className="isi">
        <nav className="sidebar">
          <div className="judul-bagian">
            BRANKAS
            <button
              className="btn-ikon"
              style={{ width: 22, height: 22 }}
              onClick={() => void brankasBaru()}
              title="Brankas baru"
            >
              <Ikon path={IKON.tambah} size={13} />
            </button>
          </div>

          <div className="daftar-nav">
            <button
              className={'nav-item' + (brankasAktif === null ? ' aktif' : '')}
              onClick={() => setBrankasAktif(null)}
            >
              <span className="ikon-kat">
                <Ikon path={IKON.simpul} size={16} />
              </span>
              Semua item
              <span className="jumlah">{items.length}</span>
            </button>

            {brankasList.map((b) => (
              <button
                key={b}
                className={'nav-item' + (brankasAktif === b ? ' aktif' : '')}
                onClick={() => setBrankasAktif(b)}
              >
                <span className="ikon-kat">
                  <Ikon path={IKON.pindah} size={16} />
                </span>
                {b}
                <span className="jumlah">{jumlahBrankas(b) || ''}</span>
              </button>
            ))}

            {brankasList.length === 0 && (
              <div className="kosong" style={{ padding: '10px 8px', fontSize: 12 }}>
                Belum ada brankas. Tekan + di atas untuk membuat yang pertama.
              </div>
            )}
          </div>

          <div className="kaki-sidebar">
            <button className="nav-item" disabled title="Belum ada di versi ini" style={{ opacity: 0.6 }}>
              <span className="ikon-kat">
                <Ikon path={IKON.monitor} size={16} />
              </span>
              SIMPUL Monitor
            </button>
            <button
              className="nav-item"
              onClick={async () => {
                if (jb.DI_TAURI) await jb.kunciVault()
                setItems([])
                setGerbang('buka')
              }}
            >
              <span className="ikon-kat">
                <Ikon path={IKON.kunci} size={16} />
              </span>
              Kunci SIMPUL
            </button>
            <button className="nav-item" disabled title="Aplikasi Android belum dibangun" style={{ opacity: 0.6 }}>
              <span className="ikon-kat">
                <Ikon path={IKON.ponsel} size={16} />
              </span>
              Dapatkan aplikasi seluler
              <span className="jumlah">
                <Ikon path={IKON.panah} size={13} />
              </span>
            </button>

            <div className="akun">
              <span className="avatar">U</span>
              <span className="siapa">
                <div className="nama-akun">Brankas lokal</div>
                <div className="paket">
                  <Ikon path={IKON.bintang} size={11} /> Tanpa akun · tanpa awan
                </div>
              </span>
              <button className="btn-ikon" disabled style={{ marginLeft: 'auto' }} title="Setelan menyusul">
                <Ikon path={IKON.gerigi} size={15} />
              </button>
            </div>
          </div>
        </nav>

        <section className="daftar">
          <div className="kepala-daftar">
            <h3>DISEMATKAN ({sematan.length})</h3>
            {sematan.length > 0 ? (
              <div className="chip-baris">
                {sematan.map((s) => (
                  <button key={s.id} className="chip" onClick={() => setDipilih(s.id)}>
                    <Ikon path={IKON.bintang} size={11} /> {s.judul}
                  </button>
                ))}
              </div>
            ) : (
              <div className="chip-baris">
                <span className="chip" style={{ background: 'transparent', color: 'var(--teks-3)' }}>
                  Belum ada item disematkan
                </span>
              </div>
            )}
          </div>

          <div className="kontrol">
            <button>
              <Ikon path={IKON.grid} size={14} /> Semua
            </button>
            <button onClick={() => setUrutNaik((v) => !v)} title="Balik urutan">
              <Ikon path={IKON.urut} size={14} /> {urutNaik ? 'A-Z' : 'Z-A'}
            </button>
            <button className="kanan" disabled title="Pilih banyak item belum ada">
              <Ikon path={IKON.centang} size={14} /> Pilih beberapa
            </button>
          </div>

          <div className="daftar-isi">
            {daftar.map((i) => (
              <button
                key={i.id}
                className={'baris' + (itemAktif?.id === i.id ? ' aktif' : '')}
                onClick={() => setDipilih(i.id)}
              >
                <Tile kategori={i.kategori} judul={i.judul} />
                <span className="teks">
                  <div className="nama">
                    {i.semat && <Ikon path={IKON.bintang} size={12} />}
                    {i.judul}
                  </div>
                  <div className="meta">{i.email || i.domain[0] || cariKategori(i.kategori)?.nama}</div>
                </span>
                {itemAktif?.id === i.id && <span className="titik" />}
              </button>
            ))}

            {daftar.length === 0 && (
              <div className="kosong">
                {items.length === 0
                  ? 'Brankas masih kosong. Tekan Buat untuk menambah item pertama.'
                  : 'Tidak ada item yang cocok dengan pencarian.'}
              </div>
            )}
          </div>
        </section>

        <Detail
          item={itemAktif}
          kode={kode}
          sisa={sisa}
          idBrankas={idBrankas}
          onSunting={() => itemAktif && setForm(itemAktif)}
          onHapus={() => itemAktif && void buang(itemAktif)}
          onSemat={() => itemAktif && void sematkan(itemAktif)}
          onGandakan={() => itemAktif && void gandakan(itemAktif)}
          onPindah={() => itemAktif && setPindah(itemAktif)}
          onTag={() => itemAktif && void tambahTag(itemAktif)}
        />
      </div>

      {form && (
        <FormItem
          awal={form}
          brankasList={brankasList}
          onTutup={() => setForm(null)}
          onSimpan={simpanItem}
        />
      )}

      {pindah && (
        <PilihBrankas
          judul={`Pindahkan "${pindah.judul}" ke brankas`}
          daftar={brankasList}
          onTutup={() => setPindah(null)}
          onPilih={(b) => void pindahkan(pindah, b)}
        />
      )}
    </div>
  )
}