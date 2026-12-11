import { Ikon, IKON } from './Ikon'
import { t } from '../lib/bahasa'
import { contoh } from '../lib/bahasa'

type Props = {
  /** kategori ini boleh menambah kolom nama pengguna */
  bisaPisah: boolean
  /** kolom nama pengguna sedang ditampilkan */
  pisah: boolean
  email: string
  pengguna: string
  salahEmail: boolean
  salahPengguna: boolean
  onEmail: (v: string) => void
  onPengguna: (v: string) => void
  onPisah: () => void
  onGabung: () => void
  /** kolom nama pengguna sedang dianimasikan menutup sebelum dibuang */
  keluar?: boolean
}

/**
 * Kolom identitas: satu kolom "Email atau nama pengguna" dengan tombol + untuk
 * **menambah** satu kolom nama pengguna di bawahnya.
 *
 * Bedanya dengan versi sebelumnya: dulu tombol + membelah kolom yang ada jadi
 * dua — kolom lama ikut hilang dan digambar ulang, sehingga animasinya terlihat
 * seperti seluruh blok dibongkar. Sekarang kolom email tidak pernah disentuh;
 * labelnya hanya berganti nama ("Email atau nama pengguna" -> "Email"), dan
 * kolom nama pengguna muncul sebagai kolom tambahan, sama seperti menambah
 * kolom kustom.
 *
 * Kenapa default-nya satu kolom: hampir semua situs memakai satu kolom untuk
 * email maupun nama pengguna. Dua kotak kosong sejak awal membuat pemakai
 * harus menebak, dan kalau salah tempat isi-otomatis peramban tidak menemukan
 * kolomnya.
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

  return (
    /*
     * Email dan kolom tambahannya dibungkus satu wadah. Alasannya bukan
     * kerapian: sebagai anak langsung grid formulir, kolom nama pengguna
     * menambah satu celah `gap` (8 px) di atas dan di bawahnya. Saat elemen
     * itu dilepas setelah animasi, celahnya ikut hilang dan sisa formulir
     * melompat 8 px — persis "jegleg" yang masih terasa.
     *
     * Di dalam wadah ini jarak diatur lewat margin, bukan gap, sehingga saat
     * kolom tambahan mengecil marginnya ikut mengecil dan tidak ada celah
     * yang tersisa untuk hilang mendadak.
     */
    <div className="identitas-pasangan">
      {/* kolom email: selalu ada, tidak pernah ikut beranimasi keluar-masuk.
          Yang berubah cuma namanya saat kolom nama pengguna ditambahkan. */}
      <label className="label label-medan">
        {/*
         * Dua teks ditumpuk di satu sel grid, lalu saling tukar opasitas:
         * yang lama memudar keluar sambil yang baru memudar masuk. Dulu teks
         * diganti dengan `key` sehingga hanya ada animasi masuk — teks lama
         * hilang seketika dan tidak terlihat seperti silang-pudar.
         */}
        <span className="label-tukar">
          <span className={pisah ? 'pudar' : ''}>{t('form.pengguna')}</span>
          <span className={pisah ? '' : 'pudar'} aria-hidden={!pisah}>
            {t('form.email')}
          </span>
        </span>
      </label>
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
            onClick={() => (pisah ? onGabung() : onPisah())}
            title={pisah ? t('form.gabung') : t('form.pisah')}
            aria-label={pisah ? t('form.gabung') : t('form.pisah')}
          >
            <Ikon ikon={pisah ? IKON.silang : IKON.tambah} size={13} />
          </button>
        )}
      </div>

      {/* kolom tambahan: nama pengguna. Dibungkus satu wadah supaya tingginya
          bisa disusutkan beranimasi saat ditutup — tanpa ini ruangnya hilang
          seketika dan sisa formulir melompat. */}
      {pisah && (
        <div className={'identitas-extra' + (keluar ? ' keluar' : ' masuk')}>
          <div className="identitas-extra-isi">
            <label className="label label-medan">{t('form.pengguna.saja')}</label>
            <input
              className={kelas(salahPengguna) + ' pengguna'}
              value={pengguna}
              onChange={(e) => onPengguna(e.target.value)}
              placeholder={contoh('rizky.unzzz')}
            />
          </div>
        </div>
      )}
    </div>
  )
}
