import {
  BadgeCheck,
  Bitcoin,
  CreditCard,
  Fingerprint,
  IdCard,
  KeyRound,
  Landmark,
  LockKeyhole,
  MapPin,
  Stethoscope,
  StickyNote,
  Terminal,
  Users,
  Wifi,
  type LucideIcon,
} from 'lucide-react'

export type Kategori = {
  id: string
  nama: string
  /** ikon Lucide, stroke 1.75 */
  ikon: LucideIcon
  /** warna ikon & tile */
  warna: string
  /** latar pastel tile */
  latar: string
  /** kelompok pada panel pilih kategori */
  kelompok: string
  /** kategori lama: dipakai item tersimpan, tidak muncul saat membuat baru */
  lama?: boolean
}

/**
 * Delapan kategori baru sesuai daftar Kaka (3 Des 2026).
 * Sisanya kategori lama: hanya untuk menampilkan item yang sudah tersimpan.
 */
export const KATEGORI: Kategori[] = [
  { id: 'login', nama: 'Login', ikon: LockKeyhole, warna: '#2563EB', latar: '#EFF6FF', kelompok: 'Umum' },
  { id: 'identitas', nama: 'Identitas', ikon: IdCard, warna: '#4F46E5', latar: '#E0E7FF', kelompok: 'Umum' },
  { id: 'catatan', nama: 'Catatan', ikon: StickyNote, warna: '#64748B', latar: '#E2E8F0', kelompok: 'Umum' },
  { id: 'kartu', nama: 'Kartu kredit', ikon: CreditCard, warna: '#7C3AED', latar: '#EDE9FE', kelompok: 'Keuangan' },
  { id: 'bank', nama: 'Akun bank', ikon: Landmark, warna: '#059669', latar: '#D1FAE5', kelompok: 'Keuangan' },
  { id: 'crypto', nama: 'Wallet crypto', ikon: Bitcoin, warna: '#EA580C', latar: '#FFEDD5', kelompok: 'Keuangan' },
  { id: 'apikey', nama: 'Kunci API', ikon: KeyRound, warna: '#9333EA', latar: '#F3E8FF', kelompok: 'Teknologi' },
  { id: 'produk', nama: 'Kunci produk', ikon: BadgeCheck, warna: '#0891B2', latar: '#CFFAFE', kelompok: 'Teknologi' },

  // kategori lama: tetap ada supaya item tersimpan tidak kehilangan jenis
  { id: 'wifi', nama: 'WiFi', ikon: Wifi, warna: '#0D9488', latar: '#CCFBF1', kelompok: 'Lama', lama: true },
  { id: 'kontak', nama: 'Kontak', ikon: Users, warna: '#DB2777', latar: '#FCE7F3', kelompok: 'Lama', lama: true },
  { id: 'alamat', nama: 'Alamat', ikon: MapPin, warna: '#D97706', latar: '#FEF3C7', kelompok: 'Lama', lama: true },
  { id: 'ssh', nama: 'SSH', ikon: Terminal, warna: '#475569', latar: '#E2E8F0', kelompok: 'Lama', lama: true },
  { id: 'medis', nama: 'Rekam medis', ikon: Stethoscope, warna: '#DC2626', latar: '#FEE2E2', kelompok: 'Kesehatan' },
  { id: 'lisensi', nama: 'Lisensi Software', ikon: BadgeCheck, warna: '#0891B2', latar: '#CFFAFE', kelompok: 'Lama', lama: true },
  { id: 'passkey', nama: 'Passkey', ikon: Fingerprint, warna: '#2563EB', latar: '#DBEAFE', kelompok: 'Lama', lama: true },
]

export const cariKategori = (id: string) => KATEGORI.find((k) => k.id === id)

/** kategori yang boleh dipilih saat membuat item baru */
export const KATEGORI_BARU = KATEGORI.filter((k) => !k.lama)
