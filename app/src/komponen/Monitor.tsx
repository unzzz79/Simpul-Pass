import { useMemo } from 'react'
import type { Item } from '../hook/useVault'
import { tanggalIndo } from '../lib/format'
import { Ikon, IKON } from './Ikon'

type Props = {
  items: Item[]
  brankas: string[]
  onBuka: (id: string) => void
}

function hariSejak(iso: string): number {
  const bagian = iso.split('-').map(Number)
  if (bagian.length !== 3 || bagian.some(Number.isNaN)) return 0
  const lalu = Date.UTC(bagian[0], bagian[1] - 1, bagian[2])
  return Math.max(0, Math.round((Date.now() - lalu) / 86_400_000))
}

/** Hitung masalah keamanan dari isi vault. Semua perhitungan lokal. */
export function hitungMonitor(items: Item[]) {
  const petaSandi = new Map<string, number>()
  for (const i of items) {
    if (i.sandi) petaSandi.set(i.sandi, (petaSandi.get(i.sandi) ?? 0) + 1)
  }

  const lemah = items.filter((i) => i.sandi && i.sandi.length < 12)
  const ganda = items.filter((i) => i.sandi && (petaSandi.get(i.sandi) ?? 0) > 1)
  const tanpa2fa = items.filter((i) => !i.totp)
  const tua = items.filter((i) => i.diubah && hariSejak(i.diubah) > 180)

  const denda = lemah.length * 8 + ganda.length * 10 + tanpa2fa.length * 6 + tua.length * 2
  const skor = Math.max(0, Math.min(100, 100 - denda))

  return {
    skor,
    total: items.length,
    lemah,
    ganda,
    tanpa2fa,
    tua,
    tanpaSandi: items.filter((i) => !i.sandi).length,
  }
}

function warnaSkor(skor: number): string {
  if (skor >= 85) return 'var(--aman)'
  if (skor >= 65) return 'var(--waspada)'
  return 'var(--bahaya)'
}

function sebutanSkor(skor: number): string {
  if (skor >= 85) return 'Aman'
  if (skor >= 65) return 'Perlu perhatian'
  return 'Rentan'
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
          <Ikon ikon={IKON.centang} size={14} /> Tidak ada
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
export function Monitor({ items, brankas, onBuka }: Props) {
  const m = useMemo(() => hitungMonitor(items), [items])

  return (
    <div className="halaman">
      <div className="halaman-kepala">
        <div>
          <h2>SIMPUL Monitor</h2>
          <p className="label" style={{ margin: 0 }}>
            Diperiksa dari {m.total} item di {brankas.length} brankas · semuanya di perangkat ini
          </p>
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
            Skor turun karena sandi lemah, sandi dipakai ulang, item tanpa 2FA, dan item yang lama
            tidak diubah.
          </div>
        </div>
      </div>

      <div className="stat-grid">
        <div className="kartu stat">
          <span className="label">Total item</span>
          <strong>{m.total}</strong>
        </div>
        <div className="kartu stat">
          <span className="label">Tanpa 2FA</span>
          <strong style={{ color: m.tanpa2fa.length ? 'var(--waspada)' : 'var(--aman)' }}>
            {m.tanpa2fa.length}
          </strong>
        </div>
        <div className="kartu stat">
          <span className="label">Sandi dipakai ulang</span>
          <strong style={{ color: m.ganda.length ? 'var(--bahaya)' : 'var(--aman)' }}>
            {m.ganda.length}
          </strong>
        </div>
        <div className="kartu stat">
          <span className="label">Sandi lemah</span>
          <strong style={{ color: m.lemah.length ? 'var(--waspada)' : 'var(--aman)' }}>
            {m.lemah.length}
          </strong>
        </div>
      </div>

      <DaftarMasalah
        judul="Sandi dipakai ulang"
        keterangan="Satu kebocoran di salah satu situs membuka akun lain yang memakai sandi sama."
        items={m.ganda}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul="Sandi lemah"
        keterangan="Kurang dari 12 karakter. Sandi panjang lebih kuat daripada sandi rumit yang pendek."
        items={m.lemah}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul="Tanpa 2FA"
        keterangan="Belum punya seed TOTP. Kalau sandinya bocor, tidak ada lapisan kedua."
        items={m.tanpa2fa}
        onBuka={onBuka}
      />
      <DaftarMasalah
        judul="Lama tidak diubah"
        keterangan="Lebih dari 180 hari. Bukan kesalahan, tapi layak diperiksa."
        items={m.tua}
        onBuka={onBuka}
      />

      <p className="label">
        Catatan jujur: SIMPUL Monitor belum memeriksa kebocoran di internet — itu butuh jaringan
        keluar, dan Aca sengaja belum membuatnya supaya tidak ada data yang dikirim diam-diam.
      </p>
    </div>
  )
}