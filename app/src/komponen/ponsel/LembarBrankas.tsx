import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

/**
 * Panel mengambang berisi daftar brankas.
 *
 * Dibuka dari tombol identitas di kepala (nama brankas yang sedang dipakai),
 * karena di ponsel tidak ada sidebar tempat memilih brankas.
 */
export function LembarBrankas({
  terbuka,
  daftar,
  aktif,
  jumlah,
  onTutup,
  onPilih,
  onSemua,
  onBrankasBaru,
}: {
  terbuka: boolean
  daftar: string[]
  aktif: string | null
  jumlah: (nama: string) => number
  onTutup: () => void
  onPilih: (nama: string) => void
  onSemua: () => void
  onBrankasBaru: () => void
}) {
  if (!terbuka) return null

  const total = daftar.reduce((n, b) => n + jumlah(b), 0)

  return (
    <div className="pon-lembar-latar" onClick={onTutup} role="presentation">
      <div
        className="pon-lembar"
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.brankas')}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pon-lembar-tangkai" aria-hidden="true" />

        <button
          className={'pon-brankas-baris' + (aktif === null ? ' aktif' : '')}
          onClick={() => {
            onSemua()
            onTutup()
          }}
        >
          <span className="pon-brankas-ikon">
            <Ikon ikon={IKON.simpul} size={15} />
          </span>
          <span className="pon-brankas-teks">
            <span className="pon-brankas-nama">{t('nav.semua')}</span>
            <span className="pon-brankas-jumlah">
              {t('pon.brankas.jumlah', { n: total })}
            </span>
          </span>
          {aktif === null && <Ikon ikon={IKON.centang} size={15} />}
        </button>

        {daftar.map((b) => (
          <button
            key={b}
            className={'pon-brankas-baris' + (aktif === b ? ' aktif' : '')}
            onClick={() => {
              onPilih(b)
              onTutup()
            }}
          >
            <span className="pon-brankas-ikon">
              <Ikon ikon={IKON.perisai} size={15} />
            </span>
            <span className="pon-brankas-teks">
              <span className="pon-brankas-nama">{b}</span>
              <span className="pon-brankas-jumlah">
                {t('pon.brankas.jumlah', { n: jumlah(b) })}
              </span>
            </span>
            {aktif === b && <Ikon ikon={IKON.centang} size={15} />}
          </button>
        ))}

        <button
          className="pon-lembar-batal"
          onClick={() => {
            onTutup()
            onBrankasBaru()
          }}
        >
          {t('nav.brankas.baru')}
        </button>
      </div>
    </div>
  )
}