import {
  Activity,
  ArrowDownUp,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CalendarPlus,
  History,
  ListChecks,
  Network,
  Copy,
  CopyPlus,
  Ellipsis,
  Eye,
  EyeOff,
  FileText,
  FolderInput,
  Globe,
  Info,
  KeyRound,
  LayoutGrid,
  Link2,
  Lock,
  Mail,
  Moon,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Spline,
  Star,
  Sun,
  Tag,
  Trash2,
  X,
  Zap,
  createLucideIcon,
  type LucideIcon,
} from 'lucide-react'

/**
 * Empat kotak gaya Windows, dipakai untuk "Semua item".
 *
 * Bukan dari Lucide: logo Windows adalah empat kotak terisi dengan sudut
 * sangat kecil, sementara kisi Lucide bergaris dan bersudut bulat besar.
 */
export const kotakEmpat = createLucideIcon('kotakEmpat', [
  ['rect', { x: 3, y: 3, width: 7.5, height: 7.5, rx: 1.4, fill: 'currentColor', stroke: 'none' }],
  ['rect', { x: 13.5, y: 3, width: 7.5, height: 7.5, rx: 1.4, fill: 'currentColor', stroke: 'none' }],
  ['rect', { x: 3, y: 13.5, width: 7.5, height: 7.5, rx: 1.4, fill: 'currentColor', stroke: 'none' }],
  ['rect', { x: 13.5, y: 13.5, width: 7.5, height: 7.5, rx: 1.4, fill: 'currentColor', stroke: 'none' }],
])

type Props = {
  ikon: LucideIcon
  size?: number
  tebal?: number
  className?: string
}

/**
 * Satu pintu untuk semua ikon aplikasi.
 * Memakai Lucide (24px grid, stroke bulat) supaya ketebalan dan bentuknya
 * konsisten di seluruh layar — ikon tulisan tangan sebelumnya bercampur
 * antara 1.5 dan 1.8 serta punya proporsi yang tidak seragam.
 */
export function Ikon({ ikon: I, size = 16, tebal, className }: Props) {
  // ikon kecil butuh garis lebih tebal supaya tidak terlihat pucat saat diperkecil
  const ketebalan = tebal ?? (size <= 18 ? 2.5 : 2)
  return <I size={size} strokeWidth={ketebalan} className={className} aria-hidden="true" />
}

export const IKON = {
  cari: Search,
  kotakEmpat,
  tambah: Plus,
  mata: Eye,
  mataTutup: EyeOff,
  salin: Copy,
  simpul: Spline,
  titik3: Ellipsis,
  pensil: Pencil,
  bagikan: Share2,
  kunci: Lock,
  kunciKecil: KeyRound,
  monitor: Activity,
  ponsel: Smartphone,
  gerigi: Settings,
  bintang: Star,
  semat: Pin,
  kalender: CalendarPlus,
  riwayat: History,
  daftarCentang: ListChecks,
  jaringan: Network,
  panah: ChevronRight,
  panahBawah: ChevronDown,
  saring: SlidersHorizontal,
  grid: LayoutGrid,
  urut: ArrowDownUp,
  centang: Check,
  surat: Mail,
  dunia: Globe,
  tautan: Link2,
  tag: Tag,
  info: Info,
  perisai: ShieldCheck,
  dokumen: FileText,
  jam: Clock,
  kilat: Zap,
  sampah: Trash2,
  duplikat: CopyPlus,
  pindah: FolderInput,
  silang: X,
  bulan: Moon,
  matahari: Sun,
}