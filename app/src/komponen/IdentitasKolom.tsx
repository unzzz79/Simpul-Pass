import { Ikon, IKON } from './Ikon'
import { t } from '../lib/bahasa'
import { contoh } from '../lib/bahasa'

type Props = {
  /** kategori ini boleh membelah kolom jadi Email + Nama pengguna */
  bisaPisah: boolean
  pisah: boolean
  email: string
  pengguna: string
  salahEmail: boolean
  salahPengguna: boolean
  onEmail: (v: string) => void
  onPengguna: (v: string) => void
  /** `dariEmail` = isi email yang ada ditebak lalu dipindah ke kolom yang cocok */
  onPisah: (dariEmail: boolean) => void
  onGabung: () => void
  /** kolom hasil pisah sedang dianimasikan keluar sebelum digabung lagi */
  keluar?: boolean
}

/**
 * Kolom identitas: satu kolom "Email atau nama pengguna" yang bisa dibelah
 * jadi dua lewat tombol + di dalam kolom, seperti Proton Pass.
 *
 * Kenapa tidak selalu dua kolom: hampir semua situs memakai satu kolom untuk
 * email maupun nama pengguna. Dua kotak kosong sejak awal membuat pemakai
 * harus menebak, dan kalau salah tempat maka isi-otomatis peramban tidak
 * menemukan kolomnya. Jadi default satu kolom, dan yang butuh memisah tinggal
 * menekan +.
 */
export function IdentitasKolom({
  bisaPisah,
  pisah,
  email,
  pengguna,
  salahEmail,
  salahPengguna,
  onEmail,
  onPengguna,
  onPisah,
  onGabung,
  keluar = false,
}: Props) {
  const kelas = (salah: boolean) => 'input' + (salah ? ' galat-medan' : '')

  if (pisah) {
    return (
      <>
        <label className={'label label-medan ' + (keluar ? 'keluar-atas' : 'masuk-bawah')}>
          {t('form.email')}
        </label>
        <div className={'input-pil ' + (keluar ? 'keluar-atas' : 'masuk-bawah')}>
          <input
            className={kelas(salahEmail) + ' email'}
            value={email}
            onChange={(e) => onEmail(e.target.value)}
            placeholder={contoh('nama@contoh.id')}
          />
          {bisaPisah && (
            <button
              className="btn-ikon tombol-pisah"
              type="button"
              onClick={onGabung}
              title={t('form.gabung')}
              aria-label={t('form.gabung')}
            >
              <Ikon ikon={IKON.silang} size={13} />
            </button>
          )}
        </div>

        <label
          className={
            'label label-medan ' + (keluar ? 'keluar-atas kedua' : 'masuk-bawah kedua')
          }
        >
          {t('form.pengguna.saja')}
        </label>
        <input
          className={
            kelas(salahPengguna) +
            ' pengguna ' +
            (keluar ? 'keluar-atas kedua' : 'masuk-bawah kedua')
          }
          value={pengguna}
          onChange={(e) => onPengguna(e.target.value)}
          placeholder={contoh('rizky.unzzz')}
        />
      </>
    )
  }

  return (
    <>
      <label className="label label-medan">{t('form.pengguna')}</label>
      <div className="input-pil">
        <input
          className={kelas(salahEmail) + ' email'}
          value={email}
          onChange={(e) => onEmail(e.target.value)}
          placeholder={contoh('nama@contoh.id')}
        />
        {bisaPisah && (
          <button
            className="btn-ikon tombol-pisah"
            type="button"
            onClick={() => onPisah(true)}
            title={t('form.pisah')}
            aria-label={t('form.pisah')}
          >
            <Ikon ikon={IKON.tambah} size={13} />
          </button>
        )}
      </div>
    </>
  )
}