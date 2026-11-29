import type { Tema } from '../hook/useTema'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'

type Props = {
  items: Item[]
  brankas: string[]
  aktif: string | null
  tema: Tema
  onPilih: (nama: string | null) => void
  onBrankasBaru: () => void
  onKunci: () => void
  onTema: () => void
  onSetelan: () => void
  onMonitor: () => void
  layar: 'brankas' | 'monitor' | 'setelan'
}

/** Sidebar: "Semua item" + brankas buatan pemakai, lalu aksi di bagian kaki. */
export function Sidebar({
  items,
  brankas,
  aktif,
  tema,
  onPilih,
  onBrankasBaru,
  onKunci,
  onTema,
  onSetelan,
  onMonitor,
  layar,
}: Props) {
  const jumlah = (nama: string) => items.filter((i) => i.brankas === nama).length

  return (
    <nav className="sidebar">
      <div className="judul-bagian">
        BRANKAS
        <button className="btn-ikon" style={{ width: 22, height: 22 }} onClick={onBrankasBaru} title="Brankas baru">
          <Ikon path={IKON.tambah} size={13} />
        </button>
      </div>

      <div className="daftar-nav">
        <button className={'nav-item' + (aktif === null ? ' aktif' : '')} onClick={() => onPilih(null)}>
          <span className="ikon-kat">
            <Ikon path={IKON.simpul} size={16} />
          </span>
          Semua item
          <span className="jumlah">{items.length}</span>
        </button>

        {brankas.map((b) => (
          <button
            key={b}
            className={'nav-item' + (aktif === b ? ' aktif' : '')}
            onClick={() => onPilih(b)}
          >
            <span className="ikon-kat">
              <Ikon path={IKON.pindah} size={16} />
            </span>
            {b}
            <span className="jumlah">{jumlah(b) || ''}</span>
          </button>
        ))}
      </div>

      <div className="kaki-sidebar">
        <button
          className={'nav-item' + (layar === 'monitor' ? ' aktif' : '')}
          onClick={onMonitor}
        >
          <span className="ikon-kat">
            <Ikon path={IKON.monitor} size={16} />
          </span>
          SIMPUL Monitor
        </button>

        <button className="nav-item" onClick={onKunci}>
          <span className="ikon-kat">
            <Ikon path={IKON.kunci} size={16} />
          </span>
          Kunci SIMPUL
        </button>

        <button className="nav-item" disabled title="Aplikasi Android belum dibangun" style={{ opacity: 0.6 }}>
          <span className="ikon-kat">
            <Ikon path={IKON.ponsel} size={16} />
          </span>
          Dapatkan aplikasi seluler
          <span className="jumlah">
            <Ikon path={IKON.panah} size={13} />
          </span>
        </button>

        <button className="nav-item" onClick={onTema}>
          <span className="ikon-kat">
            <Ikon path={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={16} />
          </span>
          {tema === 'gelap' ? 'Mode terang' : 'Mode gelap'}
        </button>

        <button
          className={'nav-item' + (layar === 'setelan' ? ' aktif' : '')}
          onClick={onSetelan}
        >
          <span className="ikon-kat">
            <Ikon path={IKON.gerigi} size={16} />
          </span>
          Setelan
        </button>
      </div>
    </nav>
  )
}