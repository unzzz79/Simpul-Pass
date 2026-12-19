/**
 * Jembatan sidik jari (Android).
 *
 * Sisi native ada di `SidikJari.kt`. Semua pemanggilan asinkron: JavaScript
 * memanggil, Kotlin menampilkan BiometricPrompt, lalu hasilnya dikirim balik
 * lewat `window.__sidikJari(jenis, nilai)`.
 *
 * Nilai balik yang mungkin:
 *   'ok'        - sandi berhasil disimpan untuk buka-biometrik
 *   'batal'     - pengguna menutup prompt / sidik tidak dikenali
 *   'gagal'     - kunci kedaluwarsa atau sensor bermasalah
 *   'tidak-ada' - belum ada sandi tersimpan
 * Untuk `buka`, nilai baliknya SANDI master (string biasa), bukan kode di atas.
 */

type Jembatan = {
  tersedia(): boolean
  siap(): boolean
  pasang(sandi: string): void
  buka(): void
  hapus(): void
  konfirmasi(): void
  konfirmasiGanti(): void
  perbaruiSandi(sandi: string): void
  batalkanGanti(): void
}

declare global {
  interface Window {
    SimpulSidikJari?: Jembatan
    __sidikJari?: (jenis: string, nilai: unknown) => void
  }
}

/** Satu penunggu per jenis panggilan - hanya satu prompt yang boleh berjalan. */
const antre = new Map<string, (nilai: unknown) => void>()
let dipasang = false

function jembatan(): Jembatan | undefined {
  return typeof window === 'undefined' ? undefined : window.SimpulSidikJari
}

function siapkan() {
  if (dipasang || typeof window === 'undefined') return
  dipasang = true
  window.__sidikJari = (jenis, nilai) => {
    const tunggu = antre.get(jenis)
    if (tunggu) {
      antre.delete(jenis)
      tunggu(nilai)
    }
  }
}

/** Apakah perangkat ini punya jembatan sidik jari (Android dengan sensor). */
export function adaJembatanSidik() {
  return !!jembatan()
}

/** Sensor ada dan sidik jari sudah terdaftar di perangkat. */
export function sidikTersedia(): boolean {
  siapkan()
  try {
    return !!jembatan()?.tersedia()
  } catch {
    return false
  }
}

/** Sudah ada sandi tersimpan untuk buka-biometrik. */
export function sidikSiap(): boolean {
  siapkan()
  try {
    return !!jembatan()?.siap()
  } catch {
    return false
  }
}

function panggil<T>(jenis: 'pasang' | 'buka' | 'konfirmasi' | 'konfirmasiGanti' | 'perbarui', aksi: (j: Jembatan) => void, gagal: T): Promise<T> {
  siapkan()
  const j = jembatan()
  if (!j) return Promise.resolve(gagal)
  return new Promise<T>((selesai) => {
    antre.set(jenis, (nilai) => selesai(nilai as T))
    try {
      aksi(j)
    } catch {
      antre.delete(jenis)
      selesai(gagal)
    }
  })
}

/** Simpan sandi master (terenkripsi di AndroidKeyStore) setelah sidik jari cocok. */
export function sidikPasang(sandi: string): Promise<string> {
  return panggil<string>('pasang', (j) => j.pasang(sandi), 'gagal')
}

/** Minta sidik jari; hasilnya sandi master, atau kode kegagalan. */
export function sidikBuka(): Promise<string> {
  return panggil<string>('buka', (j) => j.buka(), 'gagal')
}

/** Minta konfirmasi sidik jari saja (untuk mematikan buka-biometrik). */
export function sidikKonfirmasi(): Promise<string> {
  return panggil<string>('konfirmasi', (j) => j.konfirmasi(), 'gagal')
}

/** Konfirmasi sidik jari sekaligus menyiapkan cipher untuk sandi baru. */
export function sidikKonfirmasiGanti(): Promise<string> {
  return panggil<string>('konfirmasiGanti', (j) => j.konfirmasiGanti(), 'gagal')
}

/** Simpan sandi master baru memakai cipher dari sidikKonfirmasiGanti (tanpa prompt lagi). */
export function sidikPerbarui(sandi: string): Promise<string> {
  return panggil<string>('perbarui', (j) => j.perbaruiSandi(sandi), 'gagal')
}

/** Buang cipher yang tersisa bila penggantian sandi dibatalkan/gagal. */
export function sidikBatalkanGanti(): void {
  siapkan()
  try {
    jembatan()?.batalkanGanti()
  } catch {
    /* tidak ada jembatan */
  }
}

/** Hapus sandi tersimpan (matikan buka-biometrik). */
export function sidikHapus(): void {
  siapkan()
  try {
    jembatan()?.hapus()
  } catch {
    /* tidak ada jembatan - tidak ada yang perlu dihapus */
  }
}