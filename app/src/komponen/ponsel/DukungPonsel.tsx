import { t } from '../../lib/bahasa'
import { salin } from '../../lib/klip'
import { bukaTautan } from '../../jembatan'
import { DUKUNGAN } from '../../lib/dukungan'
import logoWarna from '../../assets/logo-warna.svg'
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
    <div className="pon-dukung-halaman" role="region" aria-label={t('dukung.judul')}>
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
        {/*
          Kartu ajakan dukung (Kaka, 19 Des 2026): latar biru muda dengan motif
          lengkung di kanan, teks 12/16/12, kotak putih berlogo SIMPUL.
          Menggantikan paragraf pesan lama yang isinya sama.
        */}
        <div className="dukung-ajak">
          <span className="dukung-motif" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <div className="dukung-ajak-teks">
            <p className="dukung-ajak-atas">{t('dukung.ajak.atas')}</p>
            <p className="dukung-ajak-judul">{t('dukung.ajak.judul')}</p>
            <p className="dukung-ajak-ket">{t('dukung.ajak.ket')}</p>
          </div>
          <span className="dukung-ajak-logo">
            <img src={logoWarna} alt="" />
          </span>
        </div>

        {/*
          Kartu platform (Kaka, 20 Des 2026): kartu putih bersudut seperti
          kartu Setelan (tanpa garis tepi, berbayang), isi kartu surface-2
          dengan nama + link di kiri dan QR dalam kotak putih di kanan, lalu
          tombol Donasi sekarang (kiri) dan Salin tautan (kanan).
        */}
        {DUKUNGAN.map((d) => (
          <div className="pon-dukung-kartu" key={d.nama}>
            <div className="pon-dukung-isi">
              {/* logo besar samar di pojok kiri atas panel, terpotong sudut (Kaka, 20 Des 2026) */}
              <span className="dukung-latar-logo" aria-hidden="true">
                <img src={d.logo} alt="" />
              </span>
              <div className="pon-dukung-kiri">
                <div className="dukung-id">
                  <span className="dukung-logo">
                    <img src={d.logo} alt="" />
                  </span>
                  <div className="dukung-id-teks">
                    <span className="pon-dukung-nama">{d.nama}</span>
                    <span className="pon-dukung-tautan">{d.tautan.replace(/^https?:\/\//, '')}</span>
                  </div>
                </div>
              </div>
              <div className="pon-dukung-qr-bungkus">
                <img className="pon-dukung-qr" src={d.qr} alt={t('dukung.qr.alt', { nama: d.nama })} />
              </div>
            </div>
            <div className="pon-dukung-aksi">
              <button className="btn btn-utama pil" type="button" onClick={() => bukaTautan(d.tautan)}>
                <Ikon ikon={IKON.dukung} size={16} /> {t('dukung.donasi')}
              </button>
              <button className="btn btn-halus pil" type="button" onClick={() => salin(d.tautan)}>
                <Ikon ikon={IKON.salin} size={16} /> {t('dukung.salin')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
