import { useEffect } from 'react'
import { DI_EKSTENSI } from '../jembatan'

/**
 * Fade slide up untuk baris daftar, mengikuti pola demo Rea:
 * baris mulai dari `opacity: 0; translateY(20px)`, lalu masuk dengan
 * `transition: opacity .5s, transform .5s` dan jeda bertingkat 50 ms.
 *
 * Empat hal yang berbeda dari demo, semuanya karena sudah diukur di SIMPUL:
 *
 * 1. Keadaan awal dipasang lewat kelas `siap-muncul` dari JavaScript, bukan
 *    ditulis di CSS. Kalau `opacity: 0` ada di CSS dan pengamat gagal jalan,
 *    seluruh daftar tampil kosong. Ada juga jaring pengaman di akhir.
 *
 * 2. Pengamatan ditunda 60 ms dengan `setTimeout`, bukan rAF. rAF tidak
 *    menyala saat jendela tidak tampak, dan penundaan ini dibutuhkan supaya
 *    browser sempat melukis `opacity: 0` lebih dulu.
 *
 * 3. Jeda dihitung per wadah dan dibatasi 8 baris. Demo memakai indeks batch;
 *    di sini satu batch bisa 269 baris, jadi baris terakhir menunggu 13 detik.
 *
 * 4. Kelas `siap-muncul` dilepas setelah animasi selesai. Selama menempel, ia
 *    membawa `transition` penting yang menimpa transisi hover baris.
 *
 * Kartu pilih kategori SENGAJA tidak lagi di sini (18 Des 2026). Pengamat
 * memasang `transition` + `transform` pada SEMUA kartu, dan 19 kartu di
 * dalam satu wadah gulir itu cukup untuk membuat gulirnya tersendat di
 * WebView Android. Animasinya kini murni CSS `animation` (lihat
 * `.daftar-kategori-ponsel .kartu-kategori-pilih` di app.css) dengan
 * `fill-mode: backwards` - selesai animasi, tidak ada transform yang menempel.
 */

/** Jeda antar baris dalam satu kelompok (detik). */
const JEDA = 0.05

/** Batas baris yang ikut diberi jeda bertingkat. */
const BATAS_JEDA = 8

/** Lama menunggu sebelum baris diamati (ms). */
const TUNDA_AMATI = 60

/** Selektor baris yang dianimasikan. */
const SELEKTOR = [
  '.daftar-isi .baris',
  '.daftar-nav .nav-item',
  /* kartu mengambang brankas & menu: dirender lewat portal ke <body>,
     jadi tidak pernah cocok dengan `.daftar-nav` di atas */
  '.menu-kecil-isi .nav-item',
  '.monitor-baris',
  '.set-baris',
  /* kepala kartu Setelan (Frasa pemulihan, Hapus brankas): judul menu +
     penjelasan sebelumnya diam saja sementara baris di bawahnya beranimasi
     (Kaka, 20 Des 2026) */
  '.set-kepala',
].join(', ')

export function useMunculDaftar() {
  useEffect(() => {
    /*
     * Jendela ekstensi tidak memakai animasi muncul (26 Des 2026).
     *
     * Pengamat ini memudarkan baris yang keluar dari pandangan lalu
     * memunculkannya lagi saat digulir balik. Di halaman aplikasi itu halus
     * karena yg bergulir adalah isi halaman yang tinggi; di popup 580px dengan
     * daftar 269 baris, hampir setiap guliran memicu puluhan baris berubah
     * opacity — itulah "kedip-kedip" yang Kaka lihat. Tanpa animasi, daftar
     * langsung tergambar dan gulirnya ringan.
     */
    if (DI_EKSTENSI) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    if (typeof IntersectionObserver !== 'function') return
    const akar = document.documentElement

    /**
     * Atur jeda baris. WAJIB `important`.
     *
     * `.siap-muncul` memakai `transition: … !important` (shorthand), dan
     * shorthand selalu menulis ulang `transition-delay` menjadi 0 s. Gaya
     * sebaris biasa kalah oleh `!important` itu, sehingga seluruh baris
     * memakai jeda 0 dan memudar bersamaan - sudah terukur: enam baris
     * Monitor naik serempak 0,00 -> 1,00 tanpa gelombang.
     */
    const aturJeda = (el: HTMLElement, detik: string) => {
      el.style.setProperty('transition-delay', detik, 'important')
    }

    /** Lepas keadaan awal; kembalikan transisi normal baris. */
    const bersihkan = (el: HTMLElement) => {
      el.classList.remove('siap-muncul')
      el.style.removeProperty('transition-delay')
    }

    const pantau = (e: Event) => {
      if (!(e instanceof TransitionEvent) || e.propertyName !== 'opacity') return
      const el = e.target as HTMLElement
      if (el.classList.contains('muncul') && el.classList.contains('siap-muncul')) bersihkan(el)
    }
    document.addEventListener('transitionend', pantau, true)

    const amat = new IntersectionObserver(
      (entri) => {
        const masuk = entri.filter((e) => e.isIntersecting)

        /*
         * Nomor diambil dari URUTAN DOM, bukan urutan entri.
         *
         * IntersectionObserver tidak selalu memberi semua baris dalam satu
         * panggilan; sering satu entri per panggilan. Menghitung nomor dari
         * urutan entri membuat setiap baris dapat nomor 0 - terukur empat
         * baris Monitor memudar bersamaan tanpa gelombang.
         */
        masuk.forEach((e) => {
          const el = e.target as HTMLElement
          const nomor = el.parentElement
            ? [...el.parentElement.children].indexOf(el)
            : 0
          aturJeda(el, nomor < BATAS_JEDA ? `${(nomor * JEDA).toFixed(3)}s` : '0s')
          el.classList.add('muncul')
        })

        entri
          .filter((e) => !e.isIntersecting)
          .forEach((e) => {
            const el = e.target as HTMLElement
            /*
             * Pasang keadaan awal dulu (tanpa memudarkan yang sedang terlihat,
             * karena `muncul` masih menempel), baru lepas `muncul` pada bingkai
             * berikutnya supaya transisinya berjalan 1 -> 0.
             */
            el.classList.add('siap-muncul')
            aturJeda(el, '0s')
            requestAnimationFrame(() => el.classList.remove('muncul'))
          })
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    )

    const siapkan = (el: HTMLElement) => {
      if (el.dataset.munculSiap === '1') return
      el.dataset.munculSiap = '1'
      /*
       * `segera` mematikan transisi sesaat.
       *
       * Baris baru (kartu mengambang yang baru dibuka, hasil saringan baru)
       * sudah terlanjur dilukis penuh sebelum kelas ini terpasang, sehingga
       * memudarkannya ke 0 berjalan sebagai animasi 1 -> 0 lebih dulu. Terukur
       * pada kartu brankas: opacity 1,00 -> 0,28 -> 0 -> baru naik. Itu yang
       * terlihat seperti kedip. Dengan transisi dimatikan sesaat, opacity
       * langsung 0 tanpa fase turun, lalu animasi masuk berjalan normal.
       */
      el.classList.add('siap-muncul', 'segera')
      window.setTimeout(() => {
        if (!el.isConnected || el.dataset.munculSiap !== '1') return
        el.classList.remove('segera')
        amat.observe(el)
      }, TUNDA_AMATI)
    }

    const sisir = (akarCari: ParentNode = document) => {
      akarCari.querySelectorAll<HTMLElement>(SELEKTOR).forEach(siapkan)
    }

    sisir()

    /*
     * Daftar dirender ulang React setiap kali isinya berubah, jadi baris baru
     * terus muncul. Mutasi diamati supaya baris itu ikut dianimasikan tanpa
     * perlu didaftarkan satu per satu dari komponen.
     */
    const mutasi = new MutationObserver(() => sisir())
    mutasi.observe(akar, { childList: true, subtree: true })

    /*
     * Jaring pengaman: kalau pengamat tidak pernah memberi kabar, baris yang
     * sudah terlihat dipaksa muncul setelah 2 detik. Lebih baik tanpa animasi
     * daripada daftar kosong.
     */
    const jaring = window.setTimeout(() => {
      document.querySelectorAll<HTMLElement>('.siap-muncul:not(.muncul)').forEach((el) => {
        const kotak = el.getBoundingClientRect()
        if (kotak.height > 0 && kotak.top < window.innerHeight && kotak.bottom > 0) bersihkan(el)
      })
    }, 2000)

    return () => {
      window.clearTimeout(jaring)
      amat.disconnect()
      mutasi.disconnect()
      document.removeEventListener('transitionend', pantau, true)
      document.querySelectorAll<HTMLElement>('.siap-muncul').forEach((el) => {
        el.classList.remove('siap-muncul', 'muncul', 'segera')
        el.style.removeProperty('transition-delay')
        delete el.dataset.munculSiap
      })
    }
  }, [])
}
