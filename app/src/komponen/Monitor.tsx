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
        <div className="skor-angka" style={{ color: warnaSkor(m.skor) }}>
          {m.skor}
          <span>/100</span>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 16, fontWeight: 600 }}>{sebutanSkor(m.skor)}</div>
          <div className="skor-batang">
            <span style={{ width: `${m.skor}%`, background: warnaSkor(m.skor) }} />
          </div>
          <div className="label" style={{ marginTop: 8 }}>
            {t('monitor.penjelasan')}
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="kartu stat">
          <span className="label">{t('monitor.total')}</span>
          <strong>{m.total}</strong>
        </div>
        <div className="kartu stat">
          <span className="label">{t('monitor.tanpa2fa')}</span>
          <strong style={{ color: m.tanpa2fa.length ? 'var(--waspada)' : 'var(--aman)' }}>
            {m.tanpa2fa.length}
          </strong>
        </div>
        <div className="kartu stat">
          <span className="label">{t('monitor.ganda')}</span>
          <strong style={{ color: m.ganda.length ? 'var(--bahaya)' : 'var(--aman)' }}>
            {m.ganda.length}
          </strong>
        </div>
        <div className="kartu stat">
          <span className="label">{t('monitor.lemah')}</span>
          <strong style={{ color: m.lemah.length ? 'var(--waspada)' : 'var(--aman)' }}>
            {m.lemah.length}
          </strong>
        </div>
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