import { useState } from 'react'
import type { Tema } from '../hook/useTema'
import type { Item } from '../hook/useVault'
import { Ikon, IKON } from './Ikon'
import { LogoPadat } from './LogoPadat'
import { DUKUNGAN } from '../lib/dukungan'
import { Dukungan } from './Dukungan'
import { ikonBrankas, warnaBrankas } from '../lib/brankas-ikon'
import { jumlahItem, t } from '../lib/bahasa'

export type GayaBrankas = { ikon: string; warna: string }

type Props = {
  items: Item[]
  brankas: string[]
  /** rupa brankas: nama → ikon + warna */
  gaya: Record<string, GayaBrankas>
  aktif: string | null
  tema: Tema
  onPilih: (nama: string | null) => void
  onBrankasBaru: () => void
  onUbahBrankas: (nama: string) => void
  onKunci: () => void
  onTema: () => void
  onSetelan: () => void
  /** tampilkan tombol Monitor. Kosong/false = disembunyikan (ekstensi,
   *  26 Des 2026: Monitor dan semua turunannya tidak dipakai di peramban) */
  onMonitor?: () => void
  onSampah: () => void
  jumlahSampah: number
  /**
   * Mode ringkas untuk jendela ekstensi (26 Des 2026): sembunyikan semua yang
   * tidak bisa dipakai di peramban — Monitor, Sampah, dukung, promosi
   * seluler, tambah/ubah brankas, dan Setelan.
   *
   * Bukan sekadar kosmetik: ekstensi hanya diizinkan MEMBACA brankas
   * (`IZIN_EKSTENSI` di Rust). Tombol yang mengubah data akan gagal, jadi
   * lebih baik tidak ditampilkan sama sekali.
   */
  ringkas?: boolean
  layar: 'brankas' | 'monitor' | 'setelan' | 'sampah'
}

/** Sidebar: "Semua item" + brankas buatan pemakai, lalu aksi di bagian kaki. */
export function Sidebar({
  items,
  brankas,
  gaya,
  aktif,
  tema,
  onPilih,
  onBrankasBaru,
  onUbahBrankas,
  onKunci,
  onTema,
  onSetelan,
  onMonitor,
  onSampah,
  jumlahSampah,
  layar,
  ringkas = false,
}: Props) {
  const jumlah = (nama: string) => items.filter((i) => i.brankas === nama).length
  const [bukaDukungan, setBukaDukungan] = useState(false)

  return (
    <nav className="sidebar">
      <div className="judul-bagian">
        {t('nav.brankas')}
        {!ringkas && (
          <button className="btn-ikon" style={{ width: 22, height: 22 }} onClick={onBrankasBaru} title={t('nav.brankas.baru')}>
            <Ikon ikon={IKON.tambah} size={13} />
          </button>
        )}
      </div>

      <div className="daftar-nav">
        <button className={'nav-item' + (aktif === null ? ' aktif' : '')} onClick={() => onPilih(null)}>
          <span className="ikon-kat ikon-semua">
            <LogoPadat size={17} />
          </span>
          <span className="nav-teks">
            <span className="nav-nama">{t('nav.semua')}</span>
            <span className="nav-jumlah">{jumlahItem(items.length)}</span>
          </span>
        </button>

        {brankas.map((b) => {
          const Simbol = ikonBrankas(gaya[b]?.ikon)
          const w = warnaBrankas(gaya[b]?.warna)
          const dipilih = aktif === b
          return (
            <button
              key={b}
              className={'nav-item' + (dipilih ? ' aktif' : '')}
              onClick={() => onPilih(b)}
            >
              <span
                className="ikon-kat"
                style={
                  dipilih
                    ? { background: 'rgba(255, 255, 255, 0.2)', color: '#fff' }
                    : { background: w + '1A', color: w }
                }
              >
                <Simbol size={17} strokeWidth={1.9} />
              </span>
              <span className="nav-teks">
                <span className="nav-nama">{b}</span>
                <span className="nav-jumlah">{jumlahItem(jumlah(b))}</span>
              </span>
              <span className="nav-aksi">
                <button
                  className="nav-edit"
                  type="button"
                  title={`Ubah ${b}`}
                  aria-label={`Ubah brankas ${b}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    onUbahBrankas(b)
                  }}
                >
                  <Ikon ikon={IKON.pensil} size={13} />
                </button>
              </span>
            </button>
          )
        })}
      </div>

      <div className="kaki-sidebar">
        {/* Monitor hanya ada di aplikasi desktop (26 Des 2026). */}
        {onMonitor && (
          <button
            className={'nav-item' + (layar === 'monitor' ? ' aktif' : '')}
            onClick={onMonitor}
          >
            <span className="ikon-kat">
              <Ikon ikon={IKON.monitor} size={16} />
            </span>
            {t('nav.monitor')}
          </button>
        )}

        {!ringkas && (
          <button
            className={'nav-item' + (layar === 'sampah' ? ' aktif' : '')}
            onClick={onSampah}
          >
            <span className="ikon-kat">
              <Ikon ikon={IKON.sampah} size={16} />
            </span>
            {t('nav.sampah')}
            <span className="jumlah">{jumlahSampah || ''}</span>
          </button>
        )}

        {!ringkas && DUKUNGAN.length > 0 && (
          <button
            className="nav-item"
            title={t('nav.dukung')}
            onClick={() => setBukaDukungan(true)}
          >
            <span className="ikon-kat">
              <Ikon ikon={IKON.dukung} size={16} />
            </span>
            {t('nav.dukung')}
            <span className="jumlah">
              <Ikon ikon={IKON.panah} size={13} />
            </span>
          </button>
        )}

        <button className="nav-item" onClick={onKunci}>
          <span className="ikon-kat">
            <Ikon ikon={IKON.kunci} size={16} />
          </span>
          {t('nav.kunci')}
        </button>

        {/* promosi aplikasi Android: tidak relevan di dalam peramban */}
        {!ringkas && (
          <button className="nav-item" disabled title={t("nav.seluler")} style={{ opacity: 0.6 }}>
            <span className="ikon-kat">
              <Ikon ikon={IKON.ponsel} size={16} />
            </span>
            {t('nav.seluler')}
            <span className="jumlah">
              <Ikon ikon={IKON.panah} size={13} />
            </span>
          </button>
        )}

        <button className="nav-item" onClick={onTema}>
          <span className="ikon-kat">
            <Ikon ikon={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={16} />
          </span>
          {tema === 'gelap' ? t('nav.terang') : t('nav.gelap')}
        </button>

        {/* Setelan TETAP ada di ekstensi: di situ bahasa dan tema dipilih,
            dan keduanya tetap berguna di dalam peramban. */}
        <button
          className={'nav-item' + (layar === 'setelan' ? ' aktif' : '')}
          onClick={onSetelan}
        >
          <span className="ikon-kat">
            <Ikon ikon={IKON.gerigi} size={16} />
          </span>
          {t('nav.setelan')}
        </button>
      </div>

      {bukaDukungan && <Dukungan onTutup={() => setBukaDukungan(false)} />}
    </nav>
  )
}