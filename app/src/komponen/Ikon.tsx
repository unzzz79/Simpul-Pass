type Props = { path: string; size?: number; tebal?: number }

/** Ikon garis sederhana (gaya Lucide, stroke 1.5). */
export function Ikon({ path, size = 16, tebal = 1.5 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={tebal}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={path} />
    </svg>
  )
}

export const IKON = {
  cari: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM21 21l-4.3-4.3',
  tambah: 'M12 5v14M5 12h14',
  mata: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  salin: 'M9 9h10v12H9zM5 15V3h10',
  simpul: 'M8 4a4 4 0 0 1 0 8 4 4 0 0 0 0 8M16 4a4 4 0 0 0 0 8 4 4 0 0 1 0 8',
  titik3: 'M12 6h.01M12 12h.01M12 18h.01',
  pensil: 'M4 20h4L20 8l-4-4L4 16v4Z',
  bagikan:
    'M8 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM18 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM10.6 10.4l4.9-2.8M10.6 13.6l4.9 2.8',
  kunci: 'M6 11h12v10H6zM9 11V7a3 3 0 0 1 6 0v4',
  monitor: 'M3 4h18v12H3zM8 20h8M12 16v4',
  ponsel: 'M7 2h10v20H7zM11 18h2',
  gerigi:
    'M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M19.1 4.9L17 7M7 17l-2.1 2.1',
  bintang: 'M12 3l2.6 6.1 6.4.5-5 4.2 1.7 6.2-5.7-3.5L6.3 20l1.7-6.2-5-4.2 6.4-.5z',
  panah: 'M9 6l6 6-6 6',
  saring: 'M3 5h18l-7 8v6l-4-2v-4z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  urut: 'M4 6h12M4 12h9M4 18h6M18 8v10M15 15l3 3 3-3',
  centang: 'M4 12l5 5L20 6',
  surat: 'M3 5h18v14H3zM3.5 6l8.5 7 8.5-7',
  dunia:
    'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3c2.4 2.6 2.4 15.4 0 18M12 3c-2.4 2.6-2.4 15.4 0 18',
  tautan:
    'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1',
  tag: 'M20 12l-8 8-8-8V4h8zM16 8h.01',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 11v6M12 8h.01',
  perisai: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z',
  dokumen: 'M6 3h9l4 4v14H6zM15 3v5h4M9 13h7M9 17h5',
  jam: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5v5l3.2 1.9',
  kilat: 'M13 2L4 14h6l-1 8 9-12h-6z',
  sampah: 'M4 7h16M9 7V5h6v2M6 7l1 14h10l1-14M10 11v6M14 11v6',
  duplikat: 'M8 8h12v12H8zM4 16V4h12',
  pindah: 'M3 7h6l2 3h10v9H3zM10 3l3 3-3 3',
  kunciKecil:
    'M15.5 3a5.5 5.5 0 1 0 4.2 9L21 13.3l-1.6 1.6L21 16.5 18.5 19l-1.6-1.6L15.4 19 13 16.6l5.5-5.5A5.5 5.5 0 0 0 15.5 3Z',
  silang: 'M6 6l12 12M18 6L6 18',
  bulan: 'M20.5 14.5A8.5 8.5 0 1 1 10 3.8a7 7 0 0 0 10.5 10.7Z',
  matahari:
    'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 1.5v2.2M12 20.3v2.2M1.5 12h2.2M20.3 12h2.2M4.4 4.4l1.6 1.6M18 18l1.6 1.6M19.6 4.4L18 6M6 18l-1.6 1.6',
}