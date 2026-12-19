import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Item } from '../hook/useVault'
import * as jb from '../jembatan'
import { cariKategori } from '../data/kategori'
import { namaKategori, t } from '../lib/bahasa'
import { IsiKategori } from './PilihKategori'
import { IsiForm } from './FormIsi'
import { Ikon, IKON } from './Ikon'
import { Konfirmasi } from './Konfirmasi'
import { useTutupHalus } from '../hook/useTutupHalus'
import { useRiwayatLapis } from '../hook/useRiwayatLapis'
import { useSempit } from '../hook/useSempit'

type Props = {
  /** item awal; null = belum ada, mulai dari langkah kategori */
  awal: Item | null
  /** langkah pertama saat kartu dibuka */
  mulai?: 'kategori' | 'form'
  brankasList: string[]
  /** brankas tempat item baru disimpan (brankas yang sedang dipilih) */
  brankasAwal?: string
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
}

/**
 * Satu kartu untuk dua langkah: pilih kategori lalu isi formulir.
 *
 * Tinggi kartu dianimasikan 280ms mengikuti isi langkah yang aktif, termasuk
 * saat pesan galat muncul. Keluar di tengah pengisian selalu lewat konfirmasi.
 */
export function KartuItem({
  awal,
  mulai = 'kategori',
  brankasList,
  brankasAwal,
  onTutup,
  onSimpan,
}: Props) {
  const [langkah, setLangkah] = useState<'kategori' | 'form'>(mulai)
  const [kategori, setKategori] = useState(awal?.kategori ?? '')
  const [kotor, setKotor] = useState(false)
  const [tanya, setTanya] = useState<null | 'kategori' | 'tutup'>(null)
  const [tinggi, setTinggi] = useState<number | null>(null)

  const isiRef = useRef<HTMLDivElement>(null)
  const sudahUkur = useRef(false)
  const { kelas, tutup: tutupHalus } = useTutupHalus(onTutup)
  const sempit = useSempit()

  /* tinggi kartu mengikuti isi; ResizeObserver membuat galat ikut beranimasi.
     Tinggi baru dipasang setelah satu frame supaya tinggi lama sempat tergambar
     dan transisi 280ms benar-benar berjalan (kalau dipasang di layout effect,
     browser melompat langsung ke tinggi akhir). */
  useLayoutEffect(() => {
    const el = isiRef.current
    if (!el) return
    sudahUkur.current = true
    let pertama = true
    /* ukur elemen ISI, bukan wadah: scrollHeight wadah tidak pernah lebih kecil
       dari clientHeight-nya, sehingga kartu bisa membesar tapi tidak menyusut.
       .langkah-masuk memakai display:flow-root agar margin anak ikut terhitung. */
    const ukur = () => setTinggi(el.scrollHeight)
    const ro = new ResizeObserver(() => {
      if (pertama) {
        pertama = false
        return
      }
      ukur()
    })
    ro.observe(el)
    const id = requestAnimationFrame(ukur)
    return () => {
      cancelAnimationFrame(id)
      ro.disconnect()
    }
  }, [langkah])

  const tutup = useCallback(() => {
    if (kotor) setTanya('tutup')
    else tutupHalus()
  }, [kotor, tutupHalus])

  const kembali = useCallback(() => {
    // di langkah kategori: panah = tutup
    if (langkah === 'kategori') {
      if (kotor) setTanya('tutup')
      else tutupHalus()
      return
    }
    // di langkah formulir, item baru: kembali ke kategori (konfirmasi bila kotor)
    if (!awal?.id) {
      if (kotor) setTanya('kategori')
      else {
        setKotor(false)
        setLangkah('kategori')
      }
      return
    }
    // menyunting item lama: panah = keluar kartu
    if (kotor) setTanya('tutup')
    else tutupHalus()
  }, [langkah, kotor, tutupHalus, awal])

  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (tanya) setTanya(null)
      else tutup()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [tutup, tanya])

  /*
   * Tombol BACK Android di ponsel: tutup kartu ini, jangan keluar aplikasi.
   *
   * Sebelumnya kartu item TIDAK mendaftarkan diri sebagai lapisan riwayat, jadi
   * back di halaman kategori/formulir langsung menutup aplikasi. Diukur:
   * `history.back()` saat kategori terbuka tidak mengubah apa pun.
   *
   * Di desktop tidak didaftarkan (`sempit` = false): di sana tidak ada tombol
   * back perangkat, dan menambah entri riwayat hanya akan mengotori riwayat
   * peramban.
   */
  /*
   * Tombol BACK perangkat menempuh jalan yang SAMA dengan panah/Batal:
   * kalau ada isian berubah, popup "Buang perubahan?" muncul lebih dulu.
   * Sebelumnya back membuang langsung tanpa bertanya - Kaka menganggap itu
   * tidak konsisten: tombol Batal bertanya, tombol navigasi tidak.
   */
  useRiwayatLapis({ buka: sempit, onTutup: kembali })

  const judul =
    langkah === 'kategori'
      ? t('form.pilih.kategori')
      : awal?.id
        ? t('form.sunting')
        : `${t('form.item.baru')} · ${namaKategori(kategori, cariKategori(kategori)?.nama ?? kategori)}`

  return (
    <>
    <div className={'tirai ' + kelas} onMouseDown={tutup}>
      <div
        className={'modal modal-item ' + kelas + (langkah === 'kategori' ? ' langkah-kategori' : '')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-kepala kepala-kategori">
          <button
            className="btn-ikon tombol-balik"
            type="button"
            onClick={kembali}
            aria-label={langkah === 'kategori' ? t('umum.tutup') : t('umum.kembali')}
            title={langkah === 'kategori' ? t('umum.tutup') : t('umum.kembali')}
          >
            <Ikon ikon={IKON.kiri} size={19} />
          </button>
          <h3>{judul}</h3>

          {/*
            Tombol Simpan pindah ke pojok kanan kepala (permintaan Kaka,
            ponsel saja). Di desktop tombol ini disembunyikan dan kaki
            formulir di bawah tetap seperti semula.
            `form` menghubungkan tombol ini ke <form> di IsiForm tanpa
            perlu mengoper ref.
          */}
          {langkah === 'form' && (
            <button
              className="simpan-kepala"
              type="submit"
              form="form-item"
              aria-label={t('umum.simpan')}
              title={t('umum.simpan')}
            >
              {t('umum.simpan')}
            </button>
          )}
        </div>

        <div
          className={'isi-kartu-item' + (sudahUkur.current ? ' terukur' : '')}
          style={tinggi !== null ? { height: tinggi } : undefined}
        >
          <div ref={isiRef} key={langkah} className="langkah-masuk">
            {langkah === 'kategori' ? (
              <IsiKategori
                onPilih={(id) => {
                  setKategori(id)
                  setLangkah('form')
                }}
              />
            ) : (
              <IsiForm
                awal={
                  awal ?? jb.itemKosong(kategori || 'login', brankasAwal ?? brankasList[0] ?? '')
                }
                brankasList={brankasList}
                /*
                 * Batal di formulir memakai `kembali`, BUKAN `tutup`.
                 *
                 * `tutup` selalu menutup seluruh kartu. Untuk item baru, itu
                 * melewati langkah kategori: konfirmasi "buang isian" lalu
                 * langsung kembali ke daftar. Alur yang diminta Kaka:
                 *
                 *   buat item > batal > popup > KATEGORI > daftar
                 *
                 * `kembali` sudah tahu bedanya: item baru mundur ke kategori,
                 * item lama langsung keluar kartu.
                 */
                onTutup={kembali}
                onSimpan={onSimpan}
                onKotor={setKotor}
              />
            )}
          </div>
        </div>
      </div>
    </div>

      {tanya && (
        <Konfirmasi
          judul={t('kartu.buang.judul')}
          pesan={t('kartu.buang.pesan')}
          teksYa={t('kartu.buang.ya')}
          bahaya
          onYa={() => {
            if (tanya === 'kategori') {
              setKotor(false)
              setTanya(null)
              setLangkah('kategori')
            } else {
              /*
               * Tutup beranimasi, bukan `onTutup` langsung: kartu memudar keluar
               * 160 ms seperti jalur Batal biasa, jadi tiga jalan keluar
               * (panah, Batal, konfirmasi) terasa sama.
               */
              setTanya(null)
              tutupHalus()
            }
          }}
          onTutup={() => setTanya(null)}
        />
      )}
    </>
  )
}
