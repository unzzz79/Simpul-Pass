import { useEffect, useRef, useState } from 'react'
import { IKON_BRANKAS, WARNA_BRANKAS, warnaTeks } from '../../lib/brankas-ikon'
import { t } from '../../lib/bahasa'
import { Ikon, IKON } from '../Ikon'
import { useRiwayatLapis } from '../../hook/useRiwayatLapis'
import { useSempit } from '../../hook/useSempit'

type Props = {
  mode: 'baru' | 'ubah'
  ada: string[]
  awal?: { nama: string; ikon: string; warna: string }
  jumlahItem?: number
  onSimpan: (nama: string, ikon: string, warna: string) => Promise<boolean>
  onHapus?: () => Promise<boolean>
  onTutup: () => void
}

/**
 * Buat/ubah brankas versi ponsel: lembar penuh, bukan kartu mengambang.
 *
 * Susunan pemilih mengikuti permintaan Kaka (15 Des 2026):
 *   - ikon: 8 kolom, 3 baris terlihat, sisanya digulir (60 ikon)
 *   - warna: 8 kolom, 15 warna → 8 di baris atas, 7 di baris bawah
 * Versi desktop (ModalBrankas) tidak diubah.
 */
export function LembarBrankasBaru({
  mode,
  ada,
  awal,
  jumlahItem = 0,
  onSimpan,
  onHapus,
  onTutup,
}: Props) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [ikon, setIkon] = useState(awal?.ikon ?? 'kerja')
  const [warna, setWarna] = useState(awal?.warna ?? '#2563EB')
  const [sibuk, setSibuk] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)
  const isian = useRef<HTMLInputElement>(null)

  useEffect(() => {
    isian.current?.focus()
  }, [])

  /*
   * Tombol BACK Android harus menutup lembar ini, bukan keluar aplikasi.
   *
   * Komponen ini sebelumnya tidak terdaftar di tumpukan riwayat. Terukur:
   * setelah "Brankas baru" dibuka, `history.back()` tidak menutup apa pun dan
   * hanya memunculkan kabar "tekan kembali sekali lagi".
   */
  const sempit = useSempit()
  useRiwayatLapis({ buka: sempit, onTutup })

  const bersih = nama.trim()
  const kembar = ada.some((b) => b.toLowerCase() === bersih.toLowerCase() && b !== awal?.nama)
  const bisa = bersih.length > 0 && !kembar && !sibuk

  const simpan = async () => {
    if (!bisa) return
    setSibuk(true)
    const jadi = await onSimpan(bersih, ikon, warna)
    setSibuk(false)
    if (jadi) onTutup()
  }

  const hapus = async () => {
    if (!onHapus) return
    setSibuk(true)
    const jadi = await onHapus()
    setSibuk(false)
    if (jadi) onTutup()
  }

  return (
    <div className="pon-lembar-penuh pon-lembar-brankas" role="dialog" aria-modal="true">
      <header className="pon-lembar-kepala">
        <button className="pon-ikon-tombol" onClick={onTutup} aria-label={t('umum.kembali')} type="button">
          <Ikon ikon={IKON.kiri} size={19} />
        </button>
        <h2>{mode === 'baru' ? t('nav.brankas.baru') : awal?.nama}</h2>
        {/* Simpan di pojok kanan kepala (ponsel). Di desktop tombol kaki tetap. */}
        <button
          className="pon-lembar-simpan"
          type="button"
          disabled={!bisa}
          onClick={() => void simpan()}
        >
          {sibuk ? t('umum.menyimpan') : t('umum.simpan')}
        </button>
      </header>

      <div className="pon-lembar-isi">
        <div className="pon-kartu">
          <label className="pon-medan">
            <span className="label">{t('brankas.nama')}</span>
            <input
              ref={isian}
              className="input"
              value={nama}
              onChange={(e) => setNama(e.target.value)}
              placeholder={t('brankas.contoh')}
              onKeyDown={(e) => e.key === 'Enter' && void simpan()}
            />
          </label>
          {kembar && <p className="pon-galat">{t('brankas.kembar')}</p>}
        </div>

        <div className="pon-kartu">
          <div className="pon-bagian">{t('brankas.ikon')}</div>
          <div className="pon-pilih-ikon" role="listbox" aria-label={t('brankas.ikon')}>
            {IKON_BRANKAS.map((satu) => (
              <button
                key={satu.id}
                type="button"
                role="option"
                aria-selected={ikon === satu.id}
                className={'pon-sel-ikon' + (ikon === satu.id ? ' aktif' : '')}
                style={
                  ikon === satu.id
                    ? { borderColor: warna, background: warna + '1A', color: warna }
                    : undefined
                }
                onClick={() => setIkon(satu.id)}
                title={satu.nama}
              >
                <satu.ikon size={20} />
              </button>
            ))}
          </div>
        </div>

        <div className="pon-kartu">
          <div className="pon-bagian">{t('brankas.warna')}</div>
          <div className="pon-pilih-warna" role="listbox" aria-label={t('brankas.warna')}>
            {WARNA_BRANKAS.map((satu) => (
              <button
                key={satu.id}
                type="button"
                role="option"
                aria-selected={warna === satu.nilai}
                className={'pon-sel-warna' + (warna === satu.nilai ? ' aktif' : '')}
                style={{ background: satu.nilai, color: warnaTeks(satu.nilai) }}
                onClick={() => setWarna(satu.nilai)}
                title={satu.nama}
              >
                {warna === satu.nilai ? <Ikon ikon={IKON.centang} size={14} /> : null}
              </button>
            ))}
          </div>
        </div>

        {mode === 'ubah' && onHapus ? (
          tanyaHapus ? (
            <div className="pon-hapus-tanya">
              <div className="pon-hapus-aksi">
                <button className="btn btn-sekunder" type="button" onClick={() => setTanyaHapus(false)}>
                  {t('umum.batal')}
                </button>
                <button className="btn btn-bahaya" type="button" onClick={() => void hapus()}>
                  {t('brankas.hapus')}
                </button>
              </div>
            </div>
          ) : (
            <button className="pon-tombol-hapus" type="button" onClick={() => setTanyaHapus(true)}>
              {t('brankas.hapus')}
            </button>
          )
        ) : null}
      </div>

      <footer className="pon-lembar-kaki">
        <button className="btn btn-utama" type="button" disabled={!bisa} onClick={() => void simpan()}>
          {sibuk ? t('umum.menyimpan') : t('umum.simpan')}
        </button>
      </footer>
    </div>
  )
}