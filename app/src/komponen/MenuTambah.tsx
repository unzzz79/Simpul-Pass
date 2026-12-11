import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  /** elemen tombol pemicu, untuk menghitung letak panel */
  jangkar: HTMLElement | null
  onHubungkan: () => void
  onTag: () => void
  onTutup: () => void
}

/**
 * Menu kecil dua pilihan di atas tombol "Tambah Node".
 *
 * Kenapa popup, bukan dua tombol terpisah: kartu Tag Node sudah punya daftar
 * pil yang bisa panjang. Menambah dua tombol permanen di sana membuat baris
 * pil makin sesak. Satu tombol + menu 160 ms lebih ringan dipandang.
 *
 * Panel dilukis lewat portal ke body karena `.lipat > .lipat-dalam` memakai
 * `overflow: hidden` untuk animasi buka-tutup kartu — panel yang tinggal di
 * dalamnya akan terpotong.
 */
export function MenuTambah({ jangkar, onHubungkan, onTag, onTutup }: Props) {
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const [keluar, setKeluar] = useState(false)

  useEffect(() => {
    const r = jangkar?.getBoundingClientRect()
    if (!r) return
    const lebar = 236
    const tinggi = 96
    const kiri = Math.min(Math.max(8, r.left), window.innerWidth - lebar - 8)
    /* lebih sering ke atas tombol: kartu tag ada di bagian bawah panel detail */
    const atas = r.top - tinggi - 8
    const top = atas > 8 ? atas : r.bottom + 8
    setPos({ top, left: kiri })
  }, [jangkar])

  const tutup = (lanjut: () => void) => {
    setKeluar(true)
    window.setTimeout(() => {
      onTutup()
      lanjut()
    }, 140)
  }

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const s = e.target as Element | null
      if (!s?.closest?.('.menu-tambah') && !jangkar?.contains(s)) {
        setKeluar(true)
        window.setTimeout(onTutup, 140)
      }
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setKeluar(true)
        window.setTimeout(onTutup, 140)
      }
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [jangkar, onTutup])

  return createPortal(
    <div
      className={'menu-tambah ' + (keluar ? 'keluar' : 'masuk')}
      style={{ top: pos.top, left: pos.left }}
      role="menu"
      aria-label={t('detail.tambah.node')}
    >
      <button
        type="button"
        role="menuitem"
        className="mt-opsi"
        onClick={() => tutup(onHubungkan)}
      >
        <span className="mt-ikon">
          <Ikon ikon={IKON.tautan} size={16} tebal={2} />
        </span>
        <span className="mt-teks">
          <span className="mt-judul">{t('detail.hubungkan.akun')}</span>
          <span className="mt-ket">{t('detail.hubungkan.ket')}</span>
        </span>
      </button>

      <button type="button" role="menuitem" className="mt-opsi" onClick={() => tutup(onTag)}>
        <span className="mt-ikon">
          <Ikon ikon={IKON.tag} size={16} tebal={2} />
        </span>
        <span className="mt-teks">
          <span className="mt-judul">{t('detail.tag.bebas')}</span>
          <span className="mt-ket">{t('detail.tag.bebas.ket')}</span>
        </span>
      </button>
    </div>,
    document.body,
  )
}
