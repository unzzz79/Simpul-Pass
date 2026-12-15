import { klipDetikSekarang } from '../hook/usePengaturan'
import { kabar } from './kabar'
import { t } from './bahasa'

/**
 * Salin ke clipboard lalu bersihkan sendiri setelah N detik.
 *
 * Clipboard adalah tempat paling bocor di password manager: isinya bisa dibaca
 * program lain tanpa izin. Karena itu umurnya dibatasi, dan durasinya bisa
 * diatur di Setelan.
 *
 * Kabar "Tersalin" muncul di sini - di TITIK CEKIK, bukan di setiap tombol.
 * Ada delapan tombol salin (nama pengguna, sandi, 2FA, domain, kolom kustom,
 * frasa pemulihan, tautan donasi). Menambah `kabar(...)` di masing-masing
 * pemanggil berarti satu tombol baru pasti lupa. Teksnya memakai `t()` supaya
 * ikut pengaturan bahasa.
 *
 * Kabar hanya muncul kalau penyalinan BERHASIL. Kalau peramban menolak akses
 * clipboard, tidak ada kabar - lebih baik diam daripada memberi kabar palsu.
 */
export async function salin(teks: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(teks)
  } catch {
    return
  }

  kabar(t('umum.tersalin'), 'aman')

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