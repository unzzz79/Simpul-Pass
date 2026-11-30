import { Logo } from './Logo'

/** Layar pembuka singkat: 600 ms tampil, 160 ms memudar. */
export function Splash({ keluar }: { keluar: boolean }) {
  return (
    <div className={'splash' + (keluar ? ' keluar' : '')}>
      <div className="tanda">
        <Logo ukuran={56} />
      </div>
      <div className="nama">SIMPUL</div>
    </div>
  )
}