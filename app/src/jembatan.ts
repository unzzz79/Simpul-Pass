import { invoke } from '@tauri-apps/api/core'
import { t } from './lib/bahasa'
import { asersiDemo, buatDemo, registrasiDemo } from './lib/passkeyDemo'

export type Item = {
  id: string
  kategori: string
  judul: string
  email?: string | null
  sandi?: string | null
  domain: string[]
  catatan?: string | null
  tags: string[]
  /** node otomatis dari Rust: judul item lain yang memakai surel sama */
  nodes: string[]
  /** tautan buatan pemakai: judul item lain yang dihubungkan sendiri */
  tautan?: string[]
  totp?: string | null
  diubah: string
  dibuat: string
  ubah_kali: number
  semat: boolean
  /** dikecualikan dari penilaian Monitor (blacklist) */
  kecuali_monitor?: boolean
  brankas: string
  /** isian khusus per jenis item */
  tambahan: Record<string, string>
  /** ikon khusus (data URL); kosong = pakai favicon domain */
  ikon: string
}

export type Passkey = {
  id: string
  rp_id: string
  rp_nama: string
  user_id: string
  nama_pengguna: string
  nama_tampil: string
  kunci_publik: string
  kunci_privat: string
  hitungan: number
  dibuat: string
  terakhir: string
  cadangan: boolean
  perangkat?: string
  dibuat_pada?: string
}

export type Status = {
  ada_file: boolean
  terbuka: boolean
  lokasi: string
  jumlah: number
  id_brankas: string
  /** tanggal frasa pemulihan terakhir (YYYY-MM-DD); kosong = belum pernah */
  frasa_dibuat: string
}

export type Kode2fa = { kode: string; sisa: number }

export type BarisPratinjau = {
  indeks: number
  judul: string
  pengguna: string
  /** username terpisah saat email juga ada (ditampilkan di panel detail) */
  nama_pengguna?: string
  domain: string[]
  ada_totp: boolean
  duplikat: boolean
  /** judul+akun sama tetapi isi beda → ditawarkan untuk digabung */
  duplikat_beda?: boolean
  /** kategori tujuan: login, kartu, identitas, catatan */
  kategori: string
}

export type PratinjauImpor = {
  kolom: string[]
  baris: BarisPratinjau[]
  dilewati: number
  duplikat: number
  duplikat_beda?: number
}

export type HasilImpor = { masuk: number; digabung?: number; dilewati: number }

/** Ringkasan pemindahan item impor lama ke brankas asalnya. */
export type RingkasPindah = {
  total: number
  cocok: number
  tidak_cocok: number
  per_brankas: [string, number][]
  contoh_tidak: string[]
  uji: boolean
}
export type InfoCadangan = {
  format: string
  versi: number
  jumlah: number
  ada_pemulihan: boolean
  /** jumlah berkas lampiran di paket (0 untuk cadangan format lama) */
  lampiran?: number
}

/** true kalau UI berjalan di dalam Tauri (bukan browser biasa). */
export const DI_TAURI = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

/**
 * Berjalan di dalam popup ekstensi peramban (26 Des 2026).
 *
 * Dipasang `ekstensi/pasang.ts`. Dipakai untuk mematikan hal-hal yang hanya
 * masuk akal di jendela desktop selebar 1240px — terutama tampilan node.
 */
export const DI_EKSTENSI =
  typeof window !== 'undefined' && '__SIMPUL_EKSTENSI__' in window

/**
 * Apakah aplikasi diluncurkan dengan `--baru` (tombol + di popup ekstensi)?
 *
 * Sekali pakai: memanggilnya mengosongkan bendera, jadi jendela berikutnya
 * tidak ikut membuka formulir.
 */
export const mintaBukaBaru = () => invoke<boolean>('minta_buka_baru')

/**
 * Buka tautan di peramban.
 *
 * Di Android jembatan native `SimpulKeluar.bukaTautan` yang memanggil
 * Intent.ACTION_VIEW (Rust `buka_tautan` tidak punya cabang Android).
 * Di browser biasa (mode contoh) pakai tab baru.
 */
export const bukaTautan = (url: string) => {
  const j = (
    window as unknown as { SimpulKeluar?: { bukaTautan?: (u: string) => void } }
  ).SimpulKeluar
  if (j?.bukaTautan && /^https?:\/\//.test(url)) {
    j.bukaTautan(url)
    return Promise.resolve()
  }
  if (!DI_TAURI) {
    window.open(url, '_blank', 'noopener,noreferrer')
    return Promise.resolve()
  }
  return invoke<void>('buka_tautan', { url })
}

/**
 * Simpan lampiran ke folder Unduhan.
 *
 * Wajib lewat Rust: jendela Tauri memakai skema `tauri://` dan tidak punya
 * mesin unduh, jadi `<a download>` + `href="data:..."` tidak menulis apa pun.
 */
export const simpanLampiran = (nama: string, isiB64: string) =>
  invoke<string>('simpan_lampiran', { nama, isiB64 })

/**
 * Buka lampiran di jendela terpisah yang bisa dipindah ke mana saja.
 *
 * Jendela dibuat Rust karena pembuatan jendela butuh izin `core:window` yang
 * tidak diberikan ke halaman. Isi berkas tidak ikut lewat URL; jendela baru
 * memanggil `bacaLampiran` sendiri dengan id yang sama.
 */
export const bukaPratinjauLampiran = (id: string, nama: string, tipe: string) =>
  invoke<void>('buka_pratinjau_lampiran', { id, nama, tipe })

/** Lampiran mana yang harus ditampilkan jendela ini (null di jendela utama). */
export const infoPratinjau = () =>
  invoke<{ id: string; nama: string; tipe: string } | null>('info_pratinjau')

export const statusVault = () => invoke<Status>('status_vault')

/** memeriksa kunci master tanpa mengubah status brankas */
export const periksaKunci = (password: string) => invoke<boolean>('periksa_kunci', { password })
export const buatVault = (password: string) => invoke<Status>('buat_vault', { password })

export type HasilBuat = { status: Status; frasa: string }

/** Buat brankas sekaligus frasa pemulihan 12 atau 24 kata. */
export const buatVaultFrasa = (password: string, jumlahKata: number) =>
  invoke<HasilBuat>('buat_vault_frasa', { password, jumlahKata })

/** Buka brankas dengan frasa pemulihan. */
export const pulihkanVault = (frasa: string) => invoke<Status>('pulihkan_vault', { frasa })

/** pulihkan dengan frasa sekaligus memasang kunci master baru */
export const pulihkanGantiKunci = (frasa: string, kunciBaru: string) =>
  invoke<Status>('pulihkan_vault_ganti_kunci', { frasa, kunciBaru })

/** Buat frasa acak tanpa menyentuh brankas. */
export const buatFrasa = (jumlahKata: number) => invoke<string>('buat_frasa', { jumlahKata })

/** Periksa frasa; melempar galat bila jumlah kata atau katanya salah. */
export const periksaFrasa = (frasa: string) => invoke<string[]>('periksa_frasa', { frasa })

/** benar-benar cocok dengan brankas ini? (beda dari periksaFrasa yang cuma ejaan) */
export const cocokkanFrasa = (frasa: string) => invoke<boolean>('cocokkan_frasa', { frasa })

/** Ganti frasa pemulihan brankas yang sedang terbuka. */
export const gantiFrasa = (frasa: string) => invoke<void>('ganti_frasa', { frasa })
export const bukaVault = (password: string) => invoke<Status>('buka_vault', { password })
export const kunciVault = () => invoke<void>('kunci_vault')
export const daftarItem = () => invoke<Item[]>('daftar_item')

/**
 * Semua isi brankas dalam satu perintah — hanya untuk jendela ekstensi.
 *
 * Dipakai `muatAwal()` di `useVault`. Lihat `muat_awal` di `sambungan.rs`:
 * satu perintah = satu proses host, bukan lima.
 */
export type MuatAwal = {
  item: Item[]
  brankas: string[]
  status: StatusVault
  gaya: Record<string, Gaya>
  sampah: ItemSampah[]
}

export const muatAwal = () => invoke<MuatAwal>('muat_awal')
export const tambahItem = (item: Item) => invoke<string>('tambah_item', { item })
export const ubahItem = (id: string, item: Item) => invoke<void>('ubah_item', { id, item })
export const hapusItem = (id: string) => invoke<void>('hapus_item', { id })

export type ItemSampah = { item: Item; dibuang: string }

/** Isi Sampah. */
export const daftarSampah = () => invoke<ItemSampah[]>('daftar_sampah')
export const pulihkanItem = (id: string) => invoke<void>('pulihkan_item', { id })
export const hapusPermanen = (id: string) => invoke<void>('hapus_permanen', { id })
export const gantiSandi = (lama: string, baru: string) =>
  invoke<void>('ganti_sandi', { lama, baru })
export const kode2fa = (seed: string) => invoke<Kode2fa>('kode_2fa', { seed })

/** Baca teks CSV dan bandingkan dengan isi brankas, tanpa menyimpan apa pun. */
export const pratinjauImpor = (teks: string) =>
  invoke<PratinjauImpor>('pratinjau_impor', { teks })

/**
 * Pindahkan item lama bertanda "impor" yang belum punya brankas ke brankas
 * asal menurut berkas CSV. `uji` hanya menghitung.
 */
export const pindahkanImpor = (teks: string, uji: boolean) =>
  invoke<RingkasPindah>('pindahkan_impor', { teks, uji })

/** Masukkan baris terpilih. Item masuk tanpa brankas → tampil di "Semua item". */
export const jalankanImpor = (teks: string, pilih: number[]) =>
  invoke<HasilImpor>('jalankan_impor', { teks, pilih })
export const cadangkanVault = () => invoke<string>('cadangkan_vault')

/** Nama + isi base64 berkas brankas untuk jembatan cadangan Android. */
export type CadanganSiap = { nama: string; isi: string }
export const siapkanCadangan = () => invoke<CadanganSiap>('siapkan_cadangan')

/** Nama + jalur berkas paket cadangan sementara di folder cache aplikasi. */
export type CadanganBerkas = { nama: string; path: string }
export const siapkanCadanganBerkas = () =>
  invoke<CadanganBerkas>('siapkan_cadangan_berkas')

declare global {
  interface Window {
    /** jembatan Android (MainActivity.kt): menulis cadangan ke Download */
    SimpulCadangan?: {
      simpan(nama: string, isiBase64: string): string
      /** salin berkas sementara ke Download tanpa lewat base64 (isi besar) */
      simpanBerkas?(nama: string, path: string): string
    }
  }
}

/** Baca amplop cadangan tanpa membuka isinya. */
export const periksaCadangan = (teks: string) =>
  invoke<InfoCadangan>('periksa_cadangan', { teks })

/** Ganti brankas sekarang dengan isi cadangan (berkas lama disimpan). */
export const pulihkanCadangan = (teks: string, password: string) =>
  invoke<Status>('pulihkan_cadangan', { teks, password })
export const hapusVault = () => invoke<void>('hapus_vault')
export const daftarBrankas = () => invoke<string[]>('daftar_brankas')
export const buatBrankas = (nama: string, ikon = 'kerja', warna = '#2563EB') =>
  invoke<string[]>('buat_brankas', { nama, ikon, warna })

export type Gaya = { ikon: string; warna: string }

/** Rupa tiap brankas: ikon + warna. Brankas tanpa gaya tidak ada di peta. */
export const daftarGayaBrankas = () => invoke<Record<string, Gaya>>('daftar_gaya_brankas')
export const ubahGayaBrankas = (nama: string, ikon: string, warna: string) =>
  invoke<void>('ubah_gaya_brankas', { nama, ikon, warna })

/** Ganti nama/ikon/warna brankas; item di dalamnya ikut pindah nama. */
export const ubahBrankas = (lama: string, baru: string, ikon: string, warna: string) =>
  invoke<string[]>('ubah_brankas', { lama, baru, ikon, warna })

/** Hapus brankas — ditolak Rust kalau masih berisi item. */
export const hapusBrankas = (nama: string) => invoke<string[]>('hapus_brankas', { nama })

/**
 * Terjemahkan galat dari inti Rust menjadi kalimat berbahasa antarmuka.
 *
 * Rust tidak tahu bahasa yang dipakai pemakai, jadi semua pesannya Bahasa
 * Indonesia. Pemetaan dilakukan di sini, satu kali, supaya bahasa galat selalu
 * sama dengan bahasa antarmuka.
 */
export function pesanError(e: unknown): string {
  const teks = typeof e === 'string' ? e : e instanceof Error ? e.message : String(e)

  if (teks.includes('password salah atau vault rusak')) return t('galat.sandi')
  if (
    teks.includes('kata tidak dikenal') ||
    teks.includes('serialisasi gagal') ||
    teks.includes('frasa pemulihan tidak cocok')
  )
    return t('galat.frasa.cocok')
  if (teks.includes('frasa harus') || teks.includes('frasa pemulihan harus'))
    return t('galat.frasa.jumlah')
  if (teks.includes('vault belum ada')) return t('galat.belum.ada')
  if (teks.includes('vault terkunci')) return t('galat.terkunci')
  if (teks.includes('judul tidak boleh kosong')) return t('galat.judul')
  if (teks.includes('seed 2FA kosong')) return t('galat.seed.kosong')
  if (teks.includes('karakter tidak sah')) return t('galat.seed.karakter')
  if (teks.includes('seed 2FA')) return t('galat.seed')

  // pesan tak dikenal: jangan tampilkan teks Rust mentah ke pemakai
  return teks.startsWith('simpul:') ? t('galat.umum') : teks
}

export function itemKosong(kategori: string, brankas = ''): Item {
  return {
    id: '',
    kategori,
    judul: '',
    email: '',
    sandi: '',
    domain: [],
    catatan: '',
    tags: [],
    nodes: [],
    totp: '',
    diubah: '',
    dibuat: '',
    ubah_kali: 0,
    semat: false,
    brankas,
    tambahan: {},
    ikon: '',
  }
}

/**
 * Lampiran disimpan sebagai berkas terenkripsi terpisah, bukan di dalam item.
 * UI tetap memakai data URL: dibuat saat dibaca, tidak pernah disimpan.
 */
export type LampiranMeta = {
  id: string
  nama: string
  tipe: string
  ukuran: number
  kecil?: boolean
}

export async function tambahLampiran(
  itemId: string,
  nama: string,
  dataUrl: string,
  kecilUrl?: string,
): Promise<LampiranMeta> {
  if (!DI_TAURI) {
    return { id: String(Date.now()), nama, tipe: '', ukuran: 0, kecil: !!kecilUrl }
  }
  return invoke<LampiranMeta>('tambah_lampiran', {
    itemId,
    nama,
    dataUrl,
    kecilUrl: kecilUrl ?? null,
  })
}

export async function bacaLampiran(id: string): Promise<string> {
  if (!DI_TAURI) return ''
  return invoke<string>('baca_lampiran', { id })
}

export async function bacaLampiranKecil(id: string): Promise<string> {
  if (!DI_TAURI) return ''
  return invoke<string>('baca_lampiran_kecil', { id })
}

export async function hapusLampiran(itemId: string, id: string): Promise<void> {
  if (!DI_TAURI) return
  await invoke('hapus_lampiran', { itemId, id })
}

/* ---------- Passkey (WebAuthn) — 23 Des 2026 ---------- */

/** Buat kredensial passkey ES256 baru; hasilnya JSON `Passkey` (simpan di vault). */
export async function passkeyBuat(opsi: {
  rp_id: string
  rp_nama?: string
  user_id?: string
  nama_pengguna?: string
  nama_tampil?: string
  cadangan?: boolean
  hari?: string
  perangkat?: string
  dibuat_pada?: string
}): Promise<Passkey> {
  if (!DI_TAURI) return buatDemo(opsi)
  return JSON.parse(
    await invoke<string>('passkey_buat', {
      opsi: {
        rp_id: opsi.rp_id,
        rp_nama: opsi.rp_nama ?? '',
        user_id: opsi.user_id ?? '',
        nama_pengguna: opsi.nama_pengguna ?? '',
        nama_tampil: opsi.nama_tampil ?? '',
        cadangan: opsi.cadangan ?? false,
        hari: opsi.hari ?? '',
        perangkat: opsi.perangkat ?? '',
        dibuat_pada: opsi.dibuat_pada ?? '',
      },
    }),
  )
}

/** Jawaban pendaftaran (`webauthn.create`) siap dikirim ke situs. */
export async function passkeyRegistrasi(
  passkey: Passkey,
  clientDataJSON: string,
): Promise<string> {
  if (!DI_TAURI) return registrasiDemo(passkey, clientDataJSON)
  return invoke<string>('passkey_registrasi', {
    passkey: JSON.stringify(passkey),
    clientDataJson: clientDataJSON,
  })
}

/** Jawaban login (`webauthn.get`) + kredensial dengan signCount naik. */
export async function passkeyAsersi(
  passkey: Passkey,
  clientDataJSON: string,
  clientDataHash?: string,
): Promise<{ respons: string; passkey: string }> {
  if (!DI_TAURI) return asersiDemo(passkey, clientDataJSON, clientDataHash)
  return invoke('passkey_asersi', {
    passkey: JSON.stringify(passkey),
    clientDataJson: clientDataJSON,
    clientDataHash: clientDataHash ?? null,
  })
}

/**
 * Jawaban atas permintaan passkey dari peramban (desktop).
 *
 * Rust menitipkan permintaan lewat peristiwa `passkey-minta` berisi `id`;
 * setelah pemakai memutuskan, antarmuka memanggil ini supaya jawabannya
 * diteruskan ke ekstensi (atau galat bila ditolak/gagal).
 */
export async function passkeyJawab(
  id: number,
  ok: boolean,
  respons: string,
  galat: string,
): Promise<void> {
  if (!DI_TAURI) return
  await invoke<void>('passkey_jawab', { id, ok, respons, galat })
}
