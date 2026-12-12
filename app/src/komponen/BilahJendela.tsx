import { useEffect, useState } from 'react'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { Ikon, IKON } from './Ikon'
import { t } from '../lib/bahasa'
import * as jb from '../jembatan'

/**
 * Tombol jendela buatan sendiri.
 *
 * Jendela SIMPUL kini tanpa dekorasi Windows (`decorations: false`), jadi tiang
 * bawaan — lengkap dengan judul dan ikon — tidak ada lagi. Tombol minimize,
 * maksimalkan, dan tutup harus digambar sendiri di kepala aplikasi.
 *
 * Klik ganda dan seret sudah ditangani Tauri sendiri lewat
 * `data-tauri-drag-region` pada kepala, termasuk maksimalkan saat klik ganda.
 * Tombol di sini hanya perlu memanggil API jendela.
 */
export function BilahJendela() {
  const [maks, setMaks] = useState(false)

  useEffect(() => {
    if (!jb.DI_TAURI) return
    const w = getCurrentWindow()
    let hidup = true

    const baca = async () => {
      const nilai = await w.isMaximized()
      if (hidup) setMaks(nilai)
    }
    void baca()

    // status maksimal berubah juga saat pemakai menyeret jendela ke tepi layar
    // atau menekan tombol Snap, bukan hanya lewat tombol di sini
    const lepas = w.onResized(() => void baca())
    return () => {
      hidup = false
      void lepas.then((f) => f())
    }
  }, [])

  // di peramban (dev server) tidak ada jendela Tauri: tombolnya tidak berguna
  if (!jb.DI_TAURI) return null

  const w = getCurrentWindow()

  return (
    <div className="bilah-jendela">
      <button
        type="button"
        className="bj-tombol"
        title={t('jendela.min')}
        aria-label={t('jendela.min')}
        onClick={() => void w.minimize()}
      >
        <Ikon ikon={IKON.minim} size={12} />
      </button>
      <button
        type="button"
        className="bj-tombol"
        title={maks ? t('jendela.pulih') : t('jendela.maks')}
        aria-label={maks ? t('jendela.pulih') : t('jendela.maks')}
        onClick={() => void w.toggleMaximize()}
      >
        <Ikon ikon={maks ? IKON.pulih : IKON.maksim} size={12} />
      </button>
      <button
        type="button"
        className="bj-tombol bj-tutup"
        title={t('jendela.tutup')}
        aria-label={t('jendela.tutup')}
        onClick={() => void w.close()}
      >
        <Ikon ikon={IKON.silang} size={12} />
      </button>
    </div>
  )
}