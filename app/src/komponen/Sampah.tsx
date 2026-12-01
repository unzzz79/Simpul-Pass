import { useState } from 'react'
import { t } from '../lib/bahasa'
import type { ItemSampah } from '../jembatan'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

type Props = {
  isi: ItemSampah[]
  onPulihkan: (id: string) => Promise<void>
  onHapusPermanen: (id: string) => Promise<void>
  onKosongkan: () => Promise<void>
}

/** Layar Sampah: item yang dibuang masih bisa diambil kembali. */
export function Sampah({ isi, onPulihkan, onHapusPermanen, onKosongkan }: Props) {
  const [sibuk, setSibuk] = useState('')

  const jalankan = async (id: string, aksi: (id: string) => Promise<void>) => {
    setSibuk(id)
    try {
      await aksi(id)
    } finally {
      setSibuk('')
    }
  }

  return (
    <div className="halaman">
      <div className="halaman-kepala">
        <div>
          <h2>{t('sampah.judul')}</h2>
          <p className="label" style={{ margin: 0 }}>
            {t('sampah.ket')}
          </p>
        </div>
        {isi.length > 0 && (
          <button className="btn btn-sekunder" type="button" onClick={() => void onKosongkan()}>
            <Ikon ikon={IKON.sampah} size={14} /> {t('sampah.kosongkan')}
          </button>
        )}
      </div>

      <div className="kartu">
        {isi.length === 0 ? (
          <p className="label" style={{ margin: 0 }}>
            {t('sampah.kosong')}
          </p>
        ) : (
          <div className="sampah-daftar">
            {isi.map((s) => (
              <div className="sampah-baris" key={s.item.id}>
                <Tile kategori={s.item.kategori} ikon={s.item.ikon} domain={s.item.domain[0]} />
                <div className="sampah-teks">
                  <div className="sampah-judul">{s.item.judul || t('brankas.tanpa.nama')}</div>
                  <div className="label">
                    {s.item.email || s.item.domain[0] || t('detail.tidak.ada')} · {s.dibuang}
                  </div>
                </div>
                <button
                  className="btn btn-sekunder"
                  type="button"
                  disabled={sibuk === s.item.id}
                  onClick={() => void jalankan(s.item.id, onPulihkan)}
                >
                  <Ikon ikon={IKON.riwayat} size={14} /> {t('sampah.pulihkan')}
                </button>
                <button
                  className="tautan-bahaya"
                  type="button"
                  disabled={sibuk === s.item.id}
                  onClick={() => void jalankan(s.item.id, onHapusPermanen)}
                >
                  {t('sampah.hapus.permanen')}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}