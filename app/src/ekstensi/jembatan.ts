/**
 * Jembatan Tauri tiruan untuk jendela ekstensi.
 *
 * Popup ekstensi memuat bundel React aplikasi yang SAMA dengan jendela
 * desktop — tidak ada CSS atau tata letak yang digambar ulang di sini. Supaya
 * kode aplikasi tidak perlu tahu ia sedang berjalan di dalam ekstensi, modul
 * ini memasang `window.__TAURI_INTERNALS__` sebelum aplikasi diimpor. Semua
 * `invoke('...')` dari `jembatan.ts` lalu diteruskan ke aplikasi lewat
 * native messaging, dan aplikasi menjawab dari brankas yang sama.
 *
 * Yang diizinkan menjawab hanya daftar di `IZIN_EKSTENSI`
 * (`src-tauri/src/sambungan.rs`): baca isi brankas, buka/kunci, kode 2FA.
 * Perintah yang mengubah data ditolak di sisi Rust, bukan di sini — jadi
 * menambah jalan pintas di halaman ini tidak membuka celah.
 */

type Jawaban = { ok: boolean; data?: unknown; galat?: string }

/**
 * Jawaban cepat untuk perintah yang SUDAH dijawab cache daftar.
 *
 * Popup dibuka-tutup puluhan kali sehari. Tiap perintah ke host menyalakan
 * satu proses `simpul-host.exe`, dan itulah yang membuat popup terasa berat
 * dibanding Proton Pass. Untuk lima perintah baca yang hasilnya sudah
 * dikirim `background.js` di pesan `simpul-daftar-cache`, jawabannya diambil
 * dari memori — nol proses, nol jaringan.
 *
 * Isinya HANYA metadata daftar; sandi dan seed 2FA tidak pernah lewat sini.
 */
let cacheAwal: Record<string, unknown> | null = null
/** janji cache sedang diisi; perintah baca menunggunya dulu, bukan menyalakan host */
let cacheSiap: Promise<void> | null = null

/** perintah yang bisa dijawab dari cache daftar */
const PERINTAH_CACHE = new Set([
  'muat_awal',
  'daftar_item',
  'daftar_brankas',
  'status_vault',
  'daftar_gaya_brankas',
  'daftar_sampah',
])

function dariCache(perintah: string): unknown | undefined {
  if (!cacheAwal) return undefined
  switch (perintah) {
    case 'muat_awal':
      return cacheAwal
    case 'daftar_item':
      return cacheAwal.item
    case 'daftar_brankas':
      return cacheAwal.brankas
    case 'status_vault':
      return cacheAwal.status
    case 'daftar_gaya_brankas':
      return cacheAwal.gaya
    case 'daftar_sampah':
      return cacheAwal.sampah
    default:
      return undefined
  }
}

function kirim(perintah: string, args: Record<string, unknown>): Promise<unknown> {
  return new Promise((selesai, gagal) => {
    try {
      chrome.runtime.sendMessage({ sumber: 'simpul-perintah', perintah, args }, (jawab: Jawaban) => {
        if (chrome.runtime.lastError) {
          gagal(chrome.runtime.lastError.message ?? 'Ekstensi kehilangan koneksi.')
          return
        }
        if (!jawab) {
          gagal('Tidak ada jawaban dari SIMPUL.')
          return
        }
        if (!jawab.ok) {
          gagal(jawab.galat ?? 'Perintah gagal.')
          return
        }
        selesai(jawab.data)
      })
    } catch (e) {
      gagal(String(e))
    }
  })
}

/** Kanal peristiwa Tauri: aplikasi tidak memancarkan apa pun ke ekstensi. */
let urutCallback = 0

/**
 * Ambil cache daftar sekali, SEBELUM aplikasi memanggil perintah apa pun.
 *
 * Dipanggil `pasang.ts`. Kalau cache kosong atau kedaluwarsa, background yang
 * menjalankan `muat_awal` (satu proses host); popup berikutnya memakai
 * jawaban yang sama dari memori.
 */
export function isiCacheAwal(paksa = false): Promise<void> {
  const janji = new Promise<void>((selesai) => {
    try {
      chrome.runtime.sendMessage(
        { sumber: 'simpul-daftar-cache', paksa },
        (jawab: Record<string, unknown> | undefined) => {
          if (!chrome.runtime.lastError && jawab?.ok) cacheAwal = jawab
          selesai()
        },
      )
    } catch {
      selesai()
    }
  })
  cacheSiap = janji
  return janji
}

export function pasangJembatan() {
  const intern = {
    invoke(perintah: string, args: Record<string, unknown> = {}) {
      /* Plugin Tauri (event/window) tidak ada di dalam ekstensi. Dijawab
       * netral supaya pemanggilnya tidak melempar galat. */
      if (perintah.startsWith('plugin:')) {
        return Promise.resolve(0)
      }
      const cepat = dariCache(perintah)
      if (cepat !== undefined) return Promise.resolve(cepat)
      /*
       * Cache belum siap tapi perintahnya bisa dijawab cache: tunggu isinya
       * dulu. Kalau cache gagal, `dariCache` tetap kosong dan perintah
       * diteruskan ke host seperti biasa — tidak ada jalan buntu.
       */
      if (PERINTAH_CACHE.has(perintah) && cacheSiap) {
        return cacheSiap.then(() => dariCache(perintah) ?? kirim(perintah, args))
      }
      return kirim(perintah, args)
    },
    transformCallback(cb: unknown) {
      urutCallback += 1
      ;(window as unknown as Record<string, unknown>)[`_${urutCallback}`] = cb
      return urutCallback
    },
    unregisterCallback() {
      /* tidak ada yang perlu dilepas */
    },
    convertFileSrc(path: string) {
      return path
    },
    unregisterListener() {
      /* tidak ada pendengar yang terpasang */
    },
    /* `getCurrentWindow()` di @tauri-apps/api membaca ini saat modul dimuat.
     * Nilainya tidak dipakai di dalam popup (bilah jendela disembunyikan),
     * tetapi harus ada supaya modulnya tidak melempar. */
    metadata: {
      currentWindow: { label: 'ekstensi' },
      currentWebview: { windowLabel: 'ekstensi', label: 'ekstensi' },
    },
  }

  ;(window as unknown as Record<string, unknown>).__TAURI_INTERNALS__ = intern
  ;(window as unknown as Record<string, unknown>).__SIMPUL_EKSTENSI__ = true
}
