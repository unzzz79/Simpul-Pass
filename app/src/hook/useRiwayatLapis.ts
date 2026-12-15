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
 * Cara kerja: satu entri riwayat penanda dipasang selama ADA lapisan terbuka.
 * Menekan back memicu `popstate`, dan lapisan TERATAS ditutup - aplikasi tetap
 * hidup. Kalau tidak ada lapisan terbuka, tidak ada entri tambahan, sehingga
 * back tetap keluar dari aplikasi seperti seharusnya.
 *
 * Kenapa memakai satu tumpukan bersama, bukan satu entri per lapisan:
 *
 * - Satu entri per lapisan membuat pengguna harus menekan back berkali-kali
 *   untuk melewati tumpukan yang sama.
 * - Versi per-lapisan memasang pendengar `popstate` sendiri-sendiri, sehingga
 *   satu tekanan back menutup SEMUA lapisan sekaligus.
 * - Versi per-lapisan meninggalkan entri basi ketika lapisan ditutup lewat UI.
 *   Terukur: setelah lembar Buat ditutup dengan tombol, `history.length` tetap
 *   bertambah satu; `history.back()` di halaman kategori kemudian hanya memakan
 *   entri basi itu - layar tidak berubah - dan back berikutnya keluar dari
 *   aplikasi. Gejalanya persis "back tidak berfungsi".
 *
 * Penyelarasan ditunda satu putaran tugas (`setTimeout 0`) supaya perpindahan
 * yang terjadi dalam satu commit React - mis. tutup detail lalu buka formulir
 * sunting - hanya menghasilkan satu keadaan akhir, bukan dua perubahan riwayat
 * yang saling mendahului.
 */

/** Penanda di `history.state`. */
const KUNCI = '__simpulLapis'

type Lapis = {
  /** dipanggil saat back ditekan selagi lapisan ini yang teratas */
  tutup: () => void
}

/** Lapisan yang sedang terbuka, urut dari bawah ke atas. */
const tumpukan: Lapis[] = []

/** Penunda penyelarasan; dibatalkan bila keadaan berubah lagi. */
let penunda: number | undefined

/** Apakah entri penanda kita sedang terpasang di riwayat. */
function adaEntri() {
  const st = history.state as Record<string, unknown> | null
  return !!(st && st[KUNCI])
}

/**
 * Samakan riwayat dengan keadaan tumpukan: ada lapisan → ada entri; tidak ada
 * lapisan → entri dibuang.
 */
function selaraskan() {
  window.clearTimeout(penunda)
  penunda = window.setTimeout(() => {
    if (tumpukan.length > 0) {
      if (!adaEntri()) history.pushState({ [KUNCI]: true }, '')
    } else if (adaEntri()) {
      /*
       * Lapisan ditutup dari UI (panah, Simpan, Esc) - BUKAN lewat tombol back.
       * Entri penandanya harus ikut dibuang, kalau tidak entri basi menumpuk
       * dan back berikutnya tidak menutup apa pun.
       */
      history.back()
    }
  }, 0)
}

/** Pendengar dipasang sekali saja untuk seluruh aplikasi. */
let terpasang = false
function pasangSekali() {
  if (terpasang) return
  terpasang = true
  window.addEventListener('popstate', () => {
    const atas = tumpukan[tumpukan.length - 1]
    if (!atas) return
    atas.tutup()

    /*
     * Bila lapisan TETAP terbuka setelah back (mis. muncul konfirmasi "buang
     * perubahan?"), entri penandanya sudah habis dan back berikutnya akan
     * keluar dari aplikasi. `selaraskan` memasangnya kembali - tetapi hanya
     * kalau lapisan itu memang masih terdaftar.
     */
    selaraskan()
  })
}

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

    pasangSekali()

    const lapis: Lapis = {
      tutup: () => tutupRef.current(),
    }
    tumpukan.push(lapis)
    selaraskan()

    return () => {
      const i = tumpukan.indexOf(lapis)
      if (i >= 0) tumpukan.splice(i, 1)
      selaraskan()
    }
  }, [buka])
}
