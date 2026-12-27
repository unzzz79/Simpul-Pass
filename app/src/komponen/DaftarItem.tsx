import { useEffect, useRef, useState } from 'react'
import { cariKategori, KATEGORI_BARU } from '../data/kategori'
import type { Item } from '../hook/useVault'
import { namaKategori, t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { IkonKosong } from './IkonKosong'
import { Tile } from './Tile'

export type Saring = null | '2fa' | 'baru3' | 'baruBaru' | 'passkey' | `kat:${string}`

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
  /** impor sandi dari berkas CSV (tombol kedua di keadaan kosong) */
  onImpor: () => void
  /** pulihkan brankas dari berkas cadangan .simpul (tombol utama) */
  onPulih: () => void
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
  /* wadah gulir daftar; dipakai untuk menandai daftar sedang bergulir */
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
   * Hanya menandai bahwa daftar sedang bergulir (garis bawah kepala daftar).
   * Animasi baris — kabur tepi dan animasi masuk — sudah dibuang; daftar kini
   * tampil statis dan biaya gulirnya nol perhitungan.
   */
  useEffect(() => {
    const el = isiGulir.current
    if (!el) return
    const saatGulir = () => setBergulir(el.scrollTop > 4)
    el.addEventListener('scroll', saatGulir, { passive: true })
    return () => el.removeEventListener('scroll', saatGulir)
  }, [])

  return (
    <section className="daftar">
      <div className={'kontrol' + (bergulir ? ' bergulir' : '')}>
        <div className="saring" ref={kotakSaring}>
          <button
            className={'tombol-saring' + (saring ? ' aktif' : '')}
            onClick={() => setBukaSaring((v) => !v)}
            title={t('daftar.saring')}
          >
            <Ikon ikon={saring && !saring.startsWith('kat:') ? IKON[PILIHAN_SARING.find((p) => p.nilai === saring)!.ikon] : IKON.kotakEmpat} size={14} />
            {saring
              ? saring.startsWith('kat:')
                ? namaKategori(saring.slice(4), cariKategori(saring.slice(4))?.nama ?? '')
                : t(LABEL_SARING[saring])
              : t('saring.semua')}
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
              {/* Kategori setelah pemisah, sama seperti filter di Android
                  (Kaka, 28 Des 2026). */}
              <hr className="saring-garis" />
              {KATEGORI_BARU.map((k) => {
                const nilai = `kat:${k.id}` as const
                return (
                  <button
                    key={k.id}
                    className={saring === nilai ? 'dipilih' : ''}
                    onClick={() => {
                      props.onSaring(saring === nilai ? null : nilai)
                      setBukaSaring(false)
                    }}
                  >
                    <span className="saring-kat-ikon" style={{ color: k.warna }}>
                      <k.ikon size={15} strokeWidth={1.9} />
                    </span>
                    <span>
                      <strong>{namaKategori(k.id, k.nama)}</strong>
                    </span>
                    {saring === nilai && <Ikon ikon={IKON.centang} size={14} />}
                  </button>
                )
              })}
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

      {/*
        Tab pilih item selalu ada di pohon, buka/tutup lewat kelas `buka` supaya
        BISA dianimasikan masuk DAN keluar (Kaka, 19 Des 2026). Sebelumnya
        `pilihMode && ...` membuat elemen dibuang seketika - keluar tanpa animasi
        dan daftar di bawahnya meloncat.
      */}
      <div className={'pilih-selubung' + (pilihMode ? ' terbuka' : '')} aria-hidden={!pilihMode}>
        <div className="pilih-selubung-isi">
          <div className="pilih-bar">
            {/* Di ponsel baris kontrol disembunyikan (18 Des) - jumlah terpilih
                dipindah ke sini supaya tetap terlihat saat memilih. */}
            <span className="pilih-jumlah">{t('daftar.terpilih', { n: terpilih.length })}</span>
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
        </div>
      </div>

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
                      <Ikon ikon={IKON.bintang} size={10} isi />
                    </span>
                  )}
                </span>
              )}
              <span className="teks">
                <div className="nama">
                  <span className="nama-teks">{i.judul}</span>
                </div>
                <div className="meta">{i.email || i.domain[0] || namaKategori(i.kategori, cariKategori(i.kategori)?.nama ?? i.kategori)}</div>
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
              <div className="kosong-aksi">
                <button className="btn btn-utama" type="button" onClick={props.onPulih}>
                  <Ikon ikon={IKON.pulihkan} size={14} /> {t('daftar.kosong.impor')}
                </button>
                {/* Impor dari CSV di BAWAH (Kaka, 21 Des 2026) */}
                <button className="btn btn-sekunder" type="button" onClick={props.onImpor}>
                  <Ikon ikon={IKON.unduh} size={14} /> {t('daftar.kosong.impor.csv')}
                </button>
              </div>
            </div>
          ) : saring || props.cari.trim() ? (
            /* tersaring / tidak ketemu: rata tengah + ikon, sama seperti
               keadaan brankas kosong (permintaan Kaka 18 Des 2026) */
            <div className="kosong-awal kosong-cari">
              <span className="kosong-ikon">
                <IkonKosong size={32} />
              </span>
              <h3 className="kosong-judul">
                {saring ? t('daftar.kosong.saring') : t('daftar.kosong.cari')}
              </h3>
              <p className="kosong-ket">
                {saring ? t('daftar.kosong.saring.ket') : t('daftar.kosong.cari.ket')}
              </p>
            </div>
          ) : (
            <div className="kosong-daftar">{t('daftar.kosong.brankas')}</div>
          ))}

      </div>
      </div>
    </section>
  )
}