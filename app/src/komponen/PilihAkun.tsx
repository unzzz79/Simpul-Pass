import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import type { Item } from '../jembatan'

type Props = {
  /** item yang sedang dibuka, tidak boleh dipilih sendiri */
  item: Item
  semua: Item[]
  onPilih: (judul: string) => Promise<void> | void
  onTutup: () => void
}

/**
 * Pemilih akun untuk "Hubungkan ke akun yang sudah ada".
 *
 * Brankas nyata berisi ratusan item, jadi daftar tanpa pencarian tidak
 * berguna. Kolom cari menyaring judul dan surel sekaligus — pemakai biasanya
 * ingat salah satunya, bukan keduanya.
 */
export function PilihAkun({ item, semua, onPilih, onTutup }: Props) {
  const [cari, setCari] = useState('')
  const [keluar, setKeluar] = useState(false)
  const kotak = useRef<HTMLInputElement>(null)
  const daftarEl = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const t0 = window.setTimeout(() => kotak.current?.focus(), 190)
    return () => window.clearTimeout(t0)
  }, [])

  const daftar = useMemo(() => {
    const kunci = cari.trim().toLowerCase()
    /*
     * Yang sudah terhubung tidak ditawarkan lagi, dari dua arah:
     * - judulnya ada di node/tautan item ini, dan
     * - item ini ada di node/tautan mereka (hubungan yang sama, ditulis
     *   dari sisi seberang). Tanpa arah kedua, akun yang sudah tampil di
     *   kartu Tag Node tetap muncul di sini dan pemakai bisa menambah
     *   tautan ganda.
     */
    const judulKu = item.judul.trim().toLowerCase()
    const sudah = new Set(
      [...item.nodes, ...(item.tautan ?? [])].map((x) => x.trim().toLowerCase()),
    )
    const menautkanAku = new Set(
      semua
        .filter((i) =>
          [...(i.nodes ?? []), ...(i.tautan ?? [])].some(
            (x) => x.trim().toLowerCase() === judulKu,
          ),
        )
        .map((i) => i.judul.trim().toLowerCase()),
    )
    return semua
      .filter((i) => i.id !== item.id)
      .filter((i) => !sudah.has(i.judul.trim().toLowerCase()))
      .filter((i) => !menautkanAku.has(i.judul.trim().toLowerCase()))
      .filter((i) => {
        if (!kunci) return true
        return (
          i.judul.toLowerCase().includes(kunci) ||
          (i.email ?? '').toLowerCase().includes(kunci)
        )
      })
      .sort((a, b) => a.judul.localeCompare(b.judul, 'id'))
  }, [semua, item, cari])

  /*
   * Animasi sama seperti daftar item di halaman utama: baris memudar dan
   * sedikit mengecil saat mendekati tepi atas/bawah kotak gulir.
   * Dihitung dari posisi, bukan waktu — jadi tidak ada animasi tertinggal
   * saat pemakai menggulir bolak-balik.
   */
  useEffect(() => {
    const el = daftarEl.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const baris = Array.from(el.querySelectorAll<HTMLElement>('.pa-baris'))
    if (baris.length === 0) return

    const hitung = () => {
      const kotak = el.getBoundingClientRect()
      const tinggiBaris = baris[0].getBoundingClientRect().height || 44
      const zona = Math.min(40, Math.max(16, (kotak.height - tinggiBaris) * 0.28))
      const mentokAtas = el.scrollTop <= 1
      const mentokBawah = el.scrollTop >= el.scrollHeight - el.clientHeight - 1

      /* margin tiga baris: baris yang masuk cepat sudah dihitung sebelum
         terlihat, jadi tidak ada kedip saat daftar digulir kencang */
      const margin = tinggiBaris * 3
      for (const b of baris) {
        const r = b.getBoundingClientRect()
        if (r.bottom < kotak.top - margin || r.top > kotak.bottom + margin) continue
        const dariAtas = mentokAtas ? 1 : (r.top - kotak.top) / zona
        const dariBawah = mentokBawah ? 1 : (kotak.bottom - r.bottom) / zona
        const halus = Math.max(0, Math.min(dariAtas, dariBawah, 1))
        b.style.opacity = String(0.06 + 0.94 * halus)
        b.style.transform = `scale(${0.96 + 0.04 * halus})`
      }
    }

    el.addEventListener('scroll', hitung, { passive: true })
    hitung()
    return () => {
      el.removeEventListener('scroll', hitung)
      for (const b of baris) {
        b.style.opacity = ''
        b.style.transform = ''
      }
    }
  }, [daftar])

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  const pilih = async (judul: string) => {
    await onPilih(judul)
    tutup()
  }

  return createPortal(
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-konfirmasi kartu-pilih-akun ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t('detail.hubungkan.akun')}
      >
        <div className="kk-kepala">
          <span className="kk-lambang kk-lambang-aksen">
            <Ikon ikon={IKON.tautan} size={18} />
          </span>
          <h3 className="kk-judul">{t('detail.hubungkan.akun')}</h3>
        </div>

        <div className="pa-cari">
          <Ikon ikon={IKON.cari} size={14} />
          <input
            ref={kotak}
            className="input"
            placeholder={t('detail.hubungkan.cari')}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') tutup()
              if (e.key === 'Enter' && daftar[0]) void pilih(daftar[0].judul)
            }}
          />
        </div>

        <div className="pa-daftar" ref={daftarEl}>
          {daftar.length === 0 ? (
            <p className="pa-kosong">{t('detail.hubungkan.kosong')}</p>
          ) : (
            daftar.map((i) => (
              <button
                key={i.id}
                type="button"
                className="pa-baris"
                onClick={() => void pilih(i.judul)}
              >
                <Tile kategori={i.kategori} ikon={i.ikon} domain={i.domain?.[0]} />
                <span className="pa-teks">
                  <span className="pa-judul">{i.judul}</span>
                  <span className="pa-ket">{i.email || i.kategori}</span>
                </span>
              </button>
            ))
          )}
        </div>

        <div className="kk-kaki">
          <span className="pa-jumlah">
            {t('detail.hubungkan.jumlah', { n: daftar.length })}
          </span>
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.batal')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
