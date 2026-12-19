import qrSaweria from '../assets/dukungan-qr-saweria.png'
import qrTako from '../assets/dukungan-qr-tako.png'
import qrSociabuzz from '../assets/dukungan-qr-sociabuzz.png'
import logoSaweria from '../assets/dukungan-logo-saweria.png'
import logoTako from '../assets/dukungan-logo-tako.png'
import logoSociabuzz from '../assets/dukungan-logo-sociabuzz.png'

export type TujuanDukungan = {
  /** nama layanan, ditampilkan di atas QR */
  nama: string
  tautan: string
  qr: string
  /** logo layanan (favicon resmi) untuk pojok kartu */
  logo: string
}

/**
 * Tujuan dukungan.
 *
 * QR-nya dibuat dari tautan di bawah dan sudah diperiksa dengan pembaca QR
 * sungguhan: hasil bacaannya sama persis dengan tautannya. Kalau nanti Kaka
 * mengirim QR sendiri (mis. yang ada logo), cukup ganti berkas gambarnya —
 * nama berkasnya dibuat sama supaya tidak ada kode yang perlu diubah.
 */
export const DUKUNGAN: TujuanDukungan[] = [
  {
    nama: 'Saweria',
    tautan: 'https://saweria.co/Unzzz',
    qr: qrSaweria,
    logo: logoSaweria,
  },
  {
    nama: 'Tako',
    tautan: 'https://tako.id/Unzzz',
    qr: qrTako,
    logo: logoTako,
  },
  {
    nama: 'Sociabuzz',
    tautan: 'https://sociabuzz.com/unzzz',
    qr: qrSociabuzz,
    logo: logoSociabuzz,
  },
]
