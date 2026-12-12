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
  /** tarik-magnet antarbaris saat kartu digulir */
  tarik?: boolean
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
export function MenuKecil({ ikon, label, lebar = 264, kelas, tarik, children }: Props) {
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
  const isi = useRef<HTMLDivElement>(null)

  // hanya satu kartu yang boleh terbuka: membuka satu menutup yang lain
  useEffect(() => {
    const tutup = () => setBuka(false)
    window.addEventListener('simpul:tutup-menu-kecil', tutup)
    return () => window.removeEventListener('simpul:tutup-menu-kecil', tutup)
  }, [])

  useEffect(() => {
    if (!buka) return
    const r = tombol.current?.getBoundingClientRect()
    if (r) {
      setPos({
        kiri: Math.max(8, Math.min(r.left, window.innerWidth - lebar - 8)),
        atas: r.bottom + 6,
      })
    }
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

  /*
   * Tarik-magnet: saat kartu digulir, tiap baris tertinggal sedikit ke arah
   * datangnya guliran lalu dilepas kembali. Baris paling atas tertinggal
   * paling jauh, baris berikutnya makin sedikit — jadi terlihat ditarik satu
   * per satu, bukan bergerak serentak.
   *
   * Angkanya dihitung dari selisih posisi gulir antarkeadaan, bukan dari
   * waktu: ketika guliran berhenti selisihnya nol dan semua baris kembali
   * sendiri. Tidak ada animasi yang tertinggal berjalan.
   */
  /*
   * Bergantung juga pada `buka`: kartu dirender lewat portal hanya saat
   * terbuka, jadi pada render pertama ref isi masih kosong. Tanpa `buka` di
   * daftar ketergantungan, efek ini berjalan sekali saat kartu belum ada dan
   * tidak pernah dipasang lagi — terukur nol transform sebelum diperbaiki.
   */
  useEffect(() => {
    const kotak = isi.current
    if (!kotak || !tarik) return
    /*
     * Diperiksa lagi setiap kali menggulir, bukan sekali saat dipasang:
     * setelan "kurangi gerak" bisa berubah saat aplikasi sedang terbuka, dan
     * efek yang sudah terpasang tidak akan tahu. Terukur: tanpa ini baris
     * tetap bergeser walau reduced-motion menyala.
     */
    const gerakDikurangi = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const baris = Array.from(kotak.querySelectorAll<HTMLElement>('.nav-item'))
    /*
     * Jeda bertingkat: baris pertama bergerak lebih dulu, berikutnya menyusul.
     * Inilah yang membuatnya terlihat ditarik satu per satu. Nilainya dipasang
     * sekali di sini, bukan di setiap kejadian gulir.
     */
    baris.forEach((b, i) => {
      b.style.transitionDelay = `${Math.min(90, i * 14)}ms`
    })
    let lalu = kotak.scrollTop
    let jeda = 0

    const lepas = () => {
      for (const b of baris) b.style.removeProperty('transform')
    }

    const hitung = () => {
      const kini = kotak.scrollTop
      const langkah = kini - lalu
      lalu = kini
      if (Math.abs(langkah) < 0.5) return

      /* dibatasi 14 px: lebih dari itu baris terlihat lepas dari tempatnya */
      const tarikan = Math.max(-14, Math.min(14, langkah * 0.55))
      for (let i = 0; i < baris.length; i += 1) {
        /* 1 / 0.82 / 0.68 … baris ke-6 sudah hampir diam */
        const bobot = Math.max(0, 1 - i * 0.18)
        baris[i].style.transform = `translateY(${(tarikan * bobot).toFixed(2)}px)`
      }
    }

    /*
     * Ditulis langsung di penangan gulir, tanpa requestAnimationFrame.
     * Barisnya cuma belasan dan hanya satu properti yang diubah, jadi biayanya
     * jauh di bawah satu milidetik. Lewat rAF, guliran yang berhenti sebelum
     * bingkai berikutnya tidak pernah menggerakkan apa pun.
     */
    const saatGulir = () => {
      if (gerakDikurangi()) {
        lepas()
        return
      }
      hitung()
      window.clearTimeout(jeda)
      jeda = window.setTimeout(lepas, 120)
    }

    kotak.addEventListener('scroll', saatGulir, { passive: true })
    return () => {
      kotak.removeEventListener('scroll', saatGulir)
      window.clearTimeout(jeda)
      lepas()
      for (const b of baris) b.style.removeProperty('transition-delay')
    }
  }, [tarik, buka])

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
          if (bukaBaru) window.dispatchEvent(new Event('simpul:tutup-menu-kecil'))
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
            <div className="menu-kecil-isi" ref={isi}>
              {children}
            </div>
          </div>,
          document.body,
        )}
    </span>
  )
}