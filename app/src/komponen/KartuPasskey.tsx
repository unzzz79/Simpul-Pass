import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Item } from '../hook/useVault'
import type { Passkey } from '../jembatan'
import { bacaPasskey } from '../lib/passkey'
import { bahasaSekarang, t } from '../lib/bahasa'
import { tanggalIndo } from '../lib/format'
import { salin as salinAman } from '../lib/klip'
import { useRiwayatLapis } from '../hook/useRiwayatLapis'
import { useSempit } from '../hook/useSempit'
import { Ikon, IKON } from './Ikon'

const BULAN = new Map([
  ['id', ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']],
  [
    'en',
    ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  ],
])

/** "2026-12-25T09:38:12Z" → "25 Des 2026 · 09.38" (zona waktu perangkat). */
export function waktuLengkap(iso: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return tanggalIndo(iso.slice(0, 10))
  const namaBulan = BULAN.get(bahasaSekarang()) ?? BULAN.get('id')!
  const jam = String(d.getHours()).padStart(2, '0')
  const menit = String(d.getMinutes()).padStart(2, '0')
  return `${d.getDate()} ${namaBulan[d.getMonth()]} ${d.getFullYear()} · ${jam}.${menit}`
}

type Props = {
  item: Item
  onHapus: () => void
}

/**
 * Kartu "Kunci sandi" di detail akun (25 Des 2026).
 *
 * Berdiri sendiri di paling atas, terpisah dari kartu kolom formulir
 * (Email / Kata sandi / 2FA). Bentuknya seperti kartu kunci sandi di
 * aplikasi lain: ikon kunci biru dengan lencana gambar orang, judul
 * "Kunci sandi", akun di bawahnya, lalu panah `>` untuk membuka popup
 * berisi rinciannya. Hanya muncul kalau item memang menyimpan passkey.
 */
export function KartuPasskey({ item, onHapus }: Props) {
  const [buka, setBuka] = useState(false)
  const [keluar, setKeluar] = useState(false)
  const sempit = useSempit()
  const pk = bacaPasskey(item)

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(() => {
      setBuka(false)
      setKeluar(false)
    }, 160)
  }

  useRiwayatLapis({ buka: sempit && buka, onTutup: tutup })

  /* Escape menutup popup di desktop. */
  useEffect(() => {
    if (!buka) return
    const tombol = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', tombol)
    return () => window.removeEventListener('keydown', tombol)
  }, [buka])

  useEffect(() => {
    setBuka(false)
    setKeluar(false)
  }, [item.id])

  if (!pk) return null

  const salin = (teks: string) => void salinAman(teks)
  const akun = pk.nama_pengguna || item.email || item.tambahan?.pengguna || ''
  const domain = pk.rp_id || item.domain[0] || ''
  const dipakai = pk.hitungan ?? 0
  const terakhir = pk.terakhir ? waktuLengkap(pk.terakhir) : ''
  const dibuat = pk.dibuat_pada ? waktuLengkap(pk.dibuat_pada) : tanggalIndo(pk.dibuat)

  return (
    <>
      <button
        type="button"
        className="kartu pk-kartu"
        onClick={() => {
          setKeluar(false)
          setBuka(true)
        }}
        aria-haspopup="dialog"
      >
        <span className="pk-lencana" aria-hidden="true">
          <Ikon ikon={IKON.kunciKecil} size={20} tebal={2} />
          <span className="pk-orang">
            <Ikon ikon={IKON.orang} size={12} tebal={2.4} />
          </span>
        </span>
        <span className="pk-teks">
          <span className="pk-judul">
            {t('passkey.kartu')}
            {domain && <span className="pk-domain"> · {domain}</span>}
          </span>
          <span className="pk-akun">{akun || '—'}</span>
        </span>
        <span className="pk-panah" aria-hidden="true">
          <Ikon ikon={IKON.panah} size={18} tebal={2.4} />
        </span>
      </button>

      {buka &&
        createPortal(
          <div className={'tirai pk-tirai ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
            <div
              className={'pk-popup ' + (keluar ? 'keluar' : 'masuk')}
              onMouseDown={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label={t('passkey.kartu')}
            >
              <div className="pk-pop-kepala">
                <span className="pk-lencana" aria-hidden="true">
                  <Ikon ikon={IKON.kunciKecil} size={20} tebal={2} />
                  <span className="pk-orang">
                    <Ikon ikon={IKON.orang} size={12} tebal={2.4} />
                  </span>
                </span>
                <div className="pk-pop-judul">
                  <h3>{t('passkey.kartu')}</h3>
                  {domain && <span className="sub">{domain}</span>}
                </div>
                <button
                  className="btn-ikon pk-tutup"
                  type="button"
                  onClick={tutup}
                  aria-label={t('umum.tutup')}
                >
                  <Ikon ikon={IKON.silang} size={15} tebal={2.4} />
                </button>
              </div>

              <div className="pk-baris">
                <span className="pk-ikon">
                  <Ikon ikon={IKON.orang} size={17} />
                </span>
                <div className="pk-isi">
                  <div className="label">{t('passkey.nama.pengguna')}</div>
                  <div className="nilai">{akun || '—'}</div>
                </div>
                {akun && (
                  <button
                    className="btn-ikon"
                    type="button"
                    onClick={() => salin(akun)}
                    aria-label={`${t('umum.salin')} ${t('passkey.nama.pengguna')}`}
                  >
                    <Ikon ikon={IKON.salin} size={15} />
                  </button>
                )}
              </div>

              <div className="pk-baris">
                <span className="pk-ikon">
                  <Ikon ikon={IKON.dunia} size={17} />
                </span>
                <div className="pk-isi">
                  <div className="label">{t('passkey.domain')}</div>
                  <div className="nilai">{domain || '—'}</div>
                </div>
              </div>

              <div className="pk-baris">
                <span className="pk-ikon">
                  <Ikon ikon={IKON.kunciKecil} size={17} />
                </span>
                <div className="pk-isi">
                  <div className="label">{t('passkey.kunci')}</div>
                  <div className="nilai mono">{pk.id}</div>
                  <div className="pk-kecil">{t('passkey.kunci.ket')}</div>
                </div>
                <button
                  className="btn-ikon"
                  type="button"
                  onClick={() => salin(pk.id)}
                  aria-label={`${t('umum.salin')} ${t('passkey.kunci')}`}
                >
                  <Ikon ikon={IKON.salin} size={15} />
                </button>
              </div>

              <div className="pk-baris">
                <span className="pk-ikon">
                  <Ikon ikon={IKON.kalender} size={17} />
                </span>
                <div className="pk-isi">
                  <div className="label">{t('detail.dibuat')}</div>
                  <div className="nilai">{dibuat || '—'}</div>
                </div>
              </div>

              <div className="pk-baris">
                <span className="pk-ikon">
                  <Ikon ikon={IKON.riwayat} size={17} />
                </span>
                <div className="pk-isi">
                  <div className="label">{t('passkey.digunakan')}</div>
                  <div className="nilai">{t('passkey.digunakan.n', { n: dipakai })}</div>
                  {terakhir && <div className="pk-kecil">{t('passkey.terakhir', { t: terakhir })}</div>}
                </div>
              </div>

              {pk.perangkat && (
                <div className="pk-baris">
                  <span className="pk-ikon">
                    <Ikon ikon={IKON.ponsel} size={17} />
                  </span>
                  <div className="pk-isi">
                    <div className="label">{t('passkey.perangkat')}</div>
                    <div className="nilai">{pk.perangkat}</div>
                  </div>
                </div>
              )}

              <div className="pk-kaki">
                <button
                  className="btn btn-bahaya pk-hapus"
                  type="button"
                  onClick={() => {
                    tutup()
                    window.setTimeout(onHapus, 180)
                  }}
                >
                  <Ikon ikon={IKON.sampah} size={14} />
                  {t('passkey.hapus')}
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
