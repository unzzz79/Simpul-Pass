import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRiwayatLapis } from '../../hook/useRiwayatLapis'

/**
 * Detail item sebagai HALAMAN PENUH di ponsel.
 *
 * Kenapa bukan kartu lagi: Kaka menilai kartu yang naik dari bawah (bottom
 * sheet) tidak cocok - isinya panjang, jadi separuh layar selalu sesak.
 *
 * Kenapa lewat PORTAL: halaman ini memakai `position: fixed`, sedangkan
 * leluhurnya (`.isi`) membentuk containing block (transform identitas dari
 * animasi) sehingga layarnya hanya 744px dari 844px. Portal ke
 * `document.body` melepasnya - terukur 744 -> 844.
 *
 * TIDAK ada tombol panah di sini: Kaka memintanya dihapus. Jalan keluarnya
 * tombol BACK Android, yang disambungkan lewat `useRiwayatLapis` supaya
 * menutup halaman ini alih-alih keluar dari aplikasi.
 *
 * Di desktop tidak ada lapisan penuh: komponen ini hanya pembungkus
 * `display: contents`, panel detail tetap anak kisi di samping daftar.
 */
function usePonsel() {
  const [ponsel, setPonsel] = useState(
    () => window.matchMedia?.('(hover: none), (pointer: coarse)').matches ?? false,
  )

  useEffect(() => {
    const mq = window.matchMedia?.('(hover: none), (pointer: coarse)')
    if (!mq) return
    const dengar = () => setPonsel(mq.matches)
    mq.addEventListener('change', dengar)
    return () => mq.removeEventListener('change', dengar)
  }, [])

  return ponsel
}

export function LembarDetail({
  terbuka,
  sembunyi,
  onTutup,
  children,
}: {
  terbuka: boolean
  /**
   * Sembunyikan halaman ini TANPA menutupnya.
   *
   * Dipakai saat formulir sunting dibuka: di ponsel keduanya sama-sama halaman
   * penuh, dan dua lapisan penuh yang hidup bersamaan membuat gestur jari
   * tersedot ke lapisan bawah (formulirnya tidak bisa digulir - sudah dibuktikan
   * dengan perekam `scroll`).
   *
   * Bedanya dengan `terbuka: false`: item yang sedang dibuka TIDAK dilepas,
   * sehingga menutup formulir - baik lewat Simpan, panah, maupun BACK - langsung
   * mengembalikan pengguna ke detail item yang sama, bukan ke daftar.
   *
   * Di desktop tidak berlaku: panel detail tetap di tempatnya.
   */
  sembunyi?: boolean
  onTutup: () => void
  children: React.ReactNode
}) {
  const ponsel = usePonsel()

  /* Kembali: Escape di desktop, tombol BACK Android di ponsel. */
  useEffect(() => {
    if (!ponsel || !terbuka) return
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onTutup()
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [ponsel, terbuka, onTutup])

  useRiwayatLapis({ buka: ponsel && terbuka && !sembunyi, onTutup })

  if (!ponsel) {
    /* Desktop: tetap anak kisi, tidak ada lapisan penuh. */
    return (
      <div className="sarung-detail" data-buka={terbuka ? '1' : '0'}>
        {children}
      </div>
    )
  }

  if (!terbuka) return null

  /*
   * Disembunyikan, bukan ditutup: entri riwayat dilepas di atas (`!sembunyi`),
   * jadi BACK saat formulir terbuka menutup formulir - bukan halaman ini.
   */
  if (sembunyi) return null

  return createPortal(
    <div className="pon-lembar-penuh pon-detail-layar" role="dialog" aria-modal="true">
      {/*
        Pembungkus gulir. WAJIB ada: halaman ini `position: fixed` dan
        `overflow: hidden`, jadi tanpa lapisan ini isinya tidak bisa digulir -
        persis keluhan "halaman detail tidak bisa di gulir".
      */}
      <div className="pon-detail-isi">{children}</div>
    </div>,
    document.body,
  )
}
