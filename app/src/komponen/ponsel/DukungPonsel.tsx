import { t } from '../../lib/bahasa'
import { salin } from '../../lib/klip'
import { bukaTautan } from '../../jembatan'
import { DUKUNGAN } from '../../lib/dukungan'
import { Ikon, IKON } from '../Ikon'

type Props = {
  onTutup: () => void
}

/**
 * Halaman dukungan versi ponsel — lembar penuh, bukan kartu mengambang.
 *
 * Di ponsel QR tidak berguna: perangkatnya satu, memindai layar sendiri tidak
 * mungkin. Jadi yang ditonjolkan tautannya, dan QR tetap ditampilkan kecil
 * untuk dipindai dari perangkat lain kalau perlu.
 */
export function DukungPonsel({ onTutup }: Props) {
  return (
    <div className="pon-lembar-penuh" role="dialog" aria-modal="true" aria-label={t('dukung.judul')}>
      {/*
        Kepala ini disembunyikan di ponsel: kepala aplikasi sudah menampilkan
        "Dukung SIMPUL". Kalau dibiarkan, judulnya dobel dan panah kembali
        bersaing dengan bilah tab yang sudah jadi jalan keluar.
      */}
      <header className="pon-lembar-kepala ganda">
        <button className="pon-ikon-tombol" onClick={onTutup} aria-label={t('umum.kembali')} type="button">
          <Ikon ikon={IKON.kiri} size={19} />
        </button>
        <h2>{t('dukung.judul')}</h2>
      </header>

      <div className="pon-lembar-isi">
        <p className="pon-dukung-pesan">{t('dukung.pesan')}</p>

        {DUKUNGAN.map((d) => (
          <div className="pon-dukung-kartu" key={d.nama}>
            <div className="pon-dukung-kepala">
              <span className="pon-dukung-nama">{d.nama}</span>
              <span className="pon-dukung-tautan">{d.tautan.replace(/^https?:\/\//, '')}</span>
            </div>
            <div className="pon-dukung-aksi">
              <button className="btn btn-utama pil" type="button" onClick={() => bukaTautan(d.tautan)}>
                Buka
              </button>
              <button className="btn btn-halus pil" type="button" onClick={() => salin(d.tautan)}>
                {t('dukung.salin')}
              </button>
            </div>
            <img className="pon-dukung-qr" src={d.qr} alt={t('dukung.qr.alt', { nama: d.nama })} />
          </div>
        ))}
      </div>
    </div>
  )
}
