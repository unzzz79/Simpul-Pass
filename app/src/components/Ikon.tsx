type Props = { path: string; size?: number }

/** Ikon garis sederhana (gaya Lucide, stroke 1.5). */
export function Ikon({ path, size = 16 }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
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
}