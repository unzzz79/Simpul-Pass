import { useEffect } from 'react'

/**
 * Efek tarik-mentog di ujung gulir, khusus layar sentuh.
 *
 * Kenapa ada: di Android gulir sudah inersia sendiri (lihat `useGulirLembut`
 * yang sengaja tidak dipasang di layar sentuh). Yang kurang adalah umpan balik
 * saat isinya habis — tanpa itu terasa kaku seperti menabrak dinding.
 *
 * Yang dilakukan: saat pemakai terus menarik di ujung, isi digeser sedikit
 * (maksimal TARIK px) mengikuti jarak tarikan, lalu kembali sendiri saat
 * dilepas. Bukan memantul seperti iOS, hanya tanda "sudah habis".
 *
 * Dua larangan yang dipegang:
 *   1. Tidak menyentuh `scrollTop` sama sekali — hanya `transform`, supaya
 *      tidak berebut dengan inersia bawaan Android.
 *   2. Tidak pernah aktif saat animasi dimatikan (prefers-reduced-motion).
 */

/** Tarikan maksimum (px). Kecil saja: ini tanda, bukan pegas. */
const TARIK = 26

/** Wadah yang ikut efek ini, sama dengan daftar di CSS. */
const SELEKTOR = ['.daftar-isi', '.kolom-penuh', '.pon-lembar-isi'].join(', ')

export function useUjungGulir() {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    /*
     * Tidak digerbangi `pointer: coarse`. Pendengar di bawah hanya bereaksi pada
     * kejadian sentuh, dan jendela uji di Windows tidak bisa melaporkan
     * penunjuk kasar walau sentuhan dipalsukan — gerbang itu membuat efek ini
     * tak pernah bisa diuji.
     */

    /** titik sentuh pertama, null kalau bukan seretan di ujung */
    let awal: { y: number; el: HTMLElement; atas: boolean } | null = null

    const bisaGulir = (el: HTMLElement) => el.scrollHeight - el.clientHeight > 1

    const saatMulai = (e: TouchEvent) => {
      const mulai = e.target as HTMLElement | null
      let el = mulai
      while (el && el !== document.body) {
        if (el.matches?.(SELEKTOR) && bisaGulir(el)) break
        el = el.parentElement
      }
      if (!el || el === document.body || !el.matches?.(SELEKTOR)) {
        awal = null
        return
      }
      const diAtas = el.scrollTop <= 0
      const diBawah = el.scrollTop + el.clientHeight >= el.scrollHeight - 1
      if (!diAtas && !diBawah) {
        awal = null
        return
      }
      awal = { y: e.touches[0].clientY, el, atas: diAtas }
    }

    const saatGeser = (e: TouchEvent) => {
      if (!awal) return
      const { el, atas } = awal
      const jalan = e.touches[0].clientY - awal.y
      /*
       * Tarik melewati ujung ATAS (jari bergerak ke bawah) menyembunyikan bilah
       * tab supaya daftar dapat ruang penuh; tarik melewati ujung BAWAH (jari
       * ke atas) memunculkannya lagi. Ini yang diminta Kaka: "menunya langsung
       * ngangkat lalu balik lagi".
       */
      const nav = document.querySelector('.pon-nav')
      const fab = document.querySelector('.pon-fab')
      if (atas && jalan > 8) {
        nav?.classList.add('tersingkir')
        fab?.classList.add('tersingkir')
      }
      if (!atas && jalan < -8) {
        nav?.classList.remove('tersingkir')
        fab?.classList.remove('tersingkir')
      }
      /* tarik ke bawah di ujung atas, atau ke atas di ujung bawah */
      const arah = atas ? jalan : -jalan
      if (arah <= 0) {
        el.style.setProperty('--tarik-ujung', '0px')
        el.classList.remove('gulir-ujung')
        return
      }
      /* makin jauh tarikan, makin kecil tambahannya — biar terasa berat */
      const ujung = TARIK * (1 - Math.exp(-arah / 90))
      el.classList.add('gulir-ujung')
      el.style.setProperty('--tarik-ujung', `${arah > 0 && atas ? ujung : -ujung}px`)
    }

    const lepas = () => {
      if (!awal) return
      const { el } = awal
      awal = null
      el.style.setProperty('--tarik-ujung', '0px')
      /* kelas dilepas setelah animasi kembali selesai */
      window.setTimeout(() => el.classList.remove('gulir-ujung'), 180)

      /*
       * Bilah tab yang tersingkir kembali sendiri setelah beberapa saat, sesuai
       * permintaan Kaka: "menunya langsung ngangkat lalu balik lagi". Jadi
       * bilah tidak pernah tertinggal hilang.
       */
      const nav = document.querySelector('.pon-nav')
      const fab = document.querySelector('.pon-fab')
      if (nav?.classList.contains('tersingkir')) {
        window.setTimeout(() => {
          nav.classList.remove('tersingkir')
          fab?.classList.remove('tersingkir')
        }, 520)
      }
    }

    document.addEventListener('touchstart', saatMulai, { passive: true })
    document.addEventListener('touchmove', saatGeser, { passive: true })
    document.addEventListener('touchend', lepas, { passive: true })
    document.addEventListener('touchcancel', lepas, { passive: true })

    return () => {
      document.removeEventListener('touchstart', saatMulai)
      document.removeEventListener('touchmove', saatGeser)
      document.removeEventListener('touchend', lepas)
      document.removeEventListener('touchcancel', lepas)
    }
  }, [])
}
