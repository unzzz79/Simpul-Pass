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
  onUbah,
}: {
  terbuka: boolean
  daftar: string[]
  aktif: string | null
  jumlah: (nama: string) => number
  onTutup: () => void
  onPilih: (nama: string) => void
  onSemua: () => void
  onBrankasBaru: () => void
  /** Membuka dialog ubah nama/rupa brankas. */
  onUbah: (nama: string) => void
}) {
  if (!terbuka) return null

  const total = daftar.reduce((n, b) => n + jumlah(b), 0)

  return (
    <div className="pon-pop-latar" onClick={onTutup} role="presentation">
      <div
        className="pon-pop-brankas"
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.brankas')}
        onClick={(e) => e.stopPropagation()}
      >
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
            {/*
              Dulu di sini ada centang yang tidak bisa ditekan dan tidak
              melakukan apa pun. Sekarang pensil: membuka dialog ubah brankas.

              `stopPropagation` wajib - tanpa itu menekan pensil ikut memilih
              brankas dan menutup popup, sehingga dialognya tidak sempat muncul.
            */}
            <span
              className="pon-brankas-ubah"
              role="button"
              tabIndex={0}
              title={t('nav.brankas.ubah')}
              aria-label={`${t('nav.brankas.ubah')} ${b}`}
              onClick={(e) => {
                e.stopPropagation()
                onUbah(b)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  e.stopPropagation()
                  onUbah(b)
                }
              }}
            >
              <Ikon ikon={IKON.pensil} size={15} />
            </span>
          </button>
        ))}

        <button
          className="pon-pop-baru"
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