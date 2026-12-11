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
  /** blok sedang dianimasikan menutup sebelum digabung lagi */
  keluar?: boolean
  /** kolom tunggal baru saja muncul dari penggabungan */
  baruGabung?: boolean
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
 *
 * Kenapa dibungkus satu div: sebelumnya label dan isian ditulis sebagai anak
 * langsung grid formulir, sehingga saat digabung ruang dua baris itu hilang
 * sekaligus — animasi memudar tidak sempat menutup tinggi, dan tata letak
 * melompat. Dengan satu pembungkus, tinggi blok bisa disusutkan beranimasi
 * (grid-template-rows 1fr -> 0fr) dan sisa formulir bergeser halus.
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
  baruGabung = false,
}: Props) {
  const kelas = (salah: boolean) => 'input' + (salah ? ' galat-medan' : '')

  const kelasBlok =
    'identitas-blok' +
    (keluar ? ' keluar' : pisah ? ' masuk' : baruGabung ? ' gabung' : '')

  return (
    <div className={kelasBlok}>
      <div className="identitas-isi">
        {pisah ? (
          <>
            <label className="label label-medan">{t('form.email')}</label>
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
                  onClick={onGabung}
                  title={t('form.gabung')}
                  aria-label={t('form.gabung')}
                >
                  <Ikon ikon={IKON.silang} size={13} />
                </button>
              )}
            </div>

            <label className="label label-medan">{t('form.pengguna.saja')}</label>
            <input
              className={kelas(salahPengguna) + ' pengguna'}
              value={pengguna}
              onChange={(e) => onPengguna(e.target.value)}
              placeholder={contoh('rizky.unzzz')}
            />
          </>
        ) : (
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
        )}
      </div>
    </div>
  )
}
