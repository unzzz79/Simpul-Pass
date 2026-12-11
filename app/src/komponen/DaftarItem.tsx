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
   * Kabur tepi: baris memudar dan sedikit mengecil saat mendekati tepi atas
   * atau bawah daftar, lalu kembali penuh ketika sampai di tengah.
   *
   * Dihitung dari posisi tiap baris terhadap kotak daftar, bukan dari waktu.
   * Keuntungannya: keadaan selalu cocok dengan posisi gulir, tidak ada animasi
   * yang tertinggal atau berulang saat pengguna menggulir bolak-balik.
   *
   * Baris yang jauh di luar layar dilewati, jadi biaya per gulir tetap kecil
   * walau brankas berisi ratusan item.
   */
  useEffect(() => {
    const el = isiGulir.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const butir = Array.from(el.querySelectorAll<HTMLElement>('.baris'))
    const skalaMinimum = 0.98
    const pudarMinimum = 0.15

    /*
     * Posisi tiap baris disimpan sekali, bukan diukur ulang tiap gulir.
     * Dengan 209 item, mengukur semuanya di setiap kejadian gulir memakan
     * 8,5 ms — cukup untuk membuat guliran tersendat. Dengan simpanan posisi,
     * hanya sekitar selusin baris di layar yang disentuh (di bawah 1 ms).
     */
    let posisi: { atas: number; tinggi: number }[] = []
    const ukurPosisi = () => {
      posisi = butir.map((b) => ({ atas: b.offsetTop, tinggi: b.offsetHeight }))
    }

    const hitung = () => {
      const tinggiKotak = el.clientHeight
      const tinggiBaris = posisi[0]?.tinggi ?? 62
      const zona = Math.min(44, Math.max(20, (tinggiKotak - tinggiBaris) * 0.12))
      const gulir = el.scrollTop
      const mentokAtas = gulir <= 1
      const mentokBawah = gulir >= el.scrollHeight - tinggiKotak - 1

      /* cari baris pertama yang masih berhubungan dengan layar */
      /* margin 3 baris di luar layar: baris yang masuk cepat sudah terhitung
         sebelum terlihat, jadi tidak ada kedip saat menggulir kencang */
      const margin = tinggiBaris * 3
      const batasAtas = gulir - zona - margin
      const batasBawah = gulir + tinggiKotak + zona + margin
      let kiri = 0
      let kanan = posisi.length - 1
      while (kiri < kanan) {
        const tengah = (kiri + kanan) >> 1
        if (posisi[tengah].atas + posisi[tengah].tinggi < batasAtas) kiri = tengah + 1
        else kanan = tengah
      }

      for (let i = kiri; i < posisi.length; i += 1) {
        const { atas, tinggi } = posisi[i]
        if (atas > batasBawah) break

        const dariAtas = mentokAtas ? 1 : (atas - gulir - 8) / zona
        const dariBawah = mentokBawah ? 1 : (tinggiKotak - (atas - gulir + tinggi) - 8) / zona
        const halus = Math.max(0, Math.min(dariAtas, dariBawah, 1))

        /*
         * `!important` perlu: animasi masuk bawaan (`muncul`) menahan nilai
         * transform dan opacity miliknya sendiri, dan animasi mengalahkan
         * gaya inline biasa. Tanpa ini baris memudar tetapi tidak mengecil.
         */
        const b = butir[i]
        b.style.setProperty('opacity', String(pudarMinimum + (1 - pudarMinimum) * halus), 'important')
        b.style.setProperty(
          'transform',
          `scale(${skalaMinimum + (1 - skalaMinimum) * halus})`,
          'important',
        )
      }
    }

    const saatGulir = () => {
      setBergulir(Math.abs(el.scrollTop) > 4)
      hitung()
    }

    const saatUbahUkuran = () => {
      ukurPosisi()
      hitung()
    }

    ukurPosisi()
    el.addEventListener('scroll', saatGulir, { passive: true })
    window.addEventListener('resize', saatUbahUkuran)
    hitung()

    return () => {
      el.removeEventListener('scroll', saatGulir)
      window.removeEventListener('resize', saatUbahUkuran)
      for (const b of butir) {
        b.style.removeProperty('opacity')
        b.style.removeProperty('transform')
      }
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