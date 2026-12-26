import { useEffect } from 'react'

/**
 * Inersia gulir untuk daftar item dan panel detail.
 *
 * Satu pendengar global di `document`, bukan hook per komponen: supaya wadah
 * baru otomatis ikut tanpa memasang hook di tiap komponen. Yang menentukan
 * boleh atau tidak adalah kelasnya — lihat `BOLEH`.
 *
 * Nilai mengikuti demo Rea: glide 0.04, pengali 2.5. Artinya satu klik roda
 * 60 px meluncur sejauh 150 px target dan masih bergerak sekitar 1,1 detik
 * setelah roda berhenti. Jangan diganti tanpa perintah Kaka.
 */

/** Faktor lerp per bingkai. Kecil = meluncur lebih jauh. */
const GLIDE = 0.04

/** Pengali jarak roda. 2.5 = dua setengah kali jarak roda aslinya. */
const PENGGALI = 2.5

/** Sisa jarak di bawah ini dianggap selesai (px). */
const AMBANG = 0.4

type Wadah = { target: number; pos: number; frame: number }

/**
 * Wadah yang BOLEH memakai inersia: hanya daftar item dan panel detail
 * (perintah Kaka, 26 Des 2026: "scroll inertia hanya berlaku di halaman daftar
 * item dan detail, yang lainnya hapus").
 *
 * Alasannya masuk akal: dua wadah itu yang isinya panjang dan sering digulir.
 * Sidebar, Setelan, Monitor, dan kartu mengambang isinya pendek atau berupa
 * kontrol — di sana inersia justru membuat kursor terasa lepas dari jari.
 */
const BOLEH = ['daftar-isi', 'detail']

const wadah = new WeakMap<HTMLElement, Wadah>()
let aktif: { el: HTMLElement; w: Wadah } | null = null

function bolehInersia(el: HTMLElement) {
  return BOLEH.some((k) => el.classList.contains(k))
}

function bisaGulir(el: HTMLElement) {
  return el.scrollHeight - el.clientHeight > 1
}

/** Wadah bergulir terdekat dari titik yang digulir. */
function cariWadah(target: EventTarget | null): HTMLElement | null {
  let el = target as HTMLElement | null
  while (el && el !== document.body) {
    if (el instanceof HTMLElement && bisaGulir(el) && bolehInersia(el)) {
      const gaya = getComputedStyle(el)
      if (gaya.overflowY === 'auto' || gaya.overflowY === 'scroll') return el
    }
    el = el.parentElement
  }
  return null
}

function hentikan() {
  if (!aktif) return
  cancelAnimationFrame(aktif.w.frame)
  aktif.w.frame = 0
  aktif = null
}

function langkah(el: HTMLElement, w: Wadah) {
  const sisa = w.target - w.pos
  if (Math.abs(sisa) < AMBANG) {
    w.pos = w.target
    el.scrollTop = w.pos
    w.frame = 0
    if (aktif?.el === el) aktif = null
    return
  }
  w.pos += sisa * GLIDE
  el.scrollTop = w.pos
  w.frame = requestAnimationFrame(() => langkah(el, w))
}

export function useGulirLembut() {
  useEffect(() => {
    /*
     * Jendela ekstensi IKUT memakai inersia (26 Des 2026).
     *
     * Dulu dimatikan karena dituduh penyebab kedip. Setelah animasi dan
     * transisi seluruhnya dimatikan di ekstensi (`ekstensi.css`), tuduhan itu
     * tidak berlaku: mengukur 12 putaran roda di popup memberi LayoutCount 0,
     * RecalcStyleCount 0, TaskDuration 0,1 s — tidak ada lukis ulang sama
     * sekali. Yang tersisa justru keluhan sebaliknya: tanpa inersia setiap
     * gigi roda melompat 100-200 px sekaligus dan gulirannya terasa
     * tersendat-sendat.
     */
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    /*
     * Jangan dipasang di layar sentuh. Android dan iOS sudah punya inersia
     * gulir sendiri; menambahkan lerp di atasnya membuat gulir terasa patah
     * dan tertinggal dari jari (dilaporkan Kaka 15 Des 2026: "mandreg-mandreg").
     * Hook ini khusus untuk roda tetikus di desktop.
     */
    if (window.matchMedia?.('(hover: none), (pointer: coarse)').matches) return

    const saatRoda = (e: WheelEvent) => {
      /* Ctrl/Meta+roda = perbesar, Shift+roda = geser mendatar: bukan urusan kita */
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

      /*
       * Tidak sedang beranimasi: kedudukan nyata adalah titik awal, bukan
       * target lama. Tanpa ini, jarak roda ditambahkan di atas sisa target
       * lama (terukur 120 px menjadi 180 px).
       *
       * Urutannya penting: selaraskan DULU, baru tambahkan delta. Kalau
       * dibalik, penyelarasan menghapus delta yang baru dihitung dan daftar
       * tidak bergerak sama sekali.
       */
      if (!w.frame) {
        w.pos = el.scrollTop
        w.target = el.scrollTop
      }

      const maks = el.scrollHeight - el.clientHeight
      w.target = Math.max(0, Math.min(maks, w.target + e.deltaY * PENGGALI))

      if (aktif && aktif.el !== el) hentikan()
      aktif = { el, w }
      if (!w.frame) w.frame = requestAnimationFrame(() => langkah(el, w))
    }

    /*
     * Pengguna menggeser tanpa roda: seret batang, PgDn, panah, Home/End,
     * roda sentuh, ketuk. Semuanya harus mengalahkan inersia.
     *
     * Dulu Aca mencoba menebak dari angka `scrollTop` (kalau berbeda dari
     * posisi animasi, berarti orang lain yang menggeser). Gagal: kejadian
     * `scroll` datang terlambat, dan `scrollTop` yang ditulis animasi sendiri
     * bisa berbeda sepersekian piksel sehingga dianggap geseran luar. Sekarang
     * yang didengar adalah NIAT pengguna - pointer dan tombol - bukan angkanya.
     */
    const saatClick = () => hentikan()

    const saatTombol = (e: KeyboardEvent) => {
      const tombol = ['PageDown', 'PageUp', 'ArrowDown', 'ArrowUp', 'Home', 'End', ' ', 'Spacebar']
      if (tombol.includes(e.key)) hentikan()
    }

    const saatGeserPointer = (e: PointerEvent) => {
      if (!aktif || e.buttons === 0) return
      const kotak = aktif.el.getBoundingClientRect()
      if (e.clientX >= kotak.right - 18) hentikan()
    }

    document.addEventListener('wheel', saatRoda, { passive: false })
    document.addEventListener('pointerdown', saatClick, { capture: true, passive: true })
    document.addEventListener('pointermove', saatGeserPointer, { capture: true, passive: true })
    document.addEventListener('keydown', saatTombol, { capture: true })
    document.addEventListener('touchstart', saatClick, { capture: true, passive: true })
    window.addEventListener('blur', saatClick)

    return () => {
      document.removeEventListener('wheel', saatRoda)
      document.removeEventListener('pointerdown', saatClick, { capture: true } as EventListenerOptions)
      document.removeEventListener('pointermove', saatGeserPointer, { capture: true } as EventListenerOptions)
      document.removeEventListener('keydown', saatTombol, { capture: true } as EventListenerOptions)
      document.removeEventListener('touchstart', saatClick, { capture: true } as EventListenerOptions)
      window.removeEventListener('blur', saatClick)
      hentikan()
    }
  }, [])
}
