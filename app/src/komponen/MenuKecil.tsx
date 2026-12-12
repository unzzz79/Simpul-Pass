import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { LucideIcon } from 'lucide-react'
import { Ikon } from './Ikon'

type Props = {
  ikon: LucideIcon
  label: string
  /** lebar kartu mengambang */
  lebar?: number
  /** kelas tambahan untuk kartu, mis. "brankas" agar gayanya sama dengan sidebar */
  kelas?: string
  /** tarik-magnet antarbaris saat kartu digulir */
  tarik?: boolean
  children: ReactNode
}

/**
 * Tombol ikon di header yang membuka kartu mengambang.
 *
 * Dipakai di layar sempit (di bawah 900px), saat sidebar brankas disembunyikan
 * dan digantikan dua tombol: daftar brankas dan menu.
 *
 * Kartu dirender lewat portal ke document.body — sama seperti dropdown Pilihan —
 * karena `.halaman` memakai transform sehingga position: fixed di dalamnya
 * dihitung dari kartu, bukan dari layar.
 */
export function MenuKecil({ ikon, label, lebar = 264, kelas, tarik, children }: Props) {
  const [buka, setBuka] = useState(false)
  const [pergi, setPergi] = useState(false)
  const tutupHalus = () => {
    setPergi(true)
    window.setTimeout(() => {
      setBuka(false)
      setPergi(false)
    }, 100)
  }
  const [pos, setPos] = useState({ kiri: 8, atas: 8 })
  const tombol = useRef<HTMLButtonElement>(null)
  const isi = useRef<HTMLDivElement>(null)

  // hanya satu kartu yang boleh terbuka: membuka satu menutup yang lain
  useEffect(() => {
    const tutup = () => setBuka(false)
    window.addEventListener('simpul:tutup-menu-kecil', tutup)
    return () => window.removeEventListener('simpul:tutup-menu-kecil', tutup)
  }, [])

  useEffect(() => {
    if (!buka) return
    const r = tombol.current?.getBoundingClientRect()
    if (r) {
      setPos({
        kiri: Math.max(8, Math.min(r.left, window.innerWidth - lebar - 8)),
        atas: r.bottom + 6,
      })
    }
    const tutup = (e: MouseEvent) => {
      // kartu dirender lewat portal ke <body>, jadi bukan keturunan .menu-kecil.
      // Tanpa menyebut .menu-kecil-kartu di sini, mousedown di dalam kartu
      // dianggap klik luar: kartu menutup sebelum click sempat menusuk tombol.
      if (!(e.target as HTMLElement).closest('.menu-kecil, .menu-kecil-kartu')) tutupHalus()
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutupHalus()
    }
    document.addEventListener('mousedown', tutup)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', tutup)
      document.removeEventListener('keydown', esc)
    }
  }, [buka, lebar])

  /*
   * Tarik-magnet: saat kartu digulir, tiap baris tertinggal sedikit ke arah
   * datangnya guliran lalu dilepas kembali. Baris paling atas tertinggal
   * paling jauh, baris berikutnya makin sedikit — jadi terlihat ditarik satu
   * per satu, bukan bergerak serentak.
   *
   * Angkanya dihitung dari selisih posisi gulir antarkeadaan, bukan dari
   * waktu: ketika guliran berhenti selisihnya nol dan semua baris kembali
   * sendiri. Tidak ada animasi yang tertinggal berjalan.
   */
  /*
   * Bergantung juga pada `buka`: kartu dirender lewat portal hanya saat
   * terbuka, jadi pada render pertama ref isi masih kosong. Tanpa `buka` di
   * daftar ketergantungan, efek ini berjalan sekali saat kartu belum ada dan
   * tidak pernah dipasang lagi — terukur nol transform sebelum diperbaiki.
   */
  useEffect(() => {
    const kotak = isi.current
    if (!kotak || !tarik) return
    /* diperiksa tiap gulir: setelan "kurangi gerak" bisa berubah saat aplikasi
       sedang terbuka, dan efek yang sudah terpasang tidak akan tahu */
    const gerakDikurangi = () =>
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    const baris = Array.from(kotak.querySelectorAll<HTMLElement>('.nav-item'))
    const geser = baris.map(() => 0)
    /* 1 / 0.82 / 0.64 / 0.46 / 0.3 — makin ke bawah tarikannya makin kecil,
       tapi baris terakhir tetap bergerak supaya tidak terlihat mati */
    const bobot = baris.map((_, i) => Math.max(0.3, 1 - i * 0.18))

    /*
     * Gelombang menjalar.
     *
     * Tarikan disimpan sebagai riwayat waktu, bukan nilai sesaat. Baris ke-i
     * menampilkan tarikan dari (i x 52) ms yang lalu — jadi baris bawah
     * mengulang persis gerakan baris atas, hanya terlambat. Hasilnya satu
     * tarikan terlihat menjalar ke bawah, bukan semua baris melompat
     * bersamaan.
     *
     * Sebelumnya tiap baris hanya diberi bobot dan kecepatan berbeda. Cara itu
     * membuat baris kedua justru bergeser lebih jauh daripada baris pertama
     * (terukur 19 px lawan 11 px), sehingga urutannya tidak terbaca.
     */
    const JEDA_BARIS = 52
    const riwayat: { t: number; v: number }[] = []
    let tarikan = 0
    let lalu = kotak.scrollTop
    let tulisTerakhir = 0
    let jam = 0

    const nilaiLampau = (t: number) => {
      /* entri paling tua yang masih lebih baru dari t */
      for (let i = 0; i < riwayat.length; i += 1) {
        if (riwayat[i].t >= t) return riwayat[i].v
      }
      return 0
    }

    const tulis = () => {
      for (let i = 0; i < baris.length; i += 1) {
        if (Math.abs(geser[i]) < 0.3) {
          baris[i].style.removeProperty('transform')
        } else {
          baris[i].style.transform = `translateY(${geser[i].toFixed(2)}px)`
        }
      }
    }

    const tik = () => {
      jam = 0
      const kini = performance.now()
      riwayat.push({ t: kini, v: tarikan })
      /* 30 entri x 16 ms = 480 ms, cukup untuk jeda baris terjauh */
      while (riwayat.length > 30) riwayat.shift()
      /* tarikan meluruh sendiri selepas guliran berhenti */
      tarikan *= 0.84

      let masih = false
      for (let i = 0; i < baris.length; i += 1) {
        /*
         * Nilainya dipakai apa adanya, tanpa perataan.
         * Dengan perataan (sebelumnya 0.55), baris ke-i masih membawa sisa
         * gerak baris di atasnya, sehingga puncaknya bertabrakan: terukur
         * baris 4 dan 5 memuncak di waktu yang sama. Tanpa perataan, tiap
         * baris menampilkan persis nilai dari JEDA_BARIS detik lalu — jedanya
         * jadi benar-benar terlihat.
         */
        const v = nilaiLampau(kini - i * JEDA_BARIS) * bobot[i]
        geser[i] = v
        if (Math.abs(geser[i]) < 0.3) geser[i] = 0
        if (geser[i] !== 0) masih = true
      }
      tulis()
      tulisTerakhir = kini

      if (masih || Math.abs(tarikan) > 0.3) jam = window.setTimeout(tik, 16)
    }

    const mulai = () => {
      if (jam) return
      jam = window.setTimeout(tik, 16)
    }

    const saatGulir = () => {
      if (gerakDikurangi()) {
        tarikan = 0
        riwayat.length = 0
        for (let i = 0; i < geser.length; i += 1) geser[i] = 0
        tulis()
        return
      }
      const kini = kotak.scrollTop
      const langkah = kini - lalu
      lalu = kini
      if (Math.abs(langkah) < 0.5) return

      /* dibatasi 26 px: baris 52 px, jadi tidak pernah menabrak tetangganya */
      tarikan = Math.max(-26, Math.min(26, tarikan + langkah * 0.55))
      mulai()
    }

    kotak.addEventListener('scroll', saatGulir, { passive: true })
    return () => {
      kotak.removeEventListener('scroll', saatGulir)
      window.clearTimeout(jam)
      for (const b of baris) {
        b.style.removeProperty('transform')
        b.style.removeProperty('transition')
      }
    }
  }, [tarik, buka])

  return (
    <span className="menu-kecil">
      <button
        ref={tombol}
        type="button"
        className={'btn-ikon' + (buka ? ' aktif' : '')}
        aria-label={label}
        aria-expanded={buka}
        title={label}
        onClick={() => {
          const bukaBaru = !buka
          if (bukaBaru) window.dispatchEvent(new Event('simpul:tutup-menu-kecil'))
          setBuka(bukaBaru)
        }}
      >
        <Ikon ikon={ikon} size={16} />
      </button>
      {buka &&
        createPortal(
          <div
            className={'menu-kecil-kartu' + (kelas ? ' ' + kelas : '') + (pergi ? ' pergi' : '')}
            style={{ left: pos.kiri, top: pos.atas, width: lebar }}
            onClick={() => setBuka(false)}
          >
            {/* Guliran dipisah dari bingkai kartu: kalau kartu sendiri yang
                menggulir, batang gulirnya duduk di dalam padding dan terlihat
                melayang, tidak menempel tepi. */}
            <div className="menu-kecil-isi" ref={isi}>
              {children}
            </div>
          </div>,
          document.body,
        )}
    </span>
  )
}