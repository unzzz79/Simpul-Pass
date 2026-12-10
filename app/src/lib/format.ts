import { bahasaSekarang } from './bahasa'

const BULAN: Record<string, string[]> = {
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

/**
 * "2026-11-28" → "28 Nov 2026".
 *
 * Tanggal dari Rust selalu ISO. Nama bulan ikut bahasa aktif: Indonesia dan
 * English memakai singkatan tiga huruf, Jepang dan Mandarin memakai bentuk
 * angka (2026年11月28日) karena itu yang lazim, bukan terjemahan "Nov".
 * Selain bentuk ISO, nilai dikembalikan apa adanya.
 */
export function tanggalIndo(iso: string): string {
  const bagian = iso.trim().split('-')
  if (bagian.length !== 3) return iso || '—'
  const [y, m, d] = bagian
  const nomorBulan = Number(m)
  const bahasa = bahasaSekarang()

  if (bahasa === 'jp' || bahasa === 'cn') {
    if (!nomorBulan) return iso || '—'
    return `${Number(y)}年${nomorBulan}月${Number(d)}日`
  }

  const bulan = BULAN[bahasa]?.[nomorBulan - 1]
  if (!bulan) return iso || '—'
  return `${Number(d)} ${bulan} ${y}`
}

/** Warna pil tag, dipakai bergiliran supaya tiap tag mudah dibedakan. */
/**
 * Warna pil tag/node kini tinggal di CSS (`.pil.warna-0..3` di `app.css`),
 * bukan sebagai nilai sebaris. Alasannya: latar pastel tidak bisa ikut tema
 * gelap kalau ditulis di JavaScript, sehingga pil terlihat menyala di mode
 * gelap. Daftar di sini disimpan sebagai rujukan nilai terangnya saja.
 */
export const WARNA_PIL_NILAI = ['#2563EB', '#7C3AED', '#059669', '#D97706']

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
