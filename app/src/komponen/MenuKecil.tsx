import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import { Ikon } from './Ikon'

type Props = {
  ikon: LucideIcon
  label: string
  /** lebar kartu mengambang */
  lebar?: number
  /** kelas tambahan untuk kartu, mis. "brankas" agar gayanya sama dengan sidebar */
  kelas?: string
  children: ReactNode
}

/**
 * Tombol ikon di header yang membuka kartu mengambang.
 *
 * Dipakai di layar sempit (di bawah 900px), saat sidebar brankas disembunyikan
 * dan digantikan dua tombol: daftar brankas dan menu.
 *
 * Kartu dirender lewat portal ke document.body — sama seperti dropdown Pilihan —
 * karena `.halaman` memakai transform sehingga position: fixed di dalamnya
 * dihitung dari kartu, bukan dari layar.
 */
export function MenuKecil({ ikon, label, lebar = 264, kelas, children }: Props) {
  const [buka, setBuka] = useState(false)
  const [pergi, setPergi] = useState(false)
  const tutupHalus = () => {
    setPergi(true)
    window.setTimeout(() => {
      setBuka(false)
      setPergi(false)
    }, 100)
  }
  const [pos, setPos] = useState({ kiri: 8, atas: 8 })
  const tombol = useRef<HTMLButtonElement>(null)

  /*
   * Posisi dihitung SEBELUM kartu digambar (26 Des 2026).
   *
   * Dulu posisi hanya dihitung di `useEffect` yang berjalan setelah bingkai
   * pertama dilukis. Di jendela desktop selisihnya tidak terlihat karena
   * halamannya sudah berat; di popup ekstensi kartu sempat tampil sekejap di
   * pojok kiri atas (posisi awalnya 8,8) sebelum melompat ke bawah tombolnya.
   *
   * Sekarang nilai awal state dibaca langsung dari kotak tombol saat klik,
   * jadi bingkai pertama sudah di tempat yang benar.
   */
  const ukur = () => {
    const r = tombol.current?.getBoundingClientRect()
    if (!r) return { kiri: 8, atas: 8 }
    return {
      kiri: Math.max(8, Math.min(r.left, window.innerWidth - lebar - 8)),
      atas: r.bottom + 6,
    }
  }

  // hanya satu kartu yang boleh terbuka: membuka satu menutup yang lain
  useEffect(() => {
    const tutup = () => setBuka(false)
    window.addEventListener('simpul:tutup-menu-kecil', tutup)
    return () => window.removeEventListener('simpul:tutup-menu-kecil', tutup)
  }, [])

  useEffect(() => {
    if (!buka) return
    setPos(ukur())
    const tutup = (e: MouseEvent) => {
      // kartu dirender lewat portal ke <body>, jadi bukan keturunan .menu-kecil.
      // Tanpa menyebut .menu-kecil-kartu di sini, mousedown di dalam kartu
      // dianggap klik luar: kartu menutup sebelum click sempat menusuk tombol.
      if (!(e.target as HTMLElement).closest('.menu-kecil, .menu-kecil-kartu')) tutupHalus()
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutupHalus()
    }
    document.addEventListener('mousedown', tutup)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', tutup)
      document.removeEventListener('keydown', esc)
    }
  }, [buka, lebar])

  return (
    <span className="menu-kecil">
      <button
        ref={tombol}
        type="button"
        className={'btn-ikon' + (buka ? ' aktif' : '')}
        aria-label={label}
        aria-expanded={buka}
        title={label}
        onClick={() => {
          const bukaBaru = !buka
          if (bukaBaru) {
            window.dispatchEvent(new Event('simpul:tutup-menu-kecil'))
            /* ukur dulu, baru gambar: tanpa ini kartu lahir di pojok 8,8 */
            setPos(ukur())
          }
          setBuka(bukaBaru)
        }}
      >
        <Ikon ikon={ikon} size={16} />
      </button>
      {buka &&
        createPortal(
          <div
            className={'menu-kecil-kartu' + (kelas ? ' ' + kelas : '') + (pergi ? ' pergi' : '')}
            style={{ left: pos.kiri, top: pos.atas, width: lebar }}
            onClick={() => setBuka(false)}
          >
            {/* Guliran dipisah dari bingkai kartu: kalau kartu sendiri yang
                menggulir, batang gulirnya duduk di dalam padding dan terlihat
                melayang, tidak menempel tepi. */}
            <div className="menu-kecil-isi">
              {children}
            </div>
          </div>,
          document.body,
        )}
    </span>
  )
}