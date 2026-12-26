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

export function pasangJembatan() {
  const intern = {
    invoke(perintah: string, args: Record<string, unknown> = {}) {
      /* Plugin Tauri (event/window) tidak ada di dalam ekstensi. Dijawab
       * netral supaya pemanggilnya tidak melempar galat. */
      if (perintah.startsWith('plugin:')) {
        return Promise.resolve(0)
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
