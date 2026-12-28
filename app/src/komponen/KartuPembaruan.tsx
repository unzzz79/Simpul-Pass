/**
 * Kartu pembaruan di pojok kanan bawah (28 Des 2026, permintaan Kaka).
 *
 * Muncul tiap kali berhasil masuk brankas selama ada versi baru. Tombol
 * "Abaikan" hanya menutup kartu untuk sesi ini; kartu kembali saat login
 * berikutnya. Checkbox "Jangan tampilkan lagi sampai pembaruan berikutnya"
 * menyimpan versi yang diabaikan, jadi versi 1.0.5 tetap muncul.
 *
 * Tanpa tombol tutup: keputusan Kaka, penutupan lewat Abaikan saja.
 */
import { useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { kabar } from '../lib/kabar'
import { pasangPembaruan, sembunyikan } from '../lib/perbarui'

type Props = {
  /** versi baru yang tersedia, mis. "1.0.4" */
  versi: string
  /** catatan rilis dari latest.json (boleh kosong) */
  catatan?: string
  onTutup: () => void
}

export function KartuPembaruan({ versi, catatan, onTutup }: Props) {
  const [jangan, setJangan] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [progres, setProgres] = useState(0)
  const [galat, setGalat] = useState('')

  const abaikan = () => {
    if (jangan) sembunyikan(versi)
    onTutup()
  }

  const pasang = async () => {
    setSibuk(true)
    setGalat('')
    try {
      await pasangPembaruan(setProgres)
      onTutup()
      kabar(t('perbarui.selesai'), 'aman', 8000)
    } catch (e) {
      setGalat(String((e as Error)?.message ?? e))
      setSibuk(false)
    }
  }

  /* Portal ke body: `.halaman` menyisakan transform, dan transform apa pun
   * membuat position:fixed mengikuti elemen itu sehingga kartu meleset. */
  return createPortal(
    <div className="kartu-up" role="dialog" aria-label={t('perbarui.judul')}>
      <div className="up-kepala">
        <span className="up-lambang">
          <Ikon ikon={IKON.pulihkan} size={18} />
        </span>
        <div>
          <div className="up-judul">{t('perbarui.judul')}</div>
          <div className="up-sub">{t('perbarui.sub', { v: versi })}</div>
        </div>
      </div>

      <div className="up-versi">
        <span>
          {t('perbarui.terpasang')} <b>{__APP_VERSI__}</b>
        </span>
        <span className="up-panah">→</span>
        <span className="up-baru">{versi}</span>
      </div>

      {catatan && <p className="up-catatan">{catatan}</p>}
      {galat && <p className="up-galat">{galat}</p>}

      <div className="up-aksi">
        <button className="btn btn-sekunder" onClick={abaikan} disabled={sibuk}>
          {t('perbarui.abaikan')}
        </button>
        <button className="btn btn-utama" onClick={() => void pasang()} disabled={sibuk}>
          <Ikon ikon={IKON.unduh} size={14} />
          {sibuk ? t('perbarui.mengunduh', { n: Math.round(progres * 100) }) : t('perbarui.tombol')}
        </button>
      </div>

      <label className="up-jangan">
        <input
          type="checkbox"
          checked={jangan}
          onChange={(e) => setJangan(e.target.checked)}
        />
        <span>{t('perbarui.jangan')}</span>
      </label>
    </div>,
    document.body,
  )
}
