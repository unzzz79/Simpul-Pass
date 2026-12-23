import { useEffect, useRef, useState } from 'react'
import { Ikon, IKON } from '../Ikon'
import { namaKategori, t } from '../../lib/bahasa'
import { KATEGORI_BARU } from '../../data/kategori'
import type { Saring } from '../DaftarItem'

type Props = {
  tema: 'terang' | 'gelap'
  onTema: () => void
  onKunci: () => void
  adaNotifikasi: boolean
  /** menu daftar (filter/urut/pilih) hanya muncul di halaman daftar */
  daftar: boolean
  pilihMode: boolean
  saring: Saring
  onSaring: (s: Saring) => void
  urutNaik: boolean
  onBalikUrut: () => void
  onMasukPilih: () => void
  /** aksi khusus halaman Sampah (Kaka, 22 Des 2026) */
  sampah?: {
    ada: boolean
    onPulihSemua: () => void
    onHapusSemua: () => void
  }
}

/** Urutan sub-filter sesuai permintaan Kaka (18 Des 2026). */
const SUB_SARING: {
  nilai: Exclude<Saring, null>
  judul: string
  ikon: keyof typeof IKON
}[] = [
  { nilai: '2fa', judul: 'saring.2fa', ikon: 'perisai' },
  { nilai: 'baruBaru', judul: 'saring.baru', ikon: 'tambah' },
  { nilai: 'baru3', judul: 'saring.diubah', ikon: 'pensil' },
  { nilai: 'passkey', judul: 'saring.passkey', ikon: 'kunciKecil' },
]

/**
 * Satu tombol menu di kepala ponsel (pengganti tombol tema + gembok).
 *
 * Isi kartu mengambang, urutan dari Kaka:
 *   Tema
 *   ── garis abu ──
 *   Filter   (membuka sub-baris: 2FA, Baru, Di ubah, Passkey)
 *   Urut     (membuka sub-baris: A-Z, Z-A)
 *   Pilih item
 *   ── garis abu ──
 *   Kunci Brankas (merah)
 *
 * Sub-baris memakai latar `--surface-2` supaya jelas bagian dari baris di
 * atasnya; baris lain di bawahnya ikut terdorong (bukan dropdown melayang).
 */
export function MenuKepala(props: Props) {
  const [buka, setBuka] = useState(false)
  const [bukaSaring, setBukaSaring] = useState(false)
  const [bukaUrut, setBukaUrut] = useState(false)
  const akar = useRef<HTMLDivElement>(null)

  /*
   * Kunci Brankas harus DITAHAN 1,5 detik, seperti tombol frasa pemulihan di
   * halaman detail (Kaka, 19 Des 2026). Selama ditahan latarnya terisi merah
   * solid dan teksnya putih; lepas sebelum penuh = batal.
   */
  const [tahanKunci, setTahanKunci] = useState(false)
  const timerKunci = useRef<number | null>(null)
  const selesaiKunci = () => {
    if (timerKunci.current) window.clearTimeout(timerKunci.current)
    timerKunci.current = null
    setTahanKunci(false)
  }
  const mulaiKunci = () => {
    if (tahanKunci) return
    setTahanKunci(true)
    timerKunci.current = window.setTimeout(() => {
      timerKunci.current = null
      setTahanKunci(false)
      tutup()
      props.onKunci()
    }, 1500)
  }
  useEffect(() => () => {
    if (timerKunci.current) window.clearTimeout(timerKunci.current)
  }, [])

  useEffect(() => {
    if (!buka) return
    const luar = (e: Event) => {
      const sasaran = e.target as Node | null
      if (sasaran && akar.current?.contains(sasaran)) return
      setBuka(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBuka(false)
    }
    document.addEventListener('pointerdown', luar, true)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', luar, true)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  const tutup = () => {
    setBuka(false)
    setBukaSaring(false)
    setBukaUrut(false)
  }

  const gelap = props.tema === 'gelap'

  return (
    <div className="menu-kepala-wadah" ref={akar}>
      <button
        type="button"
        className={'pon-ikon' + (buka ? ' aktif' : '')}
        onClick={() => {
          if (buka) tutup()
          else setBuka(true)
        }}
        aria-haspopup="menu"
        aria-expanded={buka}
        title={t('nav.menu')}
      >
        <Ikon ikon={IKON.titik3} size={20} />
        {props.adaNotifikasi && <span className="pon-titik" />}
      </button>

      {buka && (
        <div className="menu-kepala" role="menu">
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              tutup()
              props.onTema()
            }}
          >
            <Ikon ikon={gelap ? IKON.matahari : IKON.bulan} size={18} />
            {t(gelap ? 'nav.terang' : 'nav.gelap')}
          </button>

          {props.sampah?.ada && (
            <>
              <hr />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  tutup()
                  props.sampah?.onPulihSemua()
                }}
              >
                <Ikon ikon={IKON.riwayat} size={18} />
                {t('sampah.pulih.semua')}
              </button>
              <button
                type="button"
                role="menuitem"
                className="bahaya"
                onClick={() => {
                  tutup()
                  props.sampah?.onHapusSemua()
                }}
              >
                <Ikon ikon={IKON.sampah} size={18} />
                {t('sampah.hapus.semua')}
              </button>
            </>
          )}

          {props.daftar && (
            <>
              <hr />

              <button
                type="button"
                role="menuitem"
                className={'baris-menu' + (bukaSaring ? ' terbuka' : '')}
                aria-expanded={bukaSaring}
                onClick={() => {
                  setBukaUrut(false)
                  setBukaSaring((v) => !v)
                }}
              >
                <Ikon ikon={IKON.saring} size={18} />
                {t('menu.filter')}
                {/* titik penanda + panah dalam satu kelompok di kanan, supaya
                    titiknya menempel di samping panah (Kaka, 18 Des 2026) */}
                <span className="menu-ujung">
                  {props.saring && <span className="menu-tanda" />}
                  <Ikon ikon={IKON.panahBawah} size={15} className="chev" />
                </span>
              </button>
              <div className={'sub-wadah' + (bukaSaring ? ' terbuka' : '')} aria-hidden={!bukaSaring}>
                <div className="sub-luar">
                  <div className="sub-menu" role="group">
                    {SUB_SARING.map((p) => (
                      <button
                        key={p.nilai}
                        type="button"
                        role="menuitemradio"
                        aria-checked={props.saring === p.nilai}
                        tabIndex={bukaSaring ? 0 : -1}
                        className={props.saring === p.nilai ? 'dipilih' : ''}
                        onClick={() => {
                          props.onSaring(props.saring === p.nilai ? null : p.nilai)
                          tutup()
                        }}
                      >
                        <Ikon ikon={IKON[p.ikon]} size={16} />
                        {t(p.judul)}
                        {props.saring === p.nilai && <Ikon ikon={IKON.centang} size={15} className="cek" />}
                      </button>
                    ))}
                    <hr className="sub-garis" />
                    {KATEGORI_BARU.map((k) => {
                      const nilai = `kat:${k.id}` as const
                      return (
                        <button
                          key={k.id}
                          type="button"
                          role="menuitemradio"
                          aria-checked={props.saring === nilai}
                          tabIndex={bukaSaring ? 0 : -1}
                          className={props.saring === nilai ? 'dipilih' : ''}
                          onClick={() => {
                            props.onSaring(props.saring === nilai ? null : nilai)
                            tutup()
                          }}
                        >
                          <span className="sub-kat-ikon" style={{ color: k.warna }}>
                            <k.ikon size={16} strokeWidth={1.9} />
                          </span>
                          {namaKategori(k.id, k.nama)}
                          {props.saring === nilai && <Ikon ikon={IKON.centang} size={15} className="cek" />}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              <button
                type="button"
                role="menuitem"
                className={'baris-menu' + (bukaUrut ? ' terbuka' : '')}
                aria-expanded={bukaUrut}
                onClick={() => {
                  setBukaSaring(false)
                  setBukaUrut((v) => !v)
                }}
              >
                <Ikon ikon={IKON.urut} size={18} />
                {t('menu.urut')}
                <span className="menu-ujung">
                  <Ikon ikon={IKON.panahBawah} size={15} className="chev" />
                </span>
              </button>
              <div className={'sub-wadah' + (bukaUrut ? ' terbuka' : '')} aria-hidden={!bukaUrut}>
                <div className="sub-luar">
                  <div className="sub-menu" role="group">
                    {([
                      { naik: true, label: 'A-Z' },
                      { naik: false, label: 'Z-A' },
                    ] as const).map((o) => (
                      <button
                        key={o.label}
                        type="button"
                        role="menuitemradio"
                        aria-checked={props.urutNaik === o.naik}
                        tabIndex={bukaUrut ? 0 : -1}
                        className={props.urutNaik === o.naik ? 'dipilih' : ''}
                        onClick={() => {
                          if (props.urutNaik !== o.naik) props.onBalikUrut()
                          tutup()
                        }}
                      >
                        {o.label}
                        {props.urutNaik === o.naik && <Ikon ikon={IKON.centang} size={15} className="cek" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {!props.pilihMode && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    tutup()
                    props.onMasukPilih()
                  }}
                >
                  <Ikon ikon={IKON.daftarCentang} size={18} />
                  {t('menu.pilih')}
                </button>
              )}
            </>
          )}

          <hr />

          <button
            type="button"
            role="menuitem"
            className={'bahaya tahan' + (tahanKunci ? ' menahan' : '')}
            onPointerDown={mulaiKunci}
            onPointerUp={selesaiKunci}
            onPointerLeave={selesaiKunci}
            onPointerCancel={selesaiKunci}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="isi-tahan" aria-hidden="true" />
            {/*
              Dua lapis tulisan: lapis merah di bawah, lapis putih di atas yang
              dibuka selebar bar (clip-path) - jadi tulisan baru memutih saat
              bar melewatinya, seperti botol terisi air (Kaka, 19 Des 2026).
            */}
            <span className="tahan-lapis tahan-merah">
              <Ikon ikon={IKON.kunci} size={18} />
              <span>{t('menu.kunci')}</span>
            </span>
            <span className="tahan-lapis tahan-putih" aria-hidden="true">
              <Ikon ikon={IKON.kunci} size={18} />
              <span>{t('menu.kunci')}</span>
            </span>
          </button>
        </div>
      )}
    </div>
  )
}
