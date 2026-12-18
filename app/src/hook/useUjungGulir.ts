import { useEffect } from 'react'

/**
 * Efek tarik-mentog di ujung gulir, khusus layar sentuh.
 *
 * Kenapa ada: di Android gulir sudah inersia sendiri (lihat `useGulirLembut`
 * yang sengaja tidak dipasang di layar sentuh). Yang kurang adalah umpan balik
 * saat isinya habis — tanpa itu terasa kaku seperti menabrak dinding.
 *
 * Yang dilakukan: saat pemakai terus menarik di ujung, isi digeser mengikuti
 * tarikan. Begitu jari dilepas, isi TIDAK langsung kembali datar - ia
 * berayun seperti agar-agar (beberapa kali bolak-balik dengan amplitudo
 * mengecil) sebelum diam. Itulah efek "jeli" yang diminta Kaka.
 *
 * Cara kerjanya: elemen digeser dengan `transform`, lalu setelah jari lepas
 * dijalankan animasi `keyframes` yang menurun perlahan. Animasi CSS dipakai
 * karena berjalan di kompositor - bukan di utas utama seperti `setTimeout`
 * berantai, sehingga tidak tersendat.
 *
 * Dua larangan yang dipegang:
 *   1. Tidak menyentuh `scrollTop` sama sekali — hanya `transform`, supaya
 *      tidak berebut dengan inersia bawaan Android.
 *   2. Tidak pernah aktif saat animasi dimatikan (prefers-reduced-motion).
 */

/**
 * Tarikan maksimum (px). Diturunkan dari 34 -> 20 (18 Des 2026): Kaka menilai
 * efek pegasnya terlalu kasar dan memaksa.
 */
const TARIK = 20

/**
 * Lama ayunan jeli (ms). WAJIB sama dengan durasi di `app.css`
 * (`.gulir-jeli`), kalau tidak kelasnya dilepas sebelum animasi selesai.
 */
const LAMA_JELI = 420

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
    /** besar tarikan yang tampak sekarang (px, bertanda) */
    let tarikKini = 0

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
      /* sentuhan baru membatalkan ayunan yang masih berjalan */
      el.classList.remove('gulir-jeli', 'gulir-ujung')
      el.style.setProperty('--tarik-ujung', '0px')
      awal = { y: e.touches[0].clientY, el, atas: diAtas }
    }

    const saatGeser = (e: TouchEvent) => {
      if (!awal) return
      const { el, atas } = awal
      /* `e.touches` bisa kosong di akhir seretan; jangan sampai error */
      const sentuh = e.touches[0]
      if (!sentuh) return
      const jalan = sentuh.clientY - awal.y
      /*
       * Bilah tab TIDAK lagi disembunyikan saat menggulir (permintaan Kaka:
       * "tab ga usah hilang saat di scroll ke bawah posisi tetap"). Yang
       * menyembunyikannya sekarang hanya halaman berlapis - lihat
       * `useRiwayatLapis`.
       */

      /* tarik ke bawah di ujung atas, atau ke atas di ujung bawah */
      const arah = atas ? jalan : -jalan
      if (arah <= 0) {
        el.style.setProperty('--tarik-ujung', '0px')
        el.classList.remove('gulir-ujung')
        tarikKini = 0
        return
      }
      /* makin jauh tarikan, makin kecil tambahannya — biar terasa berat */
      const ujung = TARIK * (1 - Math.exp(-arah / 90))
      /*
       * Kembali ke titik semula SEBELUM jari diangkat = tarikan batal.
       * Dulu keluar tetap terpasang karena hanya dicek `arah <= 0`, sehingga
       * pegas tetap berayun padahal elemen sudah di posisi awal (Kaka:
       * "membalikkan ke posisi semula tanpa melepas sentuhan, pegas tetap
       * muncul"). Ambang 1px membuang sisa pembulatan.
       */
      if (ujung < 1) {
        el.style.setProperty('--tarik-ujung', '0px')
        el.classList.remove('gulir-ujung')
        tarikKini = 0
        return
      }
      el.classList.add('gulir-ujung')
      tarikKini = atas ? ujung : -ujung
      el.style.setProperty('--tarik-ujung', `${tarikKini}px`)
    }

    const lepas = () => {
      if (!awal) return
      const { el, atas } = awal
      awal = null

      /* hanya berayun kalau saat dilepas memang masih tertarik berarti */
      const sudahTertarik = Math.abs(tarikKini) >= 1 && el.classList.contains('gulir-ujung')
      el.classList.remove('gulir-ujung')
      if (!sudahTertarik) {
        el.style.setProperty('--tarik-ujung', '0px')
        tarikKini = 0
        return
      }

      /*
       * Mulai ayunan jeli. Arah ditandai lewat `--arah-jeli` (+1/-1) supaya
       * satu blok `@keyframes` cukup untuk kedua ujung; nilainya hanya
       * membalik tanda perpindahan.
       *
       * Kelas `gulir-jeli` dipasang bersama `--tarik-ujung` yang dibekukan di
       * nilai terakhir, lalu keyframes mengayunkannya turun ke nol. Elemen
       * harus "menempel" dulu di posisi terakhir (itu isi keyframe `from`),
       * karena kalau tidak ada nilai awal, animasi akan melompat ke nol lebih
       * dulu sebelum berayun.
       */
      el.style.setProperty('--arah-jeli', String(atas ? 1 : -1))
      el.classList.add('gulir-jeli')

      window.setTimeout(() => {
        el.classList.remove('gulir-jeli')
        el.style.setProperty('--tarik-ujung', '0px')
        tarikKini = 0
      }, LAMA_JELI)
    }

    /*
     * Getar sesaat saat gulir mentok di ujung.
     *
     * Satu letupan per ujung: penanda disimpan per wadah, dan dikosongkan
     * begitu wadah bergerak menjauh dari ujung, jadi menyeret bolak-balik
     * tidak menggetar terus-menerus.
     */
    const ujungTanda = new WeakMap<HTMLElement, 'atas' | 'bawah' | null>()
    const getar = () => {
      try {
        const g = (window as unknown as { SimpulGuncang?: { getar: (ms: number) => void } }).SimpulGuncang
        if (g?.getar) { g.getar(8); return }
        navigator.vibrate?.(8)
      } catch {
        /* perangkat tanpa penggetar: diam saja */
      }
    }
    const saatGulir = (e: Event) => {
      const el = e.target as HTMLElement | null
      if (!el || !el.matches?.(SELEKTOR)) return
      if (el.scrollHeight - el.clientHeight <= 1) return
      const diAtas = el.scrollTop <= 0
      const diBawah = el.scrollTop + el.clientHeight >= el.scrollHeight - 1
      if (!diAtas && !diBawah) {
        if (ujungTanda.get(el)) ujungTanda.set(el, null)
        return
      }
      const kini: 'atas' | 'bawah' = diAtas ? 'atas' : 'bawah'
      const lalu = ujungTanda.get(el) ?? null
      if (lalu !== kini) {
        ujungTanda.set(el, kini)
        getar()
      }
    }
    document.addEventListener('scroll', saatGulir, { passive: true, capture: true })

    document.addEventListener('touchstart', saatMulai, { passive: true })
    document.addEventListener('touchmove', saatGeser, { passive: true })
    document.addEventListener('touchend', lepas, { passive: true })
    document.addEventListener('touchcancel', lepas, { passive: true })

    return () => {
      document.removeEventListener('touchstart', saatMulai)
      document.removeEventListener('touchmove', saatGeser)
      document.removeEventListener('touchend', lepas)
      document.removeEventListener('touchcancel', lepas)
      document.removeEventListener('scroll', saatGulir, { capture: true })
    }
  }, [])
}
