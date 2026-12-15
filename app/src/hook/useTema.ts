import { useEffect, useState } from 'react'
import { aturBilahSistem } from '../lib/bilah'

export type Tema = 'terang' | 'gelap' | 'sistem'

const KUNCI = 'simpul-tema'

/** Durasi pudar peralihan tema. Compositor saja, tidak memicu raster ulang. */
const DURASI_PUDAR = 220

/**
 * Animasi pudar yang sedang berjalan.
 *
 * Disimpan di tingkat modul supaya seluruh pemanggil (tombol sidebar dan
 * setelan) berbagi satu penjaga, dan supaya klik beruntun membatalkan yang
 * lama alih-alih menumpuk lapisan animasi.
 */
let animasiBerjalan: Animation | null = null

function temaAwal(): Tema {
  const tersimpan = localStorage.getItem(KUNCI)
  if (tersimpan === 'terang' || tersimpan === 'gelap' || tersimpan === 'sistem') return tersimpan
  return 'terang'
}

function temaSistem(): 'terang' | 'gelap' {
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

/**
 * Tema tampilan: terang, gelap, atau mengikuti setelan sistem.
 * Pilihan disimpan di localStorage; yang dipasang ke <html> selalu 'terang'
 * atau 'gelap' saja supaya CSS tidak perlu tahu soal "sistem".
 */
export function useTema() {
  const [pilihan, setPilihan] = useState<Tema>(temaAwal)
  const [sistem, setSistem] = useState<'terang' | 'gelap'>(temaSistem)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)')
    if (!mq) return
    const dengar = () => setSistem(mq.matches ? 'gelap' : 'terang')
    mq.addEventListener('change', dengar)
    return () => mq.removeEventListener('change', dengar)
  }, [])

  const tema = pilihan === 'sistem' ? sistem : pilihan

  /*
   * Pilihan disimpan tiap kali berubah. Perubahan yang datang dari sistem
   * (bukan dari tombol) cukup menulis atribut langsung: tidak ada titik asal
   * klik, jadi tidak ada lingkaran yang bisa digambar.
   */
  useEffect(() => {
    /*
     * Hanya menulis kalau nilainya MEMANG berbeda.
     *
     * `gantiTema` sudah menulis atribut ini sendiri (harus begitu - potret
     * layar baru diambil sinkron). Kalau efek ini menulis lagi, gaya seluruh
     * pohon dihitung dua kali untuk perubahan yang sama, dan ganti tema
     * terasa tersendat. Penjagaan ini juga membuat pergantian tema dari
     * sistem tidak memicu penulisan yang tidak perlu.
     */
    if (document.documentElement.dataset.tema !== tema) {
      document.documentElement.dataset.tema = tema
    }

    /*
     * Ikon bilah status/navigasi Android ikut tema. Diletakkan di efek ini
     * (bukan di `gantiTema`) supaya keadaan awal saat aplikasi dibuka dan
     * perubahan dari setelan sistem juga ikut tertangani.
     */
    aturBilahSistem(tema === 'gelap')
    if (localStorage.getItem(KUNCI) !== pilihan) {
      localStorage.setItem(KUNCI, pilihan)
    }
  }, [tema, pilihan])

  /**
   * Ganti tema dengan lingkaran yang menyebar dari titik klik.
   *
   * Kenapa bukan transisi warna biasa: dulu kelas `tema-beralih` menyalakan
   * `transition` pada SELURUH elemen - terukur 490 dari 491 elemen, dan 67 ms
   * hanya untuk menghitung gaya. Hasilnya tepi bergaris muncul satu per satu
   * dan jendela tersendat. View Transitions mengambil satu potret layar lama
   * dan satu potret layar baru, lalu menyilangkannya lewat `clip-path`: satu
   * lapisan, bukan 490 transisi.
   */
  /**
   * Ganti tema: warna dipasang SEKETIKA, lalu seluruh isi dipudarkan singkat.
   *
   * Kenapa bukan View Transition lagi (dulu `clip-path: circle()`, lalu
   * sempat dicoba pudar di atas View Transition): biaya sebenarnya bukan
   * animasinya, tapi POTRET LAYAR yang diambil `startViewTransition` sebelum
   * animasi boleh mulai.
   *
   * Terukur di build produksi, Chromium 390x844, CPU di-throttle 8x:
   *   dengan View Transition : 27 ms, lalu 153 ms, lalu 260 ms (tidak stabil)
   *   tanpa View Transition  : 34 / 40 / 42 ms (stabil)
   *
   * Jadi View Transition dibuang. Yang tersisa hanya `opacity` pada wadah -
   * properti yang dijalankan compositor, tanpa raster ulang sama sekali.
   */
  const gantiTema = (baru: Tema, asal?: { x: number; y: number }) => {
    const berikut = baru === 'sistem' ? temaSistem() : baru
    const akar = document.documentElement

    /* `asal` (titik klik) tidak dipakai lagi: tidak ada lingkaran yang tumbuh. */
    void asal

    if (berikut === akar.dataset.tema) {
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
      return
    }

    /* Warna dipasang lebih dulu supaya tidak ada bingkai dengan warna lama. */
    akar.dataset.tema = berikut
    setPilihan(baru)
    localStorage.setItem(KUNCI, baru)

    const kurangiGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (kurangiGerak) return

    /*
     * Pudar pada wadah aplikasi, bukan pada <html>: menganimasikan <html>
     * memaksa lapisan selebar layar dibuat ulang tiap bingkai.
     *
     * 0,45 -> 1 dan bukan 0 -> 1: pudar dari nol membuat latar kosong sempat
     * terlihat sebagai kedipan putih.
     */
    const wadah = document.querySelector<HTMLElement>('.jendela')
    if (!wadah) return

    if (animasiBerjalan) {
      try {
        animasiBerjalan.cancel()
      } catch {
        /* sudah selesai sendiri */
      }
      animasiBerjalan = null
    }

    const animasi = wadah.animate(
      [{ opacity: 0.45 }, { opacity: 1 }],
      { duration: DURASI_PUDAR, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
    )
    animasiBerjalan = animasi
    animasi.finished
      .catch(() => {
        /* dibatalkan oleh klik berikutnya; bukan kesalahan */
      })
      .finally(() => {
        if (animasiBerjalan === animasi) animasiBerjalan = null
      })
  }

  /** Tombol tema: lingkaran tumbuh dari tombol yang ditekan. */
  const balik = (e?: { clientX?: number; clientY?: number; currentTarget?: EventTarget | null }) => {
    const berikut: Tema = tema === 'gelap' ? 'terang' : 'gelap'
    let asal: { x: number; y: number } | undefined

    if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
      const el = e.currentTarget as HTMLElement | null
      const kotak = el?.getBoundingClientRect?.()
      /* tombol lebar: titik tengahnya lebih enak dilihat daripada tepi huruf */
      asal = kotak
        ? { x: kotak.left + kotak.width / 2, y: kotak.top + kotak.height / 2 }
        : { x: e.clientX, y: e.clientY }
    }

    gantiTema(berikut, asal)
  }

  return { tema, pilihan, setPilihan: (t: Tema) => gantiTema(t), balik }
}
