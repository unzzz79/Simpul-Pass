/**
 * Kabar singkat di pojok bawah.
 *
 * Pengganti `window.alert` — dialog bawaan Windows memblokir seluruh halaman
 * (termasuk DevTools) dan tampilannya lepas dari aplikasi.
 *
 * Setiap kabar punya dua fase: tampil, lalu `pergi` selama 180ms sebelum
 * benar-benar dilepas dari daftar. Tanpa fase itu, kabar hilang seketika
 * seperti dipotong.
 */

type Jenis = 'biasa' | 'aman' | 'bahaya'
type Kabar = { id: number; teks: string; jenis: Jenis; pergi?: boolean }

/** Lama animasi keluar. Harus sama dengan .kabar.pergi di app.css. */
const DURASI_KELUAR = 180

let daftar: Kabar[] = []
let urut = 0
const pendengar = new Set<() => void>()

function beriTahu() {
  for (const f of pendengar) f()
}

function buang(id: number) {
  daftar = daftar.filter((k) => k.id !== id)
  beriTahu()
}

export function kabar(teks: string, jenis: Jenis = 'biasa', ms = 3600) {
  const item: Kabar = { id: ++urut, teks, jenis }
  daftar = [...daftar, item]
  beriTahu()

  window.setTimeout(() => {
    // 1. tandai pergi → CSS memutar animasi keluar
    daftar = daftar.map((k) => (k.id === item.id ? { ...k, pergi: true } : k))
    beriTahu()
    // 2. baru lepas dari daftar setelah animasinya selesai
    window.setTimeout(() => buang(item.id), DURASI_KELUAR)
  }, ms)
}

export function dengarKabar(f: () => void) {
  pendengar.add(f)
  return () => {
    pendengar.delete(f)
  }
}

export function kabarSekarang(): Kabar[] {
  return daftar
}

export type { Kabar }