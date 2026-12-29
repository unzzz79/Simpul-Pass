import {
  Activity,
  Heart,
  Download,
  ArrowDownUp,
  Check,
  ChevronDown,
  CircleAlert,
  ChevronLeft,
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
  Fingerprint,
  PackageOpen,
  Globe,
  Info,
  KeyRound,
  LayoutGrid,
  Link2,
  Lock,
  Mail,
  Moon,
  Minus,
  Square,
  Pencil,
  Pin,
  Plus,
  Search,
  Settings,
  Share2,
  ScanLine,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  SlidersHorizontal,
  Smartphone,
  Spline,
  Star,
  Sun,
  Tag,
  User,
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
  ['rect', { x: 3.5, y: 3.5, width: 7, height: 7, rx: 1.4 }],
  ['rect', { x: 13.5, y: 3.5, width: 7, height: 7, rx: 1.4 }],
  ['rect', { x: 3.5, y: 13.5, width: 7, height: 7, rx: 1.4 }],
  ['rect', { x: 13.5, y: 13.5, width: 7, height: 7, rx: 1.4 }],
])

type Props = {
  ikon: LucideIcon
  size?: number
  tebal?: number
  className?: string
  /** isi penuh (fill) — dipakai bintang "disematkan" supaya tidak cuma garis */
  isi?: boolean
}

/**
 * Satu pintu untuk semua ikon aplikasi.
 * Memakai Lucide (24px grid, stroke bulat) supaya ketebalan dan bentuknya
 * konsisten di seluruh layar — ikon tulisan tangan sebelumnya bercampur
 * antara 1.5 dan 1.8 serta punya proporsi yang tidak seragam.
 */
export function Ikon({ ikon: I, size = 16, tebal, className, isi }: Props) {
  // ikon kecil butuh garis lebih tebal supaya tidak terlihat pucat saat diperkecil
  const ketebalan = tebal ?? (size <= 18 ? 2.5 : 2)
  return (
    <I
      size={size}
      strokeWidth={ketebalan}
      fill={isi ? 'currentColor' : 'none'}
      className={className}
      aria-hidden="true"
    />
  )
}

export const IKON = {
  cari: Search,
  /* tombol jendela: garis untuk minimize, kotak untuk maksimalkan,
     salinan bertumpuk untuk memulihkan (bentuk khas tiang Windows) */
  minim: Minus,
  maksim: Square,
  pulih: Copy,
  pulihkan: RotateCcw,
  kotakEmpat,
  tambah: Plus,
  unduh: Download,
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
  dukung: Heart,
  gerigi: Settings,
  bintang: Star,
  semat: Pin,
  kalender: CalendarPlus,
  riwayat: History,
  daftarCentang: ListChecks,
  jaringan: Network,
  panah: ChevronRight,
  kiri: ChevronLeft,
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
  waspada: CircleAlert,
  perisai: ShieldCheck,
  sidik: Fingerprint,
  perisaiAman: ShieldCheck,
  kamera: ScanLine,
  perisaiWaspada: ShieldAlert,
  perisaiBahaya: ShieldX,
  dokumen: FileText,
  kosong: PackageOpen,
  jam: Clock,
  kilat: Zap,
  sampah: Trash2,
  duplikat: CopyPlus,
  pindah: FolderInput,
  silang: X,
  bulan: Moon,
  matahari: Sun,
  orang: User,
}