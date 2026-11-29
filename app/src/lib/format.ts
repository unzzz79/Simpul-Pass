const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

/** "2026-11-28" → "28 Nov 2026". Tanggal dari Rust selalu ISO; selain itu dikembalikan apa adanya. */
export function tanggalIndo(iso: string): string {
  const bagian = iso.trim().split('-')
  if (bagian.length !== 3) return iso || '—'
  const [y, m, d] = bagian
  const bulan = BULAN[Number(m) - 1]
  if (!bulan) return iso || '—'
  return `${Number(d)} ${bulan} ${y}`
}

/** Warna pil tag, dipakai bergiliran supaya tiap tag mudah dibedakan. */
export const WARNA_PIL = [
  { bg: '#E0F2FE', fg: '#1D4ED8', dot: '#2563EB' },
  { bg: '#EDE9FE', fg: '#6D28D9', dot: '#7C3AED' },
  { bg: '#DCFCE7', fg: '#047857', dot: '#059669' },
  { bg: '#FEF3C7', fg: '#B45309', dot: '#D97706' },
]

/** Samakan bentuk domain: tambah https:// kalau belum ada skema. */
export function keUrl(domain: string): string {
  return domain.includes('://') ? domain : `https://${domain}`
}

/** Pecah teks berkoma jadi daftar bersih. */
export function pecahDaftar(teks: string): string[] {
  return teks
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
}

/** Selisih hari dari tanggal ISO (YYYY-MM-DD) sampai hari ini. */
export function hariSejak(iso: string): number {
  const bagian = (iso ?? '').split('-').map(Number)
  if (bagian.length !== 3 || bagian.some(Number.isNaN)) return Number.POSITIVE_INFINITY
  const lalu = Date.UTC(bagian[0], bagian[1] - 1, bagian[2])
  return Math.max(0, Math.round((Date.now() - lalu) / 86_400_000))
}
