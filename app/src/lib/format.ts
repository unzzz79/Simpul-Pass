import { bahasaSekarang } from './bahasa'

const BULAN: Record<string, string[]> = {
  id: ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

const BULAN_PANJANG: Record<string, string[]> = {
  id: ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'],
  en: ['January','February','March','April','May','June','July','August','September','October','November','December'],
  jp: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
  cn: ['1月','2月','3月','4月','5月','6月','7月','8月','9月','10月','11月','12月'],
}

/** Nama hari, Senin lebih dulu — urutan yang dipakai kalender. */
const HARI_SINGKAT: Record<string, string[]> = {
  id: ['Sen','Sel','Rab','Kam','Jum','Sab','Min'],
  en: ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  jp: ['月','火','水','木','金','土','日'],
  cn: ['一','二','三','四','五','六','日'],
}

/** Judul bulan pada kalender: "Desember 2026" / "2026年12月". */
export function judulBulan(tanggal: Date): string {
  const b = bahasaSekarang()
  const nama = BULAN_PANJANG[b] ?? BULAN_PANJANG.id
  if (b === 'jp' || b === 'cn') return `${tanggal.getFullYear()}年${nama[tanggal.getMonth()]}`
  return `${nama[tanggal.getMonth()]} ${tanggal.getFullYear()}`
}

/** Tanggal lengkap: "5 Desember 2026" / "2026年12月5日". */
export function tanggalPanjang(tanggal: Date): string {
  const b = bahasaSekarang()
  const nama = BULAN_PANJANG[b] ?? BULAN_PANJANG.id
  const bulan = nama[tanggal.getMonth()]
  if (b === 'jp' || b === 'cn') return `${tanggal.getFullYear()}年${bulan}${tanggal.getDate()}日`
  return `${tanggal.getDate()} ${bulan} ${tanggal.getFullYear()}`
}

/** Nama hari singkat sesuai bahasa aktif (Senin lebih dulu). */
export function hariSingkat(): string[] {
  return HARI_SINGKAT[bahasaSekarang()] ?? HARI_SINGKAT.id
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

/**
 * Tanggal + jam lokal dari ISO UTC (mis. `2026-12-19T11:05:00Z`).
 * Nilai lama berisi tanggal saja (`2026-12-19`) tetap ditampilkan tanggalnya.
 */
export function tanggalWaktuIndo(iso: string): string {
  const teks = (iso || '').trim()
  if (!teks) return '—'
  if (/^\d{4}-\d{2}-\d{2}$/.test(teks)) return tanggalIndo(teks)
  const d = new Date(teks)
  if (Number.isNaN(d.getTime())) return tanggalIndo(teks.slice(0, 10))
  const dua = (n: number) => String(n).padStart(2, '0')
  const tanggal = `${d.getFullYear()}-${dua(d.getMonth() + 1)}-${dua(d.getDate())}`
  return `${tanggalIndo(tanggal)}, ${dua(d.getHours())}.${dua(d.getMinutes())}`
}
