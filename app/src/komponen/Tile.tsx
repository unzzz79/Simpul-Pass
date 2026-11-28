import { cariKategori } from '../data/kategori'
import { Ikon, IKON } from './Ikon'

/** Kotak ikon kategori: 32 px di daftar, 44 px di kepala detail. */
export function Tile({ kategori, besar }: { kategori: string; besar?: boolean }) {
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