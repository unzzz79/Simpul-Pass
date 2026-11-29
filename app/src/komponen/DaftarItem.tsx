import { useEffect, useRef, useState } from 'react'
import { cariKategori } from '../data/kategori'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

export type Saring = null | '2fa' | 'baru3' | 'baruBaru' | 'passkey'

type Props = {
  daftar: Item[]
  sematan: Item[]
  totalItem: number
  aktifId: string | null
  urutNaik: boolean
  saring: Saring
  pilihMode: boolean
  terpilih: string[]
  onSaring: (s: Saring) => void
  onBalikUrut: () => void
  onMasukPilih: () => void
  onKeluarPilih: () => void
  onTogglePilih: (id: string) => void
  onPilihSemua: () => void
  onHapusTerpilih: () => void
  onPindahTerpilih: () => void
  onPilih: (id: string) => void
}

const PILIHAN_SARING: { nilai: Exclude<Saring, null>; judul: string; ket: string; ikon: keyof typeof IKON }[] = [
  { nilai: '2fa', judul: 'Punya 2FA', ket: 'Akun dengan seed TOTP aktif', ikon: 'jam' },
  { nilai: 'baru3', judul: 'Diubah 3 hari terakhir', ket: 'Baru dimodifikasi atau diganti sandinya', ikon: 'pensil' },
  { nilai: 'baruBaru', judul: 'Baru ditambahkan', ket: 'Masuk brankas dalam 3 hari terakhir', ikon: 'tambah' },
  { nilai: 'passkey', judul: 'Punya passkey', ket: 'Login pakai kunci sandi, bukan kata sandi', ikon: 'kunciKecil' },
]

const LABEL_SARING: Record<Exclude<Saring, null>, string> = {
  '2fa': '2FA',
  baru3: '3 hari',
  baruBaru: 'Baru',
  passkey: 'Passkey',
}

/** Kolom tengah: chip sematan, kontrol (saring/urut/pilih), dan daftar item. */
export function DaftarItem(props: Props) {
  const { daftar, sematan, totalItem, aktifId, urutNaik, saring, pilihMode, terpilih } = props
  const [bukaSaring, setBukaSaring] = useState(false)
  const kotakSaring = useRef<HTMLDivElement>(null)

  // klik di luar atau Esc menutup jendela saring
  useEffect(() => {
    if (!bukaSaring) return
    const klik = (e: MouseEvent) => {
      if (!kotakSaring.current?.contains(e.target as Node)) setBukaSaring(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBukaSaring(false)
    document.addEventListener('mousedown', klik)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', klik)
      document.removeEventListener('keydown', esc)
    }
  }, [bukaSaring])

  return (
    <section className="daftar">
      {sematan.length > 0 && !pilihMode && (
        <div className="kepala-daftar">
          <h3 className="judul-semat">
            <Ikon ikon={IKON.semat} size={12} /> Disematkan ({sematan.length})
          </h3>
          <div className="chip-baris">
            {sematan.map((s) => (
              <button
                key={s.id}
                className={'chip' + (aktifId === s.id ? ' aktif' : '')}
                onClick={() => props.onPilih(s.id)}
                title={s.judul}
              >
                <Tile kategori={s.kategori} ikon={s.ikon} domain={s.domain[0]} />
                <span className="chip-nama">{s.judul}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="kontrol">
        <div className="saring" ref={kotakSaring}>
          <button
            className={'tombol-saring' + (saring ? ' aktif' : '')}
            onClick={() => setBukaSaring((v) => !v)}
            title="Saring daftar"
          >
            <Ikon ikon={IKON.saring} size={14} />
            {saring ? LABEL_SARING[saring] : 'Semua'}
            <Ikon ikon={IKON.panahBawah} size={12} />
          </button>

          {bukaSaring && (
            <div className="saring-menu">
              <button
                className={!saring ? 'dipilih' : ''}
                onClick={() => {
                  props.onSaring(null)
                  setBukaSaring(false)
                }}
              >
                <Ikon ikon={IKON.grid} size={15} />
                <span>
                  <strong>Semua item</strong>
                  <em>Tanpa saringan</em>
                </span>
                {!saring && <Ikon ikon={IKON.centang} size={14} />}
              </button>
              {PILIHAN_SARING.map((p) => (
                <button
                  key={p.nilai}
                  className={saring === p.nilai ? 'dipilih' : ''}
                  onClick={() => {
                    props.onSaring(saring === p.nilai ? null : p.nilai)
                    setBukaSaring(false)
                  }}
                >
                  <Ikon ikon={IKON[p.ikon]} size={15} />
                  <span>
                    <strong>{p.judul}</strong>
                    <em>{p.ket}</em>
                  </span>
                  {saring === p.nilai && <Ikon ikon={IKON.centang} size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button onClick={props.onBalikUrut} title="Balik urutan">
          <Ikon ikon={IKON.urut} size={14} /> {urutNaik ? 'A-Z' : 'Z-A'}
        </button>

        {!pilihMode ? (
          <button
            className="kanan"
            onClick={props.onMasukPilih}
            title="Pilih beberapa item untuk dipindah atau dihapus"
          >
            <Ikon ikon={IKON.daftarCentang} size={14} /> Pilih beberapa
          </button>
        ) : (
          <span className="kanan terpilih-info">{terpilih.length} dipilih</span>
        )}
      </div>

      {pilihMode && (
        <div className="pilih-bar">
          <button onClick={props.onPilihSemua}>
            <Ikon ikon={IKON.daftarCentang} size={14} />
            {terpilih.length === daftar.length ? 'Kosongkan' : 'Pilih semua'}
          </button>
          <button onClick={props.onPindahTerpilih} disabled={terpilih.length === 0}>
            <Ikon ikon={IKON.pindah} size={14} /> Pindahkan
          </button>
          <button className="bahaya" onClick={props.onHapusTerpilih} disabled={terpilih.length === 0}>
            <Ikon ikon={IKON.sampah} size={14} /> Hapus
          </button>
          <button className="kanan" onClick={props.onKeluarPilih}>
            <Ikon ikon={IKON.silang} size={14} /> Selesai
          </button>
        </div>
      )}

      <div className="daftar-isi">
        {daftar.map((i) => {
          const dicentang = terpilih.includes(i.id)
          return (
            <button
              key={i.id}
              className={
                'baris' + (aktifId === i.id ? ' aktif' : '') + (dicentang ? ' dicentang' : '')
              }
              onClick={() => (pilihMode ? props.onTogglePilih(i.id) : props.onPilih(i.id))}
            >
              {pilihMode ? (
                <span className={'kotak-pilih' + (dicentang ? ' isi' : '')}>
                  {dicentang && <Ikon ikon={IKON.centang} size={12} tebal={2.5} />}
                </span>
              ) : (
                <Tile kategori={i.kategori} ikon={i.ikon} domain={i.domain[0]} />
              )}
              <span className="teks">
                <div className="nama">
                  {i.semat && <Ikon ikon={IKON.bintang} size={12} />}
                  {i.judul}
                </div>
                <div className="meta">{i.email || i.domain[0] || cariKategori(i.kategori)?.nama}</div>
              </span>
              {i.totp && <span className="tanda-2fa" title="Punya 2FA">2FA</span>}
              {!pilihMode && aktifId === i.id && <span className="titik" />}
            </button>
          )
        })}

        {daftar.length === 0 && (
          <div className="kosong-daftar">
            {totalItem === 0
              ? 'Brankas masih kosong. Tekan Buat untuk menambah item pertama.'
              : saring
                ? 'Tidak ada item yang cocok dengan saringan ini.'
                : 'Tidak ada item yang cocok dengan pencarian.'}
          </div>
        )}
      </div>
    </section>
  )
}