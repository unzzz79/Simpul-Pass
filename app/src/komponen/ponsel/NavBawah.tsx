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