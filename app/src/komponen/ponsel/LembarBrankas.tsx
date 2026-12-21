import { useEffect, useRef, useState } from 'react'
import { Ikon, IKON } from '../Ikon'
import { ikonBrankas, warnaBrankas } from '../../lib/brankas-ikon'
import { LogoPadat } from '../LogoPadat'
import { t } from '../../lib/bahasa'

/**
 * Panel mengambang berisi daftar brankas.
 *
 * Dibuka dari tombol identitas di kepala (nama brankas yang sedang dipakai),
 * karena di ponsel tidak ada sidebar tempat memilih brankas.
 */
/**
 * Lama tekan untuk memunculkan pensil (ms). 600 ms - Kaka setuju setelah
 * menimbang 2 detik terasa lambat.
 */
const LAMA_TEKAN = 600
/** Pensil bertahan selama ini setelah muncul (ms). */
const LAMA_PENSIL = 3000

export function LembarBrankas({
  terbuka,
  daftar,
  gaya,
  aktif,
  jumlah,
  onTutup,
  onPilih,
  onSemua,
  onBrankasBaru,
  onUbah,
}: {
  terbuka: boolean
  daftar: string[]
  /** rupa brankas: nama -> ikon + warna (sama dengan Sidebar desktop) */
  gaya: Record<string, { ikon: string; warna: string }>
  aktif: string | null
  jumlah: (nama: string) => number
  onTutup: () => void
  onPilih: (nama: string) => void
  onSemua: () => void
  onBrankasBaru: () => void
  /** Membuka dialog ubah nama/rupa brankas. */
  onUbah: (nama: string) => void
}) {
  /* nama brankas yang pensilnya sedang tampil; null = tidak ada */
  const [pensil, setPensil] = useState<string | null>(null)
  const tekan = useRef<number | null>(null)
  const hilang = useRef<number | null>(null)
  const baruTekanLama = useRef(false)
  const kartu = useRef<HTMLDivElement>(null)

  /** Batalkan semua timer tekan/pensil dan sembunyikan pensil. */
  const hentikan = () => {
    if (tekan.current) window.clearTimeout(tekan.current)
    if (hilang.current) window.clearTimeout(hilang.current)
    tekan.current = null
    hilang.current = null
    baruTekanLama.current = false
    setPensil(null)
  }

  /*
   * Menutup saat disentuh/gulir di luar kartu (Kaka, 21 Des 2026).
   * Sebelumnya hanya `onClick` di latar, sehingga jari yang menyeret untuk
   * menggulir tidak pernah memicu klik: tirai latar menelan guliran dan
   * pengguna harus klik dulu. Kartu sematan memakai pointerdown fase tangkap,
   * jadi sentuhan pertama langsung menutup - sekarang sama di sini.
   * Guliran di dalam daftar brankas juga menyembunyikan pensil seketika.
   */
  useEffect(() => {
    if (!terbuka) return
    const luar = (e: Event) => {
      const sasaran = e.target as Node | null
      if (sasaran && kartu.current?.contains(sasaran)) return
      hentikan()
      onTutup()
    }
    const gulir = (e: Event) => {
      const el = e.target as Element | null
      if (!el?.closest?.('.pon-pop-brankas')) return
      hentikan()
    }
    document.addEventListener('pointerdown', luar, true)
    document.addEventListener('scroll', gulir, true)
    return () => {
      document.removeEventListener('pointerdown', luar, true)
      document.removeEventListener('scroll', gulir, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [terbuka, onTutup])

  useEffect(() => {
    if (!terbuka) {
      setPensil(null)
      if (tekan.current) window.clearTimeout(tekan.current)
      if (hilang.current) window.clearTimeout(hilang.current)
    }
  }, [terbuka])

  useEffect(
    () => () => {
      if (tekan.current) window.clearTimeout(tekan.current)
      if (hilang.current) window.clearTimeout(hilang.current)
    },
    [],
  )

  if (!terbuka) return null

  const total = daftar.reduce((n, b) => n + jumlah(b), 0)

  const mulaiTekan = (nama: string) => {
    baruTekanLama.current = false
    if (tekan.current) window.clearTimeout(tekan.current)
    if (hilang.current) window.clearTimeout(hilang.current)
    tekan.current = window.setTimeout(() => {
      baruTekanLama.current = true
      setPensil(nama)
      hilang.current = window.setTimeout(() => setPensil(null), LAMA_PENSIL)
    }, LAMA_TEKAN)
  }

  const batalTekan = () => {
    if (tekan.current) window.clearTimeout(tekan.current)
    tekan.current = null
  }

  return (
    <div className="pon-pop-latar" onClick={onTutup} role="presentation">
      <div
        ref={kartu}
        className="pon-pop-brankas"
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.brankas')}
        onClick={(e) => e.stopPropagation()}
      >
        {/*
          Isi kartu (baris brankas + tombol New Vault) digulir BERSAMA dalam
          satu wadah. Sebelumnya tombol New Vault di luar area gulir, jadi ia
          "tertempel" di dasar kartu sementara daftar bergulir di belakangnya
          (Kaka, 18 Des 2026). Kartu kini mengatur tinggi, wadah ini yang
          menggulir.
        */}
        <div className="pon-pop-gulir">
        <button
          className={'pon-brankas-baris' + (aktif === null ? ' aktif' : '')}
          onClick={() => {
            onSemua()
            onTutup()
          }}
        >
          <span className="pon-brankas-ikon pon-brankas-ikon-semua">
            <LogoPadat size={21} />
          </span>
          <span className="pon-brankas-teks">
            <span className="pon-brankas-nama">{t('nav.semua')}</span>
            <span className="pon-brankas-jumlah">
              {t('pon.brankas.jumlah', { n: total })}
            </span>
          </span>
        </button>

        {daftar.map((b) => {
          const Simbol = ikonBrankas(gaya[b]?.ikon)
          const w = warnaBrankas(gaya[b]?.warna)
          return (
          <button
            key={b}
            className={'pon-brankas-baris' + (aktif === b ? ' aktif' : '')}
            onPointerDown={() => mulaiTekan(b)}
            onPointerUp={batalTekan}
            onPointerLeave={batalTekan}
            onPointerCancel={batalTekan}
            onClick={(e) => {
              /*
               * Tekan lama sudah memunculkan pensil: klik yang menyusul
               * (jari diangkat) jangan sampai ikut memilih brankas.
               */
              if (baruTekanLama.current) {
                baruTekanLama.current = false
                e.preventDefault()
                return
              }
              onPilih(b)
              onTutup()
            }}
          >
            <span
              className="pon-brankas-ikon"
              style={{ background: w + '1A', color: w }}
            >
              <Simbol size={21} strokeWidth={1.9} />
            </span>
            <span className="pon-brankas-teks">
              <span className="pon-brankas-nama">{b}</span>
              <span className="pon-brankas-jumlah">
                {t('pon.brankas.jumlah', { n: jumlah(b) })}
              </span>
            </span>
            {/*
              Pensil TIDAK lagi menempel di tiap baris (Kaka: terlalu ramai).
              Tekan lama 600 ms memunculkannya (menyembul), bertahan 3 detik,
              lalu hilang sendiri; menekan pensil membuka dialog ubah brankas.
              `stopPropagation` wajib supaya tidak ikut memilih brankas.
            */}
            {pensil === b && (
              <span
                className="pon-brankas-ubah menyembul"
                role="button"
                tabIndex={0}
                title={t('nav.brankas.ubah')}
                aria-label={`${t('nav.brankas.ubah')} ${b}`}
                onClick={(e) => {
                  e.stopPropagation()
                  batalTekan()
                  if (hilang.current) window.clearTimeout(hilang.current)
                  setPensil(null)
                  onUbah(b)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    onUbah(b)
                  }
                }}
              >
                <Ikon ikon={IKON.pensil} size={17} />
              </span>
            )}
          </button>
          )
        })}

        </div>

        {/*
          Tombol New Vault di LUAR wadah gulir: wadah hanya sampai di atas
          tombol, jadi tidak ada baris brankas yang lewat di belakangnya dan
          tombol tidak tampak mengambang (Kaka, 18 Des 2026).
        */}
        <button
          className="pon-pop-baru"
          onClick={() => {
            onTutup()
            onBrankasBaru()
          }}
        >
          {t('nav.brankas.baru')}
        </button>
      </div>
    </div>
  )
}