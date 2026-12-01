import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

export type SyaratSandi = {
  panjang: boolean
  besarKecil: boolean
  angka: boolean
  simbol: boolean
  spasi: boolean
}

/** Hitung syarat kunci master. Dipakai juga oleh tombol untuk menahan lanjut. */
export function periksaSandi(sandi: string): SyaratSandi {
  return {
    panjang: [...sandi].length >= 15,
    besarKecil: /[a-z]/.test(sandi) && /[A-Z]/.test(sandi),
    angka: /[0-9]/.test(sandi),
    simbol: /[^\p{L}\p{N}\s]/u.test(sandi),
    spasi: /\s/.test(sandi),
  }
}

export function sandiLulus(s: SyaratSandi): boolean {
  return s.panjang && s.besarKecil && s.angka && s.simbol && !s.spasi
}

const BARIS: { kunci: keyof Omit<SyaratSandi, 'spasi'>; teks: string }[] = [
  { kunci: 'panjang', teks: 'sandi.panjang' },
  { kunci: 'besarKecil', teks: 'sandi.besar.kecil' },
  { kunci: 'angka', teks: 'sandi.angka' },
  { kunci: 'simbol', teks: 'sandi.simbol' },
]

/**
 * Daftar syarat kunci master yang berubah saat pemakai mengetik.
 * Belum terpenuhi: kotak kosong + teks merah. Terpenuhi: kotak biru bercentang.
 */
export function KriteriaSandi({ sandi }: { sandi: string }) {
  const s = periksaSandi(sandi)

  return (
    <div className="syarat">
      {BARIS.map((b) => {
        const ok = s[b.kunci]
        return (
          <div key={b.kunci} className={'syarat-baris' + (ok ? ' ok' : '')}>
            <span className="syarat-kotak" aria-hidden="true">
              <Ikon ikon={IKON.centang} size={8} tebal={3.2} className="syarat-centang" />
            </span>
            <span className="syarat-teks">{t(b.teks)}</span>
          </div>
        )
      })}

      {s.spasi && (
        <div className="syarat-baris">
          <span className="syarat-kotak" aria-hidden="true">
            <Ikon ikon={IKON.silang} size={8} tebal={3.2} className="syarat-centang" />
          </span>
          <span className="syarat-teks">{t('sandi.spasi')}</span>
        </div>
      )}
    </div>
  )
}