import {
  BadgeCheck,
  Bitcoin,
  CreditCard,
  Fingerprint,
  IdCard,
  KeyRound,
  Landmark,
  LogIn,
  MapPin,
  Stethoscope,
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
}

/** 13 kategori sesuai docs/DESIGN.md bagian 6e, warna mengikuti mockup */
export const KATEGORI: Kategori[] = [
  {
    id: 'login',
    nama: 'Login',
    ikon: LogIn,
    warna: '#2563EB',
    latar: '#EFF6FF',
  },
  {
    id: 'wifi',
    nama: 'WiFi',
    ikon: Wifi,
    warna: '#0D9488',
    latar: '#CCFBF1',
  },
  {
    id: 'kontak',
    nama: 'Kontak',
    ikon: Users,
    warna: '#DB2777',
    latar: '#FCE7F3',
  },
  {
    id: 'alamat',
    nama: 'Alamat',
    ikon: MapPin,
    warna: '#D97706',
    latar: '#FEF3C7',
  },
  {
    id: 'kartu',
    nama: 'Kartu',
    ikon: CreditCard,
    warna: '#7C3AED',
    latar: '#EDE9FE',
  },
  {
    id: 'bank',
    nama: 'Bank',
    ikon: Landmark,
    warna: '#059669',
    latar: '#D1FAE5',
  },
  {
    id: 'identitas',
    nama: 'Identitas',
    ikon: IdCard,
    warna: '#4F46E5',
    latar: '#E0E7FF',
  },
  {
    id: 'crypto',
    nama: 'Wallet Crypto',
    ikon: Bitcoin,
    warna: '#EA580C',
    latar: '#FFEDD5',
  },
  {
    id: 'ssh',
    nama: 'SSH',
    ikon: Terminal,
    warna: '#475569',
    latar: '#E2E8F0',
  },
  {
    id: 'apikey',
    nama: 'API Key',
    ikon: KeyRound,
    warna: '#9333EA',
    latar: '#F3E8FF',
  },
  {
    id: 'medis',
    nama: 'Rekam Medis',
    ikon: Stethoscope,
    warna: '#DC2626',
    latar: '#FEE2E2',
  },
  {
    id: 'lisensi',
    nama: 'Lisensi Software',
    ikon: BadgeCheck,
    warna: '#0891B2',
    latar: '#CFFAFE',
  },
  {
    id: 'passkey',
    nama: 'Passkey',
    ikon: Fingerprint,
    warna: '#2563EB',
    latar: '#DBEAFE',
  },
]

export const cariKategori = (id: string) => KATEGORI.find((k) => k.id === id)