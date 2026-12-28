/**
 * Pemeriksa pembaruan aplikasi (28 Des 2026).
 *
 * Desktop memakai plugin updater Tauri: memeriksa `latest.json` di GitHub
 * Releases, mengunduh NSIS, lalu memasangnya. Android tidak didukung plugin
 * ini, jadi di sana tombolnya hanya membuka halaman rilis.
 *
 * Ini SATU-SATUNYA koneksi keluar aplikasi. Ekstensi tidak ikut memeriksa:
 * versinya menempel pada aplikasi.
 */
import { DI_EKSTENSI, bukaTautan } from '../jembatan'

/** Alamat `latest.json` yang dibaca plugin (disetel di tauri.conf.json). */
export const HALAMAN_RILIS = 'https://github.com/unzzz79/Simpul-Pass/releases/latest'

const KUNCI_ABAIKAN = 'simpul:abaikan-pembaruan'

export type HasilPeriksa = {
  /** versi baru, kosong bila tidak ada */
  versi: string
  catatan: string
}

/** Apakah pemeriksaan pembaruan masuk akal di permukaan ini. */
export function bisaPeriksa(): boolean {
  return !DI_EKSTENSI && typeof window !== 'undefined'
}

/**
 * Periksa pembaruan. Mengembalikan versi kosong bila tidak ada, bila
 * pemeriksaan gagal (offline, rilis belum ada), atau bila tidak didukung.
 * Kegagalan tidak pernah ditampilkan sebagai galat ke pemakai: aplikasi ini
 * memang boleh dipakai tanpa internet.
 */
export async function periksaPembaruan(): Promise<HasilPeriksa> {
  if (!bisaPeriksa()) return { versi: '', catatan: '' }
  /* ponytail: jalan pintas untuk menguji rupa kartu tanpa menerbitkan rilis
   * sungguhan — set `localStorage['simpul:uji-versi'] = '9.9.9'` lalu buka
   * ulang. Hapus kalau suatu saat terasa berisiko. */
  try {
    const uji = localStorage.getItem('simpul:uji-versi')
    if (uji) return { versi: uji, catatan: 'Catatan uji.' }
  } catch {
    /* penyimpanan diblokir: lanjut ke pemeriksaan sungguhan */
  }
  try {
    const { check } = await import('@tauri-apps/plugin-updater')
    const ada = await check()
    if (!ada) return { versi: '', catatan: '' }
    const hasil = { versi: ada.version, catatan: ada.body ?? '' }
    /* `check()` mengembalikan handle yang menyimpan koneksi; lepaskan supaya
     * tidak ada unduhan menggantung saat kartu tidak dipakai. */
    try {
      await ada.close()
    } catch {
      /* versi plugin lama tidak punya close() */
    }
    return hasil
  } catch {
    return { versi: '', catatan: '' }
  }
}

/** Apakah versi ini sudah diminta berhenti ditampilkan (checkbox). */
export function disembunyikan(versi: string): boolean {
  try {
    return localStorage.getItem(KUNCI_ABAIKAN) === versi
  } catch {
    return false
  }
}

export function sembunyikan(versi: string): void {
  try {
    localStorage.setItem(KUNCI_ABAIKAN, versi)
  } catch {
    /* penyimpanan penuh: kartu tetap muncul, tidak fatal */
  }
}

/**
 * Unduh dan pasang pembaruan. `progres` dipanggil dengan 0..1 bila ukuran
 * berkas diketahui.
 */
export async function pasangPembaruan(progres: (p: number) => void): Promise<void> {
  const { check } = await import('@tauri-apps/plugin-updater')
  const ada = await check()
  if (!ada) throw new Error('Tidak ada pembaruan.')
  let total = 0
  let turun = 0
  await ada.downloadAndInstall((e) => {
    if (e.event === 'Started') {
      total = e.data.contentLength ?? 0
      progres(0)
    } else if (e.event === 'Progress') {
      turun += e.data.chunkLength
      if (total > 0) progres(Math.min(turun / total, 0.99))
    } else if (e.event === 'Finished') {
      progres(1)
    }
  })
}

/** Android: pembaruan dipasang manual dari halaman rilis. */
export async function bukaHalamanRilis(): Promise<void> {
  await bukaTautan(HALAMAN_RILIS)
}

/** Apakah berjalan di Android (jembatan bilah sistem hanya ada di sana). */
export function diAndroid(): boolean {
  return typeof window !== 'undefined' && !!(window as unknown as { SimpulBilah?: unknown }).SimpulBilah
}
