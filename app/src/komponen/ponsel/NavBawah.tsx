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
 * Penanda tab aktif: tiap tombol punya pilnya SENDIRI dan hanya pil pada
 * tombol aktif yang tampak. Pilnya diam di tempat, isinya menyembul dari
 * kecil ke ukuran penuh.
 *
 * Cara ini menggantikan pendekatan "satu pil dipindah-pindahkan". Versi lama
 * memakai satu elemen yang digeser dengan `translateX`, sehingga pil terlihat
 * berlari dari tombol lama ke tombol baru - bukan perilaku Telegram, dan
 * ditandai salah oleh Kaka.
 *
 * `key={aktif}` pada isi pil memaksa React memasang elemen baru setiap ganti
 * tab, sehingga animasi menyembul selalu diulang dari awal. Tanpa itu CSS
 * hanya menganimasikan perubahan dan efeknya hilang di pergantian kedua.
 */
export function NavBawah({
  aktif,
  onPilih,
}: {
  aktif: TabPonsel
  onPilih: (tab: TabPonsel) => void
}) {
  return (
    <nav className="pon-nav" aria-label={t('pon.nav.label')}>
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
            <span className={'pon-nav-pil' + (hidup ? ' aktif' : '')} aria-hidden="true">
              {hidup && <span key={aktif} className="pon-nav-pil-isi" />}
            </span>
            <Ikon ikon={IKON[tab.ikon]} size={19} tebal={hidup ? 2.2 : 1.8} />
            <span>{t(tab.label)}</span>
          </button>
        )
      })}
    </nav>
  )
}