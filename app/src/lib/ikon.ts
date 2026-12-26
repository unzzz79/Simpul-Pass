import { DI_EKSTENSI } from '../jembatan'
import { ikonTersimpan, simpanIkon } from './ikon-simpan'

/** Membaca gambar pilihan pemakai lalu mengecilkannya jadi ikon 64×64 (PNG data URL). */
export async function bacaIkon(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar.')
  }
  if (file.size > 4 * 1024 * 1024) {
    throw new Error('Gambar terlalu besar (maksimal 4 MB).')
  }

  const bitmap = await createImageBitmap(file)
  const sisi = 64
  const kanvas = document.createElement('canvas')
  kanvas.width = sisi
  kanvas.height = sisi
  const ctx = kanvas.getContext('2d')
  if (!ctx) throw new Error('Kanvas tidak tersedia.')

  // potong tengah jadi persegi supaya tidak gepeng
  const kecil = Math.min(bitmap.width, bitmap.height)
  const sx = (bitmap.width - kecil) / 2
  const sy = (bitmap.height - kecil) / 2
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, sx, sy, kecil, kecil, 0, 0, sisi, sisi)
  bitmap.close()

  return kanvas.toDataURL('image/png')
}

/**
 * Tebak URL favicon dari domain item. Tidak memakai layanan pihak ketiga.
 *
 * Di ekstensi ikonnya juga diambil dari domain (26 Des 2026, permintaan Kaka:
 * "iconnya pake dari domain seperti versi app"). Dulu dimatikan karena 271
 * permintaan jaringan terasa berat dan tiap kegagalan memicu gambar ulang baris.
 * Sekarang kegagalan diingat di satu tempat (`gagalFavicon`) sehingga tiap
 * domain hanya dicoba sekali per sesi popup — bukan 271 kali tiap kali popup
 * dibuka, dan bukan berulang tiap baris digulir masuk.
 */
const gagalFavicon = new Set<string>()

export function faviconGagal(domain?: string): boolean {
  if (!domain) return false
  return gagalFavicon.has(domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''))
}

export function tandaiFaviconGagal(domain?: string): void {
  if (!domain) return
  gagalFavicon.add(domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, ''))
}

export function faviconDomain(domain?: string): string | null {
  if (!domain) return null
  const bersih = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
  if (!bersih.includes('.')) return null
  if (gagalFavicon.has(bersih)) return null
  /* thumbnail tersimpan menang atas unduhan baru (26 Des 2026) */
  const simpan = ikonTersimpan(bersih)
  if (simpan) return simpan
  if (simpan === '') return null
  /* di ekstensi: catat untuk diunduh & disimpan di latar */
  if (DI_EKSTENSI) simpanIkon(bersih)
  return `https://${bersih}/favicon.ico`
}