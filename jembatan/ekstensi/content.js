/**
 * Isi otomatis SIMPUL di halaman web.
 *
 * Aturan yang dipegang:
 * 1. Tidak pernah mengisi tanpa klik. Ikon dipasang di kolom sandi DAN di kolom
 *    nama pengguna/email, pemakai yang memutuskan.
 * 2. Tidak pernah mengirim sandi ke halaman lain. Domain dikirim lebih dulu,
 *    aplikasi memutuskan akun mana yang cocok.
 * 3. Semua UI di dalam shadow DOM supaya CSS situs tidak merusak tampilannya.
 */

const SUMBER = 'simpul-isi'
const JEDA_PINDAI = 600

/** Kolom -> tombolnya, supaya tidak dobel dan bisa diposisikan ulang.
 *  Map (bukan WeakMap) karena entri perlu ditelusuri saat menggulir dan saat
 *  membuang ikon yang kolomnya sudah hilang; WeakMap tidak bisa diiterasi. */
const ikonKolom = new Map()
let timerPindai = null

/* ------------------------------------------------------------------ */
/* Komunikasi                                                          */
/* ------------------------------------------------------------------ */

function tanya(isi) {
  return new Promise((selesai) => {
    try {
      chrome.runtime.sendMessage({ sumber: SUMBER, isi }, (jawaban) => {
        if (chrome.runtime.lastError) {
          selesai({ ok: false, galat: 'Ekstensi tidak bisa menghubungi SIMPUL.' })
          return
        }
        selesai(jawaban ?? { ok: false, galat: 'Tidak ada jawaban.' })
      })
    } catch {
      selesai({ ok: false, galat: 'Ekstensi kehilangan koneksi.' })
    }
  })
}

/* ------------------------------------------------------------------ */
/* Mencari kolom                                                       */
/* ------------------------------------------------------------------ */

function terlihat(el) {
  if (!el || !el.isConnected) return false
  const r = el.getBoundingClientRect()
  if (r.width < 40 || r.height < 14) return false
  const gaya = getComputedStyle(el)
  return gaya.visibility !== 'hidden' && gaya.display !== 'none' && Number(gaya.opacity) > 0.1
}

const siap = (el) => terlihat(el) && !el.disabled && !el.readOnly

function kolomSandi() {
  return [...document.querySelectorAll('input[type="password"]')].filter(siap)
}

/** Kolom nama pengguna: kandidat terdekat sebelum kolom sandi di form yang sama. */
function kolomPengguna(sandi) {
  const lingkup = sandi.form ?? document
  const kandidat = [...lingkup.querySelectorAll(
    'input[type="email"], input[type="text"], input[type="tel"], input:not([type])',
  )].filter(siap)

  const sebelum = kandidat.filter(
    (el) => el.compareDocumentPosition(sandi) & Node.DOCUMENT_POSITION_FOLLOWING,
  )
  const daftar = sebelum.length ? sebelum : kandidat
  if (!daftar.length) return null

  const email = daftar.filter((el) => el.type === 'email')
  return email.length ? email[email.length - 1] : daftar[daftar.length - 1]
}

/** Kolom yang jelas untuk nama pengguna/email, walau kolom sandi belum muncul. */
function kolomPenggunaSendiri() {
  const penanda = [
    'input[type="email"]',
    'input[autocomplete="username"]',
    'input[autocomplete="email"]',
    'input[name*="email" i]',
    'input[id*="email" i]',
    'input[name*="user" i]',
    'input[id*="user" i]',
    'input[name*="login" i]',
    'input[id*="login" i]',
  ]
  const hasil = []
  for (const pola of penanda) {
    for (const el of document.querySelectorAll(pola)) {
      if (siap(el) && !hasil.includes(el)) hasil.push(el)
    }
  }
  return hasil
}

/** Kolom kode 2FA, dipakai setelah sandi terisi. */
function kolomOtp() {
  const penanda = [
    'input[autocomplete="one-time-code"]',
    'input[name*="otp" i]',
    'input[id*="otp" i]',
    'input[name*="code" i]',
    'input[inputmode="numeric"]',
  ]
  for (const pola of penanda) {
    const el = [...document.querySelectorAll(pola)].find(siap)
    if (el) return el
  }
  return null
}

/* ------------------------------------------------------------------ */
/* Mengisi nilai (React, Vue, dan situs biasa)                         */
/* ------------------------------------------------------------------ */

function isiNilai(el, nilai) {
  if (!el || nilai == null) return
  const proto = el instanceof HTMLTextAreaElement
    ? HTMLTextAreaElement.prototype
    : HTMLInputElement.prototype
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set

  el.focus({ preventScroll: true })
  if (setter) setter.call(el, nilai)
  else el.value = nilai

  el.dispatchEvent(new Event('input', { bubbles: true }))
  el.dispatchEvent(new Event('change', { bubbles: true }))
}

/* ------------------------------------------------------------------ */
/* UI di shadow DOM                                                    */
/* ------------------------------------------------------------------ */

const GAYA = `
  :host { all: initial; }
  .simpul-ikon {
    position: fixed; z-index: 2147483646; pointer-events: auto;
    width: 24px; height: 24px; padding: 2px;
    display: grid; place-items: center;
    border: 0; border-radius: 6px;
    background: transparent;
    cursor: pointer;
    filter: drop-shadow(0 1px 2px rgba(15,23,42,.28));
    transition: transform .12s ease, filter .12s ease;
  }
  .simpul-ikon:hover { transform: scale(1.1); filter: drop-shadow(0 2px 4px rgba(15,23,42,.4)); }
  .simpul-ikon[data-sibuk="1"] { opacity: .5; cursor: progress; }
  .simpul-ikon svg { width: 20px; height: 20px; display: block; }
  .simpul-panel {
    position: fixed; z-index: 2147483647; pointer-events: auto;
    min-width: 232px; max-width: 320px; padding: 6px;
    border: 1px solid #e2e8f0; border-radius: 12px;
    background: #ffffff; color: #111827;
    box-shadow: 0 12px 28px -6px rgba(15,23,42,.35);
    font: 13px/1.4 system-ui, -apple-system, "Segoe UI", sans-serif;
  }
  .simpul-judul { padding: 6px 8px 4px; font-size: 11px; font-weight: 600;
    letter-spacing: .04em; text-transform: uppercase; color: #6b7280; }
  .simpul-akun {
    display: flex; flex-direction: column; gap: 1px; width: 100%;
    padding: 7px 8px; border: 0; border-radius: 8px; background: transparent;
    text-align: left; cursor: pointer; font: inherit; color: inherit;
  }
  .simpul-akun:hover { background: #eff6ff; }
  .simpul-akun b { font-weight: 600; }
  .simpul-akun span { font-size: 11.5px; color: #6b7280; }
  .simpul-pesan { padding: 9px 8px; color: #6b7280; }
  .simpul-galat { padding: 9px 8px; color: #b91c1c; }
`

const tuan = document.createElement('div')
// wadah nol-ukuran: anak-anaknya position: fixed, jadi tampil di atas halaman
// tanpa memakan tempat. pointer-events: none supaya klik situs tidak terhalang.
tuan.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;overflow:visible;pointer-events:none;'
tuan.attachShadow({ mode: 'open' }).innerHTML = `<style>${GAYA}</style>`
document.documentElement.appendChild(tuan)
const akar = tuan.shadowRoot

/* Logo SIMPUL, disisipkan langsung supaya tidak butuh web_accessible_resources */
const IKON = `<svg width="16" height="16" viewBox="0 0 1024 1024" aria-hidden="true"><path fill="#1d3798" d="M686.82,536.76l114.76,114.76-150.09,150.09-24.73,24.77-100.55,100.55-13.76,13.76-.45.41v.04c-8.8,8.23-18.1,15.93-27.84,23.05-50.28,36.89-112.3,58.67-179.4,58.67C137.06,1022.85,1.14,886.92,1.14,719.23c0-67.1,21.78-129.13,58.67-179.4l117.58,117.58c-9.09,18.67-14.17,39.63-14.17,61.82,0,78.2,63.38,141.53,141.53,141.53,22.15,0,43.11-5.08,61.78-14.17,11.14-5.4,21.45-12.24,30.71-20.22v-.04l.12-.08c5.32-4.59,10.28-9.54,14.82-14.86l13.67-13.67,110.87-110.87,57.97-57.97,34.14-34.14,57.97-57.97Z"/><path fill="#2a54db" d="M536.76,337.18l114.76-114.76,150.09,150.09,24.77,24.73,100.55,100.55,13.76,13.76.41.45h.04c8.23,8.8,15.93,18.1,23.05,27.84,36.89,50.28,58.67,112.3,58.67,179.4,0,167.69-135.92,303.62-303.62,303.62-67.1,0-129.13-21.78-179.4-58.67l117.58-117.58c18.67,9.09,39.63,14.17,61.82,14.17,78.2,0,141.53-63.38,141.53-141.53,0-22.15-5.08-43.11-14.17-61.78-5.4-11.14-12.24-21.45-20.22-30.71h-.04l-.08-.12c-4.59-5.32-9.54-10.28-14.86-14.82l-13.67-13.67-110.87-110.87-57.97-57.97-34.14-34.14-57.97-57.97Z"/><path fill="#5cc5fc" d="M337.18,487.24l-114.76-114.76,150.09-150.09,24.73-24.77,100.55-100.55,13.76-13.76.45-.41v-.04c8.8-8.23,18.1-15.93,27.84-23.05C590.11,22.93,652.14,1.15,719.24,1.15c167.69,0,303.62,135.92,303.62,303.62,0,67.1-21.78,129.13-58.67,179.4l-117.58-117.58c9.09-18.67,14.17-39.63,14.17-61.82,0-78.2-63.38-141.53-141.53-141.53-22.15,0-43.11,5.08-61.78,14.17-11.14,5.4-21.45,12.24-30.71,20.22v.04l-.12.08c-5.32,4.59-10.28,9.54-14.82,14.86l-13.67,13.67-110.87,110.87-57.97,57.97-34.14,34.14-57.97,57.97Z"/><path fill="#318df1" d="M487.24,686.82l-114.76,114.76-150.09-150.09-24.77-24.73-100.55-100.55-13.76-13.76-.41-.45h-.04c-8.23-8.8-15.93-18.1-23.05-27.84C22.93,433.89,1.15,371.86,1.15,304.76,1.15,137.06,137.08,1.14,304.77,1.14c67.1,0,129.13,21.78,179.4,58.67l-117.58,117.58c-18.67-9.09-39.63-14.17-61.82-14.17-78.2,0-141.53,63.38-141.53,141.53,0,22.15,5.08,43.11,14.17,61.78,5.4,11.14,12.24,21.45,20.22,30.71h.04l.08.12c4.59,5.32,9.54,10.28,14.86,14.82l13.67,13.67,110.87,110.87,57.97,57.97,34.14,34.14,57.97,57.97Z"/></svg>`

/**
 * konteks: { sandi: <input|null>, pengguna: <input|null> }
 * Ikon boleh dipasang di kolom sandi, di kolom nama pengguna, atau di keduanya.
 */
function pasangIkon(konteks, jangkar) {
  const b = document.createElement('button')
  b.className = 'simpul-ikon'
  b.type = 'button'
  b.title = konteks.sandi ? 'Isi dari SIMPUL' : 'Isi nama pengguna dari SIMPUL'
  b.setAttribute('aria-label', b.title)
  b.innerHTML = IKON
  b.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    buka(b, konteks)
  })
  akar.appendChild(b)
  ikonKolom.set(jangkar, b)
  return b
}

/** Tempelkan ikon tepat di dalam tepi kanan kolom. */
function posisikan(ikon, kolom) {
  if (!ikon || !kolom || !kolom.isConnected) return
  const r = kolom.getBoundingClientRect()
  if (r.width < 40 || r.bottom < 0 || r.top > innerHeight) {
    ikon.style.display = 'none'
    return
  }
  ikon.style.display = 'grid'
  ikon.style.top = `${Math.round(r.top + (r.height - 24) / 2)}px`
  ikon.style.left = `${Math.round(r.right - 24 - 4)}px`
}

function tutupPanel() {
  akar.querySelectorAll('.simpul-panel').forEach((p) => p.remove())
}

function posisikanPanel(panel, ikon) {
  const r = ikon.getBoundingClientRect()
  panel.style.left = `${Math.max(8, Math.round(r.right - 232))}px`
  panel.style.top = `${Math.round(r.bottom + 6)}px`
}

async function buka(ikon, konteks) {
  if (ikon.dataset.sibuk === '1') return
  tutupPanel()
  ikon.dataset.sibuk = '1'

  const jawab = await tanya({ aksi: 'cari', domain: location.hostname })
  ikon.dataset.sibuk = '0'

  const panel = document.createElement('div')
  panel.className = 'simpul-panel'

  if (!jawab.ok) {
    const pesan = jawab.galat ?? 'Gagal menghubungi SIMPUL.'
    const p = document.createElement('div')
    p.className = 'simpul-galat'
    p.textContent = pesan === 'brankas terkunci'
      ? 'Brankas SIMPUL terkunci. Buka kuncinya dulu di aplikasi.'
      : pesan
    panel.appendChild(p)
    akar.appendChild(panel)
    posisikanPanel(panel, ikon)
    return
  }

  const daftar = jawab.data?.item ?? []
  if (!daftar.length) {
    const p = document.createElement('div')
    p.className = 'simpul-pesan'
    const situs = location.hostname || 'halaman ini'
    p.textContent = `Tidak ada akun untuk ${situs}.`
    panel.appendChild(p)
    akar.appendChild(panel)
    posisikanPanel(panel, ikon)
    return
  }

  if (daftar.length > 1) {
    const judul = document.createElement('div')
    judul.className = 'simpul-judul'
    judul.textContent = 'Pilih akun'
    panel.appendChild(judul)
  }

  daftar.forEach((akun) => {
    const b = document.createElement('button')
    b.className = 'simpul-akun'
    b.type = 'button'
    const nama = document.createElement('b')
    nama.textContent = akun.judul || akun.domain || 'Tanpa judul'
    const ket = document.createElement('span')
    ket.textContent = akun.pengguna || 'tanpa nama pengguna'
    if (akun.cocok === 'keluarga' && akun.domain) {
      // domain item berbeda dari situs ini, tetapi masih satu merek
      ket.textContent += ` · ${akun.domain}`
    }
    b.append(nama, ket)
    b.addEventListener('click', () => {
      tutupPanel()
      pakai(akun.id, konteks, ikon)
    })
    panel.appendChild(b)
  })

  akar.appendChild(panel)
  posisikanPanel(panel, ikon)
}

async function pakai(id, konteks, ikon) {
  ikon.dataset.sibuk = '1'
  const jawab = await tanya({ aksi: 'isi', id })
  ikon.dataset.sibuk = '0'
  if (!jawab.ok) {
    console.warn('[SIMPUL]', jawab.galat)
    return
  }
  const { pengguna, sandi, kode } = jawab.data ?? {}

  const kolomNama = konteks.pengguna ?? (konteks.sandi ? kolomPengguna(konteks.sandi) : null)
  if (kolomNama && pengguna) isiNilai(kolomNama, pengguna)
  if (konteks.sandi && sandi) isiNilai(konteks.sandi, sandi)
  if (kode) {
    const otp = kolomOtp()
    if (otp && otp !== kolomNama && otp !== konteks.sandi) isiNilai(otp, kode)
  }
}

/* ------------------------------------------------------------------ */
/* Pemasangan dan pemeliharaan                                         */
/* ------------------------------------------------------------------ */

function pindai() {
  const ditangani = new Set()

  /*
   * Sisa dari pemindaian sebelumnya: ikon yang kolomnya masih ada tetapi sudah
   * punya entri baru. Tanpa ini, satu kolom bisa menumpuk dua ikon setelah
   * ekstensi dimuat ulang (bug yang terlihat di kolom email Apple).
   */
  for (const ikon of [...akar.querySelectorAll('.simpul-ikon')]) {
    const dipakai = [...ikonKolom.values()].includes(ikon)
    if (!dipakai) ikon.remove()
  }

  // 1. pasangan sandi + nama pengguna: ikon di kedua kolom
  for (const sandi of kolomSandi()) {
    const pengguna = kolomPengguna(sandi) ?? null
    const konteks = { sandi, pengguna }

    if (!ikonKolom.has(sandi)) pasangIkon(konteks, sandi)
    posisikan(ikonKolom.get(sandi), sandi)
    ditangani.add(sandi)

    if (pengguna) {
      if (!ikonKolom.has(pengguna)) pasangIkon(konteks, pengguna)
      posisikan(ikonKolom.get(pengguna), pengguna)
      ditangani.add(pengguna)
    }
  }

  /*
   * 2. kolom email/nama pengguna yang berdiri sendiri, mis. langkah pertama
   *    sebelum kolom sandi muncul.
   *
   *    Sebagian situs (Apple, beberapa bank) menaruh DUA input email yang
   *    bertumpuk di tempat yang sama: satu asli, satu untuk efek label
   *    melayang. Keduanya lolos filter, jadi tanpa pemeriksaan tumpang-tindih
   *    pemakai melihat dua ikon di satu kolom.
   */
  const kotakTerpakai = [...ditangani]
    .map((el) => el.getBoundingClientRect())
    .filter((r) => r.width > 0)

  const bertumpuk = (a, b) => {
    const kiri = Math.max(a.left, b.left)
    const kanan = Math.min(a.right, b.right)
    const atas = Math.max(a.top, b.top)
    const bawah = Math.min(a.bottom, b.bottom)
    if (kanan <= kiri || bawah <= atas) return false
    const irisan = (kanan - kiri) * (bawah - atas)
    const kecil = Math.min(a.width * a.height, b.width * b.height)
    return kecil > 0 && irisan / kecil > 0.5
  }

  for (const el of kolomPenggunaSendiri()) {
    if (ditangani.has(el) || ikonKolom.has(el)) continue
    const r = el.getBoundingClientRect()
    if (kotakTerpakai.some((lain) => bertumpuk(r, lain))) continue
    pasangIkon({ sandi: null, pengguna: el }, el)
    posisikan(ikonKolom.get(el), el)
    kotakTerpakai.push(r)
  }

  // 3. buang ikon yang kolomnya sudah hilang dari halaman
  for (const [kolom, ikon] of [...ikonKolom]) {
    if (kolom.isConnected) continue
    if (ikon.isConnected) ikon.remove()
    ikonKolom.delete(kolom)
  }

  // 4. jaring kedua: dua ikon pada titik yang sama berarti kolom kembar yang
  //    lolos dari pemeriksaan tumpang-tindih di atas
  const posisi = new Map()
  for (const [kolom, ikon] of [...ikonKolom]) {
    if (!ikon.isConnected) continue
    const r = ikon.getBoundingClientRect()
    if (r.width === 0) continue
    const kunci = `${Math.round(r.x)}:${Math.round(r.y)}`
    if (posisi.has(kunci)) {
      ikon.remove()
      ikonKolom.delete(kolom)
    } else {
      posisi.set(kunci, ikon)
    }
  }
}

function pindaiNanti() {
  clearTimeout(timerPindai)
  timerPindai = setTimeout(pindai, JEDA_PINDAI)
}

function posisikanSemua() {
  for (const [kolom, ikon] of [...ikonKolom]) {
    if (ikon.isConnected && kolom.isConnected) posisikan(ikon, kolom)
  }
}

window.addEventListener('scroll', posisikanSemua, { passive: true })
window.addEventListener('resize', pindaiNanti, { passive: true })

document.addEventListener('mousedown', (e) => {
  if (e.composedPath().includes(tuan)) return
  tutupPanel()
}, true)

new MutationObserver(pindaiNanti).observe(document.documentElement, {
  childList: true,
  subtree: true,
})

pindai()
