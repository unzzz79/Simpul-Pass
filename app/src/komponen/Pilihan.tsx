import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Ikon, IKON } from './Ikon'

type Opsi = { nilai: number; label: string }

type Props = {
  nilai: number
  opsi: Opsi[]
  onPilih: (nilai: number) => void
  lebar?: number
  /** label untuk pembaca layar, mis. "Kunci otomatis" */
  judul: string
}

/**
 * Dropdown bergaya SIMPUL: tombol bergaris + panel mengambang.
 * Menggantikan `<select>` bawaan yang tampilannya mengikuti sistem, bukan aplikasi.
 *
 * Panel diposisikan `fixed` supaya tidak terpotong kartu yang `overflow: hidden`.
 */
export function Pilihan({ nilai, opsi, onPilih, lebar = 200, judul }: Props) {
  const [buka, setBuka] = useState(false)
  const [tutup, setTutup] = useState(false)
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const tombol = useRef<HTMLButtonElement>(null)
  const akar = useRef<HTMLDivElement>(null)

  const aktif = opsi.find((o) => o.nilai === nilai) ?? opsi[0]

  const bukaPanel = () => {
    const r = tombol.current?.getBoundingClientRect()
    if (!r) return
    // jaga panel tetap di dalam jendela: jangan keluar tepi kanan/kiri,
    // dan balik ke atas tombol kalau ruang bawah tidak cukup
    const kiri = Math.min(Math.max(8, r.right - lebar), window.innerWidth - lebar - 8)
    const tinggi = opsi.length * 32 + 10
    const bawah = r.bottom + 6
    const atas = r.top - tinggi - 6
    const top = bawah + tinggi > window.innerHeight - 8 && atas > 8 ? atas : bawah
    setPos({ top, left: kiri })
    setBuka(true)
  }

  const tutupPanel = () => {
    setTutup(true)
    window.setTimeout(() => {
      setBuka(false)
      setTutup(false)
    }, 140)
  }

  // klik di luar, gulir, dan Escape menutup
  useEffect(() => {
    if (!buka) return
    const onDown = (e: Event) => {
      const sasaran = e.target as Element | null
      /*
       * Panel dilukis lewat portal ke <body>, jadi ia BUKAN keturunan `akar`.
       * Tanpa pemeriksaan kedua ini, mousedown pada opsi dianggap "klik di
       * luar": panel langsung menutup sebelum `click` sempat jalan, dan
       * pilihan tidak tersimpan.
       *
       * Itu sebabnya mengganti 5 menit -> 30 menit kadang butuh 2-3 kali:
       * hanya berhasil ketika `click` kebetulan selesai sebelum panel hilang.
       */
      const diPanel = Boolean(sasaran?.closest?.('.pilih-menu'))
      if (!diPanel && !akar.current?.contains(sasaran)) tutupPanel()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutupPanel()
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const i = opsi.findIndex((o) => o.nilai === nilai)
        const arah = e.key === 'ArrowDown' ? 1 : -1
        const baru = opsi[(i + arah + opsi.length) % opsi.length]
        if (baru) onPilih(baru.nilai)
      }
    }
    /*
     * Menutup saat digulir: panel melayang fixed, jadi kalau halaman di
     * belakangnya bergulir posisinya tidak lagi menempel pada tombolnya
     * (Kaka, 19 Des 2026). Fase tangkap supaya guliran kontainer mana pun
     * tertangkap; guliran di dalam panel sendiri diabaikan.
     */
    const onScroll = (e: Event) => {
      const el = e.target as Element | null
      if (el?.closest?.('.pilih-menu')) return
      tutupPanel()
    }
    // pointerdown: sentuhan Android mengirim pointerdown, bukan mousedown
    document.addEventListener('pointerdown', onDown, true)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    document.addEventListener('scroll', onScroll, true)
    return () => {
      document.removeEventListener('pointerdown', onDown, true)
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('scroll', onScroll, true)
    }
  }, [buka, nilai, opsi, onPilih])

  return (
    <div className="pilih" ref={akar}>
      <button
        ref={tombol}
        type="button"
        /*
         * Kelas keadaan bernama 'buka-panel', bukan 'buka'.
         *
         * '.buka' sudah dipakai layar kunci (Gerbang) dan membawa
         * display:grid + pola logo berulang di ::before/::after. Memakainya
         * di sini membuat tombol dropdown berlatar pola logo — persis
         * "bayangan gambar" yang terlihat.
         */
        className={'pilih-tombol' + (buka ? ' buka-panel' : '')}
        style={{ width: lebar }}
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-label={judul}
        onClick={() => (buka ? tutupPanel() : bukaPanel())}
      >
        <span className="pilih-nilai">{aktif?.label}</span>
        <Ikon ikon={IKON.panahBawah} size={14} className="pilih-panah" />
      </button>

      {buka &&
        createPortal(
          <div
            className={'pilih-menu ' + (tutup ? 'keluar' : 'masuk')}
            style={{ top: pos.top, left: pos.left, width: lebar }}
            role="listbox"
            aria-label={judul}
          >
          {opsi.map((o) => {
            const dipilih = o.nilai === nilai
            return (
              <button
                key={o.nilai}
                type="button"
                role="option"
                aria-selected={dipilih}
                className={'pilih-opsi' + (dipilih ? ' aktif' : '')}
                onClick={() => {
                  onPilih(o.nilai)
                  tutupPanel()
                }}
              >
                <span>{o.label}</span>
                {dipilih && <Ikon ikon={IKON.centang} size={13} tebal={2.5} />}
              </button>
            )
            })}
          </div>,
          document.body,
        )}
    </div>
  )
}