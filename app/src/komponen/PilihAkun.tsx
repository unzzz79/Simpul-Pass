import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import type { Item } from '../jembatan'

type Props = {
  /** item yang sedang dibuka, tidak boleh dipilih sendiri */
  item: Item
  semua: Item[]
  onPilih: (judul: string) => Promise<void> | void
  onTutup: () => void
}

/**
 * Pemilih akun untuk "Hubungkan ke akun yang sudah ada".
 *
 * Brankas nyata berisi ratusan item, jadi daftar tanpa pencarian tidak
 * berguna. Kolom cari menyaring judul dan surel sekaligus — pemakai biasanya
 * ingat salah satunya, bukan keduanya.
 */
export function PilihAkun({ item, semua, onPilih, onTutup }: Props) {
  const [cari, setCari] = useState('')
  const [keluar, setKeluar] = useState(false)
  const kotak = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t0 = window.setTimeout(() => kotak.current?.focus(), 190)
    return () => window.clearTimeout(t0)
  }, [])

  const daftar = useMemo(() => {
    const kunci = cari.trim().toLowerCase()
    const sudah = new Set([...item.nodes, ...(item.tautan ?? [])].map((x) => x.toLowerCase()))
    return semua
      .filter((i) => i.id !== item.id)
      .filter((i) => !sudah.has(i.judul.trim().toLowerCase()))
      .filter((i) => {
        if (!kunci) return true
        return (
          i.judul.toLowerCase().includes(kunci) ||
          (i.email ?? '').toLowerCase().includes(kunci)
        )
      })
      .sort((a, b) => a.judul.localeCompare(b.judul, 'id'))
  }, [semua, item, cari])

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  const pilih = async (judul: string) => {
    await onPilih(judul)
    tutup()
  }

  return createPortal(
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-konfirmasi kartu-pilih-akun ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t('detail.hubungkan.akun')}
      >
        <div className="kk-kepala">
          <span className="kk-lambang kk-lambang-aksen">
            <Ikon ikon={IKON.tautan} size={18} />
          </span>
          <h3 className="kk-judul">{t('detail.hubungkan.akun')}</h3>
        </div>

        <div className="pa-cari">
          <Ikon ikon={IKON.cari} size={14} />
          <input
            ref={kotak}
            className="input"
            placeholder={t('detail.hubungkan.cari')}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') tutup()
              if (e.key === 'Enter' && daftar[0]) void pilih(daftar[0].judul)
            }}
          />
        </div>

        <div className="pa-daftar">
          {daftar.length === 0 ? (
            <p className="pa-kosong">{t('detail.hubungkan.kosong')}</p>
          ) : (
            daftar.map((i) => (
              <button
                key={i.id}
                type="button"
                className="pa-baris"
                onClick={() => void pilih(i.judul)}
              >
                <Tile kategori={i.kategori} ikon={i.ikon} domain={i.domain?.[0]} />
                <span className="pa-teks">
                  <span className="pa-judul">{i.judul}</span>
                  <span className="pa-ket">{i.email || i.kategori}</span>
                </span>
              </button>
            ))
          )}
        </div>

        <div className="kk-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.batal')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
