import { useEffect } from 'react'

/**
 * Blokir pintasan simpan/cetak peramban.
 *
 * Menu klik-kanan bawaan WebView2 sudah dimatikan di sisi Rust, tetapi
 * pintasan papan tunjuk masih bisa menulis seluruh isi layar menjadi HTML
 * (Ctrl+S, Ctrl+P) atau membuka sumber halaman (Ctrl+U). Untuk aplikasi
 * pengelola sandi, "isi layar" berarti judul item, surel, catatan, dan kode
 * 2FA yang sedang tampil — semuanya tidak boleh mendarat di folder Unduhan.
 *
 * Ditangkap di fase capture supaya handler lain tidak sempat jalan lebih dulu.
 */
export function useKunciPintasan() {
  useEffect(() => {
    const kunci = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const tombol = e.key.toLowerCase()
      const cetak = tombol === 'p'
      const simpan = tombol === 's'
      const sumber = tombol === 'u'
      if (!simpan && !cetak && !sumber) return
      e.preventDefault()
      e.stopPropagation()
    }

    window.addEventListener('keydown', kunci, { capture: true })
    return () => window.removeEventListener('keydown', kunci, { capture: true })
  }, [])
}