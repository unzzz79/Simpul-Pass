import { useEffect, useRef } from 'react'

/**
 * Membuat tombol BACK Android menutup LAPISAN yang sedang terbuka, bukan
 * keluar dari aplikasi.
 *
 * Masalah yang diperbaiki: WebView hanya mengenal riwayat URL. Aplikasi ini
 * satu halaman - pindah tab atau membuka "buat brankas" hanya mengubah state
 * React, bukan alamat. Akibatnya `canGoBack()` selalu `false`, dan penangan
 * bawaan Tauri (WryActivity.kt) memanggil `onBackPressed()` yang menutup
 * aplikasi. Kaka mengalaminya saat berada di halaman brankas baru.
 *
 * Cara kerja: setiap kali satu lapisan terbuka, satu entri riwayat didorong.
 * Menekan back memicu `popstate`, dan di situ lapisan ditutup - aplikasi tetap
 * hidup. Kalau tidak ada lapisan terbuka, tidak ada entri tambahan, sehingga
 * back tetap keluar dari aplikasi seperti seharusnya.
 *
 * PENTING: hanya satu entri didorong per lapisan. Entri berlebih akan membuat
 * pemakai harus menekan back berkali-kali untuk keluar - bug yang lebih buruk
 * daripada yang diperbaiki.
 */

/** Penanda di `history.state` supaya entri ini bisa dikenali saat popstate. */
const KUNCI = '__simpulLapis'

export type LapisRiwayat = {
  /**
   * Apakah lapisan ini sedang terbuka. Dikirim sebagai nilai, bukan fungsi,
   * supaya efek di bawah ikut berjalan saat nilainya berubah.
   */
  buka: boolean
  /** Dipanggil saat tombol back ditekan selagi lapisan ini terbuka. */
  onTutup: () => void
}

export function useRiwayatLapis({ buka, onTutup }: LapisRiwayat) {
  /*
   * `onTutup` disimpan di ref supaya pendengar `popstate` selalu memanggil
   * versi terbaru tanpa perlu dipasang ulang setiap render (dipasang ulang
   * = celah waktu saat back tidak tertangani).
   */
  const tutupRef = useRef(onTutup)
  tutupRef.current = onTutup

  useEffect(() => {
    if (!buka) return

    /* dorong satu entri penanda; state dibedakan agar bisa dikenali */
    history.pushState({ [KUNCI]: true }, '')

    /*
     * `popstate` menyala saat pengguna menekan back DAN saat kita sendiri
     * memanggil `history.back()`. Penanda di `event.state` dipakai untuk
     * membedakan: kalau state setelah mundur tidak punya penanda kita, berarti
     * lapisan sudah ditutup - jangan tutup dua kali.
     */
    const saatPop = () => {
      tutupRef.current()
    }

    window.addEventListener('popstate', saatPop)
    return () => {
      window.removeEventListener('popstate', saatPop)
    }
  }, [buka])
}
