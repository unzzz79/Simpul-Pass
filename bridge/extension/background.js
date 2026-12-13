/**
 * Jembatan antara content script dan aplikasi SIMPUL.
 *
 * Peramban MV3 mematikan service worker saat menganggur, jadi setiap pesan
 * membuat koneksi native baru. Itu memang disengaja: `sendNativeMessage`
 * menutup proses host setiap kali, sehingga host tidak pernah menyimpan
 * token atau sandi di memori lebih lama dari satu permintaan.
 */

const HOST = 'id.simpul.jembatan'

chrome.runtime.onMessage.addListener((pesan, _pengirim, balas) => {
  if (!pesan) return false

  /* Popup minta aplikasi dibuka (brankas terkunci atau aplikasi mati). */
  if (pesan.sumber === 'simpul-buka-app' || pesan.sumber === 'simpul-buat-item') {
    // host yang menjalankan aplikasi: ekstensi tidak punya API untuk itu
    const aksi = pesan.sumber === 'simpul-buat-item' ? 'buat' : 'buka'
    chrome.runtime.sendNativeMessage(HOST, { aksi }, (jawaban) => {
      if (chrome.runtime.lastError) {
        balas({ ok: false, galat: chrome.runtime.lastError.message })
        return
      }
      balas(jawaban ?? { ok: false, galat: 'Tidak ada jawaban.' })
    })
    return true
  }

  if (pesan.sumber !== 'simpul-isi') return false

  chrome.runtime.sendNativeMessage(HOST, pesan.isi, (jawaban) => {
    if (chrome.runtime.lastError) {
      balas({ ok: false, galat: chrome.runtime.lastError.message })
      return
    }
    balas(jawaban ?? { ok: false, galat: 'Tidak ada jawaban dari SIMPUL.' })
  })

  // balasan asinkron
  return true
})