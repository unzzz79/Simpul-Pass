import { useCallback, useEffect, useMemo, useState } from 'react'
import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'
import { salin } from '../../lib/klip'
import { t as terjemah } from '../../lib/bahasa'

/**
 * Pembuat sandi.
 *
 * Memakai `crypto.getRandomValues`, bukan `Math.random`: sandi yang bisa
 * ditebak tidak berguna untuk brankas.
 *
 * Kekuatan dihitung dari entropi sebenarnya (log2 dari jumlah kemungkinan),
 * bukan dari jumlah jenis karakter — "aA1!" dan "aA1!aA1!" berbeda jauh.
 */

const BESAR = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const KECIL = 'abcdefghijkmnopqrstuvwxyz'
const ANGKA = '23456789'
const SIMBOL = '!@#$%^&*()-_=+[]{};:,.?'
/* karakter yang mudah tertukar saat dibaca ulang: 0/O, 1/l/I */
const MIRIP = /[0O1lI]/g

type Opsi = {
  panjang: number
  besar: boolean
  kecil: boolean
  angka: boolean
  simbol: boolean
  hindariMirip: boolean
}

function kumpulan(o: Opsi): string {
  let dasar = ''
  if (o.besar) dasar += BESAR
  if (o.kecil) dasar += KECIL
  if (o.angka) dasar += ANGKA
  if (o.simbol) dasar += SIMBOL
  if (o.hindariMirip) dasar = dasar.replace(MIRIP, '')
  return dasar
}

function acak(o: Opsi): string {
  const huruf = kumpulan(o)
  if (!huruf) return ''

  const bit = new Uint32Array(1)
  let hasil = ''
  for (let i = 0; i < o.panjang; i++) {
    crypto.getRandomValues(bit)
    hasil += huruf[bit[0] % huruf.length]
  }
  return hasil
}

/** entropi dalam bit: panjang x log2(jumlah karakter yang tersedia) */
function entropi(o: Opsi): number {
  const n = kumpulan(o).length
  if (!n) return 0
  return Math.round(o.panjang * Math.log2(n))
}

export function Pembuat() {
  const [opsi, setOpsi] = useState<Opsi>({
    panjang: 16,
    besar: true,
    kecil: true,
    angka: true,
    simbol: true,
    hindariMirip: false,
  })
  const [sandi, setSandi] = useState('')
  const [kilau, setKilau] = useState(false)

  const buat = useCallback(() => {
    setSandi(acak(opsi))
  }, [opsi])

  useEffect(() => {
    buat()
  }, [buat])

  const bit = useMemo(() => entropi(opsi), [opsi])
  const status = bit >= 100 ? 'kuat' : bit >= 70 ? 'cukup' : 'lemah'
  const kosong = kumpulan(opsi).length === 0

  const ubah = (k: keyof Opsi, v: boolean | number) =>
    setOpsi((p) => ({ ...p, [k]: v }))

  const salinSandi = async () => {
    await salin(sandi)
    setKilau(true)
    setTimeout(() => setKilau(false), 900)
  }

  return (
    <div className="pembuat">
      <div className="pembuat-kartu">
        <div className={'pembuat-sandi' + (kosong ? ' kosong' : '')}>
          {kosong ? t('pembuat.kosong') : sandi}
        </div>

        <div className="pembuat-meta">
          <span className={'pembuat-status ' + (kosong ? 'lemah' : status)}>
            {/* kunci ditulis statis: pemeriksa bahasa hanya mengenali kunci literal */}
            {kosong
              ? terjemah('pembuat.lemah')
              : status === 'kuat'
                ? terjemah('pembuat.kuat')
                : status === 'cukup'
                  ? terjemah('pembuat.cukup')
                  : terjemah('pembuat.lemah')}
          </span>
          <span className="pembuat-entropi">
            {kosong ? '—' : t('pembuat.entropi', { n: bit })}
          </span>
        </div>

        <div className="pembuat-aksi">
          <button className="btn btn-sekunder" onClick={buat} disabled={kosong}>
            <Ikon ikon={IKON.urut} size={14} /> {t('pembuat.acak')}
          </button>
          <button className="btn btn-utama" onClick={salinSandi} disabled={kosong}>
            <Ikon ikon={kilau ? IKON.centang : IKON.salin} size={14} />
            {kilau ? t('umum.tersalin') : t('pembuat.salin')}
          </button>
        </div>
      </div>

      <div className="pembuat-kartu">
        <div className="pembuat-baris-label">
          <span>{t('pembuat.panjang')}</span>
          <span className="pembuat-angka">{opsi.panjang}</span>
        </div>
        <input
          className="pembuat-slider"
          type="range"
          min={8}
          max={64}
          value={opsi.panjang}
          onChange={(e) => ubah('panjang', Number(e.target.value))}
          aria-label={t('pembuat.panjang')}
        />

        {(
          [
            ['besar', 'pembuat.besar'],
            ['kecil', 'pembuat.kecil'],
            ['angka', 'pembuat.angka'],
            ['simbol', 'pembuat.simbol'],
            ['hindariMirip', 'pembuat.mirip'],
          ] as [keyof Opsi, string][]
        ).map(([kunci, label]) => (
          <button
            key={kunci}
            className="pembuat-saklar"
            role="switch"
            aria-checked={!!opsi[kunci]}
            onClick={() => ubah(kunci, !opsi[kunci])}
          >
            <span>{t(label)}</span>
            <span className={'saklar' + (opsi[kunci] ? ' hidup' : '')}>
              <span className="saklar-titik" />
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}