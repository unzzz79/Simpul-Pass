import { useEffect, useRef } from 'react'

/**
 * Lingkaran hitung mundur 30 detik untuk halaman 2FA Authenticator
 * (Kaka, 22 Des 2026: "progres bar dan hitung mundur ada di header berbentuk
 * lingkaran dan angka hitung mundur nya di tengah lingkaran ... pojok kanan
 * atas"). Dihitung dari jam sistem supaya selalu sama dengan kode TOTP.
 * Sepuluh detik terakhir berubah merah.
 *
 * 25 Des 2026 (Kaka): "indikator hitung mundur nya di pertebal dan animasi nya
 * selalu berjalan mengalir jangan jalan setiap detik seperti jam.. buat ujung
 * nya rounded". Jadi cincinnya digerakkan per bingkai (requestAnimationFrame)
 * dari sisa milidetik sebenarnya, bukan di-set sekali per detik seperti jarum
 * jam. Angka di tengah tetap bilangan bulat; hanya berubah saat nilainya
 * memang turun. Attribute SVG ditulis langsung lewat ref supaya tidak memicu
 * render React 60 kali per detik.
 */
export function LingkarHitung({
  ukuran = 40,
  tebal = 5,
  angka = true,
}: {
  ukuran?: number
  tebal?: number
  /** sembunyikan angka di tengah (dipakai panel detail: angkanya sudah ada) */
  angka?: boolean
}) {
  const lingkaran = useRef<SVGCircleElement>(null)
  const teks = useRef<HTMLSpanElement>(null)
  const wadah = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    let raf = 0
    const tulis = () => {
      /* sisa waktu SEBENARNYA, sampai milidetik, supaya gerakannya mulus */
      const sisaMs = 30000 - (Date.now() % 30000)
      const sisa = Math.max(1, Math.ceil(sisaMs / 1000))
      if (lingkaran.current) {
        const r = (ukuran - tebal) / 2
        const keliling = 2 * Math.PI * r
        const isi = Math.max(0, Math.min(1, sisaMs / 30000)) * keliling
        lingkaran.current.setAttribute('stroke-dasharray', `${isi} ${keliling}`)
      }
      if (teks.current && teks.current.textContent !== String(sisa)) {
        teks.current.textContent = String(sisa)
      }
      if (wadah.current) {
        /* 5 detik terakhir, sama dengan warna kode 2FA (Kaka, 28 Des 2026) */
        wadah.current.classList.toggle('merah', sisaMs <= 5000)
        wadah.current.setAttribute('aria-label', `${sisa} dtk`)
      }
      raf = requestAnimationFrame(tulis)
    }
    raf = requestAnimationFrame(tulis)
    return () => cancelAnimationFrame(raf)
  }, [ukuran, tebal])

  const jari = (ukuran - tebal) / 2
  const keliling = 2 * Math.PI * jari
  const sisaAwal = Math.max(1, Math.ceil((30000 - (Date.now() % 30000)) / 1000))

  return (
    <span
      ref={wadah}
      className="lingkar-hitung"
      style={{ width: ukuran, height: ukuran }}
      role="timer"
      aria-label={`${sisaAwal} dtk`}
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
          ref={lingkaran}
          cx={ukuran / 2}
          cy={ukuran / 2}
          r={jari}
          fill="none"
          className="lingkar-isi"
          stroke="currentColor"
          strokeWidth={tebal}
          strokeLinecap="round"
          strokeDasharray={`${keliling} ${keliling}`}
          transform={`rotate(-90 ${ukuran / 2} ${ukuran / 2})`}
        />
      </svg>
      {angka && (
        <span ref={teks} className="lingkar-angka">
          {sisaAwal}
        </span>
      )}
    </span>
  )
}
