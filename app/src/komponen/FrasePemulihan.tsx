import { useState } from 'react'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  frasa: string
  onSelesai: () => void
  judul?: string
  teksTombol?: string
  /** latar polos tanpa pola SIMPUL - dipakai saat dibuka dari Pengaturan */
  polos?: boolean
  /** tombol Batal; hanya ada saat dibuka dari Pengaturan (bukan saat mulai) */
  onBatal?: () => void
}

/**
 * Menampilkan frasa pemulihan sekali, dengan hitungan kata dan paksaan
 * "sudah kucatat". Tanpa centang itu tombol lanjut tetap mati, supaya frasa
 * tidak lewat begitu saja.
 */
export function FrasePemulihan({ frasa, onSelesai, judul, teksTombol, polos, onBatal }: Props) {
  const [catat, setCatat] = useState(false)
  const [salin, setSalin] = useState<'diam' | 'jadi'>('diam')
  const kata = frasa.split(' ').filter(Boolean)

  const salinFrasa = async () => {
    try {
      await navigator.clipboard.writeText(frasa)
      setSalin('jadi')
      window.setTimeout(() => setSalin('diam'), 1600)
    } catch {
      setSalin('diam')
    }
  }

  return (
    <div className={'buka' + (polos ? ' frasa-polos' : '')}>
      <div className="buka-isi">
        <div className="pulih-kepala" style={{ justifyContent: 'center' }}>
          <Ikon ikon={IKON.kunci} size={18} />
          <span>{judul ?? t('frasa.judul')}</span>
        </div>

        <p className="sub" style={{ maxWidth: 460 }}>
          {t('frasa.ket', { n: kata.length })}
        </p>

        <div className="frasa-kisi">
          {kata.map((k, i) => (
            <span className="frasa-kata" key={`${k}-${i}`}>
              <span className="frasa-nomor">{i + 1}</span>
              {k}
            </span>
          ))}
        </div>

        <label className="syarat-baris tutup-catat" style={{ color: 'var(--teks-2)' }}>
          <input
            type="checkbox"
            className="kotak-centang"
            checked={catat}
            onChange={(e) => setCatat(e.target.checked)}
          />
          <span className="syarat-teks">{t('frasa.catat')}</span>
        </label>

        {/* Salin & Simpan berdampingan (Kaka, 19 Des 2026) */}
        <div className="frasa-aksi">
          <button className="btn btn-halus pil" type="button" onClick={salinFrasa}>
            {salin === 'jadi' ? t('umum.tersalin') : t('frasa.salin')}
          </button>
          <button className="btn btn-utama pil" type="button" disabled={!catat} onClick={onSelesai}>
            {teksTombol ?? t('frasa.masuk')}
          </button>
        </div>

        {onBatal && (
          <button className="btn btn-halus pil frasa-batal" type="button" onClick={onBatal}>
            {t('umum.batal')}
          </button>
        )}
      </div>
    </div>
  )
}