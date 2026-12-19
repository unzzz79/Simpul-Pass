import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import { t } from '../lib/bahasa'
import { useSempit } from '../hook/useSempit'

type Props = {
  items: Item[]
  aktifId: string | null
  onPilih: (id: string) => void
}

/**
 * Baris sematan yang membentang dari kolom daftar sampai kolom detail.
 *
 * Kalau chip tidak muat (banyak sematan atau jendela menyempit), sisanya
 * dipindah ke kartu mengambang yang dibuka lewat tombol titik tiga. Tombol itu
 * hanya muncul kalau memang ada yang tidak muat — kalau semua pas, hilang.
 */
/** Di ponsel: strip menampung maksimal 5 sematan, sisanya lewat tombol panah. */
const BATAS_PONSEL = 5

export function Semat({ items, aktifId, onPilih }: Props) {
  const sempit = useSempit()
  const wadah = useRef<HTMLDivElement>(null)
  const lebarChip = useRef<Record<string, number>>({})
  const [muat, setMuat] = useState(items.length)
  const [buka, setBuka] = useState(false)
  const tombol = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState({ kiri: 0, atas: 0 })

  // tampilkan semua dulu supaya lebarnya bisa diukur, lalu hitung yang muat
  useEffect(() => {
    setMuat(items.length)
  }, [items])

  useEffect(() => {
    const el = wadah.current
    if (!el || sempit) return

    const hitung = () => {
      for (const c of [...el.querySelectorAll<HTMLElement>('.chip')]) {
        const id = c.dataset.id
        if (id && c.offsetWidth) lebarChip.current[id] = c.offsetWidth
      }
      const lebarWadah = el.clientWidth
      if (!lebarWadah) return
      const jarak = 8
      const lebarTombol = 34
      let total = 0
      let n = 0
      for (const it of items) {
        const w = lebarChip.current[it.id] ?? 120
        const tambah = (n === 0 ? 0 : jarak) + w
        const masihAdaSisa = n + 1 < items.length
        const perlu = total + tambah + (masihAdaSisa ? lebarTombol + jarak : 0)
        if (perlu > lebarWadah) break
        total += tambah
        n++
      }
      setMuat(Math.max(1, n))
    }

    // ukur setelah layout benar-benar selesai, bukan pada frame yang sama
    const raf = requestAnimationFrame(hitung)
    const ro = new ResizeObserver(hitung)
    ro.observe(el)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [items, sempit])

  useEffect(() => {
    if (!buka) return
    const r = tombol.current?.getBoundingClientRect()
    const lebar = 280
    if (r) {
      setPos({
        kiri: Math.max(8, Math.min(r.left, window.innerWidth - lebar - 8)),
        atas: r.bottom + 6,
      })
    }
    /*
     * Sentuhan Android mengirim `pointerdown`, bukan `mousedown`; tanpa
     * pendengar ini kartu "sematan lainnya" tidak tertutup saat menyentuh di
     * luar (Kaka, 19 Des 2026). Fase tangkap supaya penutupan terjadi sebelum
     * baris di bawahnya bereaksi.
     */
    const tutup = (e: Event) => {
      const sasaran = e.target as Element | null
      if (sasaran?.closest?.('.semat-lain, .semat-tombol')) return
      setBuka(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', tutup, true)
    document.addEventListener('mousedown', tutup)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', tutup, true)
      document.removeEventListener('mousedown', tutup)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  if (items.length === 0) return null

  /*
   * Ponsel: strip bisa digulir ke kanan-kiri dan menampung MAKSIMAL 5
   * sematan. Tombol panah hanya muncul kalau ada yang ke-6 atau lebih
   * (Kaka, 20 Des 2026, sebelumnya 10). Desktop tetap memakai hitungan muat-layar.
   */
  const tampil = sempit ? items.slice(0, BATAS_PONSEL) : items.slice(0, muat)
  const sisa = sempit ? items.slice(BATAS_PONSEL) : items.slice(muat)

  return (
    <div className="semat-panel">
      {/*
        Label "DISEMATKAN (n)" disembunyikan DI PONSEL lewat CSS
        (`.semat-judul { display: none }`). Elemennya tetap ada supaya desktop
        tidak kehilangan judul panelnya - panel ini dipakai bersama.
      */}
      <span className="semat-judul">
        <Ikon ikon={IKON.semat} size={13} /> {t('semat.judul')} ({items.length})
      </span>

      <div className="semat-chips" ref={wadah}>
        {tampil.map((s) => (
          <button
            key={s.id}
            data-id={s.id}
            className={'chip' + (aktifId === s.id ? ' aktif' : '')}
            onClick={() => onPilih(s.id)}
            title={s.judul}
          >
            <Tile kategori={s.kategori} ikon={s.ikon} domain={s.domain[0]} />
            <span className="chip-nama">{s.judul}</span>
          </button>
        ))}
      </div>

      {sisa.length > 0 && (
        <>
          <button
            ref={tombol}
            className={'btn-ikon semat-tombol' + (buka ? ' aktif' : '')}
            aria-label={t('semat.lainnya', { n: sisa.length })}
            title={t('semat.lainnya', { n: sisa.length })}
            onClick={() => setBuka((v) => !v)}
          >
            {/* Ponsel: chevron ke bawah yang berputar ke atas saat kartu
                terbuka (Kaka, 19 Des 2026). Desktop tetap titik tiga —
                dua ikon digambar, CSS ponsel yang memilih. */}
            <Ikon ikon={IKON.titik3} size={16} className="ikon-titik3" />
            <Ikon ikon={IKON.panahBawah} size={16} className="chev" />
            <span className="semat-lencana">{sisa.length}</span>
          </button>

          {buka &&
            createPortal(
              <div
                className="menu-kecil-kartu semat-lain"
                style={{ left: pos.kiri, top: pos.atas, width: 280 }}
                onClick={() => setBuka(false)}
              >
                <div className="menu-kecil-judul">{t('semat.lainnya', { n: sisa.length })}</div>
                {/* 7 baris terlihat, sisanya digulir (Kaka, 19 Des 2026) */}
                <div className="semat-lain-isi">
                  {sisa.map((s) => (
                    <button
                      key={s.id}
                      className={'nav-item' + (aktifId === s.id ? ' aktif' : '')}
                      onClick={() => onPilih(s.id)}
                      title={s.judul}
                    >
                      <span className="ikon-kat">
                        <Tile kategori={s.kategori} ikon={s.ikon} domain={s.domain[0]} />
                      </span>
                      <span className="nav-teks">
                        <span className="nav-nama">{s.judul}</span>
                      </span>
                      {/* terpilih: titik biru saja, tanpa kartu biru (Kaka, 19 Des) */}
                      {aktifId === s.id && <span className="titik" />}
                    </button>
                  ))}
                </div>
              </div>,
              document.body,
            )}
        </>
      )}
    </div>
  )
}