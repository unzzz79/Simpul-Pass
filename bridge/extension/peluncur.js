/**
 * Peluncur jendela SIMPUL berukuran penuh.
 *
 * Popup toolbar Chromium dibatasi 800x600, sedangkan jendela ini butuh 865px
 * supaya tata letaknya sama dengan jendela desktop terkecil. Karena batas itu
 * tidak bisa dinaikkan, klik ikon tidak menampilkan apa pun: peluncur ini
 * membuka jendela tersendiri 865x580, memusatkannya, lalu menutup popup.
 *
 * Kalau jendelanya sudah terbuka, jendela itu yang difokuskan.
 */

const LEBAR = 865
const TINGGI = 580

async function buka() {
  const url = chrome.runtime.getURL('aplikasi/ekstensi.html')
  const semua = await chrome.windows.getAll({ populate: true })
  for (const w of semua) {
    for (const t of w.tabs ?? []) {
      if (t.url === url && w.id != null) {
        await chrome.windows.update(w.id, { focused: true })
        window.close()
        return
      }
    }
  }
  const induk = await chrome.windows.getLastFocused()
  const kiri = Math.max(0, Math.round((induk.left ?? 0) + ((induk.width ?? 1280) - LEBAR) / 2))
  const atas = Math.max(0, Math.round((induk.top ?? 0) + ((induk.height ?? 800) - TINGGI) / 2))
  await chrome.windows.create({
    url,
    type: 'popup',
    width: LEBAR,
    height: TINGGI,
    left: kiri,
    top: atas,
    focused: true,
  })
  window.close()
}

buka()
