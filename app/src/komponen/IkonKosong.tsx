/**
 * Lambang keadaan kosong: lapisan bertumpuk yang dicoret.
 *
 * Digambar sendiri, bukan dari Lucide, karena Lucide tidak punya "layers-off".
 * Celah di sekitar garis coret dibuat lewat <mask>, bukan dengan menimpa warna
 * latar—kalau memakai warna latar, celah akan terlihat sebagai garis putih
 * nyasar begitu tema berganti (gelap) atau wadahnya berubah warna.
 *
 * Warna mengikuti `currentColor` supaya ikut tema dan wadahnya.
 */

import { useId } from 'react'

type Props = {
  size?: number
  /** lebar celah di sekitar garis coret; 4.2 terbaca paling bersih di 32px */
  celah?: number
}

export function IkonKosong({ size = 32, celah = 4.2 }: Props) {
  /* useId: id mask unik & stabil, aman untuk beberapa instance sekaligus */
  const id = 'kosong-' + useId().replace(/:/g, '')

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <defs>
        <mask id={id}>
          <rect width="24" height="24" fill="#fff" />
          <path
            d="M3.2 3.2 20.8 20.8"
            stroke="#000"
            strokeWidth={celah}
            strokeLinecap="round"
          />
        </mask>
      </defs>

      <g mask={`url(#${id})`}>
        <path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z" />
        <path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65" />
        <path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65" />
      </g>

      <path d="M3.2 3.2 20.8 20.8" />
    </svg>
  )
}
