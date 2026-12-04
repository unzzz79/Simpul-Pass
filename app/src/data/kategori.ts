import {
  Asterisk,
  BadgeCheck,
  Bitcoin,
  BookOpen,
  Car,
  CreditCard,
  Database,
  Fingerprint,
  Gift,
  Hash,
  IdCard,
  KeyRound,
  Landmark,
  LockKeyhole,
  LogIn,
  MapPin,
  Server,
  Stethoscope,
  StickyNote,
  Terminal,
  Ticket,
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
  /** kategori lama: hanya untuk item tersimpan, tidak muncul saat membuat baru */
  lama?: boolean
}

/**
 * 19 kategori dalam empat kelompok (Kaka, 4 Des 2026):
 * Umum · Teknologi · Keuangan · Pribadi.
 */
export const KATEGORI: Kategori[] = [
  // ---------- Umum ----------
  { id: 'login', nama: 'Login', ikon: LockKeyhole, warna: '#2563EB', latar: '#EFF6FF', kelompok: 'Umum' },
  { id: 'catatan', nama: 'Catatan', ikon: StickyNote, warna: '#64748B', latar: '#E2E8F0', kelompok: 'Umum' },
  { id: 'identitas', nama: 'Identitas', ikon: IdCard, warna: '#4F46E5', latar: '#E0E7FF', kelompok: 'Umum' },
  { id: 'katasandi', nama: 'Kata sandi', ikon: Asterisk, warna: '#0891B2', latar: '#CFFAFE', kelompok: 'Umum' },

  // ---------- Teknologi ----------
  { id: 'apikey', nama: 'API Key', ikon: KeyRound, warna: '#9333EA', latar: '#F3E8FF', kelompok: 'Teknologi' },
  { id: 'lisensi', nama: 'Software lisensi', ikon: BadgeCheck, warna: '#0D9488', latar: '#CCFBF1', kelompok: 'Teknologi' },
  { id: 'basisdata', nama: 'Basis data', ikon: Database, warna: '#4F46E5', latar: '#E0E7FF', kelompok: 'Teknologi' },
  { id: 'server', nama: 'Server', ikon: Server, warna: '#475569', latar: '#E2E8F0', kelompok: 'Teknologi' },
  { id: 'ssh', nama: 'Kunci SSH', ikon: Terminal, warna: '#B91C1C', latar: '#FEE2E2', kelompok: 'Teknologi' },
  { id: 'wifi', nama: 'WiFi', ikon: Wifi, warna: '#0D9488', latar: '#CCFBF1', kelompok: 'Teknologi' },

  // ---------- Keuangan ----------
  { id: 'bank', nama: 'Akun bank', ikon: Landmark, warna: '#059669', latar: '#D1FAE5', kelompok: 'Keuangan' },
  { id: 'kartu', nama: 'Kartu kredit', ikon: CreditCard, warna: '#7C3AED', latar: '#EDE9FE', kelompok: 'Keuangan' },
  { id: 'crypto', nama: 'Wallet crypto', ikon: Bitcoin, warna: '#EA580C', latar: '#FFEDD5', kelompok: 'Keuangan' },

  // ---------- Pribadi ----------
  { id: 'sim', nama: 'Surat izin mengemudi', ikon: Car, warna: '#0284C7', latar: '#E0F2FE', kelompok: 'Pribadi' },
  { id: 'medis', nama: 'Rekam medis', ikon: Stethoscope, warna: '#DC2626', latar: '#FEE2E2', kelompok: 'Pribadi' },
  { id: 'keanggotaan', nama: 'Keanggotaan', ikon: Ticket, warna: '#DB2777', latar: '#FCE7F3', kelompok: 'Pribadi' },
  { id: 'paspor', nama: 'Paspor', ikon: BookOpen, warna: '#1D4ED8', latar: '#DBEAFE', kelompok: 'Pribadi' },
  { id: 'hadiah', nama: 'Program hadiah', ikon: Gift, warna: '#D97706', latar: '#FEF3C7', kelompok: 'Pribadi' },
  { id: 'ssn', nama: 'Nomor jaminan sosial', ikon: Hash, warna: '#7C3AED', latar: '#EDE9FE', kelompok: 'Pribadi' },

  // ---------- kategori lama, hanya untuk item tersimpan ----------
  { id: 'kontak', nama: 'Kontak', ikon: Users, warna: '#DB2777', latar: '#FCE7F3', kelompok: 'Lama', lama: true },
  { id: 'alamat', nama: 'Alamat', ikon: MapPin, warna: '#D97706', latar: '#FEF3C7', kelompok: 'Lama', lama: true },
  { id: 'passkey', nama: 'Passkey', ikon: Fingerprint, warna: '#2563EB', latar: '#DBEAFE', kelompok: 'Lama', lama: true },
  { id: 'produk', nama: 'Kunci produk', ikon: BadgeCheck, warna: '#0891B2', latar: '#CFFAFE', kelompok: 'Lama', lama: true },
]

export const cariKategori = (id: string) => KATEGORI.find((k) => k.id === id)

/** kategori yang boleh dipilih saat membuat item baru */
export const KATEGORI_BARU = KATEGORI.filter((k) => !k.lama)
