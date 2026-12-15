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
 * Kabar hanya muncul kalau penyalinan BERHASIL; kalau gagal, yang muncul kabar
 * bahaya - tombol yang diam membuat pengguna mengira aplikasinya rusak.
 */
export async function salin(teks: string): Promise<void> {
  const jadi = await tulisClipboard(teks)

  /*
   * Kabar hanya muncul kalau penyalinan BENAR-BENAR berhasil.
   *
   * Kalau gagal, jangan diam: pengguna akan mengira tombolnya rusak. Sebelumnya
   * fungsi ini `return` tanpa pesan apa pun, dan tombol salin terasa mati.
   */
  if (!jadi) {
    kabar(t('umum.gagal.salin'), 'bahaya')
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

/**
 * Tulis ke clipboard, dengan cadangan untuk WebView.
 *
 * `navigator.clipboard` bisa ditolak WebView Android (`NotAllowedError`) walau
 * dipanggil dari dalam penangan klik - antara lain saat halaman belum dianggap
 * punya fokus. Tanpa cadangan, tombol salin tampak mati di HP padahal jalan di
 * desktop, dan itu jenis bug yang paling sulit ditelusuri.
 *
 * Cadangannya `execCommand('copy')` pada textarea sementara: usang, tetapi
 * masih bekerja di WebView dan tidak butuh izin apa pun. Textarea-nya
 * `readonly` supaya papan ketik tidak muncul sekejap di Android.
 */
async function tulisClipboard(teks: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(teks)
    return true
  } catch {
    /* lanjut ke cadangan */
  }

  try {
    const ta = document.createElement('textarea')
    ta.value = teks
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.top = '-1000px'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    ta.setSelectionRange(0, teks.length)
    const jadi = document.execCommand('copy')
    ta.remove()
    return jadi
  } catch {
    return false
  }
}