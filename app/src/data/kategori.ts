export type Kategori = {
  id: string
  nama: string
  /** path ikon garis (Lucide-style, stroke 1.5) */
  ikon: string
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
    ikon: 'M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3',
    warna: '#2563EB',
    latar: '#EFF6FF',
  },
  {
    id: 'wifi',
    nama: 'WiFi',
    ikon: 'M5 12.55a11 11 0 0 1 14 0M8.5 16.4a6 6 0 0 1 7 0M12 20h.01',
    warna: '#0D9488',
    latar: '#CCFBF1',
  },
  {
    id: 'kontak',
    nama: 'Kontak',
    ikon: 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8M22 21v-2a4 4 0 0 0-3-3.87',
    warna: '#DB2777',
    latar: '#FCE7F3',
  },
  {
    id: 'alamat',
    nama: 'Alamat',
    ikon: 'M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0ZM12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    warna: '#D97706',
    latar: '#FEF3C7',
  },
  {
    id: 'kartu',
    nama: 'Kartu',
    ikon: 'M2 7h20v10H2zM2 11h20',
    warna: '#7C3AED',
    latar: '#EDE9FE',
  },
  {
    id: 'bank',
    nama: 'Bank',
    ikon: 'M3 21h18M5 21V10l7-5 7 5v11M9 21v-5h6v5',
    warna: '#059669',
    latar: '#D1FAE5',
  },
  {
    id: 'identitas',
    nama: 'Identitas',
    ikon: 'M4 5h16v14H4zM8 12h.01M12 9h4M12 13h4M8 16h8',
    warna: '#4F46E5',
    latar: '#E0E7FF',
  },
  {
    id: 'crypto',
    nama: 'Wallet Crypto',
    ikon: 'M21 12V8a3 3 0 0 0-3-3H5a2 2 0 0 0 0 4h16v6a3 3 0 0 1-3 3H5a2 2 0 0 1-2-2V7M16 12h.01',
    warna: '#EA580C',
    latar: '#FFEDD5',
  },
  {
    id: 'ssh',
    nama: 'SSH',
    ikon: 'M4 17l6-6-6-6M12 19h8',
    warna: '#475569',
    latar: '#E2E8F0',
  },
  {
    id: 'apikey',
    nama: 'API Key',
    ikon: 'M15 7a4 4 0 1 0-3.5 6H9v3H6v3H3v-3l6-6A4 4 0 0 1 15 7Z',
    warna: '#9333EA',
    latar: '#F3E8FF',
  },
  {
    id: 'medis',
    nama: 'Rekam Medis',
    ikon: 'M12 6v12M6 12h12M4 4h16v16H4z',
    warna: '#DC2626',
    latar: '#FEE2E2',
  },
  {
    id: 'lisensi',
    nama: 'Lisensi Software',
    ikon: 'M8 21h8M12 17v4M7 3h10v10a5 5 0 0 1-10 0V3Z',
    warna: '#0891B2',
    latar: '#CFFAFE',
  },
  {
    id: 'passkey',
    nama: 'Passkey',
    ikon: 'M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 11v9M12 16h4M12 19h3',
    warna: '#2563EB',
    latar: '#DBEAFE',
  },
]

export const cariKategori = (id: string) => KATEGORI.find((k) => k.id === id)