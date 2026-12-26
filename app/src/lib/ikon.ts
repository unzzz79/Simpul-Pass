import { DI_EKSTENSI } from '../jembatan'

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
 * Di jendela ekstensi favicon TIDAK diambil (26 Des 2026).
 *
 * Aplikasi desktop boleh memuat 270 favicon dari jaringan karena jendelanya
 * dibuka sekali dan lama. Popup ekstensi dibuka-tutup puluhan kali sehari;
 * 270 permintaan jaringan di dalamnya membuat popup berat dan berkedip, karena
 * setiap favicon yang gagal memanggil `setGagal` dan menggambar ulang barisnya.
 * Tanpa favicon, baris memakai ikon kategori yang sudah ada di bundel — nol
 * permintaan jaringan. Kaka melihat bedanya sebagai "uji coba lancar, yang
 * terpasang kedip".
 */
export function faviconDomain(domain?: string): string | null {
  if (DI_EKSTENSI) return null
  if (!domain) return null
  const bersih = domain.replace(/^https?:\/\//i, '').replace(/\/.*$/, '')
  if (!bersih.includes('.')) return null
  return `https://${bersih}/favicon.ico`
}