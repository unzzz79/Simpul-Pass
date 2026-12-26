import { useCallback, useEffect, useState } from 'react'

export type Pengaturan = {
  /** menit diam sebelum vault terkunci otomatis; 0 = mati */
  autoKunci: number
  /** detik sebelum isi clipboard dibersihkan; 0 = tidak dibersihkan */
  klipDetik: number
  /** cara memandang brankas: baris item, atau kanvas node */
  tampilan: 'daftar' | 'node'
  /**
   * Thumbnail ikon domain/custom di baris item (Kaka, 27 Des 2026).
   *
   * `true` (bawaan) = pakai favicon domain atau ikon unggahan. `false` =
   * semua baris memakai ikon kategori, tanpa mengambil apa pun dari jaringan.
   */
  thumbnail: boolean
}

const KUNCI = 'simpul-pengaturan'
const BAWAAN: Pengaturan = { autoKunci: 5, klipDetik: 30, tampilan: 'daftar', thumbnail: true }

function baca(): Pengaturan {
  try {
    const mentah = localStorage.getItem(KUNCI)
    if (!mentah) return BAWAAN
    const isi = JSON.parse(mentah) as Partial<Pengaturan>
    return {
      autoKunci: typeof isi.autoKunci === 'number' ? isi.autoKunci : BAWAAN.autoKunci,
      klipDetik: typeof isi.klipDetik === 'number' ? isi.klipDetik : BAWAAN.klipDetik,
      tampilan: isi.tampilan === 'node' ? 'node' : 'daftar',
      thumbnail: isi.thumbnail !== false,
    }
  } catch {
    return BAWAAN
  }
}

/*
 * Salinan di memori untuk dibaca `Tile`.
 *
 * `Tile` dirender ratusan kali per daftar; membaca localStorage dan
 * mem-parse JSON di setiap baris itu pemborosan yang tidak perlu. Nilainya
 * diperbarui di `ubah()`, jadi perubahan saklar langsung terasa begitu React
 * merender ulang.
 */
let thumbnailKini = baca().thumbnail

/** Apakah baris item boleh memakai thumbnail domain/unggahan? */
export function thumbnailAktif(): boolean {
  return thumbnailKini
}

/** Pengaturan aplikasi yang tidak perlu disimpan di dalam vault. */
export function usePengaturan() {
  const [nilai, setNilai] = useState<Pengaturan>(baca)

  useEffect(() => {
    localStorage.setItem(KUNCI, JSON.stringify(nilai))
    /* Tile membaca nilai ini tanpa langganan React; samakan salinannya */
    thumbnailKini = nilai.thumbnail
  }, [nilai])

  const ubah = useCallback((ubahan: Partial<Pengaturan>) => {
    /* Tulis salinan `Tile` di sini, bukan hanya di efek: efek berjalan setelah
     * React selesai menggambar, sedangkan baris daftar sudah memanggil
     * `thumbnailAktif()` di render yang sama. Tanpa ini, daftar baru berubah
     * satu render kemudian dan saklar terasa tidak bereaksi. */
    if (typeof ubahan.thumbnail === 'boolean') thumbnailKini = ubahan.thumbnail
    setNilai((p) => ({ ...p, ...ubahan }))
  }, [])

  return { pengaturan: nilai, ubah }
}

/** Detik pembersihan clipboard, dibaca dari localStorage oleh helper salin. */
export function klipDetikSekarang(): number {
  return baca().klipDetik
}