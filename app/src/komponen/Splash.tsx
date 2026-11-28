import { Ikon, IKON } from './Ikon'

/** Layar pembuka singkat: 600 ms tampil, 160 ms memudar. */
export function Splash({ keluar }: { keluar: boolean }) {
  return (
    <div className={'splash' + (keluar ? ' keluar' : '')}>
      <div className="tanda">
        <Ikon path={IKON.simpul} size={26} />
      </div>
      <div className="nama">SIMPUL</div>
    </div>
  )
}