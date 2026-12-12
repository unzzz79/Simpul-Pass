import { useMemo, useState } from 'react'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import { t } from '../lib/bahasa'

/** Satu akun surel beserta situs-situs yang memakainya. */
type Hub = {
  id: string
  judul: string
  surel: string
  brankas: string
  kategori: string
  ikon: string
  domain: string[]
  /** judul situs yang memakai akun ini */
  satelit: string[]
}

type Props = {
  items: Item[]
  cari: string
  onCari: (nilai: string) => void
  onBuat: () => void
  onKeluarNode: () => void
  menu: React.ReactNode
}

const DUA_PI = Math.PI * 2

/**
 * Bangun daftar hub dari item brankas.
 *
 * Hub adalah item yang punya `nodes` (akun surel yang dipakai beberapa situs).
 * Satelitnya adalah item lain yang judulnya disebut di `nodes` itu. Judul yang
 * tidak ketemu dibuang — lebih baik kurang satu titik daripada titik yang
 * ditekan tidak membuka apa pun.
 */
function bangunHub(items: Item[]): Hub[] {
  const perJudul = new Map<string, Item>()
  for (const it of items) perJudul.set(it.judul.trim().toLowerCase(), it)

  const hasil: Hub[] = []
  for (const it of items) {
    const nama = it.nodes?.length ? it.nodes : it.tautan ?? []
    if (!nama.length) continue
    const satelit: string[] = []
    for (const n of nama) {
      const kunci = n.trim().toLowerCase()
      if (perJudul.has(kunci) && kunci !== it.judul.trim().toLowerCase()) satelit.push(n)
    }
    if (!satelit.length) continue
    hasil.push({
      id: it.id,
      judul: it.judul,
      surel: it.email ?? '',
      brankas: it.brankas,
      kategori: it.kategori,
      ikon: it.ikon,
      domain: it.domain ?? [],
      satelit,
    })
  }
  hasil.sort((a, b) => b.satelit.length - a.satelit.length)
  return hasil
}

/**
 * Tiga cincin untuk 72 satelit: 8 di dalam, 20 di tengah, sisanya di luar.
 * Angka ini bukan hiasan — satu cincin berisi 72 titik membuat garisnya
 * bertumpuk di dekat pusat.
 */
function tataLetak(jumlah: number) {
  const bagi = jumlah <= 10 ? [jumlah] : jumlah <= 30 ? [8, jumlah - 8] : [8, 20, jumlah - 28]
  const jari = [116, 194, 272]
  const titik: { x: number; y: number; sudut: number; cincin: number }[] = []
  bagi.forEach((n, c) => {
    if (n <= 0) return
    const geser = c === 0 ? 0 : Math.PI / Math.max(6, n)
    for (let i = 0; i < n; i++) {
      const a = (DUA_PI * i) / n - Math.PI / 2 + geser
      titik.push({
        x: Math.cos(a) * jari[c],
        y: Math.sin(a) * jari[c],
        sudut: a,
        cincin: c,
      })
    }
  })
  return titik
}

export function KanvasNode({ items, cari, onCari, onBuat, onKeluarNode, menu }: Props) {
  const hub = useMemo(() => bangunHub(items), [items])
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [sorot, setSorot] = useState<number | null>(null)

  const kunci = cari.trim().toLowerCase()
  const tampil = kunci
    ? hub.filter(
        (h) =>
          h.judul.toLowerCase().includes(kunci) ||
          h.surel.toLowerCase().includes(kunci) ||
          h.satelit.some((s) => s.toLowerCase().includes(kunci)),
      )
    : hub

  const hubAktif = hub.find((h) => h.id === dipilih) ?? null
  const satelitAktif = hubAktif ? hubAktif.satelit : []
  const tata = tataLetak(satelitAktif.length)

  return (
    <div className="kanvas-node">
      {/* ---------- kendali mengambang ---------- */}
      <div className="kn-atas">
        <div className="kn-kiri">
          <span className="kn-tombol-kotak">{menu}</span>
          <button
            className="kn-tombol-kotak"
            onClick={onKeluarNode}
            title={t('node.keluar')}
            aria-label={t('node.keluar')}
          >
            <Ikon ikon={IKON.daftarCentang} size={17} />
          </button>
        </div>

        <label className="kn-cari">
          <Ikon ikon={IKON.cari} size={15} />
          <input
            className="kn-cari-input"
            placeholder={t('kepala.cari')}
            value={cari}
            onChange={(e) => onCari(e.target.value)}
          />
          {cari && (
            <button className="kn-cari-hapus" onClick={() => onCari('')} aria-label={t('umum.batal')}>
              <Ikon ikon={IKON.silang} size={13} />
            </button>
          )}
        </label>
      </div>

      <button className="kn-buat" onClick={onBuat}>
        <Ikon ikon={IKON.tambah} size={17} tebal={2.3} />
        {t('umum.buat')}
      </button>

      {/* ---------- kanvas ---------- */}
      {!hubAktif && (
        <>
          <div className="kn-kepala">
            <b>{t('node.judul', { n: tampil.length })}</b>
            <span>{t('node.ket')}</span>
          </div>
          <div className="kn-pusat-daun">
            {tampil.map((h, i) => {
              const ukuran = 56 + Math.min(h.satelit.length, 12) * 2.4
              const sudut = (DUA_PI * i) / Math.max(1, tampil.length) - Math.PI / 2
              const jari = 190 + Math.min(150, tampil.length * 6)
              return (
                <button
                  key={h.id}
                  className="kn-hub"
                  style={{
                    left: `calc(50% + ${Math.cos(sudut) * jari}px)`,
                    top: `calc(50% + ${Math.sin(sudut) * jari}px)`,
                    animationDelay: `${Math.min(420, i * 22)}ms`,
                  }}
                  onClick={() => setDipilih(h.id)}
                >
                  <span className="kn-hub-biji" style={{ width: ukuran, height: ukuran }}>
                    {h.judul.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="kn-hub-nama">{h.judul}</span>
                  <span className="kn-hub-jml">{t('node.situs', { n: h.satelit.length })}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      {hubAktif && (
        <div className="kn-radial">
          <svg className="kn-garis" width="100%" height="100%" aria-hidden="true">
            {tata.map((p, i) => (
              <line
                key={i}
                x1="50%"
                y1="50%"
                x2={`calc(50% + ${p.x}px)`}
                y2={`calc(50% + ${p.y}px)`}
                className={'kn-tali' + (sorot === i ? ' nyala' : '')}
              />
            ))}
          </svg>

          {tata.map((p, i) => {
            const nama = satelitAktif[i]
            return (
              <button
                key={nama + i}
                className={'kn-dot' + (sorot === i ? ' nyala' : '')}
                style={{
                  left: `calc(50% + ${p.x}px)`,
                  top: `calc(50% + ${p.y}px)`,
                  animationDelay: `${Math.min(400, i * 12)}ms`,
                }}
                onMouseEnter={() => setSorot(i)}
                onMouseLeave={() => setSorot(null)}
                onClick={() => {
                  const tujuan = items.find(
                    (x) => x.judul.trim().toLowerCase() === nama.trim().toLowerCase(),
                  )
                  if (tujuan) setDipilih(null)
                }}
                aria-label={nama}
              >
                {sorot === i && <span className="kn-label">{nama}</span>}
              </button>
            )
          })}

          <div className="kn-dot-pusat">
            <span className="kn-pusat-lingkar">
              <Ikon ikon={IKON.surat} size={19} />
            </span>
            <b>{hubAktif.surel || hubAktif.judul}</b>
            <span>{t('node.situs', { n: satelitAktif.length })}</span>
          </div>

          <button className="kn-kembali" onClick={() => setDipilih(null)}>
            <Ikon ikon={IKON.kiri} size={15} />
            {t('node.semua')}
          </button>
        </div>
      )}
    </div>
  )
}