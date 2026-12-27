import { useState } from 'react'
import { t } from '../lib/bahasa'
import type { ItemSampah } from '../jembatan'
import { tanggalIndo } from '../lib/format'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import { useSempit } from '../hook/useSempit'

type Props = {
  isi: ItemSampah[]
  onPulihkan: (id: string) => Promise<void>
  onHapusPermanen: (id: string) => Promise<void>
  onKosongkan: () => void
  /** kembali ke daftar brankas */
  onKembali: () => void
}

/** Layar Sampah: item yang dibuang masih bisa diambil kembali. */
export function Sampah({ isi, onPulihkan, onHapusPermanen, onKosongkan, onKembali }: Props) {
  const [sibuk, setSibuk] = useState('')
  /* ponsel: pulihkan jadi ikon saja seperti tombol hapus (Kaka, 22 Des 2026) */
  const sempit = useSempit()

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
        <div className="halaman-judul">
          <button className="btn-ikon" type="button" title={t('umum.kembali')} onClick={onKembali}>
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>
              {t('sampah.judul')}
              {isi.length > 0 && <span className="halaman-jumlah">{isi.length}</span>}
            </h2>
            <p className="label" style={{ margin: 0 }}>
              {t('sampah.ket')}
            </p>
          </div>
        </div>
        {isi.length > 0 && (
          <button className="btn btn-garis-bahaya" type="button" onClick={onKosongkan}>
            <Ikon ikon={IKON.sampah} size={14} /> {t('sampah.kosongkan')}
          </button>
        )}
      </div>

      {isi.length === 0 ? (
        /*
         * Keadaan kosong disamakan dengan 2FA Authenticator (Kaka, 27 Des
         * 2026): ikon di atas, teks di tengah, satu kolom. Dulu berbentuk
         * baris mendatar dengan kotak lambang di kiri.
         */
        <div className="kartu auth-kosong">
          <Ikon ikon={IKON.sampah} size={26} />
          <p>{t('sampah.kosong')}</p>
          <p className="label">{t('sampah.kosong.ket')}</p>
        </div>
      ) : (
        <div className="kartu kartu-daftar">
          {isi.map((s) => (
            <div className="sampah-baris" key={s.item.id}>
              <Tile kategori={s.item.kategori} ikon={s.item.ikon} domain={s.item.domain[0]} />

              <div className="sampah-teks">
                <div className="sampah-judul">{s.item.judul || t('brankas.tanpa.nama')}</div>
                <div className="sampah-meta">
                  <span>{s.item.email || s.item.domain[0] || t('detail.tidak.ada')}</span>
                  {/* tanggal dibuang disembunyikan di ponsel (Kaka, 22 Des 2026) */}
                  <span className="sampah-titik">·</span>
                  <span className="sampah-dibuang">
                    {t('sampah.dibuang')} {tanggalIndo(s.dibuang)}
                  </span>
                </div>
              </div>

              <div className="sampah-aksi">
                {sempit ? (
                  <button
                    className="btn-ikon"
                    type="button"
                    title={t('sampah.pulihkan')}
                    aria-label={t('sampah.pulihkan')}
                    disabled={sibuk === s.item.id}
                    onClick={() => void jalankan(s.item.id, onPulihkan)}
                  >
                    <Ikon ikon={IKON.riwayat} size={15} />
                  </button>
                ) : (
                  <button
                    className="btn btn-sekunder btn-kecil"
                    type="button"
                    disabled={sibuk === s.item.id}
                    onClick={() => void jalankan(s.item.id, onPulihkan)}
                  >
                    <Ikon ikon={IKON.riwayat} size={13} /> {t('sampah.pulihkan')}
                  </button>
                )}
                <button
                  className="btn-ikon btn-ikon-bahaya"
                  type="button"
                  title={t('sampah.hapus.permanen')}
                  aria-label={t('sampah.hapus.permanen')}
                  disabled={sibuk === s.item.id}
                  onClick={() => void jalankan(s.item.id, onHapusPermanen)}
                >
                  <Ikon ikon={IKON.sampah} size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}