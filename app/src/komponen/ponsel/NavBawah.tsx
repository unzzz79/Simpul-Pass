import { useLayoutEffect, useRef } from 'react'
import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

export type TabPonsel = 'brankas' | 'dukung' | 'monitor' | 'setelan'

const TAB: { id: TabPonsel; ikon: keyof typeof IKON; label: string }[] = [
  { id: 'brankas', ikon: 'simpul', label: 'pon.tab.brankas' },
  { id: 'dukung', ikon: 'dukung', label: 'pon.tab.dukung' },
  { id: 'monitor', ikon: 'monitor', label: 'pon.tab.monitor' },
  { id: 'setelan', ikon: 'gerigi', label: 'pon.tab.setelan' },
]

/**
 * Navigasi bawah ponsel: empat tujuan.
 *
 * Hanya tampil di layar sempit. Di desktop sidebar sudah memuat semua tujuan
 * ini, jadi bilah bawah akan jadi duplikat yang memakan ruang.
 *
 * Penanda tab aktif berupa satu pil yang dipindahkan ke tombol yang dipilih.
 * Cara kerjanya meniru bilah Telegram: pil MELUNCUR ke posisi baru, sementara
 * isinya MENYEMBUL dari kecil ke ukuran penuh. Dua gerak itu dikerjakan
 * elemen berbeda supaya bisa punya waktu dan lengkung sendiri:
 *
 *   .pon-nav-pil      posisi (translateX + lebar) - meluncur, 340 ms
 *   .pon-nav-pil-isi  skala - menyembul, 420 ms berpegas
 *
 * `key={aktif}` pada elemen isi memaksa React memasang elemen baru setiap
 * ganti tab, sehingga animasi menyembul selalu diulang dari awal. Tanpa itu
 * CSS hanya menganimasikan perubahan dan efeknya hilang di pergantian kedua.
 */
export function NavBawah({
  aktif,
  onPilih,
}: {
  aktif: TabPonsel
  onPilih: (tab: TabPonsel) => void
}) {
  const navRef = useRef<HTMLElement | null>(null)
  const pilRef = useRef<HTMLSpanElement | null>(null)

  /*
   * Posisi pil ditulis langsung ke DOM, bukan lewat state React.
   *
   * Alasannya praktis: ukuran tombol hanya benar setelah tata letak jadi, dan
   * menyimpan hasil ukur di state menambah satu putaran render yang kadang
   * menangkap nilai 0 (mis. saat bilah baru muncul dari `display: none`) —
   * akibatnya penanda aktif menghilang. Menulis ke DOM menghapus perlombaan itu.
   *
   * `requestAnimationFrame` mengukur ulang sekali setelah cat pertama;
   * `ResizeObserver` dan kejadian `resize` menangani putaran layar.
   */
  useLayoutEffect(() => {
    const nav = navRef.current
    const pil = pilRef.current
    if (!nav || !pil) return

    const atur = () => {
      const tombol = nav.querySelector<HTMLElement>(`.pon-nav-tombol[data-tab="${aktif}"]`)
      /* 0 berarti bilah belum tampil (layar lebar atau belum dicat); lewati */
      if (!tombol || tombol.offsetWidth === 0) return
      pil.style.width = `${tombol.offsetWidth}px`
      pil.style.transform = `translateX(${tombol.offsetLeft}px)`
    }

    atur()
    const raf = requestAnimationFrame(atur)

    const amat = typeof ResizeObserver === 'function' ? new ResizeObserver(atur) : null
    amat?.observe(nav)
    window.addEventListener('resize', atur)

    return () => {
      cancelAnimationFrame(raf)
      amat?.disconnect()
      window.removeEventListener('resize', atur)
    }
  }, [aktif])

  return (
    <nav className="pon-nav" aria-label={t('pon.nav.label')} ref={navRef}>
      <span className="pon-nav-pil" ref={pilRef} aria-hidden="true">
        <span key={aktif} className="pon-nav-pil-isi" />
      </span>

      {TAB.map((tab) => {
        const hidup = aktif === tab.id
        return (
          <button
            key={tab.id}
            data-tab={tab.id}
            className={'pon-nav-tombol' + (hidup ? ' aktif' : '')}
            onClick={() => onPilih(tab.id)}
            aria-current={hidup ? 'page' : undefined}
          >
            <Ikon ikon={IKON[tab.ikon]} size={19} tebal={hidup ? 2.2 : 1.8} />
            <span>{t(tab.label)}</span>
          </button>
        )
      })}
    </nav>
  )
}