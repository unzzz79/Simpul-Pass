import { useEffect } from 'react'

/**
 * Inersia gulir untuk seluruh daftar di aplikasi.
 *
 * Kenapa satu pendengar global, bukan hook per komponen: gulir terjadi di
 * banyak wadah (sidebar, daftar item, Setelan, Monitor, isi kartu mengambang)
 * dan jumlahnya berubah-ubah. Satu pendengar di `document` mencari wadah
 * bergulir terdekat dari kursor, jadi wadah baru otomatis ikut tanpa
 * didaftarkan satu per satu.
 *
 * Nilai: glide 0.12, pengali 1.0.
 *
 * Uji angka sebelum memilih, memakai 250 px (satu klik roda 100 px x 2.5):
 *
 *   glide 0.04 → 2,63 s meluncur   0,12 → 0,85 s   0,25 → 0,38 s
 *
 * 0.04 + 2.5x terasa menggantung: 95 px/detik rata-rata, dan di kartu brankas
 * yang rentangnya hanya 57 px satu klik langsung mentok. 0.12 menyisakan ekor
 * luncur tanpa membuat daftar terasa lambat.
 */

/** Faktor lerp per bingkai. Kecil = meluncur lebih jauh. */
const GLIDE = 0.12

/** Pengali jarak roda. 1.0 = sejauh roda aslinya. */
const PENGGALI = 1

/** Sisa jarak di bawah ini dianggap selesai (px). */
const AMBANG = 0.4

type Wadah = {
  target: number
  pos: number
  frame: number
}

const wadah = new WeakMap<HTMLElement, Wadah>()
let sedangJalan: { el: HTMLElement; w: Wadah } | null = null

function bisaGulir(el: HTMLElement) {
  return el.scrollHeight - el.clientHeight > 1
}

/** Wadah bergulir terdekat dari titik yang digulir. */
function cariWadah(target: EventTarget | null): HTMLElement | null {
  let el = target as HTMLElement | null
  while (el && el !== document.body) {
    if (el instanceof HTMLElement && bisaGulir(el)) {
      const gaya = getComputedStyle(el)
      if (gaya.overflowY === 'auto' || gaya.overflowY === 'scroll') return el
    }
    el = el.parentElement
  }
  return null
}

function hentikan(el?: HTMLElement) {
  if (!sedangJalan) return
  if (el && sedangJalan.el !== el) return
  cancelAnimationFrame(sedangJalan.w.frame)
  sedangJalan.w.frame = 0
  sedangJalan = null
}

function langkah(el: HTMLElement, w: Wadah) {
  /*
   * Tulisan kita sendiri selalu membuat `scrollTop` sama dengan `w.pos`.
   * Kalau sebelum menulis angkanya sudah berbeda, yang menggeser adalah orang
   * lain - seret batang, PgDn, roda sentuh. Hentikan dan ikuti dia.
   *
   * Pemeriksaan ini harus di dalam bingkai, bukan di penangan `scroll`:
   * kejadian `scroll` datang belakangan, setelah bingkai berikutnya sempat
   * menimpa posisi pengguna. Sudah Aca buktikan - seret ke 350 saat animasi
   * berjalan mendarat di 190 karena animasi menang lebih dulu.
   */
  if (Math.abs(el.scrollTop - w.pos) > 1.5) {
    w.pos = el.scrollTop
    w.target = el.scrollTop
    w.frame = 0
    if (sedangJalan?.el === el) sedangJalan = null
    return
  }

  const sisa = w.target - w.pos
  if (Math.abs(sisa) < AMBANG) {
    w.pos = w.target
    el.scrollTop = w.pos
    w.frame = 0
    if (sedangJalan?.el === el) sedangJalan = null
    return
  }
  w.pos += sisa * GLIDE
  el.scrollTop = w.pos
  w.frame = requestAnimationFrame(() => langkah(el, w))
}

export function useGulirLembut() {
  useEffect(() => {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const saatRoda = (e: WheelEvent) => {
      /* Ctrl+roda = perbesar, Shift+roda = geser mendatar: jangan diambil alih */
      if (e.ctrlKey || e.metaKey || e.shiftKey) return
      if (Math.abs(e.deltaY) < 0.5) return

      const el = cariWadah(e.target)
      if (!el) return

      e.preventDefault()

      let w = wadah.get(el)
      if (!w) {
        w = { target: el.scrollTop, pos: el.scrollTop, frame: 0 }
        wadah.set(el, w)
      }

      const maks = el.scrollHeight - el.clientHeight
      w.target = Math.max(0, Math.min(maks, w.target + e.deltaY * PENGGALI))

      /* gulir seret batang / papan ketik sedang berjalan: ambil alih dari sini */
      if (!w.frame) w.pos = el.scrollTop

      if (sedangJalan && sedangJalan.el !== el) hentikan()
      sedangJalan = { el, w }
      if (!w.frame) w.frame = requestAnimationFrame(() => langkah(el, w))
    }

    /*
     * Pengguna menyeret batang gulir, menekan PgDn/panah, atau memakai roda
     * sentuh: posisi berubah tanpa lewat roda. Tanpa penyelarasan ini, gulir
     * berikutnya akan melompat kembali ke target lama.
     *
     * Pembedanya: tulisan kita sendiri selalu membuat `scrollTop` sama dengan
     * `w.pos`. Kalau keduanya berbeda, yang menggeser bukan kita — hentikan
     * animasi dan ikuti posisi pengguna. Tanpa ini, menyeret batang saat
     * animasi berjalan akan dilawan balik dan batangnya terasa macet.
     */
    const saatGulir = (e: Event) => {
      const el = e.target
      if (!(el instanceof HTMLElement)) return
      const w = wadah.get(el)
      if (!w) return
      if (w.frame) return
      w.pos = el.scrollTop
      w.target = el.scrollTop
    }

    document.addEventListener('wheel', saatRoda, { passive: false })
    document.addEventListener('scroll', saatGulir, { capture: true, passive: true })
    const saatKabur = () => hentikan()
    window.addEventListener('blur', saatKabur)

    return () => {
      document.removeEventListener('wheel', saatRoda)
      document.removeEventListener('scroll', saatGulir, { capture: true } as EventListenerOptions)
      window.removeEventListener('blur', saatKabur)
      hentikan()
    }
  }, [])
}