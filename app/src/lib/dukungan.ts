import qrSaweria from '../assets/dukungan-qr-saweria.png'
import qrBmc from '../assets/dukungan-qr-bmc.png'

export type TujuanDukungan = {
  /** nama layanan, ditampilkan di atas QR */
  nama: string
  tautan: string
  qr: string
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
  },
  {
    nama: 'Buy Me a Coffee',
    tautan: 'https://buymeacoffee.com/unzzz',
    qr: qrBmc,
  },
]
