import { useEffect, useRef, useState } from 'react'
import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

type Props = {
  semat: boolean
  /** kategori login: boleh dikecualikan dari Monitor */
  login: boolean
  /** sudah masuk daftar hitam */
  kecuali: boolean
  onPindah: () => void
  onGandakan: () => void
  onSemat: () => void
  onHapus: () => void
  onKecualikan: () => void
}

/**
 * Menu titik tiga versi PONSEL.
 *
 * Kenapa berkas sendiri, bukan cabang di `PanelDetail.tsx`: Kaka memutuskan
 * perubahan tampilan Android dikerjakan di komponennya sendiri supaya desktop
 * tidak pernah ikut berubah (lihat references/ponsel-android-ui.md). Logika
 * aksinya tetap satu - komponen ini hanya menggambar, pemanggilnya `App`.
 *
 * Satu hal yang berbeda dari versi desktop:
 *
 * Menu menutup diri saat disentuh di luar. Versi desktop hanya menutup bila
 * salah satu tombolnya ditekan, sehingga popup bisa tertinggal terbuka di atas
 * halaman - keluhan "popup sematkan hilang jika klik di luar".
 *
 * Baris "Sematkan" di sini SENGAJA sama dengan desktop (ikon + tulisan). Sempat
 * dibuat ikon-saja karena salah tafsir: yang Kaka minta dihilangkan adalah label
 * "DISEMATKAN (n)" di halaman DAFTAR, bukan baris menu ini.
 *
 * Pendengar ditumpangkan ke `document` fase tangkap dan memakai `pointerdown`:
 * sentuhan Android mengirim `pointerdown`, bukan `mousedown`, dan fase tangkap
 * membuat penutupan terjadi sebelum tombol di luar sempat bereaksi.
 */
export function MenuTitik3({
  semat,
  login,
  kecuali,
  onPindah,
  onGandakan,
  onSemat,
  onHapus,
  onKecualikan,
}: Props) {
  const [buka, setBuka] = useState(false)
  const akar = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!buka) return
    const luar = (e: Event) => {
      const sasaran = e.target as Node | null
      if (sasaran && akar.current?.contains(sasaran)) return
      setBuka(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', luar, true)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar, true)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  return (
    <div className="menu-titik3" ref={akar}>
      <button
        type="button"
        className={'btn-ikon' + (buka ? ' aktif' : '')}
        onClick={() => setBuka((v) => !v)}
        aria-label={t('detail.menu.lain')}
        aria-expanded={buka}
        aria-haspopup="menu"
        title={t('detail.menu.lain')}
      >
        <Ikon ikon={IKON.titik3} size={16} tebal={2.5} />
      </button>

      {buka && (
        <div className="menu menu-ponsel" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setBuka(false)
              onPindah()
            }}
          >
            <Ikon ikon={IKON.pindah} size={15} /> {t('detail.pindah')}
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setBuka(false)
              onGandakan()
            }}
          >
            <Ikon ikon={IKON.duplikat} size={15} /> {t('detail.gandakan')}
          </button>

          {/*
            Tulisannya HARUS ada - sama seperti versi desktop.
            Dulu sempat ikon-saja karena salah tafsir permintaan Kaka: yang ia
            minta dihilangkan adalah label "DISEMATKAN (n)" di HALAMAN DAFTAR,
            bukan baris menu di halaman detail. Tanpa tulisan, barisnya jadi
            satu-satunya menu tanpa keterangan dan sulit ditebak.
          */}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setBuka(false)
              onSemat()
            }}
          >
            <Ikon ikon={IKON.bintang} size={15} isi={semat} />{' '}
            {semat ? t('detail.lepas.semat') : t('detail.semat')}
          </button>

          {login && (
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setBuka(false)
                onKecualikan()
              }}
            >
              <Ikon ikon={IKON.mata} size={15} />{' '}
              {kecuali
                ? t('detail.kembalikan.monitor')
                : t('detail.kecualikan.monitor')}
            </button>
          )}

          <hr />

          <button
            type="button"
            role="menuitem"
            className="bahaya"
            onClick={() => {
              setBuka(false)
              onHapus()
            }}
          >
            <Ikon ikon={IKON.sampah} size={15} /> {t('detail.sampah')}
          </button>
        </div>
      )}
    </div>
  )
}