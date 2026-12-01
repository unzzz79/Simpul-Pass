/**
 * Kabar singkat di pojok bawah.
 *
 * Pengganti `window.alert` — dialog bawaan Windows memblokir seluruh halaman
 * (termasuk DevTools) dan tampilannya lepas dari aplikasi.
 */

type Jenis = 'biasa' | 'aman' | 'bahaya'
type Kabar = { id: number; teks: string; jenis: Jenis }

let daftar: Kabar[] = []
let urut = 0
const pendengar = new Set<() => void>()

function beriTahu() {
  for (const f of pendengar) f()
}

export function kabar(teks: string, jenis: Jenis = 'biasa', ms = 3600) {
  const item: Kabar = { id: ++urut, teks, jenis }
  daftar = [...daftar, item]
  beriTahu()
  window.setTimeout(() => {
    daftar = daftar.filter((k) => k.id !== item.id)
    beriTahu()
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