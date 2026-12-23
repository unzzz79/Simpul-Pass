import { useEffect, useState } from 'react'

/**
 * Lingkaran hitung mundur 30 detik untuk halaman 2FA Authenticator
 * (Kaka, 22 Des 2026: "progres bar dan hitung mundur ada di header berbentuk
 * lingkaran dan angka hitung mundur nya di tengah lingkaran ... pojok kanan
 * atas"). Dihitung dari jam sistem supaya selalu sama dengan kode TOTP.
 * Sepuluh detik terakhir berubah merah.
 */
export function LingkarHitung({ ukuran = 40 }: { ukuran?: number }) {
  const sisaSekarang = () => 30 - (Math.floor(Date.now() / 1000) % 30)
  const [sisa, setSisa] = useState(sisaSekarang)

  useEffect(() => {
    const t = window.setInterval(() => setSisa(sisaSekarang()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const tebal = 3
  const jari = (ukuran - tebal) / 2
  const keliling = 2 * Math.PI * jari
  const isi = Math.max(0, Math.min(1, sisa / 30)) * keliling
  const merah = sisa <= 10

  return (
    <span
      className={'lingkar-hitung' + (merah ? ' merah' : '')}
      style={{ width: ukuran, height: ukuran }}
      role="timer"
      aria-label={`${sisa} ${'dtk'}`}
    >
      <svg width={ukuran} height={ukuran} viewBox={`0 0 ${ukuran} ${ukuran}`} aria-hidden="true">
        <circle
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={jari}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={tebal}
        />
        <circle
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={jari}
          fill="none"
          stroke="currentColor"
          strokeWidth={tebal}
          strokeLinecap="round"
          strokeDasharray={`${isi} ${keliling}`}
          transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
        />
      </svg>
      <span className="lingkar-angka">{sisa}</span>
    </span>
  )
}
