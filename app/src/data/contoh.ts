/**
 * Data contoh untuk fase 2.
 *
 * PENTING: ini belum terhubung ke vault-core. Semua nilai di sini palsu dan
 * hanya untuk menguji tampilan. Penggantinya adalah jembatan Tauri yang
 * memanggil Rust (lihat fase 2 lanjutan).
 */

export type Risiko = 'aman' | 'lemah' | 'bahaya'

export type Item = {
  id: string
  kategori: string
  judul: string
  email?: string
  username?: string
  sandi?: string
  domain: string[]
  catatan?: string
  tags: string[]
  totp?: string
  risiko: Risiko
  diubah: string
}

export const ITEM: Item[] = [
  {
    id: '1',
    kategori: 'login',
    judul: 'GitHub',
    email: 'contoh@example.com',
    sandi: 'kJ8#vQ2m!xR7wT4p',
    domain: ['github.com'],
    catatan: 'Akun kerja, 2FA aktif sejak 2024.',
    tags: ['kerja', 'kode'],
    totp: 'JBSWY3DPEHPK3PXP',
    risiko: 'aman',
    diubah: '2026-11-20',
  },
  {
    id: '2',
    kategori: 'login',
    judul: 'Pixiv',
    email: 'contoh@example.com',
    sandi: 'kJ8#vQ2m!xR7wT4p',
    domain: ['accounts.pixiv.net', 'pixiv.net'],
    catatan: 'Sandi sama dengan GitHub — perlu diganti.',
    tags: ['gambar', 'pixiv'],
    totp: 'KRSXG5CTMVRXEZLU',
    risiko: 'bahaya',
    diubah: '2026-11-25',
  },
  {
    id: '3',
    kategori: 'bank',
    judul: 'Bank Jago',
    email: 'contoh@example.com',
    sandi: 'jago-2024-aman',
    domain: ['jago.com'],
    tags: ['keuangan'],
    risiko: 'lemah',
    diubah: '2026-10-02',
  },
  {
    id: '4',
    kategori: 'bank',
    judul: 'SeaBank',
    email: 'contoh@example.com',
    sandi: 'kJ8#vQ2m!xR7wT4p',
    domain: ['seabank.co.id'],
    tags: ['keuangan', 'nabung'],
    risiko: 'bahaya',
    diubah: '2026-11-11',
  },
  {
    id: '5',
    kategori: 'passkey',
    judul: 'Adobe Creative Cloud',
    email: 'contoh@example.com',
    domain: ['adobe.com'],
    catatan: 'Item passkey: tidak menyimpan kata sandi.',
    tags: ['desain'],
    risiko: 'aman',
    diubah: '2026-11-24',
  },
  {
    id: '6',
    kategori: 'wifi',
    judul: 'WiFi Rumah',
    sandi: 'rumahku-2021',
    domain: [],
    tags: ['rumah'],
    risiko: 'lemah',
    diubah: '2026-08-14',
  },
  {
    id: '7',
    kategori: 'apikey',
    judul: 'Samudra API',
    domain: ['samudracorp.web.id'],
    catatan: 'Dipakai bot WA. Rotasi tiap 90 hari.',
    tags: ['bot', 'kerja'],
    risiko: 'aman',
    diubah: '2026-09-30',
  },
]

/** TOTP tiruan: 6 angka dari seed + waktu, hanya untuk menguji tampilan. */
export function totpTiruan(seed: string, sekarang = Date.now()): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  const langkah = Math.floor(sekarang / 30000)
  const nilai = (h ^ (langkah * 2654435761)) >>> 0
  return String(nilai % 1000000).padStart(6, '0')
}

export function sisaDetik(sekarang = Date.now()): number {
  return 30 - (Math.floor(sekarang / 1000) % 30)
}