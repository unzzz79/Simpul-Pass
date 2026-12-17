import type { CSSProperties } from 'react'
import { useEffect, useRef, useState } from 'react'
import { KATEGORI_BARU } from '../data/kategori'
import { namaKategori, namaKelompok, t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { useSempit } from '../hook/useSempit'

/**
 * Nama kategori satu baris. Bila tidak muat, teks bergeser sendiri sampai ujung
 * lalu kembali — lebarnya diukur, bukan angka mati.
 */
function NamaKategori({ teks }: { teks: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [lebih, setLebih] = useState(0)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ukur = () => setLebih(Math.max(0, el.scrollWidth - el.clientWidth))
    ukur()
    const ro = new ResizeObserver(ukur)
    ro.observe(el)
    return () => ro.disconnect()
  }, [teks])

  return (
    <span
      ref={ref}
      className={'nama-kategori' + (lebih > 0 ? ' lebih' : '')}
      style={
        lebih > 0
          ? ({ '--lebih-px': `${lebih}px` } as CSSProperties)
          : undefined
      }
    >
      {teks}
    </span>
  )
}


type Props = {
  onPilih: (kategori: string) => void
  onTutup: () => void
}

const URUTAN = ['Umum', 'Teknologi', 'Keuangan', 'Pribadi']

/**
 * Satu tombol kategori - dipakai dua susunan (desktop & ponsel) supaya isinya
 * tidak pernah bercabang.
 *
 * `pakaiKelompok` menambahkan "(Umum)" di belakang nama. Sejak 17 Des 2026
 * ponsel juga memakai judul kelompok sendiri, jadi keduanya `false`; prop ini
 * dipertahankan supaya tidak perlu mengubah pemanggil lain.
 */
function TombolKategori({
  k,
  onPilih,
  pakaiKelompok,
}: {
  k: (typeof KATEGORI_BARU)[number]
  onPilih: (kategori: string) => void
  pakaiKelompok: boolean
}) {
  return (
    <button
      type="button"
      className="kartu-kategori-pilih"
      onClick={() => onPilih(k.id)}
    >
      <span
        className="ikon-kategori"
        /*
         * Warna diserahkan ke CSS lewat variabel, bukan dipasang langsung.
         * Latar pastel (#EFF6FF) hampir putih, jadi di mode gelap ia
         * menyilaukan; CSS mencampurnya ke permukaan gelap memakai warna
         * kategori itu sendiri.
         */
        style={
          {
            '--warna-kat': k.warna,
            '--latar-kat': k.latar,
          } as CSSProperties
        }
      >
        <k.ikon size={17} strokeWidth={1.9} />
      </span>
      <span className="teks-kategori">
        <NamaKategori teks={namaKategori(k.id, k.nama)} />
        {pakaiKelompok && (
          <span className="kategori-kelompok">({namaKelompok(k.kelompok)})</span>
        )}
      </span>
    </button>
  )
}

export function IsiKategori({ onPilih }: { onPilih: (kategori: string) => void }) {
  const sempit = useSempit()

  /*
   * DESKTOP: EMPAT KOLOM KELOMPOK - bentuk sebelum 16 Des, dikembalikan atas
   * permintaan Kaka ("khusus desktop katagori 4"). Satu kolom = satu kelompok,
   * dengan judulnya di atas.
   *
   * PONSEL: satu kolom, empat kelompok bertumpuk (judul 24px), keterangan
   * kelompok di tiap baris dibuang. Sebelumnya satu daftar datar tanpa judul.
   *
   * Yang membedakan keduanya hanya susunan - tombolnya fungsi yang sama, jadi
   * ikon, warna, dan perilaku klik tidak mungkin melenceng.
   */
  if (!sempit) {
    return (
      <div className="daftar-kategori">
        {URUTAN.map((grup) => {
          const isi = KATEGORI_BARU.filter((k) => k.kelompok === grup)
          if (!isi.length) return null
          return (
            <section key={grup} className="kelompok-kategori">
              <h4 className="judul-kelompok">{namaKelompok(grup)}</h4>
              <div className="grid-kategori">
                {isi.map((k) => (
                  <TombolKategori key={k.id} k={k} onPilih={onPilih} pakaiKelompok={false} />
                ))}
              </div>
            </section>
          )
        })}
      </div>
    )
  }

  /*
   * PONSEL: empat kelompok bertumpuk dengan judul 24px (permintaan Kaka,
   * 17 Des 2026). Sebelumnya satu daftar datar tanpa judul kelompok, dengan
   * keterangan "(Umum)" menempel di tiap baris. Sekarang keterangan itu
   * dibuang dan kelompoknya diberi judul sendiri - sama seperti desktop,
   * hanya saja satu kolom.
   */
  return (
    <div className="daftar-kategori daftar-kategori-ponsel">
      {URUTAN.map((grup) => {
        const isi = KATEGORI_BARU.filter((k) => k.kelompok === grup)
        if (!isi.length) return null
        return (
          <section key={grup} className="kelompok-kategori">
            <h4 className="judul-kelompok">{namaKelompok(grup)}</h4>
            <div className="grid-kategori">
              {isi.map((k) => (
                <TombolKategori key={k.id} k={k} onPilih={onPilih} pakaiKelompok={false} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

/**
 * Panel pilih kategori sebagai kartu mandiri (dipakai bila tidak lewat KartuItem).
 *
 * Kategori dikelompokkan supaya 13 pilihan tidak tampil sebagai satu grid
 * panjang tanpa arah. Tiap kartu memakai ikon dan warna kategorinya sendiri.
 */
export function PilihKategori({ onPilih, onTutup }: Props) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onTutup])

  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal modal-kategori" onClick={(e) => e.stopPropagation()}>
        <div className="modal-kepala kepala-kategori">
          <button className="btn-ikon tombol-balik" type="button" onClick={onTutup} aria-label={t('umum.batal')}>
            <Ikon ikon={IKON.kiri} size={17} />
          </button>
          <h3>{t('form.pilih.kategori')}</h3>
        </div>

        <IsiKategori onPilih={onPilih} />
      </div>
    </div>
  )
}