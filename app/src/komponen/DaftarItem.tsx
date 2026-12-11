import { useEffect, useRef, useState } from 'react'
import { cariKategori } from '../data/kategori'
import type { Item } from '../hook/useVault'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { IkonKosong } from './IkonKosong'
import { Tile } from './Tile'

export type Saring = null | '2fa' | 'baru3' | 'baruBaru' | 'passkey'

type Props = {
  daftar: Item[]
  totalItem: number
  aktifId: string | null
  urutNaik: boolean
  saring: Saring
  pilihMode: boolean
  terpilih: string[]
  onSaring: (s: Saring) => void
  onBalikUrut: () => void
  onMasukPilih: () => void
  onKeluarPilih: () => void
  onTogglePilih: (id: string) => void
  onHapusTerpilih: () => void
  onPindahTerpilih: () => void
  onPilih: (id: string) => void
  onBuat: () => void
  onImpor: () => void
  /** kata kunci pencarian aktif; kosong berarti tidak sedang mencari */
  cari: string
}

const PILIHAN_SARING: { nilai: Exclude<Saring, null>; judul: string; ket: string; ikon: keyof typeof IKON }[] = [
  { nilai: '2fa', judul: 'saring.2fa', ket: 'saring.2fa.ket', ikon: 'perisai' },
  { nilai: 'baru3', judul: 'saring.diubah', ket: 'saring.diubah.ket', ikon: 'pensil' },
  { nilai: 'baruBaru', judul: 'saring.baru', ket: 'saring.baru.ket', ikon: 'tambah' },
  { nilai: 'passkey', judul: 'saring.passkey', ket: 'saring.passkey.ket', ikon: 'kunciKecil' },
]

const LABEL_SARING: Record<Exclude<Saring, null>, string> = {
  '2fa': 'saring.2fa',
  baru3: 'saring.diubah',
  baruBaru: 'saring.baru',
  passkey: 'saring.passkey',
}

/** Kolom tengah: chip sematan, kontrol (saring/urut/pilih), dan daftar item. */
export function DaftarItem(props: Props) {
  const { daftar, totalItem, aktifId, urutNaik, saring, pilihMode, terpilih } = props
  const [bukaSaring, setBukaSaring] = useState(false)
  const kotakSaring = useRef<HTMLDivElement>(null)
  /* wadah gulir daftar; dipakai untuk animasi masuk dan tepi yang memudar */
  const isiGulir = useRef<HTMLDivElement>(null)
  const [bergulir, setBergulir] = useState(false)

  // klik di luar atau Esc menutup jendela saring
  useEffect(() => {
    if (!bukaSaring) return
    const klik = (e: MouseEvent) => {
      if (!kotakSaring.current?.contains(e.target as Node)) setBukaSaring(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBukaSaring(false)
    document.addEventListener('mousedown', klik)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', klik)
      document.removeEventListener('keydown', esc)
    }
  }, [bukaSaring])

  /*
   * Animasi daftar.
   *
   * Baris di layar pertama dianimasikan masuk dengan jeda bertingkat (dibatasi
   * delapan baris supaya 209 item tidak memakan satu detik). Baris di bawah
   * lipatan ditandai `menunggu` lalu muncul saat menyentuh tepi bawah.
   *
   * IntersectionObserver tidak dipakai: di sebagian lingkungan (tab latar,
   * WebView yang dijeda) callback-nya tidak pernah datang, dan kalau itu
   * terjadi daftar akan tinggal kosong. Pengukuran `getBoundingClientRect`
   * pada satu penangan gulir lebih dapat diprediksi.
   *
   * `prefers-reduced-motion` mematikan seluruhnya, termasuk penandaan.
   */
  useEffect(() => {
    const el = isiGulir.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const butir = Array.from(el.querySelectorAll<HTMLElement>('.baris'))
    butir.forEach((b, i) => b.style.setProperty('--jeda', `${40 + Math.min(i, 7) * 18}ms`))

    /* baris yang belum masuk layar disembunyikan; sisanya dibiarkan
       beranimasi masuk sebagaimana adanya */
    const kotakAwal = el.getBoundingClientRect()
    for (const b of butir) {
      const r = b.getBoundingClientRect()
      if (r.top > kotakAwal.bottom - 8) b.classList.add('menunggu')
    }
    el.dataset.reveal = '1'

    let terakhir = el.scrollTop
    let waktu = performance.now()
    let jedaCepat: number | undefined

    /*
     * Baris dipicu setelah separuh badannya melewati tepi bawah daftar, ditambah
     * 24 px — tinggi gradien tepi. Kalau dipicu lebih dini, animasinya berlangsung
     * di balik gradien tepi, jadi mata tidak pernah melihatnya; itulah sebabnya
     * versi pertama terasa "tidak ada animasi".
     */
    let nomorKelompok = 0
    const periksa = (cepat: boolean) => {
      const kotak = el.getBoundingClientRect()
      let urutan = 0
      for (const b of butir) {
        if (!b.classList.contains('menunggu') || b.classList.contains('tampil')) continue
        const r = b.getBoundingClientRect()
        const terlihat = kotak.bottom - r.top
        if (cepat || terlihat > r.height * 0.5 + 24) {
          /* baris yang masuk berbarengan diberi jeda 0/30/60/90 ms */
          b.style.setProperty('--jeda-masuk', `${Math.min(urutan, 3) * 30}ms`)
          b.classList.add('tampil')
          urutan += 1
        }
      }
      if (urutan > 0) nomorKelompok += 1
    }

    const saatGulir = () => {
      const kini = performance.now()
      const kecepatan = Math.abs(el.scrollTop - terakhir) / Math.max(1, kini - waktu)
      terakhir = el.scrollTop
      waktu = kini
      setBergulir(el.scrollTop > 4)

      if (kecepatan > 1.6) {
        el.classList.add('gulir-cepat')
        periksa(true)
        window.clearTimeout(jedaCepat)
        jedaCepat = window.setTimeout(() => el.classList.remove('gulir-cepat'), 220)
      } else {
        periksa(false)
      }
    }

    el.addEventListener('scroll', saatGulir, { passive: true })
    window.addEventListener('resize', () => periksa(false))
    periksa(false)

    return () => {
      el.removeEventListener('scroll', saatGulir)
      window.removeEventListener('resize', () => periksa(false))
      window.clearTimeout(jedaCepat)
      delete el.dataset.reveal
    }
  }, [daftar])

  return (
    <section className="daftar">
      <div className={'kontrol' + (bergulir ? ' bergulir' : '')}>
        <div className="saring" ref={kotakSaring}>
          <button
            className={'tombol-saring' + (saring ? ' aktif' : '')}
            onClick={() => setBukaSaring((v) => !v)}
            title={t('daftar.saring')}
          >
            <Ikon ikon={saring ? IKON[PILIHAN_SARING.find((p) => p.nilai === saring)!.ikon] : IKON.kotakEmpat} size={14} />
            {saring ? t(LABEL_SARING[saring]) : t('saring.semua')}
            <Ikon ikon={IKON.panahBawah} size={12} />
          </button>

          {bukaSaring && (
            <div className="saring-menu">
              <button
                className={!saring ? 'dipilih' : ''}
                onClick={() => {
                  props.onSaring(null)
                  setBukaSaring(false)
                }}
              >
                <Ikon ikon={IKON.grid} size={15} />
                <span>
                  <strong>{t('saring.semua')}</strong>
                  <em>{t('saring.tanpa.filter')}</em>
                </span>
                {!saring && <Ikon ikon={IKON.centang} size={14} />}
              </button>
              {PILIHAN_SARING.map((p) => (
                <button
                  key={p.nilai}
                  className={saring === p.nilai ? 'dipilih' : ''}
                  onClick={() => {
                    props.onSaring(saring === p.nilai ? null : p.nilai)
                    setBukaSaring(false)
                  }}
                >
                  <Ikon ikon={IKON[p.ikon]} size={15} />
                  <span>
                    <strong>{t(p.judul)}</strong>
                    <em>{t(p.ket)}</em>
                  </span>
                  {saring === p.nilai && <Ikon ikon={IKON.centang} size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>

        <button onClick={props.onBalikUrut} title={t('daftar.urut')}>
          <Ikon ikon={IKON.urut} size={14} />
          <span className="teks-urut">{urutNaik ? 'A-Z' : 'Z-A'}</span>
        </button>

        {!pilihMode ? (
          <button
            className="kanan"
            onClick={props.onMasukPilih}
            title={t('daftar.pilih')}
          >
            <Ikon ikon={IKON.daftarCentang} size={14} />{' '}
            <span className="teks-pilih">{t('daftar.pilih')}</span>
          </button>
        ) : (
          <span className="kanan terpilih-info">{t('daftar.terpilih', { n: terpilih.length })}</span>
        )}
      </div>

      {pilihMode && (
        <div className="pilih-bar">
          <button onClick={props.onPindahTerpilih} disabled={terpilih.length === 0}>
            <Ikon ikon={IKON.pindah} size={14} /> {t('umum.pindahkan')}
          </button>
          <button className="bahaya" onClick={props.onHapusTerpilih} disabled={terpilih.length === 0}>
            <Ikon ikon={IKON.sampah} size={14} /> {t('umum.hapus')}
          </button>
          <button className="kanan" onClick={props.onKeluarPilih}>
            <Ikon ikon={IKON.silang} size={14} /> {t('umum.selesai')}
          </button>
        </div>
      )}

      <div className="daftar-gulir">
        {bergulir && <span className="tepi-daftar atas" aria-hidden="true" />}
        <span className="tepi-daftar bawah" aria-hidden="true" />
      <div className="daftar-isi" ref={isiGulir}>
        {daftar.map((i) => {
          const dicentang = terpilih.includes(i.id)
          return (
            <button
              key={i.id}
              className={
                'baris' + (aktifId === i.id ? ' aktif' : '') + (dicentang ? ' dicentang' : '')
              }
              onClick={() => (pilihMode ? props.onTogglePilih(i.id) : props.onPilih(i.id))}
            >
              {pilihMode ? (
                <span className={'kotak-pilih' + (dicentang ? ' isi' : '')} aria-hidden="true" />
              ) : (
                <span className="ikon-daftar">
                  <Tile kategori={i.kategori} ikon={i.ikon} domain={i.domain[0]} />
                  {i.semat && (
                    <span className="badge-semat" aria-label={t('semat.judul')}>
                      <Ikon ikon={IKON.bintang} size={8} />
                    </span>
                  )}
                </span>
              )}
              <span className="teks">
                <div className="nama">
                  <span className="nama-teks">{i.judul}</span>
                </div>
                <div className="meta">{i.email || i.domain[0] || cariKategori(i.kategori)?.nama}</div>
              </span>
              {!pilihMode && aktifId === i.id && <span className="titik" />}
            </button>
          )
        })}

        {daftar.length === 0 &&
          (totalItem === 0 ? (
            /* brankas benar-benar kosong: keadaan awal, bukan hasil saringan */
            <div className="kosong-awal">
              <span className="kosong-ikon">
                <IkonKosong size={32} />
              </span>
              <h3 className="kosong-judul">{t('daftar.kosong.judul')}</h3>
              <p className="kosong-ket">{t('daftar.kosong.ket')}</p>
              <button className="btn btn-utama" type="button" onClick={props.onImpor}>
                <Ikon ikon={IKON.dokumen} size={14} /> {t('daftar.kosong.impor')}
              </button>
            </div>
          ) : (
            <div className="kosong-daftar">
              {saring
                ? t('daftar.kosong.saring')
                : props.cari.trim()
                  ? t('daftar.kosong.cari')
                  : t('daftar.kosong.brankas')}
            </div>
          ))}

      </div>
      </div>
    </section>
  )
}