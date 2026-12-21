import { useMemo } from 'react'
import type { Item } from '../hook/useVault'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { hitungMonitor, hariSejak } from './Monitor'

/** Jenis kartu risiko di Monitor yang punya halaman rincian sendiri. */
export type JenisRisiko = '2fa' | 'lemah' | 'sama' | 'hari'

type Props = {
  jenis: JenisRisiko
  items: Item[]
  onBuka: (id: string) => void
  onKembali: () => void
}

/** Satu baris akun: inisial, judul, email/brankas, pil status. */
function BarisAkun({
  item,
  pil,
  nada,
  onBuka,
}: {
  item: Item
  pil: string
  nada: 'risiko' | 'aman'
  onBuka: (id: string) => void
}) {
  const inisial = (item.judul || '?').trim().charAt(0).toUpperCase()
  const kanan = item.email || item.brankas
  return (
    <button className="rinci-baris" type="button" onClick={() => onBuka(item.id)}>
      <span className="rinci-logo" aria-hidden="true">
        {inisial}
      </span>
      <span className="rinci-teks">
        <span className="rinci-nama">{item.judul}</span>
        <span className="rinci-meta">
          {kanan}
          {item.email && item.brankas ? ` · ${item.brankas}` : ''}
        </span>
      </span>
      <span className={'rinci-pil ' + nada}>{pil}</span>
      <Ikon ikon={IKON.panah} size={15} className="rinci-chev" />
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

  const k = data.kunci
  const judul = t(`rinci.${k}.risiko`)
  const judulLolos = t(`rinci.${k}.aman`)
  const ketKena = t(`rinci.${k}.risiko.ket`)
  const ketLolos = t(`rinci.${k}.aman.ket`)
  const pilKena = t(`rinci.${k}.pil.risiko`)
  const pilLolos = t(`rinci.${k}.pil.aman`)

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

      <div className="kartu rinci-kartu">
        <div className="rinci-kepala">
          <span className="rinci-ikon risiko">
            <Ikon ikon={data.ikonKena} size={17} />
          </span>
          <h3 className="rinci-judul">{judul}</h3>
          <span className="rinci-jumlah">{t('rinci.akun', { n: data.kena.length })}</span>
        </div>
        <p className="rinci-ket">{ketKena}</p>
        {data.kena.length === 0 ? (
          <div className="monitor-baik">
            <Ikon ikon={IKON.centang} size={14} /> {t('detail.tidak.ada')}
          </div>
        ) : (
          <div className="rinci-daftar">
            {data.kena.map((i) => (
              <BarisAkun key={i.id} item={i} pil={pilKena} nada="risiko" onBuka={onBuka} />
            ))}
          </div>
        )}
      </div>

      <div className="kartu rinci-kartu">
        <div className="rinci-kepala">
          <span className="rinci-ikon aman">
            <Ikon ikon={data.ikonLolos} size={17} />
          </span>
          <h3 className="rinci-judul">{judulLolos}</h3>
          <span className="rinci-jumlah">{t('rinci.akun', { n: data.lolos.length })}</span>
        </div>
        <p className="rinci-ket">{ketLolos}</p>
        {data.lolos.length === 0 ? (
          <div className="monitor-baik">
            <Ikon ikon={IKON.centang} size={14} /> {t('detail.tidak.ada')}
          </div>
        ) : (
          <div className="rinci-daftar">
            {data.lolos.map((i) => (
              <BarisAkun key={i.id} item={i} pil={pilLolos} nada="aman" onBuka={onBuka} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
