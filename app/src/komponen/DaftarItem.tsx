import { cariKategori } from '../data/kategori'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

type Props = {
  daftar: Item[]
  sematan: Item[]
  totalItem: number
  aktifId: string | null
  urutNaik: boolean
  onPilih: (id: string) => void
  onBalikUrut: () => void
}

/** Kolom tengah: chip item tersemat (hanya kalau ada), kontrol, dan daftar item. */
export function DaftarItem({
  daftar,
  sematan,
  totalItem,
  aktifId,
  urutNaik,
  onPilih,
  onBalikUrut,
}: Props) {
  return (
    <section className="daftar">
      {sematan.length > 0 && (
        <div className="kepala-daftar">
          <h3 className="judul-semat">
            <Ikon ikon={IKON.semat} size={12} /> Disematkan ({sematan.length})
          </h3>
          <div className="chip-baris">
            {sematan.map((s) => (
              <button
                key={s.id}
                className={'chip' + (aktifId === s.id ? ' aktif' : '')}
                onClick={() => onPilih(s.id)}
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
        <button>
          <Ikon ikon={IKON.grid} size={14} /> Semua
        </button>
        <button onClick={onBalikUrut} title="Balik urutan">
          <Ikon ikon={IKON.urut} size={14} /> {urutNaik ? 'A-Z' : 'Z-A'}
        </button>
        <button className="kanan" disabled title="Pilih banyak item belum ada">
          <Ikon ikon={IKON.daftarCentang} size={14} /> Pilih beberapa
        </button>
      </div>

      <div className="daftar-isi">
        {daftar.map((i) => (
          <button
            key={i.id}
            className={'baris' + (aktifId === i.id ? ' aktif' : '')}
            onClick={() => onPilih(i.id)}
          >
            <Tile kategori={i.kategori} ikon={i.ikon} domain={i.domain[0]} />
            <span className="teks">
              <div className="nama">
                {i.semat && <Ikon ikon={IKON.bintang} size={12} />}
                {i.judul}
              </div>
              <div className="meta">{i.email || i.domain[0] || cariKategori(i.kategori)?.nama}</div>
            </span>
            {aktifId === i.id && <span className="titik" />}
          </button>
        ))}

        {daftar.length === 0 && (
          <div className="kosong-daftar">
            {totalItem === 0
              ? 'Brankas masih kosong. Tekan Buat untuk menambah item pertama.'
              : 'Tidak ada item yang cocok dengan pencarian.'}
          </div>
        )}
      </div>
    </section>
  )
}