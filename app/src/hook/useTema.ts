import { useEffect, useState } from 'react'

export type Tema = 'terang' | 'gelap' | 'sistem'

const KUNCI = 'simpul-tema'

/**
 * Transisi tema yang sedang berjalan, atau null.
 * Disimpan di tingkat modul supaya seluruh pemanggil (tombol sidebar dan
 * setelan) berbagi satu penjaga yang sama.
 */
let transisiBerjalan: ViewTransition | null = null

/**
 * Animasi `clip-path` yang sedang berjalan.
 *
 * WAJIB dibatalkan sebelum transisi berikutnya dimulai. Sudah Aca buktikan:
 * tiga klik beruntun (jeda 250 ms) membuat halaman menggantung total bila
 * animasi lama dibiarkan hidup — tab berhenti menjawab sampai dimuat ulang.
 */
let animasiBerjalan: Animation | null = null

/** 550 ms, sama dengan demo Rea. Cukup terasa, tidak menahan lama. */
const DURASI = 320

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
  const gantiTema = (baru: Tema, asal?: { x: number; y: number }) => {
    const berikut = baru === 'sistem' ? temaSistem() : baru
    const akar = document.documentElement

    const pasang = () => {
      akar.dataset.tema = berikut
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
    }

    if (berikut === akar.dataset.tema) {
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
      return
    }

    const kurangiGerak = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (kurangiGerak || typeof document.startViewTransition !== 'function') {
      pasang()
      return
    }

    const x = asal?.x ?? window.innerWidth / 2
    const y = asal?.y ?? window.innerHeight / 2
    const jariJari = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))

    /*
     * Hanya satu transisi boleh hidup.
     *
     * Ini bukan kehati-hatian berlebih: tanpa penjaga ini, tiga klik beruntun
     * (jeda 250 ms, masih di dalam durasi transisi) membuat halaman MENGGANTUNG
     * total —
     * sudah Aca buktikan, tab berhenti menjawab `Runtime.evaluate` dan baru
     * hidup lagi setelah dimuat ulang. Setiap transisi baru memotret layar
     * saat transisi sebelumnya masih berjalan, dan potret-potret itu menumpuk
     * di compositor.
     *
     * Yang dilakukan: transisi yang sedang berjalan dibatalkan lebih dulu
     * (`skipTransition`) sehingga layarnya kembali ke keadaan biasa, baru
     * yang baru dimulai. Kalau tema diminta berubah lagi saat satu transisi
     * belum selesai, hasil akhirnya tetap benar.
     */
    if (animasiBerjalan) {
      try {
        animasiBerjalan.cancel()
      } catch {
        /* sudah selesai sendiri */
      }
      animasiBerjalan = null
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
      /*
       * Ditulis ke DOM lebih dulu, bukan menunggu React: potret layar baru
       * diambil tepat setelah fungsi ini selesai, jadi atribut harus sudah
       * berganti sekarang. State React menyusul dengan nilai yang sama.
       */
      akar.dataset.tema = berikut
      setPilihan(baru)
      localStorage.setItem(KUNCI, baru)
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
          { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${jariJari}px at ${x}px ${y}px)`] },
          {
            duration: DURASI,
            easing: 'cubic-bezier(.4,0,.22,1)',
            pseudoElement: '::view-transition-new(root)',
          },
        )
        animasiBerjalan = animasi
        animasi.finished
          .catch(() => {
            /* dibatalkan; bukan kesalahan */
          })
          .finally(() => {
            if (animasiBerjalan === animasi) animasiBerjalan = null
          })
      })
      .catch(() => {
        /* transisi dibatalkan, mis. tema diganti lagi sebelum selesai */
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
