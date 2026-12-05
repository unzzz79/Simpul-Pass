/**
 * Isi otomatis SIMPUL di halaman web.
 *
 * Aturan yang dipegang:
 * 1. Tidak pernah mengisi tanpa klik. Ikon dipasang di kolom sandi, pemakai
 *    yang memutuskan. Ini permintaan Kaka: "klik ikon di kolom, paling aman".
 * 2. Tidak pernah mengirim sandi ke halaman lain. Domain dikirim lebih dulu,
 *    aplikasi memutuskan akun mana yang cocok.
 * 3. Semua UI di dalam shadow DOM supaya CSS situs tidak merusak tampilannya.
 */

const SUMBER = 'simpul-isi'
const JEDA_PINDAI = 600

/** Kumpulan ikon yang sudah dipasang, supaya tidak dobel saat DOM berubah. */
const terpasang = new WeakSet()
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

function kolomSandi() {
  const semua = [...document.querySelectorAll('input[type="password"]')]
  return semua.filter((el) => terlihat(el) && !el.disabled && !el.readOnly)
}

/** Kolom nama pengguna: kandidat terdekat sebelum kolom sandi di form yang sama. */
function kolomPengguna(sandi) {
  const form = sandi.form
  const lingkup = form ?? document
  const kandidat = [...lingkup.querySelectorAll(
    'input[type="email"], input[type="text"], input[type="tel"], input:not([type])',
  )].filter((el) => terlihat(el) && !el.disabled && !el.readOnly)

  const sebelum = kandidat.filter(
    (el) => el.compareDocumentPosition(sandi) & Node.DOCUMENT_POSITION_FOLLOWING,
  )
  if (!sebelum.length) return null

  const email = sebelum.filter((el) => el.type === 'email')
  if (email.length) return email[email.length - 1]
  return sebelum[sebelum.length - 1]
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
    const el = [...document.querySelectorAll(pola)].find(terlihat)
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
    width: 24px; height: 24px; padding: 0;
    display: grid; place-items: center;
    border: 1px solid #cbd5e1; border-radius: 7px;
    background: #ffffff; color: #1f4fd8;
    cursor: pointer; box-shadow: 0 2px 6px rgba(15,23,42,.18);
    transition: transform .12s ease, box-shadow .12s ease;
  }
  .simpul-ikon:hover { transform: scale(1.08); box-shadow: 0 4px 10px rgba(15,23,42,.25); }
  .simpul-ikon[data-sibuk="1"] { opacity: .55; cursor: progress; }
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

const IKON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
  <rect x="4" y="10.5" width="16" height="10" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>
</svg>`

function tombol(sandi) {
  const b = document.createElement('button')
  b.className = 'simpul-ikon'
  b.type = 'button'
  b.title = 'Isi dari SIMPUL'
  b.setAttribute('aria-label', 'Isi dari SIMPUL')
  b.innerHTML = IKON
  b.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    buka(b, sandi)
  })
  akar.appendChild(b)
  terpasang.add(sandi)
  return b
}

/** Tempelkan ikon tepat di dalam tepi kanan kolom sandi. */
function posisikan(ikon, sandi) {
  const r = sandi.getBoundingClientRect()
  if (r.width < 40) {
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

async function buka(ikon, sandi) {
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
    b.append(nama, ket)
    b.addEventListener('click', () => {
      tutupPanel()
      pakai(akun.id, sandi, ikon)
    })
    panel.appendChild(b)
  })

  akar.appendChild(panel)
  posisikanPanel(panel, ikon)
}

async function pakai(id, sandi, ikon) {
  ikon.dataset.sibuk = '1'
  const jawab = await tanya({ aksi: 'isi', id })
  ikon.dataset.sibuk = '0'
  if (!jawab.ok) {
    console.warn('[SIMPUL]', jawab.galat)
    return
  }
  const { pengguna, sandi: nilaiSandi, kode } = jawab.data ?? {}
  const kolomNama = kolomPengguna(sandi)
  if (kolomNama && pengguna) isiNilai(kolomNama, pengguna)
  if (nilaiSandi) isiNilai(sandi, nilaiSandi)
  if (kode) {
    const otp = kolomOtp()
    if (otp) isiNilai(otp, kode)
  }
}

/* ------------------------------------------------------------------ */
/* Pemasangan dan pemeliharaan                                         */
/* ------------------------------------------------------------------ */

function pindai() {
  kolomSandi().forEach((sandi) => {
    if (terpasang.has(sandi)) {
      const ikon = akar.querySelector(`[data-untuk="${sandi.dataset.simpulId ?? ''}"]`)
      if (ikon) posisikan(ikon, sandi)
      return
    }
    if (!sandi.dataset.simpulId) {
      sandi.dataset.simpulId = Math.random().toString(36).slice(2, 9)
    }
    const ikon = tombol(sandi)
    ikon.dataset.untuk = sandi.dataset.simpulId
    posisikan(ikon, sandi)
  })
}

function pindaiNanti() {
  clearTimeout(timerPindai)
  timerPindai = setTimeout(pindai, JEDA_PINDAI)
}

window.addEventListener('scroll', () => {
  kolomSandi().forEach((sandi) => {
    const ikon = akar.querySelector(`[data-untuk="${sandi.dataset.simpulId ?? ''}"]`)
    if (ikon) posisikan(ikon, sandi)
  })
}, { passive: true })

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