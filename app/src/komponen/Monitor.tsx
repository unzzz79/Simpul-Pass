import { useEffect, useMemo, useRef, useState } from 'react'
import type { Item } from '../hook/useVault'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  items: Item[]
  brankas: string[]
  onBuka: (id: string) => void
  /** kembali ke daftar brankas */
  onKembali: () => void
  /** buka halaman rincian satu kartu risiko (Kaka, 21 Des 2026) */
  onRincian: (jenis: '2fa' | 'lemah' | 'sama' | 'hari') => void
  /** buka halaman 2FA Authenticator (Kaka, 22 Des 2026) */
  onAuthenticator: () => void
  /** buka halaman daftar akun yang dikecualikan (blacklist) */
  onDikecualikan: () => void
  /** buka halaman Sampah (Kaka, 22 Des 2026) */
  onSampah: () => void
  jumlahSampah: number
}

/*
 * Animasi hitung (skor & bento) hanya dijalankan SEKALI saat Monitor pertama
 * dibuka. Kembali dari halaman lain (rincian/auth/hitam) dulu memutar ulang
 * dari 0 sehingga skor terlihat berkedip (Kaka, 22 Des 2026: "score poin
 * monitor sempat nge glitch kedip kedip").
 */
let monitorPernahDihitung = false

export function hariSejak(iso: string): number {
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
  /* akun yang dikecualikan (blacklist) tidak dihitung sama sekali */
  const login = items.filter((i) => i.kategori === 'login' && !i.kecuali_monitor)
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

/**
 * Angka yang "menghitung" dari 0 ke target saat komponen dipasang
 * (Kaka, 22 Des 2026: skor & angka kartu Monitor beranimasi saat tab dipilih).
 * Kurva ease-out kubik, 900ms, lewat requestAnimationFrame.
 */
function useAngka(target: number, durasi = 900, aktif = true): number {
  const [n, setN] = useState(() => (aktif ? 0 : target))
  useEffect(() => {
    if (!aktif || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(target)
      return
    }
    let raf = 0
    const mulai = performance.now()
    const langkah = (w: number) => {
      const t = Math.min(1, (w - mulai) / durasi)
      const e = 1 - Math.pow(1 - t, 3)
      setN(target * e)
      if (t < 1) raf = requestAnimationFrame(langkah)
    }
    raf = requestAnimationFrame(langkah)
    return () => cancelAnimationFrame(raf)
  }, [target, durasi, aktif])
  return n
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

/**
 * Gauge busur 270° (CSS Kaka, 21 Des 2026): lintasan 75% keliling dengan
 * celah di tengah bawah (rotate 135°), latar abu-abu, isi gradasi biru,
 * ujung bulat, tanpa titik penanda. Nilai di tengah, tanpa /100.
 */
function Gauge({ nilai, aktif = true }: { nilai: number; aktif?: boolean }) {
  /* busur mengisi & angka menghitung (22 Des 2026) */
  const n = useAngka(nilai, 900, aktif)
  const aman = Math.max(0, Math.min(100, n))
  return (
    <div className="skor-gauge">
      <svg viewBox="0 0 100 100" width="100" height="100" preserveAspectRatio="xMidYMid meet" role="img" aria-label={`${nilai}`}>
        <defs>
          <linearGradient id="gaugeGrad" x1="0" y1="0" x2="100" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#60a5fa" />
            <stop offset="0.5" stopColor="#3b82f6" />
            <stop offset="1" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        {/*
          Busur digeser lewat strokeDashoffset 62,5 (bukan transform rotate):
          transform ikut memutar gradasi sehingga arah warnanya berlawanan
          dengan bar di bawah (Kaka, 21 Des 2026). Tanpa transform, gradasi
          kiri-terang ke kanan-gelap searah dengan bar.
        */}
        <circle
          className="gauge-latar"
          cx="50"
          cy="50"
          r="41"
          pathLength={100}
          strokeDasharray="75 25"
          strokeDashoffset={62.5}
        />
        {aman > 0 && (
          <circle
            className="gauge-isi"
            cx="50"
            cy="50"
            r="41"
            pathLength={100}
            stroke="url(#gaugeGrad)"
            strokeDasharray={`${aman * 0.75} ${100 - aman * 0.75}`}
            strokeDashoffset={62.5}
          />
        )}
      </svg>
      <div className="skor-tengah">
        <span className="skor-nilai" style={{ color: warnaSkor(nilai) }}>
          {Math.round(n * 10) / 10}
        </span>
      </div>
    </div>
  )
}

/** Satu kartu bento: angka menghitung naik, bar mengisi dari 0. */
function BentoKartu({
  judul,
  jumlah,
  total,
  ikon,
  onBuka,
  aktif = true,
}: {
  judul: string
  jumlah: number
  total: number
  ikon: (typeof IKON)[keyof typeof IKON]
  onBuka: () => void
  aktif?: boolean
}) {
  /* satu sumber animasi: bar mengikuti angka yang sama supaya sampai
     bersamaan (Kaka, 22 Des 2026: "count sama bar progres ga seirama"). */
  const angka = useAngka(jumlah, 900, aktif)
  const persen = total > 0 ? (angka / total) * 100 : 0
  return (
    <div
      className="kartu bento bento-klik"
      role="button"
      tabIndex={0}
      onClick={onBuka}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onBuka()
        }
      }}
    >
      <div className="bento-kepala">
        <span
          className="bento-ikon"
          style={{
            color: 'var(--aksen)',
            background: 'color-mix(in srgb, var(--aksen) 12%, transparent)',
          }}
        >
          <Ikon ikon={ikon} size={16} />
        </span>
        <span className="bento-judul">{judul}</span>
      </div>
      <div className="bento-nilai">
        {Math.round(angka)}
        <small>{t('monitor.akun')}</small>
      </div>
      <div className="bento-bar">
        <span style={{ width: `${Math.min(100, persen)}%` }} />
      </div>
    </div>
  )
}

/** Halaman SIMPUL Monitor: skor keamanan dan daftar masalah. */
export function Monitor({
  items,
  brankas,
  onBuka,
  onKembali,
  onRincian,
  onAuthenticator,
  onDikecualikan,
  onSampah,
  jumlahSampah,
}: Props) {
  const m = useMemo(() => hitungMonitor(items), [items])
  /* animasi hanya sekali per sesi (lihat monitorPernahDihitung) */
  const anim = useRef(!monitorPernahDihitung)
  useEffect(() => {
    monitorPernahDihitung = true
  }, [])
  const jumlahTotp = useMemo(
    () => items.filter((i) => i.kategori === 'login' && !!i.totp).length,
    [items],
  )
  const jumlahHitam = useMemo(
    () => items.filter((i) => i.kecuali_monitor).length,
    [items],
  )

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
          <div className="skor-judul">
            <Ikon ikon={IKON.waspada} size={17} className="skor-judul-ikon" />
            <span>{t('monitor.skor.judul')}</span>
          </div>
          <div className="skor-sebutan" style={{ color: warnaSkor(m.skor) }}>
            {sebutanSkor(m.skor)}
          </div>
          <p className="skor-ket">{t('monitor.penjelasan')}</p>
        <p className="skor-petunjuk">{t('monitor.petunjuk')}</p>
        </div>
        <Gauge nilai={m.skor} aktif={anim.current} />
      </div>

      <div className="bento-grid">
        {[
          // warna ikon seragam: biru aksen, kotak transparan (Kaka, 21 Des 2026)
          { kunci: '2fa' as const, judul: t('monitor.risiko.2fa'), jumlah: m.tanpa2fa.length, ikon: IKON.perisaiWaspada },
          { kunci: 'lemah' as const, judul: t('monitor.risiko.lemah'), jumlah: m.lemah.length, ikon: IKON.kunciKecil },
          { kunci: 'sama' as const, judul: t('monitor.risiko.sama'), jumlah: m.ganda.length, ikon: IKON.duplikat },
          { kunci: 'hari' as const, judul: t('monitor.risiko.hari'), jumlah: m.tua.length, ikon: IKON.jam },
        ].map((k) => (
          <BentoKartu
            key={k.kunci}
            judul={k.judul}
            jumlah={k.jumlah}
            total={m.total}
            ikon={k.ikon}
            aktif={anim.current}
            onBuka={() => onRincian(k.kunci)}
          />
        ))}
      </div>

      {/* menu alat Monitor (Kaka, 22 Des 2026): 2FA Authenticator & daftar hitam */}
      <div className="monitor-menu">
        <button
          className="kartu monitor-menu-baris"
          type="button"
          onClick={onAuthenticator}
        >
          <span
            className="bento-ikon"
            style={{
              color: 'var(--aksen)',
              background: 'color-mix(in srgb, var(--aksen) 12%, transparent)',
            }}
          >
            <Ikon ikon={IKON.kunciKecil} size={16} />
          </span>
          <span className="monitor-menu-teks">
            <span className="monitor-menu-judul">{t('monitor.menu.auth')}</span>
            <span className="monitor-menu-ket">
              {t('monitor.menu.auth.ket', { n: jumlahTotp })}
            </span>
          </span>
          <Ikon ikon={IKON.panah} size={16} />
        </button>

        <button
          className="kartu monitor-menu-baris"
          type="button"
          onClick={onDikecualikan}
        >
          <span
            className="bento-ikon"
            style={{
              color: 'var(--aksen)',
              background: 'color-mix(in srgb, var(--aksen) 12%, transparent)',
            }}
          >
            <Ikon ikon={IKON.perisai} size={16} />
          </span>
          <span className="monitor-menu-teks">
            <span className="monitor-menu-judul">{t('monitor.menu.hitam')}</span>
            <span className="monitor-menu-ket">
              {t('monitor.menu.hitam.ket', { n: jumlahHitam })}
            </span>
          </span>
          <Ikon ikon={IKON.panah} size={16} />
        </button>

        <button
          className="kartu monitor-menu-baris"
          type="button"
          onClick={onSampah}
        >
          <span
            className="bento-ikon"
            style={{
              color: 'var(--aksen)',
              background: 'color-mix(in srgb, var(--aksen) 12%, transparent)',
            }}
          >
            <Ikon ikon={IKON.sampah} size={16} />
          </span>
          <span className="monitor-menu-teks">
            <span className="monitor-menu-judul">{t('monitor.menu.sampah')}</span>
            <span className="monitor-menu-ket">
              {t('monitor.menu.sampah.ket', { n: jumlahSampah })}
            </span>
          </span>
          <Ikon ikon={IKON.panah} size={16} />
        </button>
      </div>

      <p className="label">
        {t('monitor.catatan')}
      </p>
    </div>
  )
}