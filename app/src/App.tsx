import { useEffect, useMemo, useState } from 'react'
import { Ikon, IKON } from './components/Ikon'
import { KATEGORI, cariKategori } from './data/kategori'
import { ITEM, sisaDetik, totpTiruan, type Item } from './data/contoh'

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

/* ---------- buka vault ---------- */

function BukaVault({ onBuka }: { onBuka: () => void }) {
  const [sandi, setSandi] = useState('')

  return (
    <div className="buka">
      <h1>SIMPUL</h1>
      <p className="sub">Terenkripsi ujung ke ujung · tidak ada data yang dikirim</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (sandi.trim()) onBuka()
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
        <button className="btn btn-utama" type="submit" disabled={!sandi.trim()}>
          Buka vault
        </button>
      </form>
      <p className="sub">Mode demo: kata sandi apa pun akan membuka</p>
    </div>
  )
}

/* ---------- pemilih kategori ---------- */

function PilihKategori({ onTutup }: { onTutup: () => void }) {
  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h3>Pilih kategori</h3>
        <div className="grid-kategori">
          {KATEGORI.map((k) => (
            <button key={k.id} className="kartu-kategori" onClick={onTutup}>
              <Ikon path={k.ikon} size={22} />
              {k.nama}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------- detail ---------- */

function Detail({ item }: { item: Item | null }) {
  const [detik, setDetik] = useState(sisaDetik())
  const [tampilSandi, setTampilSandi] = useState(false)

  useEffect(() => {
    setTampilSandi(false)
    const t = setInterval(() => setDetik(sisaDetik()), 1000)
    return () => clearInterval(t)
  }, [item?.id])

  // sandi tersembunyi lagi setelah 30 detik (DESIGN.md 3.2)
  useEffect(() => {
    if (!tampilSandi) return
    const t = setTimeout(() => setTampilSandi(false), 30000)
    return () => clearTimeout(t)
  }, [tampilSandi])

  if (!item) {
    return <div className="kosong-panel">Pilih satu akun untuk melihat detail</div>
  }

  const kategori = cariKategori(item.kategori)
  const kode = item.totp ? totpTiruan(item.totp) : null

  const salin = (teks: string) => navigator.clipboard?.writeText(teks)

  return (
    <div className="detail">
      <div className="isi-detail">
        <div className="kepala">
          <div className="ikon" style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', background: 'var(--surface-2)', borderRadius: 10 }}>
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
            <div className="nilai kosong">Item passkey tidak menyimpan kata sandi</div>
          )}
        </div>

        {item.domain.length > 0 && (
          <div className="field">
            <div className="label">Domain</div>
            <div className="nilai">{item.domain.join(' · ')}</div>
          </div>
        )}

        {kode && (
          <div className="field">
            <div className="label">2FA / TOTP</div>
            <div className="nilai">
              <span className="totp">
                {kode.slice(0, 3)} {kode.slice(3)}
              </span>
              <span className="sisa">{detik}s</span>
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

        <div className="field">
          <div className="label">Terakhir diubah</div>
          <div className="nilai" style={{ color: 'var(--teks-3)' }}>
            {item.diubah}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------- aplikasi ---------- */

export default function App() {
  const [splash, setSplash] = useState<'tampil' | 'keluar' | 'selesai'>('tampil')
  const [terbuka, setTerbuka] = useState(false)
  const [kategoriAktif, setKategoriAktif] = useState<string | null>(null)
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [modal, setModal] = useState(false)

  // splash 600 ms lalu fade 160 ms (DESIGN.md 4.5)
  useEffect(() => {
    const a = setTimeout(() => setSplash('keluar'), 600)
    const b = setTimeout(() => setSplash('selesai'), 760)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return ITEM.filter((i) => {
      if (kategoriAktif && i.kategori !== kategoriAktif) return false
      if (!q) return true
      return (
        i.judul.toLowerCase().includes(q) ||
        (i.email ?? '').toLowerCase().includes(q) ||
        i.domain.some((d) => d.toLowerCase().includes(q))
      )
    })
  }, [kategoriAktif, cari])

  const itemAktif = daftar.find((i) => i.id === dipilih) ?? daftar[0] ?? null

  const jumlah = (id: string) => ITEM.filter((i) => i.kategori === id).length

  if (splash !== 'selesai') return <Splash keluar={splash === 'keluar'} />
  if (!terbuka) return <BukaVault onBuka={() => setTerbuka(true)} />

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
        <button className="btn btn-utama" onClick={() => setModal(true)}>
          <Ikon path={IKON.tambah} size={14} /> Buat
        </button>
      </header>

      <div className="isi">
        <nav className="kategori">
          <div className="judul">Brankas</div>
          <button className={kategoriAktif === null ? 'aktif' : ''} onClick={() => setKategoriAktif(null)}>
            <Ikon path={IKON.simpul} /> Semua item <span className="jumlah">{ITEM.length}</span>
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
              <span className={'titik ' + i.risiko} title={'Risiko: ' + i.risiko} />
            </button>
          ))}
          {daftar.length === 0 && (
            <div style={{ padding: 24, color: 'var(--teks-3)', fontSize: 13 }}>Tidak ada yang cocok.</div>
          )}
        </section>

        <Detail item={itemAktif} />
      </div>

      {modal && <PilihKategori onTutup={() => setModal(false)} />}
    </div>
  )
}