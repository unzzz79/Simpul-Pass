import { useState } from 'react'
import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

/**
 * Kartu brankas mengambang di ponsel.
 *
 * Sidebar brankas tidak ada di layar sempit, jadi pilihan brankas butuh
 * tempat. Kartu ini menempel di atas bilah tab, meringkas brankas yang sedang
 * dipakai, dan membuka daftar lengkap saat ditekan.
 */
export function KartuBrankas({
  daftar,
  aktif,
  jumlah,
  onPilih,
  onSemua,
  onBrankasBaru,
}: {
  daftar: string[]
  aktif: string | null
  jumlah: (nama: string) => number
  onPilih: (nama: string) => void
  onSemua: () => void
  onBrankasBaru: () => void
}) {
  const [buka, setBuka] = useState(false)
  const judul = aktif ?? t('nav.semua')
  const isi = aktif ? jumlah(aktif) : daftar.reduce((n, b) => n + jumlah(b), 0)

  return (
    <>
      <button className="pon-brankas-kartu" onClick={() => setBuka(true)}>
        <span className="pon-brankas-ikon">
          <Ikon ikon={IKON.perisai} size={15} />
        </span>
        <span className="pon-brankas-teks">
          <span className="pon-brankas-nama">{judul}</span>
          <span className="pon-brankas-jumlah">
            {/* menyebut bahwa ini pemilih brankas, bukan sekadar jumlah */}
            {t('nav.brankas')} · {t('pon.brankas.jumlah', { n: isi })}
          </span>
        </span>
        <Ikon ikon={IKON.panahBawah} size={14} />
      </button>

      {buka && (
        <div className="pon-lembar-latar" onClick={() => setBuka(false)} role="presentation">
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
                setBuka(false)
              }}
            >
              <span className="pon-brankas-ikon">
                <Ikon ikon={IKON.simpul} size={15} />
              </span>
              <span className="pon-brankas-teks">
                <span className="pon-brankas-nama">{t('nav.semua')}</span>
                <span className="pon-brankas-jumlah">
                  {t('pon.brankas.jumlah', { n: daftar.reduce((n, b) => n + jumlah(b), 0) })}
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
                  setBuka(false)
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
                setBuka(false)
                onBrankasBaru()
              }}
            >
              {t('nav.brankas.baru')}
            </button>
          </div>
        </div>
      )}
    </>
  )
}