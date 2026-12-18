import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

/**
 * Lembar pilihan saat tombol + ditekan di ponsel.
 *
 * Dua jalur memang berbeda: item baru masuk ke brankas yang sudah ada,
 * sedangkan brankas baru belum punya tempat untuk menaruh item. Karena itu
 * pilihannya ditanyakan lebih dulu, bukan ditebak.
 */
export function LembarBuat({
  terbuka,
  onTutup,
  onItem,
  onBrankas,
}: {
  terbuka: boolean
  onTutup: () => void
  onItem: () => void
  onBrankas: () => void
}) {
  if (!terbuka) return null

  return (
    <div className="pon-lembar-latar" onClick={onTutup} role="presentation">
      <div
        className="pon-lembar"
        role="dialog"
        aria-modal="true"
        aria-label={t('pon.buat.judul')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pon-lembar-tangkai" aria-hidden="true" />

        <button className="pon-lembar-aksi" onClick={onItem}>
          <span className="pon-lembar-ikon">
            {/* 21px supaya sepadan dengan ikon daftar item (kotak 40px) */}
            <Ikon ikon={IKON.dokumen} size={21} />
          </span>
          <span className="pon-lembar-teks">
            <span className="pon-lembar-judul">{t('pon.buat.item')}</span>
            <span className="pon-lembar-ket">{t('pon.buat.item.ket')}</span>
          </span>
          <Ikon ikon={IKON.panah} size={15} />
        </button>

        <button className="pon-lembar-aksi" onClick={onBrankas}>
          <span className="pon-lembar-ikon">
            <Ikon ikon={IKON.perisai} size={21} />
          </span>
          <span className="pon-lembar-teks">
            <span className="pon-lembar-judul">{t('pon.buat.brankas')}</span>
            <span className="pon-lembar-ket">{t('pon.buat.brankas.ket')}</span>
          </span>
          <Ikon ikon={IKON.panah} size={15} />
        </button>

        <button className="pon-lembar-batal" onClick={onTutup}>
          {t('umum.batal')}
        </button>
      </div>
    </div>
  )
}