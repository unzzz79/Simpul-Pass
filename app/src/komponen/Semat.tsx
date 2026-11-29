import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

type Props = {
  items: Item[]
  aktifId: string | null
  onPilih: (id: string) => void
}

/**
 * Baris sematan yang membentang dari kolom daftar sampai kolom detail.
 * Tidak dirender sama sekali kalau belum ada item yang disematkan.
 */
export function Semat({ items, aktifId, onPilih }: Props) {
  if (items.length === 0) return null

  return (
    <div className="semat-panel">
      <span className="semat-judul">
        <Ikon ikon={IKON.semat} size={13} /> Disematkan ({items.length})
      </span>
      <div className="semat-chips">
        {items.map((s) => (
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
  )
}