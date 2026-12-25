import { useEffect, useState } from 'react'
import { aturBilahSistem } from '../lib/bilah'

export type Tema = 'terang' | 'gelap' | 'sistem'

const KUNCI = 'simpul-tema'

/** Durasi pudar peralihan tema (hanya Android). Compositor saja. */
const DURASI_PUDAR = 220

/** Durasi lingkaran menyebar (desktop). */
const DURASI_LINGKAR = 550

/**
 * Apakah aplikasi sedang berjalan di Android (WebView native).
 *
 * Kenapa bukan lebar layar: jendela desktop bisa dipersempit di bawah 700px
 * dan tetap desktop. Android memasang jembatan native `window.SimpulBilah`
 * (MainActivity.kt, `onWebViewCreate`) yang TIDAK ada di desktop maupun
 * peramban - jadi keberadaannya penanda platform yang tepat.
 */
function diAndroid(): boolean {
  return typeof window !== 'undefined' && !!(window as unknown as { SimpulBilah?: unknown }).SimpulBilah
}

/**
 * Animasi pudar yang sedang berjalan.
 *
 * Disimpan di tingkat modul supaya seluruh pemanggil (tombol sidebar dan
 * setelan) berbagi satu penjaga, dan supaya klik beruntun membatalkan yang
 * lama alih-alih menumpuk lapisan animasi.
 */
let animasiLingkarBerjalan: Animation | null = null
let animasiPudar: Animation | null = null
let transisiBerjalan: ViewTransition | null = null

/** Pudar 220 ms pada `.jendela` - jalur Android (tanpa potret layar). */
function pudarJendela() {
  const wadah = document.querySelector<HTMLElement>('.jendela')
  if (!wadah) return
  if (animasiPudar) {
    try {
      animasiPudar.cancel()
    } catch {
      /* sudah selesai */
    }
    animasiPudar = null
  }
  /* 0,45 -> 1, bukan 0 -> 1: pudar dari nol membuat latar kosong terlihat
     sebagai kedipan putih. Animasi di `.jendela`, bukan `<html>`, supaya
     tidak membuat lapisan selebar layar tiap bingkai. */
  const animasi = wadah.animate(
    [{ opacity: 0.45 }, { opacity: 1 }],
    { duration: DURASI_PUDAR, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  )
  animasiPudar = animasi
  animasi.finished
    .catch(() => {
      /* dibatalkan oleh klik berikutnya */
    })
    .finally(() => {
      if (animasiPudar === animasi) animasiPudar = null
    })
}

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
   * Ganti tema (Kaka, 25 Des 2026): "Animasi tema dark/light mode di desktop
   * tetap menggunakan circular effect. Hanya di android yang menggunakan fade
   * karena efisiensi performance."
   *
   * Dua jalur:
   *  - DESKTOP (Windows/WebView2, juga peramban saat dev): circular reveal,
   *    View Transition + clip-path circle() 550 ms dari titik klik. Potret
   *    layar startViewTransition memang berbiaya, tapi di desktop itu tidak
   *    terasa dan hasilnya justru yang diminta.
   *  - ANDROID: pudar opacity 220 ms pada `.jendela` - properti compositor,
   *    tanpa potret layar dan tanpa raster ulang. Di WebView ponsel potret
   *    layar itulah yang bikin patah-patah (terukur 153-260 ms).
   */
  const gantiTema = (baru: Tema, asal?: { x: number; y: number }) => {
    const berikut = baru === 'sistem' ? temaSistem() : baru
    const akar = document.documentElement

    if (berikut === akar.dataset.tema) {
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
      return
    }

    const kurangiGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const android = diAndroid()

    const pasang = () => {
      /* Satu penulisan DOM untuk satu peralihan; menulis dua kali menggambar
         dua kali (dulu itu "jegleg"). */
      if (akar.dataset.tema !== berikut) akar.dataset.tema = berikut
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
    }

    if (kurangiGerak || (android === false && typeof document.startViewTransition !== 'function')) {
      pasang()
      return
    }

    if (android) {
      pasang()
      pudarJendela()
      return
    }

    /* ---- desktop: circular reveal ---- */
    const x = asal?.x ?? window.innerWidth / 2
    const y = asal?.y ?? window.innerHeight / 2
    const jariJari = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y),
    )

    /*
     * Hanya satu transisi boleh hidup. Klik beruntun (tiga kali, jeda 250 ms)
     * tanpa penjaga ini membuat halaman menggantung: setiap transisi baru
     * memotret layar saat sebelumnya masih berjalan, potretnya menumpuk di
     * compositor. Animasi lama dibatalkan, transisi lama di-skip, baru mulai.
     */
    if (animasiLingkarBerjalan) {
      try {
        animasiLingkarBerjalan.cancel()
      } catch {
        /* sudah selesai sendiri */
      }
      animasiLingkarBerjalan = null
    }
    if (transisiBerjalan) {
      try {
        transisiBerjalan.skipTransition()
      } catch {
        /* sudah selesai sendiri */
      }
      transisiBerjalan = null
    }

    const transisi = document.startViewTransition(() => {
      /* DOM ditulis di dalam callback: potret layar baru diambil tepat
         setelah fungsi ini selesai, jadi atribut harus sudah berganti. */
      pasang()
    })
    transisiBerjalan = transisi
    transisi.finished
      .catch(() => {
        /* dibatalkan; bukan kesalahan */
      })
      .finally(() => {
        if (transisiBerjalan === transisi) transisiBerjalan = null
      })

    transisi.ready
      .then(() => {
        const animasi = akar.animate(
          {
            clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${jariJari}px at ${x}px ${y}px)`],
          },
          {
            duration: DURASI_LINGKAR,
            easing: 'cubic-bezier(.25,.46,.45,.94)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        animasiLingkarBerjalan = animasi
        animasi.finished
          .catch(() => {
            /* dibatalkan oleh klik berikutnya */
          })
          .finally(() => {
            if (animasiLingkarBerjalan === animasi) animasiLingkarBerjalan = null
          })
      })
      .catch(() => {
        /* transisi dibatalkan, mis. tema diganti lagi sebelum selesai */
      })
  }

  /** Tombol tema: lingkaran tumbuh dari tombol yang ditekan (desktop). */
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
