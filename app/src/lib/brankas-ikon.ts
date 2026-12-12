import type { LucideIcon } from 'lucide-react'
import {
  Archive,
  Baby,
  Banknote,
  Bookmark,
  BookOpen,
  Briefcase,
  Calendar,
  Camera,
  Car,
  Clapperboard,
  Clock,
  Cloud,
  Code,
  Coffee,
  Cpu,
  CreditCard,
  Database,
  Dumbbell,
  FileText,
  Fingerprint,
  Flag,
  Flame,
  Folder,
  Gamepad2,
  Globe,
  GraduationCap,
  HardDrive,
  Headphones,
  Heart,
  Home,
  Keyboard,
  KeyRound,
  Landmark,
  Leaf,
  Lock,
  Mail,
  MessageSquare,
  Monitor,
  Music,
  Newspaper,
  Palette,
  PawPrint,
  Phone,
  Plane,
  Printer,
  Router,
  Scale,
  Server,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Stethoscope,
  Terminal,
  Tv,
  Utensils,
  Video,
  Wallet,
  Wifi,
  Wrench,
} from 'lucide-react'

/**
 * Enam puluh ikon brankas.
 *
 * Tata letaknya sepuluh kolom; tiga baris terlihat sekaligus (30 ikon) dan
 * sisanya digulir. Urutannya tetap: 30 pertama barang sehari-hari, 30
 * berikutnya perangkat, arsip, dan kehidupan rumah.
 */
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
  { id: 'landmark', ikon: Landmark, nama: 'Bank' },
  { id: 'perkakas', ikon: Wrench, nama: 'Perkakas' },
  { id: 'sehat', ikon: Stethoscope, nama: 'Sehat' },
  { id: 'hukum', ikon: Scale, nama: 'Hukum' },
  { id: 'aman', ikon: ShieldCheck, nama: 'Aman' },
  { id: 'kunci', ikon: Lock, nama: 'Kunci' },
  { id: 'web', ikon: Globe, nama: 'Web' },
  /* tambahan — perangkat, arsip, dan kehidupan sehari-hari */
  { id: 'penanda', ikon: Bookmark, nama: 'Penanda' },
  { id: 'bintang', ikon: Star, nama: 'Bintang' },
  { id: 'tanda', ikon: Flag, nama: 'Tanda' },
  { id: 'arsip', ikon: Archive, nama: 'Arsip' },
  { id: 'folder', ikon: Folder, nama: 'Folder' },
  { id: 'dokumen', ikon: FileText, nama: 'Dokumen' },
  { id: 'surat', ikon: Mail, nama: 'Surel' },
  { id: 'pesan', ikon: MessageSquare, nama: 'Pesan' },
  { id: 'telepon', ikon: Phone, nama: 'Telepon' },
  { id: 'ponsel', ikon: Smartphone, nama: 'Ponsel' },
  { id: 'komputer', ikon: Monitor, nama: 'Komputer' },
  { id: 'papan-tombol', ikon: Keyboard, nama: 'Papan tombol' },
  { id: 'printer', ikon: Printer, nama: 'Printer' },
  { id: 'jaringan', ikon: Wifi, nama: 'Jaringan' },
  { id: 'basisdata', ikon: Database, nama: 'Basis data' },
  { id: 'penyimpanan', ikon: HardDrive, nama: 'Penyimpanan' },
  { id: 'prosesor', ikon: Cpu, nama: 'Prosesor' },
  { id: 'router', ikon: Router, nama: 'Router' },
  { id: 'audio', ikon: Headphones, nama: 'Audio' },
  { id: 'video', ikon: Video, nama: 'Video' },
  { id: 'televisi', ikon: Tv, nama: 'Televisi' },
  { id: 'berita', ikon: Newspaper, nama: 'Berita' },
  { id: 'kalender', ikon: Calendar, nama: 'Kalender' },
  { id: 'waktu', ikon: Clock, nama: 'Waktu' },
  { id: 'akses', ikon: KeyRound, nama: 'Kunci akses' },
  { id: 'sidik-jari', ikon: Fingerprint, nama: 'Sidik jari' },
  { id: 'keluarga', ikon: Baby, nama: 'Keluarga' },
  { id: 'hewan', ikon: PawPrint, nama: 'Hewan' },
  { id: 'taman', ikon: Leaf, nama: 'Taman' },
  { id: 'energi', ikon: Flame, nama: 'Energi' },
]

/**
 * Lima belas warna brankas.
 *
 * Empat pertama memakai warna yang sama dengan pil tag node (kelas
 * `.pil.warna-0..3` di `app.css`): kuning, biru, ungu, hijau — supaya brankas
 * dan tag terlihat satu keluarga. Lima berikutnya pelengkap: merah, pink, oranye, sian, abu. Enam terakhir
 * dipilih dari nada menengah (600-700) supaya tetap terbaca di tema terang
 * maupun gelap: teal, indigo, magenta, zaitun, baja, karat.
 *
 * Sebelumnya ada 30 warna (dua baris); terlalu banyak untuk dipilih cepat dan
 * setengahnya nyaris tidak bisa dibedakan.
 */
export const WARNA_BRANKAS: { id: string; nilai: string; nama: string }[] = [
  { id: 'kuning', nilai: '#A16207', nama: 'Kuning' },
  { id: 'biru', nilai: '#2563EB', nama: 'Biru' },
  { id: 'ungu', nilai: '#8B5CF6', nama: 'Ungu' },
  { id: 'hijau', nilai: '#059669', nama: 'Hijau' },
  { id: 'merah', nilai: '#DC2626', nama: 'Merah' },
  { id: 'pink', nilai: '#DB2777', nama: 'Pink' },
  { id: 'oranye', nilai: '#EA580C', nama: 'Oranye' },
  { id: 'sian', nilai: '#0891B2', nama: 'Sian' },
  { id: 'abu', nilai: '#64748B', nama: 'Abu' },
  { id: 'teal', nilai: '#0D9488', nama: 'Teal' },
  { id: 'indigo', nilai: '#6366F1', nama: 'Indigo' },
  { id: 'magenta', nilai: '#C026D3', nama: 'Magenta' },
  { id: 'zaitun', nilai: '#4D7C0F', nama: 'Zaitun' },
  { id: 'baja', nilai: '#7C8AA0', nama: 'Baja' },
  { id: 'karat', nilai: '#B45309', nama: 'Karat' },
]

export function ikonBrankas(id: string): LucideIcon {
  /*
   * `kriya` adalah id lama ikon gunting; `bitcoin` sempat dipakai sebentar
   * sebelum diganti ke Landmark. Brankas yang dibuat saat itu masih menyimpan
   * id lamanya, dan tanpa padanan di sini ikonnya jatuh ke kopral default
   * (koper) sehingga terlihat seperti berubah sendiri.
   */
  const lama: Record<string, string> = { kriya: 'landmark', bitcoin: 'landmark' }
  const kunci = lama[id] ?? id
  return IKON_BRANKAS.find((i) => i.id === kunci)?.ikon ?? Briefcase
}

export function warnaBrankas(nilai?: string): string {
  return nilai && nilai.startsWith('#') ? nilai : '#2563EB'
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