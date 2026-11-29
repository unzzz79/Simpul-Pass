import { klipDetikSekarang } from '../hook/usePengaturan'

/**
 * Salin ke clipboard lalu bersihkan sendiri setelah N detik.
 *
 * Clipboard adalah tempat paling bocor di password manager: isinya bisa dibaca
 * program lain tanpa izin. Karena itu umurnya dibatasi, dan durasinya bisa
 * diatur di Setelan.
 */
export async function salin(teks: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(teks)
  } catch {
    return
  }

  const detik = klipDetikSekarang()
  if (detik <= 0) return

  window.setTimeout(async () => {
    try {
      const sekarang = await navigator.clipboard.readText()
      // jangan hapus kalau pemakai sudah menyalin hal lain
      if (sekarang === teks) await navigator.clipboard.writeText('')
    } catch {
      /* izin baca clipboard ditolak — biarkan */
    }
  }, detik * 1000)
}