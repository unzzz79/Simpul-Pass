/**
 * Penilaian kekuatan sandi untuk penanda perisai di panel detail.
 *
 * Tiga tingkat, warnanya mengikuti aturan SIMPUL:
 *   bahaya (merah)  sandi pendek — kurang dari 12 karakter
 *   waspada (kuning) cukup panjang tapi ada masalah lain: 12-15 karakter,
 *                    dipakai di item lain, atau lebih dari 180 hari
 *   aman (biru)     16 karakter ke atas, unik, dan masih segar
 *
 * Ambang 12 dan 180 hari disamakan dengan SIMPUL Monitor supaya tidak ada
 * dua definisi berbeda di aplikasi yang sama.
 */

export type StatusSandi = 'aman' | 'waspada' | 'bahaya'

export type NilaiSandi = {
  status: StatusSandi
  /** kunci alasan untuk diterjemahkan: pendek, ganda, tua, atau kosong */
  kode: 'pendek' | 'ganda' | 'tua' | ''
  /** angka pendukung: jumlah karakter atau jumlah hari */
  angka: number
}

const BATAS_PENDEK = 12
const BATAS_KUAT = 16
const BATAS_TUA_HARI = 180

export function nilaiSandi(sandi: string, diubah: string, kembar: boolean): NilaiSandi {
  const panjang = sandi.length

  if (panjang < BATAS_PENDEK) return { status: 'bahaya', kode: 'pendek', angka: panjang }

  let hari = 0
  const waktu = Date.parse(diubah)
  if (!Number.isNaN(waktu)) {
    hari = Math.floor((Date.now() - waktu) / 86_400_000)
  }

  if (panjang < BATAS_KUAT) return { status: 'waspada', kode: 'pendek', angka: panjang }
  if (kembar) return { status: 'waspada', kode: 'ganda', angka: 0 }
  if (hari > BATAS_TUA_HARI) return { status: 'waspada', kode: 'tua', angka: hari }

  return { status: 'aman', kode: '', angka: 0 }
}
