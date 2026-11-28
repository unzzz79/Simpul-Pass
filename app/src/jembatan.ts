import { invoke } from '@tauri-apps/api/core'

export type Item = {
  id: string
  kategori: string
  judul: string
  email?: string | null
  sandi?: string | null
  domain: string[]
  catatan?: string | null
  tags: string[]
  totp?: string | null
  diubah: string
}

export type Status = {
  ada_file: boolean
  terbuka: boolean
  lokasi: string
  jumlah: number
}

export type Kode2fa = { kode: string; sisa: number }

/** true kalau UI berjalan di dalam Tauri (bukan browser biasa). */
export const DI_TAURI = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export const statusVault = () => invoke<Status>('status_vault')
export const buatVault = (password: string) => invoke<Status>('buat_vault', { password })
export const bukaVault = (password: string) => invoke<Status>('buka_vault', { password })
export const kunciVault = () => invoke<void>('kunci_vault')
export const daftarItem = () => invoke<Item[]>('daftar_item')
export const tambahItem = (item: Item) => invoke<string>('tambah_item', { item })
export const hapusItem = (id: string) => invoke<void>('hapus_item', { id })
export const gantiSandi = (lama: string, baru: string) =>
  invoke<void>('ganti_sandi', { lama, baru })
export const kode2fa = (seed: string) => invoke<Kode2fa>('kode_2fa', { seed })

/** Ubah pesan error Rust menjadi kalimat yang bisa dibaca pemakai. */
export function pesanError(e: unknown): string {
  const teks = typeof e === 'string' ? e : e instanceof Error ? e.message : String(e)
  if (teks.includes('password salah atau vault rusak')) {
    return 'Kata sandi salah. Coba lagi.'
  }
  if (teks.includes('vault belum ada')) return 'Belum ada vault di perangkat ini.'
  if (teks.includes('vault terkunci')) return 'Vault terkunci. Buka dulu dengan kata sandi.'
  return teks
}