import { useMemo, useState } from 'react'
import type { Item } from '../hook/useVault'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'
import { hitungMonitor, hariSejak } from './Monitor'

/** Jenis kartu risiko di Monitor yang punya halaman rincian sendiri. */
export type JenisRisiko = '2fa' | 'lemah' | 'sama' | 'hari'

type Props = {
  jenis: JenisRisiko
  items: Item[]
  onBuka: (id: string) => void
  onKembali: () => void
}

/**
 * Satu baris akun: thumbnail (ikon unggahan/favicon/kategori, sama seperti
 * daftar item), judul, email/brankas. Pil status dan panah dihapus
 * (Kaka, 22 Des 2026) — status sudah jelas dari kartu kategorinya.
 */
function BarisAkun({
  item,
  onBuka,
}: {
  item: Item
  onBuka: (id: string) => void
}) {
  const kanan = item.email || item.brankas
  return (
    <button className="rinci-baris" type="button" onClick={() => onBuka(item.id)}>
      <Tile kategori={item.kategori} ikon={item.ikon} domain={item.domain?.[0]} />
      <span className="rinci-teks">
        <span className="rinci-nama">{item.judul}</span>
        <span className="rinci-meta">
          {kanan}
          {item.email && item.brankas ? ` · ${item.brankas}` : ''}
        </span>
      </span>
    </button>
  )
}

/**
 * Halaman rincian satu kartu risiko (Kaka, 21 Des 2026).
 *
 * Dibagi 2 kategori: akun yang kena dan akun yang tidak kena. Semua akun
 * login ditampilkan (tidak dibatasi 12), tiap baris membuka detail item.
 * Tab bawah ponsel disembunyikan di halaman ini supaya fokus ke daftar.
 */
export function RincianRisiko({ jenis, items, onBuka, onKembali }: Props) {
  const m = useMemo(() => hitungMonitor(items), [items])
  const login = useMemo(() => items.filter((i) => i.kategori === 'login'), [items])

  /* pengelompokan per jenis: [kena, lolos] + kunci terjemahan */
  const data = useMemo(() => {
    if (jenis === '2fa') {
      return {
        kena: m.tanpa2fa,
        lolos: login.filter((i) => !!i.totp),
        kunci: '2fa',
        ikonKena: IKON.perisaiWaspada,
        ikonLolos: IKON.perisaiAman,
      }
    }
    if (jenis === 'lemah') {
      return {
        kena: m.lemah,
        lolos: login.filter((i) => !!i.sandi && i.sandi.length >= 12),
        kunci: 'lemah',
        ikonKena: IKON.kunciKecil,
        ikonLolos: IKON.kunciKecil,
      }
    }
    if (jenis === 'sama') {
      return {
        kena: m.ganda,
        lolos: login.filter((i) => !!i.sandi && !m.ganda.includes(i)),
        kunci: 'sama',
        ikonKena: IKON.duplikat,
        ikonLolos: IKON.duplikat,
      }
    }
    return {
      kena: m.tua,
      lolos: login.filter((i) => !(i.diubah && hariSejak(i.diubah) > 180)),
      kunci: 'hari',
      ikonKena: IKON.jam,
      ikonLolos: IKON.jam,
    }
  }, [jenis, login, m])

  /* kartu bisa dilipat (Kaka, 22 Des 2026): klik kepala kartu = buka/tutup */
  const [lipat, setLipat] = useState({ kena: false, lolos: false })
  const balik = (kunci: 'kena' | 'lolos') =>
    setLipat((v) => ({ ...v, [kunci]: !v[kunci] }))

  const k = data.kunci
  const judul = t(`rinci.${k}.risiko`)
  const judulLolos = t(`rinci.${k}.aman`)
  const ketKena = t(`rinci.${k}.risiko.ket`)
  const ketLolos = t(`rinci.${k}.aman.ket`)

  return (
    <div className="halaman rinci-halaman">
      <div className="halaman-kepala">
        <div className="halaman-judul">
          <button
            className="btn-ikon"
            type="button"
            title={t('umum.kembali')}
            onClick={onKembali}
          >
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>{t(`monitor.risiko.${k}`)}</h2>
            <p className="label" style={{ margin: 0 }}>
              {t('rinci.dari', { a: data.kena.length, b: m.total })}
            </p>
          </div>
        </div>
      </div>

      <div className={'kartu rinci-kartu' + (lipat.kena ? ' terlipat' : '')}>
        <button
          className="rinci-kepala rinci-lipat"
          type="button"
          aria-expanded={!lipat.kena}
          onClick={() => balik('kena')}
        >
          <span className="rinci-ikon risiko">
            <Ikon ikon={data.ikonKena} size={17} />
          </span>
          <h3 className="rinci-judul">{judul}</h3>
          <span className="rinci-jumlah">{t('rinci.akun', { n: data.kena.length })}</span>
          <Ikon ikon={IKON.panahBawah} size={17} className="rinci-lipat-chev" />
        </button>
        {!lipat.kena && (
        <div className="rinci-isi">
          <p className="rinci-ket">{ketKena}</p>
          {data.kena.length === 0 ? (
            <div className="monitor-baik">
              <Ikon ikon={IKON.centang} size={14} /> {t('detail.tidak.ada')}
            </div>
          ) : (
            <div className="rinci-daftar">
              {data.kena.map((i) => (
                <BarisAkun key={i.id} item={i} onBuka={onBuka} />
              ))}
            </div>
          )}
        </div>
        )}
      </div>

      <div className={'kartu rinci-kartu' + (lipat.lolos ? ' terlipat' : '')}>
        <button
          className="rinci-kepala rinci-lipat"
          type="button"
          aria-expanded={!lipat.lolos}
          onClick={() => balik('lolos')}
        >
          <span className="rinci-ikon aman">
            <Ikon ikon={data.ikonLolos} size={17} />
          </span>
          <h3 className="rinci-judul">{judulLolos}</h3>
          <span className="rinci-jumlah">{t('rinci.akun', { n: data.lolos.length })}</span>
          <Ikon ikon={IKON.panahBawah} size={17} className="rinci-lipat-chev" />
        </button>
        {!lipat.lolos && (
        <div className="rinci-isi">
          <p className="rinci-ket">{ketLolos}</p>
          {data.lolos.length === 0 ? (
            <div className="monitor-baik">
              <Ikon ikon={IKON.centang} size={14} /> {t('detail.tidak.ada')}
            </div>
          ) : (
            <div className="rinci-daftar">
              {data.lolos.map((i) => (
                <BarisAkun key={i.id} item={i} onBuka={onBuka} />
              ))}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  )
}
