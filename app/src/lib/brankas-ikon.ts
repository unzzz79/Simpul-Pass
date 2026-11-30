import type { LucideIcon } from 'lucide-react'
import {
  Banknote,
  BookOpen,
  Briefcase,
  Camera,
  Car,
  Clapperboard,
  Cloud,
  Code,
  Coffee,
  CreditCard,
  Dumbbell,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  Home,
  Lock,
  Music,
  Palette,
  Plane,
  Scale,
  Scissors,
  Server,
  ShieldCheck,
  ShoppingBag,
  Stethoscope,
  Terminal,
  Utensils,
  Wallet,
  Wrench,
} from 'lucide-react'

/** 30 ikon siap pakai untuk brankas. Urutannya tetap supaya mudah dihafal. */
export const IKON_BRANKAS: { id: string; ikon: LucideIcon; nama: string }[] = [
  { id: 'kerja', ikon: Briefcase, nama: 'Kerja' },
  { id: 'game', ikon: Gamepad2, nama: 'Game' },
  { id: 'rumah', ikon: Home, nama: 'Rumah' },
  { id: 'dompet', ikon: Wallet, nama: 'Dompet' },
  { id: 'uang', ikon: Banknote, nama: 'Uang' },
  { id: 'kartu', ikon: CreditCard, nama: 'Kartu' },
  { id: 'belanja', ikon: ShoppingBag, nama: 'Belanja' },
  { id: 'hati', ikon: Heart, nama: 'Pribadi' },
  { id: 'musik', ikon: Music, nama: 'Musik' },
  { id: 'film', ikon: Clapperboard, nama: 'Film' },
  { id: 'buku', ikon: BookOpen, nama: 'Buku' },
  { id: 'sekolah', ikon: GraduationCap, nama: 'Sekolah' },
  { id: 'jalan', ikon: Plane, nama: 'Jalan' },
  { id: 'mobil', ikon: Car, nama: 'Mobil' },
  { id: 'olahraga', ikon: Dumbbell, nama: 'Olahraga' },
  { id: 'makan', ikon: Utensils, nama: 'Makan' },
  { id: 'kafe', ikon: Coffee, nama: 'Kafe' },
  { id: 'kode', ikon: Code, nama: 'Kode' },
  { id: 'terminal', ikon: Terminal, nama: 'Terminal' },
  { id: 'awan', ikon: Cloud, nama: 'Awan' },
  { id: 'server', ikon: Server, nama: 'Server' },
  { id: 'kamera', ikon: Camera, nama: 'Kamera' },
  { id: 'seni', ikon: Palette, nama: 'Seni' },
  { id: 'kriya', ikon: Scissors, nama: 'Kriya' },
  { id: 'perkakas', ikon: Wrench, nama: 'Perkakas' },
  { id: 'sehat', ikon: Stethoscope, nama: 'Sehat' },
  { id: 'hukum', ikon: Scale, nama: 'Hukum' },
  { id: 'aman', ikon: ShieldCheck, nama: 'Aman' },
  { id: 'kunci', ikon: Lock, nama: 'Kunci' },
  { id: 'web', ikon: Globe, nama: 'Web' },
]

/** 15 warna aksen. Biru aksen SIMPUL di urutan pertama. */
export const WARNA_BRANKAS: { id: string; nilai: string; nama: string }[] = [
  { id: 'biru', nilai: '#1F4FD8', nama: 'Biru' },
  { id: 'indigo', nilai: '#4F46E5', nama: 'Indigo' },
  { id: 'violet', nilai: '#7C3AED', nama: 'Violet' },
  { id: 'fuchsia', nilai: '#C026D3', nama: 'Fuchsia' },
  { id: 'pink', nilai: '#DB2777', nama: 'Pink' },
  { id: 'rose', nilai: '#E11D48', nama: 'Rose' },
  { id: 'merah', nilai: '#DC2626', nama: 'Merah' },
  { id: 'oranye', nilai: '#EA580C', nama: 'Oranye' },
  { id: 'amber', nilai: '#D97706', nama: 'Amber' },
  { id: 'limau', nilai: '#65A30D', nama: 'Limau' },
  { id: 'hijau', nilai: '#16A34A', nama: 'Hijau' },
  { id: 'zamrud', nilai: '#059669', nama: 'Zamrud' },
  { id: 'teal', nilai: '#0D9488', nama: 'Teal' },
  { id: 'sian', nilai: '#0891B2', nama: 'Sian' },
  { id: 'baja', nilai: '#64748B', nama: 'Baja' },

  // baris kedua — semua terang, senada tapi lebih cerah dari baris pertama
  { id: 'biru-cerah', nilai: '#3B82F6', nama: 'Biru cerah' },
  { id: 'indigo-cerah', nilai: '#6366F1', nama: 'Indigo cerah' },
  { id: 'violet-cerah', nilai: '#8B5CF6', nama: 'Violet cerah' },
  { id: 'ungu-cerah', nilai: '#A855F7', nama: 'Ungu cerah' },
  { id: 'fuchsia-cerah', nilai: '#D946EF', nama: 'Fuchsia cerah' },
  { id: 'pink-cerah', nilai: '#EC4899', nama: 'Pink cerah' },
  { id: 'rose-cerah', nilai: '#F43F5E', nama: 'Rose cerah' },
  { id: 'merah-cerah', nilai: '#EF4444', nama: 'Merah cerah' },
  { id: 'oranye-cerah', nilai: '#F97316', nama: 'Oranye cerah' },
  { id: 'amber-cerah', nilai: '#F59E0B', nama: 'Amber cerah' },
  { id: 'limau-cerah', nilai: '#84CC16', nama: 'Limau cerah' },
  { id: 'hijau-cerah', nilai: '#22C55E', nama: 'Hijau cerah' },
  { id: 'zamrud-cerah', nilai: '#10B981', nama: 'Zamrud cerah' },
  { id: 'teal-cerah', nilai: '#14B8A6', nama: 'Teal cerah' },
  { id: 'sian-cerah', nilai: '#06B6D4', nama: 'Sian cerah' },
]

export function ikonBrankas(id: string): LucideIcon {
  return IKON_BRANKAS.find((i) => i.id === id)?.ikon ?? Briefcase
}

export function warnaBrankas(nilai?: string): string {
  return nilai && nilai.startsWith('#') ? nilai : '#1F4FD8'
}

/**
 * Warna centang di atas bulatan warna.
 * Warna terang butuh centang gelap supaya tetap terlihat.
 */
export function warnaTeks(latar: string): string {
  const hex = latar.replace('#', '')
  if (hex.length !== 6) return '#ffffff'
  const r = parseInt(hex.slice(0, 2), 16)
  const g = parseInt(hex.slice(2, 4), 16)
  const b = parseInt(hex.slice(4, 6), 16)
  const terang = (0.299 * r + 0.587 * g + 0.114 * b) / 255
  return terang > 0.62 ? '#111622' : '#ffffff'
}