import { useEffect, useRef } from 'react'
import { kabar } from '../lib/kabar'
import { t } from '../lib/bahasa'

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

/** Jeda maksimum antara dua tekanan back untuk benar-benar keluar. */
const JEDA_KELUAR = 2000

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

/** Waktu tekanan back terakhir di dasar layar (untuk keluar dua kali). */
let backTerakhir = 0

/**
 * Apakah perangkat ini Android/WebView.
 *
 * Jembatan native (`SimpulKeluar`, dipasang `MainActivity.kt` lewat
 * `addJavascriptInterface`) adalah bukti POSITIF bahwa kita berjalan di dalam
 * aplikasi Android. Ini dipakai lebih dulu, karena menebak lewat
 * `navigator.userAgent` rapuh: WebView bisa dikonfigurasi memakai UA lain, dan
 * kalau tebakannya salah, penjaga back mati - lalu WebView menyerahkan back ke
 * `WryActivity`, yang menutup aplikasi begitu `canGoBack()` bernilai false.
 */
function diAndroid() {
  const jembatan = (window as unknown as { SimpulKeluar?: unknown }).SimpulKeluar
  return !!jembatan || /Android/i.test(navigator.userAgent)
}

/** Minta aplikasi benar-benar ditutup lewat jembatan native. */
function keluarAplikasi() {
  const jembatan = (window as unknown as { SimpulKeluar?: { keluar: () => void } }).SimpulKeluar
  jembatan?.keluar()
}

/**
 * Samakan riwayat dengan keadaan tumpukan.
 *
 * Android: SELALU ada tepat satu entri penanda - baik saat ada lapisan maupun
 * tidak. Entri itulah yang menahan back agar tidak menutup aplikasi.
 *
 * Desktop: entri hanya ada selama ada lapisan. Tanpa lapisan, entri dibuang
 * supaya riwayat peramban tetap bersih.
 */
function selaraskan() {
  window.clearTimeout(penunda)
  penunda = window.setTimeout(() => {
    const perlu = tumpukan.length > 0 || diAndroid()
    if (perlu) {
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

/**
 * Satu-satunya pintu penanganan tombol BACK.
 *
 * Dipanggil dari dua tempat:
 *  - `popstate` (desktop / jalur riwayat biasa)
 *  - jembatan native `__simpulBack` (Android: MainActivity memanggil
 *    `evaluateJavascript` saat tombol back ditekan, TIDAK memakai riwayat).
 *
 * Mengembalikan `true` bila back sudah ditangani di sini (lapisan ditutup atau
 * kabar "tekan kembali sekali lagi" muncul), `false` bila back harus
 * diteruskan ke penanganan bawaan (desktop tanpa lapisan).
 */
function menekanBack(): boolean {
  const atas = tumpukan[tumpukan.length - 1]

  if (atas) {
    /*
     * Setiap back yang menutup lapisan MENETRALKAN hitungan keluar. Tanpa ini,
     * back yang menutup lapisan ikut terhitung sebagai tekanan pertama
     * "tekan kembali sekali lagi", sehingga tekanan berikutnya di dasar
     * aplikasi langsung menutup aplikasi - padahal pengguna baru menutup satu
     * lapisan.
     */
    backTerakhir = 0
    atas.tutup()
    /*
     * Bila lapisan TETAP terbuka setelah back (mis. muncul konfirmasi "buang
     * perubahan?"), entri penandanya sudah habis. `selaraskan` memasangnya
     * kembali - tetapi hanya kalau lapisan itu memang masih terdaftar.
     */
    selaraskan()
    return true
  }

  /*
   * TIDAK ada lapisan: back di dasar aplikasi.
   *
   * Di Android back di sini TIDAK boleh langsung menutup aplikasi. Tekanan
   * pertama hanya memberi tahu; tekanan kedua dalam 2 detik yang benar-benar
   * keluar.
   */
  if (!diAndroid()) return false

  const sekarang = Date.now()
  if (sekarang - backTerakhir < JEDA_KELUAR) {
    keluarAplikasi()
    return true
  }

  backTerakhir = sekarang
  kabar(t('kabar.keluar'), 'biasa')
  selaraskan()
  return true
}

/** Pendengar dipasang sekali saja untuk seluruh aplikasi. */
let terpasang = false
function pasangSekali() {
  if (terpasang) return
  terpasang = true
  window.addEventListener('popstate', () => {
    menekanBack()
  })

  /*
   * Jembatan untuk tombol BACK Android.
   *
   * TauriActivity menyetel `handleBackNavigation = false`; AppPlugin bawaan
   * Tauri lalu memanggil `webView.goBack()` hanya SELAMA ada entri riwayat,
   * dan begitu entri habis ia menyerahkan back ke Activity -> finish() ->
   * aplikasi tertutup. Itu yang dilaporkan Kaka setelah keluar dari sunting:
   * layar detail masih terbuka, tetapi back menutup aplikasi.
   *
   * MainActivity sekarang mencegat back lebih dulu dan memanggil fungsi ini.
   * Dengan begitu penutupan lapisan tidak bergantung pada hitungan riwayat
   * sama sekali.
   */
  ;(window as unknown as { __simpulBack?: () => boolean }).__simpulBack = menekanBack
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

/**
 * Pasang pendengar + penjaga keluar tanpa membuka lapisan apa pun.
 *
 * Dipanggil App sekali di awal: di Android, back di halaman daftar harus
 * memunculkan "tekan kembali sekali lagi", bukan menutup aplikasi.
 */
export function usePenjagaKeluar() {
  useEffect(() => {
    if (!diAndroid()) return
    pasangSekali()
    selaraskan()
  }, [])
}
