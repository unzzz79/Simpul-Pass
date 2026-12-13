import logoWarna from '../assets/logo-warna.svg'
import logoPutih from '../assets/logo-putih.svg'

type Props = {
  /** ukuran sisi dalam piksel */
  ukuran?: number
  className?: string
}

/**
 * Logo SIMPUL asli (karya Kaka). Dua versi dipasang bersamaan dan dipilih
 * lewat CSS mengikuti tema: berwarna di latar terang, putih di latar gelap.
 */
export function Logo({ ukuran = 22, className = '' }: Props) {
  return (
    <span className={'logo ' + className} style={{ width: ukuran, height: ukuran }}>
      <img src={logoWarna} alt="SIMPUL Pass" className="logo-warna" />
      <img src={logoPutih} alt="" aria-hidden="true" className="logo-putih" />
    </span>
  )
}