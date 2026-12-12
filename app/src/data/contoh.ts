import type { Item } from '../jembatan'

/** Data contoh untuk mode browser (tanpa vault). */
export const ITEM_DEMO: Item[] = [
  {
    id: 'demo-1',
    kategori: 'login',
    judul: 'GitHub',
    email: 'contoh@example.com',
    sandi: 'r4hasia-GitHub-2026',
    domain: ['github.com', 'gist.github.com'],
    catatan: 'Akun kerja. 2FA aktif.',
    tags: ['kerja', 'kode'],
    nodes: [],
    totp: 'JBSWY3DPEHPK3PXP',
    diubah: '2026-11-28',
    dibuat: '2026-11-20',
    ubah_kali: 3,
    semat: true,
    brankas: 'Kerja',
    tambahan: { pengguna: 'contoh.pengguna' },
    ikon: '',
  },
  {
    /* akun surel — hub di tampilan node. `nodes` berisi judul situs yang
       memakai surel ini; di aplikasi asli kolom itu dihitung Rust. */
    id: 'demo-5',
    kategori: 'login',
    judul: 'Gmail',
    email: 'contoh@example.com',
    sandi: 'r4hasia-Gmail-2026',
    domain: ['accounts.google.com'],
    catatan: '',
    tags: ['utama'],
    nodes: ['GitHub', 'Pixiv'],
    totp: '',
    diubah: '2026-11-29',
    dibuat: '2026-07-14',
    ubah_kali: 2,
    semat: false,
    brankas: 'Kerja',
    tambahan: {},
    ikon: '',
  },
  {
    id: 'demo-2',
    kategori: 'bank',
    judul: 'SeaBank',
    email: '081200000000',
    sandi: 'r4hasia-SeaBank-2026',
    domain: ['seabank.co.id'],
    catatan: '',
    tags: ['keuangan'],
    nodes: [],
    totp: '',
    diubah: '2026-11-27',
    dibuat: '2026-10-02',
    ubah_kali: 1,
    semat: false,
    brankas: 'Keuangan',
    tambahan: { bank: 'SeaBank', nomor: '901365709792', atas_nama: 'RIZKY PADILLAH' },
    ikon: '',
  },
  {
    id: 'demo-3',
    kategori: 'login',
    judul: 'Pixiv',
    email: 'contoh@example.com',
    sandi: 'r4hasia-GitHub-2026',
    domain: ['accounts.pixiv.net'],
    catatan: 'Autosaved on accounts.pixiv.net',
    tags: ['hiburan'],
    nodes: [],
    totp: '',
    diubah: '2026-11-25',
    dibuat: '2026-09-11',
    ubah_kali: 0,
    semat: false,
    brankas: 'Hiburan',
    tambahan: {},
    ikon: '',
  },
  {
    id: 'demo-4',
    kategori: 'wifi',
    judul: 'WiFi Rumah',
    email: '',
    sandi: 'rumah-5g-2026',
    domain: [],
    catatan: 'SSID: WiFi-Rumah',
    tags: ['rumah'],
    nodes: [],
    totp: '',
    diubah: '2026-11-18',
    dibuat: '2026-08-01',
    ubah_kali: 2,
    semat: false,
    brankas: 'Rumah',
    tambahan: { ssid: 'WiFi-Rumah', keamanan: 'WPA2' },
    ikon: '',
  },
]

export function sisaDetik(): number {
  return 30 - (Math.floor(Date.now() / 1000) % 30)
}

/** Hitung 6 digit dari seed supaya tampilan demo tetap bergerak. */
export function totpTiruan(seed: string): string {
  let h = 0
  const langkah = Math.floor(Date.now() / 30000)
  const teks = seed + ':' + langkah
  for (let i = 0; i < teks.length; i++) h = (h * 31 + teks.charCodeAt(i)) >>> 0
  return String(h % 1000000).padStart(6, '0')
}