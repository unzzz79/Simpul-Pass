import { useEffect, useMemo, useRef, useState } from 'react'
import { contoh, t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  /** nilai ISO YYYY-MM-DD; kosong = belum dipilih */
  nilai: string
  onChange: (iso: string) => void
  id?: string
}

const NAMA_BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const HARI_SINGKAT = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

/** ISO YYYY-MM-DD → Date lokal (hindari geser zona waktu karena UTC). */
function keTanggal(iso: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim())
  if (!m) return null
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return Number.isNaN(d.getTime()) ? null : d
}

function keIso(d: Date): string {
  const bulan = String(d.getMonth() + 1).padStart(2, '0')
  const hari = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${bulan}-${hari}`
}

/** Tampilan enak dibaca: 5 Des 2026 */
function keRapi(d: Date): string {
  return `${d.getDate()} ${NAMA_BULAN[d.getMonth()]} ${d.getFullYear()}`
}

/** Ketik bebas "5/12/2026", "05-12-2026", "2026-12-05" → ISO. */
function uraiKetik(teks: string): string | null {
  const bersih = teks.trim()
  if (!bersih) return null

  // sudah ISO
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(bersih)) {
    const [y, m, d] = bersih.split('-').map(Number)
    const tgl = new Date(y, m - 1, d)
    return Number.isNaN(tgl.getTime()) ? null : keIso(tgl)
  }

  // d/m/y atau d-m-y
  const m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(bersih)
  if (m) {
    const d = Number(m[1])
    const bl = Number(m[2])
    const y = Number(m[3])
    if (bl < 1 || bl > 12 || d < 1 || d > 31) return null
    const tgl = new Date(y, bl - 1, d)
    if (tgl.getDate() !== d) return null // menolak 31 Feb
    return keIso(tgl)
  }
  return null
}

/**
 * Kalender SIMPUL.
 *
 * Menggantikan pemilih tanggal bawaan peramban, yang tidak bisa diatur:
 * ikonnya selalu hitam (tak terbaca di tema gelap), sudutnya kotak, dan
 * tombolnya berbahasa Inggris. Yang ini memakai token sudut aplikasi, ikut
 * tema, dan tetap menerima ketikan manual.
 */
export function Kalender({ nilai, onChange, id }: Props) {
  const [buka, setBuka] = useState(false)
  const kotak = useRef<HTMLDivElement>(null)
  const [ketik, setKetik] = useState('')
  const [bulanLihat, setBulanLihat] = useState(() => {
    const d = keTanggal(nilai)
    const kini = d ?? new Date()
    return new Date(kini.getFullYear(), kini.getMonth(), 1)
  })

  const terpilih = keTanggal(nilai)
  const hariIni = useMemo(() => {
    const d = new Date()
    return keIso(d)
  }, [])

  /* tampilkan teks rapi selama tidak sedang diketik */
  useEffect(() => {
    setKetik(terpilih ? keRapi(terpilih) : '')
  }, [nilai])

  useEffect(() => {
    if (buka) {
      const d = keTanggal(nilai) ?? new Date()
      setBulanLihat(new Date(d.getFullYear(), d.getMonth(), 1))
    }
  }, [buka, nilai])

  useEffect(() => {
    if (!buka) return
    const klik = (e: MouseEvent) => {
      if (!kotak.current?.contains(e.target as Node)) setBuka(false)
    }
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setBuka(false)
    document.addEventListener('mousedown', klik)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('mousedown', klik)
      document.removeEventListener('keydown', esc)
    }
  }, [buka])

  /* sel kalender: Senin lebih dulu, seperti kebiasaan Indonesia */
  const sel = useMemo(() => {
    const tahun = bulanLihat.getFullYear()
    const bulan = bulanLihat.getMonth()
    const pertama = new Date(tahun, bulan, 1)
    const jumlah = new Date(tahun, bulan + 1, 0).getDate()

    // getDay(): 0 = Minggu. Kita ingin Senin = 0.
    const geser = (pertama.getDay() + 6) % 7

    const hasil: { iso: string; tanggal: number; bulanIni: boolean }[] = []

    // ekor bulan sebelumnya
    const sebelum = new Date(tahun, bulan, 0).getDate()
    for (let i = geser - 1; i >= 0; i--) {
      const tanggal = sebelum - i
      const d = new Date(tahun, bulan - 1, tanggal)
      hasil.push({ iso: keIso(d), tanggal, bulanIni: false })
    }
    // bulan ini
    for (let tanggal = 1; tanggal <= jumlah; tanggal++) {
      const d = new Date(tahun, bulan, tanggal)
      hasil.push({ iso: keIso(d), tanggal, bulanIni: true })
    }
    // awal bulan berikutnya supaya 6 baris penuh
    let lanjut = 1
    while (hasil.length % 7 !== 0 || hasil.length < 42) {
      if (hasil.length >= 42) break
      const d = new Date(tahun, bulan + 1, lanjut)
      hasil.push({ iso: keIso(d), tanggal: lanjut, bulanIni: false })
      lanjut++
    }
    return hasil
  }, [bulanLihat])

  const pilih = (iso: string) => {
    onChange(iso)
    setBuka(false)
  }

  const geserBulan = (arah: number) => {
    setBulanLihat((p) => new Date(p.getFullYear(), p.getMonth() + arah, 1))
  }

  return (
    <div className="kalender-wadah" ref={kotak}>
      <div className="kalender-kolom">
        <input
          id={id}
          className="input"
          value={ketik}
          placeholder={contoh('5 Desember 2026')}
          autoComplete="off"
          onChange={(e) => {
            setKetik(e.target.value)
            const iso = uraiKetik(e.target.value)
            if (iso) onChange(iso)
          }}
          onBlur={() => {
            // kembalikan ke bentuk rapi; kalau ketikan tidak sah, kosongkan nilai
            const iso = uraiKetik(ketik)
            if (iso) {
              onChange(iso)
              setKetik(keRapi(keTanggal(iso)!))
            } else {
              setKetik(terpilih ? keRapi(terpilih) : '')
              if (!ketik.trim()) onChange('')
            }
          }}
        />
        <button
          type="button"
          className="kalender-tombol"
          onClick={() => setBuka((v) => !v)}
          aria-label={t('umum.pilih.tanggal')}
          title={t('umum.pilih.tanggal')}
          aria-expanded={buka}
        >
          <Ikon ikon={IKON.kalender} size={16} />
        </button>
      </div>

      {buka && (
        <div className="kalender-pop" role="dialog" aria-label={t('umum.pilih.tanggal')}>
          <div className="kalender-kepala">
            <button type="button" className="btn-ikon" onClick={() => geserBulan(-1)} aria-label={t('umum.bulan.sebelum')}>
              <Ikon ikon={IKON.kiri} size={16} />
            </button>
            <span className="kalender-judul">
              {NAMA_BULAN[bulanLihat.getMonth()]} {bulanLihat.getFullYear()}
            </span>
            <button type="button" className="btn-ikon" onClick={() => geserBulan(1)} aria-label={t('umum.bulan.sesudah')}>
              <Ikon ikon={IKON.panah} size={16} />
            </button>
          </div>

          <div className="kalender-hari">
            {HARI_SINGKAT.map((h) => (
              <span key={h}>{h}</span>
            ))}
          </div>

          <div className="kalender-grid">
            {sel.map((s) => (
              <button
                key={s.iso}
                type="button"
                className={
                  'kalender-sel' +
                  (s.bulanIni ? '' : ' luar') +
                  (s.iso === nilai ? ' dipilih' : '') +
                  (s.iso === hariIni ? ' kini' : '')
                }
                onClick={() => pilih(s.iso)}
                tabIndex={-1}
              >
                {s.tanggal}
              </button>
            ))}
          </div>

          <div className="kalender-kaki">
            <button
              type="button"
              className="tautan-kecil"
              onClick={() => {
                onChange('')
                setKetik('')
                setBuka(false)
              }}
            >
              {t('umum.kosongkan')}
            </button>
            <button
              type="button"
              className="tautan-kecil"
              onClick={() => pilih(hariIni)}
            >
              {t('umum.hari.ini')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
