import { useMemo } from 'react'
import type { Item } from '../hook/useVault'
import { tanggalIndo } from '../lib/format'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  items: Item[]
  brankas: string[]
  onBuka: (id: string) => void
  /** kembali ke daftar brankas */
  onKembali: () => void
}

function hariSejak(iso: string): number {
  const bagian = iso.split('-').map(Number)
  if (bagian.length !== 3 || bagian.some(Number.isNaN)) return 0
  const lalu = Date.UTC(bagian[0], bagian[1] - 1, bagian[2])
  return Math.max(0, Math.round((Date.now() - lalu) / 86_400_000))
}

/**
 * Hitung masalah keamanan dari isi vault. Semua perhitungan lokal.
 *
 * Hanya kategori Login yang dihitung (Kaka, 20 Des 2026): catatan, kartu,
 * WiFi, API key, dan sejenisnya bukan akun, jadi tidak boleh menurunkan skor
 * sandi. Contoh: 270 item dengan 240 login -> yang dinilai 240 item saja.
 */
export function hitungMonitor(items: Item[]) {
  const login = items.filter((i) => i.kategori === 'login')
  const petaSandi = new Map<string, number>()
  for (const i of login) {
    if (i.sandi) petaSandi.set(i.sandi, (petaSandi.get(i.sandi) ?? 0) + 1)
  }

  const lemah = login.filter((i) => i.sandi && i.sandi.length < 12)
  const ganda = login.filter((i) => i.sandi && (petaSandi.get(i.sandi) ?? 0) > 1)
  const tanpa2fa = login.filter((i) => !i.totp)
  const tua = login.filter((i) => i.diubah && hariSejak(i.diubah) > 180)

  /*
   * Skor proporsional (rumus Kaka, 20 Des 2026):
   *   maxViolations = total akun login x 4 (4 jenis pelanggaran per akun)
   *   skor = 100 - (pelanggaran / maxViolations) * 100, lantai 0.
   * Hasilnya tidak bergantung pada jumlah akun: 1 akun dengan 4 pelanggaran
   * selalu memotong 1 poin. Brankas tanpa akun login = 100 (tidak ada masalah).
   */
  const pelanggaran = lemah.length + ganda.length + tanpa2fa.length + tua.length
  const maksPelanggaran = login.length * 4
  const mentah = maksPelanggaran > 0 ? 100 - (pelanggaran / maksPelanggaran) * 100 : 100
  /* satu desimal supaya selisih kecil tetap kelihatan (99,6 bukan 100) */
  const skor = Math.max(0, Math.min(100, Math.round(mentah * 10) / 10))

  return {
    skor,
    total: login.length,
    lemah,
    ganda,
    tanpa2fa,
    tua,
    tanpaSandi: login.filter((i) => !i.sandi).length,
  }
}

function warnaSkor(skor: number): string {
  if (skor >= 85) return 'var(--aman)'
  if (skor >= 65) return 'var(--waspada)'
  return 'var(--bahaya)'
}

function sebutanSkor(skor: number): string {
  if (skor >= 85) return t('monitor.skor.aman')
  if (skor >= 65) return t('monitor.skor.perhatian')
  return t('monitor.skor.rentan')
}

function DaftarMasalah({
  judul,
  keterangan,
  items,
  onBuka,
}: {
  judul: string
  keterangan: string
  items: Item[]
  onBuka: (id: string) => void
}) {
  return (
    <div className="kartu monitor-kartu">
      <h4>
        {judul}
        <span className="kanan">{items.length}</span>
      </h4>
      <p className="label" style={{ marginTop: -8 }}>
        {keterangan}
      </p>
      {items.length === 0 ? (
        <div className="monitor-baik">
          <Ikon ikon={IKON.centang} size={14} /> {t('detail.tidak.ada')}
        </div>
      ) : (
        <div className="monitor-daftar">
          {items.slice(0, 12).map((i) => (
            <button key={i.id} className="monitor-baris" onClick={() => onBuka(i.id)}>
              <span className="nama">{i.judul}</span>
              <span className="meta">{i.email || i.brankas}</span>
              <span className="label">{tanggalIndo(i.diubah)}</span>
            </button>
          ))}
          {items.length > 12 && <span className="label">dan {items.length - 12} lainnya…</span>}
        </div>
      )}
    </div>
  )
}

/** Angka satu desimal, tanpa nol ekor (20.8 / 0 / 100). */
function angkaPoin(x: number): string {
  return String(Math.round(x * 10) / 10)
}

/**
 * Gauge setengah lingkaran (Kaka, 20 Des 2026): latar abu-abu, progres
 * bergradasi halus merah -> oranye -> kuning -> hijau dengan ujung bulat,
 * tanpa titik penanda. Skor ada di tengah.
 */
function Gauge({ nilai }: { nilai: number }) {
  const aman = Math.max(0, Math.min(100, nilai))
  const jalur = 'M 18 100 A 82 82 0 0 1 182 100'
  return (
    <div className="skor-gauge">
      <svg viewBox="0 0 200 112" role="img" aria-label={`${nilai}/100`}>
        <defs>
          <linearGradient id="gaugeGrad" x1="18" y1="0" x2="182" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#dc2626" />
            <stop offset="0.25" stopColor="#f97316" />
            <stop offset="0.5" stopColor="#eab308" />
            <stop offset="0.75" stopColor="#84cc16" />
            <stop offset="1" stopColor="#16a34a" />
          </linearGradient>
        </defs>
        <path className="gauge-latar" d={jalur} />
        {aman > 0 && (
          <path
            className="gauge-isi"
            d={jalur}
            pathLength={100}
            stroke="url(#gaugeGrad)"
            strokeDasharray={`${aman} 100`}
          />
        )}
      </svg>
      <div className="skor-tengah">
        <span className="skor-nilai" style={{ color: warnaSkor(nilai) }}>
          {nilai}
        </span>
        <span className="skor-dari">/100</span>
      </div>
    </div>
  )
}

/** Halaman SIMPUL Monitor: skor keamanan dan daftar masalah. */
export function Monitor({ items, brankas, onBuka, onKembali }: Props) {
  const m = useMemo(() => hitungMonitor(items), [items])

  return (
    <div className="halaman">
      <div className="halaman-kepala">
        <div className="halaman-judul">
          <button className="btn-ikon" type="button" title={t('umum.kembali')} onClick={onKembali}>
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>{t('monitor.judul')}</h2>
            <p className="label" style={{ margin: 0 }}>
              {t('monitor.diperiksa', { n: m.total, b: brankas.length })}
            </p>
          </div>
        </div>
      </div>

      <div className="kartu skor-kartu">
        <div className="skor-teks">
          <div className="skor-judul">{t('monitor.skor.judul')}</div>
          <div className="skor-sebutan" style={{ color: warnaSkor(m.skor) }}>
            {sebutanSkor(m.skor)}
          </div>
          <p className="skor-ket">{t('monitor.penjelasan')}</p>
        </div>
        <Gauge nilai={m.skor} />
      </div>

      <div className="bento-grid">
        {[
          {
            kunci: 'tanpa2fa',
            judul: t('monitor.tanpa2fa'),
            jumlah: m.tanpa2fa.length,
            ikon: IKON.perisaiWaspada,
            warna: '#b45309',
            gradien: 'linear-gradient(90deg, #f59e0b, #fbbf24)',
          },
          {
            kunci: 'lemah',
            judul: t('monitor.lemah'),
            jumlah: m.lemah.length,
            ikon: IKON.kunciKecil,
            warna: '#b91c1c',
            gradien: 'linear-gradient(90deg, #fb923c, #ef4444)',
          },
          {
            kunci: 'ganda',
            judul: t('monitor.ganda'),
            jumlah: m.ganda.length,
            ikon: IKON.duplikat,
            warna: '#be123c',
            gradien: 'linear-gradient(90deg, #f43f5e, #e11d48)',
          },
          {
            kunci: 'tua',
            judul: t('monitor.tua'),
            jumlah: m.tua.length,
            ikon: IKON.jam,
            warna: '#475569',
            gradien: 'linear-gradient(90deg, #94a3b8, #64748b)',
          },
        ].map((k) => {
          const persen = m.total > 0 ? (k.jumlah / m.total) * 100 : 0
          const poin = m.total > 0 ? (k.jumlah / (m.total * 4)) * 100 : 0
          return (
            <div className="kartu bento" key={k.kunci}>
              <div className="bento-kepala">
                <span
                  className="bento-ikon"
                  style={{
                    color: k.warna,
                    background: `color-mix(in srgb, ${k.warna} 14%, transparent)`,
                  }}
                >
                  <Ikon ikon={k.ikon} size={16} />
                </span>
                <span className="bento-judul">{k.judul}</span>
              </div>
              <div className="bento-nilai">
                {k.jumlah}
                <small>{t('monitor.dari', { n: m.total })}</small>
              </div>
              <div className="bento-bar">
                <span style={{ width: `${Math.min(100, persen)}%`, background: k.gradien }} />
              </div>
              <div className="bento-poin" style={{ color: k.jumlah ? k.warna : 'var(--teks-3)' }}>
                {k.jumlah ? t('monitor.poin', { n: angkaPoin(poin) }) : t('monitor.poin.nol')}
              </div>
            </div>
          )
        })}
      </div>

      <DaftarMasalah
        judul={t('monitor.ganda')}
        keterangan={t('monitor.ganda.ket')}
        items={m.ganda}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul={t('monitor.lemah')}
        keterangan={t('monitor.lemah.ket')}
        items={m.lemah}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul={t('monitor.tanpa2fa')}
        keterangan={t('monitor.tanpa2fa.ket')}
        items={m.tanpa2fa}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul={t('monitor.tua')}
        keterangan={t('monitor.tua.ket')}
        items={m.tua}
        onBuka={onBuka}
      />

      <p className="label">
        {t('monitor.catatan')}
      </p>
    </div>
  )
}