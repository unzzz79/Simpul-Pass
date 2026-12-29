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

/**
 * Teks label yang menempel pada kolom: label[for], aria-label,
 * aria-labelledby, placeholder, atau teks pembungkus terdekat.
 *
 * Pixiv memakai kolom "E-mail address or pixiv ID" dengan name/id yang tidak
 * mengandung kata email/user/login, sehingga pengenal di bawah tidak
 * menemukannya dan ikon SIMPUL tidak pernah muncul di kolom itu
 * (Kaka, 29 Des 2026).
 */
function teksLabel(el) {
  const bagian = [
    el.getAttribute('aria-label') ?? '',
    el.placeholder ?? '',
    el.id ? document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.textContent ?? '' : '',
  ]
  const labelled = el.getAttribute('aria-labelledby')
  if (labelled) {
    for (const id of labelled.split(/\s+/)) {
      bagian.push(document.getElementById(id)?.textContent ?? '')
    }
  }
  const bungkus = el.closest('label')
  if (bungkus) bagian.push(bungkus.textContent ?? '')
  /* teks pembungkus terdekat: banyak situs tidak memakai <label> sama sekali */
  const induk = el.parentElement?.parentElement
  if (induk && (induk.textContent ?? '').trim().length <= 60) bagian.push(induk.textContent)
  return bagian.join(' ').toLowerCase()
}

/** Kata kunci label yang menandakan kolom nama pengguna atau email. */
const POLA_LABEL_MASUK = /(e-?mail|nama pengguna|username|user id|userid|pixiv id|akun|account|log ?in|masuk)/i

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
  /* cadangan: kolom teks tanpa tipe yang LABEL-nya menyebut email atau login.
     Dibatasi hanya bila halaman memang punya kolom sandi - tanpa syarat itu
     setiap kolom pencarian berlabel "cari email" ikut dapat ikon. */
  if (!hasil.length && document.querySelector('input[type="password"]')) {
    for (const el of document.querySelectorAll('input[type="text"], input:not([type])')) {
      if (!siap(el) || hasil.includes(el)) continue
      if (el.type === 'search' || el.inputMode === 'search') continue
      if (POLA_LABEL_MASUK.test(teksLabel(el))) hasil.push(el)
    }
  }
  return hasil
}

/*
 * Kolom kode 2FA.
 *
 * Dulu hanya dipakai untuk mengisi otomatis SETELAH sandi terisi, dan
 * pengenalnya cuma beberapa pola. Sekarang kolom ini juga memunculkan ikon
 * SIMPUL sendiri (Kaka, 26 Des 2026), jadi pengenalannya diperluas: situs
 * memakai nama yang macam-macam — otp, totp, mfa, 2fa, token, verif, kode,
 * passcode — dan sebagian memecah jadi enam kotak satu angka.
 */
const POLA_OTP = /(otp|totp|mfa|2fa|twofa|verif|passcode|kode|auth|token|code)/i
const POLA_BUKAN_OTP = /(zip|postal|country|promo|coupon|discount|search|cari|phone|telp|nama|name|user|email)/i

function kandidatOtp() {
  return [...document.querySelectorAll('input')].filter((el) => {
    if (!siap(el)) return false
    if (el.type === 'password' || el.type === 'email' || el.type === 'search') return false
    if (el.type === 'hidden' || el.type === 'checkbox' || el.type === 'radio') return false
    const auto = el.getAttribute('autocomplete') ?? ''
    if (/one-time-code/i.test(auto)) return true
    const tanda = `${auto} ${el.name ?? ''} ${el.id ?? ''} ${el.getAttribute('aria-label') ?? ''
      } ${el.placeholder ?? ''}`
    if (POLA_BUKAN_OTP.test(tanda)) return false
    if (POLA_OTP.test(tanda) && (el.inputMode === 'numeric' || Number(el.maxLength) <= 8)) return true
    /* enam kotak satu angka tanpa nama yang jelas */
    if (Number(el.maxLength) === 1 && el.inputMode === 'numeric') return true
    return false
  })
}

function kolomOtp() {
  const daftar = kandidatOtp()
  /* utamakan yang benar-benar bertanda one-time-code */
  const tegas = daftar.find((el) => /one-time-code/i.test(el.getAttribute('autocomplete') ?? ''))
  return tegas ?? daftar[0] ?? null
}

/** Kolom ini termasuk kolom kode 2FA? */
function kolomOtpCocok(el) {
  return kandidatOtp().includes(el)
}

/**
 * Isi kode ke kolom OTP, termasuk bentuk enam kotak satu angka.
 * Mengembalikan true bila ada yang terisi.
 */
function isiOtp(kolom, kode) {
  const angka = String(kode ?? '').replace(/\D/g, '')
  if (!kolom || !angka) return false

  if (Number(kolom.maxLength) === 1) {
    const lingkup = kolom.form ?? kolom.parentElement?.parentElement ?? document
    const kotak = [...lingkup.querySelectorAll('input')].filter(
      (x) => siap(x) && Number(x.maxLength) === 1,
    )
    if (kotak.length >= angka.length) {
      kotak.slice(0, angka.length).forEach((k, i) => isiNilai(k, angka[i]))
      return true
    }
  }
  isiNilai(kolom, angka)
  return true
}

/* Akun yang terakhir dipakai mengisi login di tab ini.
 * Disimpan di sessionStorage supaya bertahan saat situs pindah halaman ke
 * layar "masukkan kode" — di situlah kolom OTP biasanya muncul. */
const KUNCI_AKUN = 'simpul:akun-terakhir'

function simpanAkunTerakhir(id, pengguna) {
  try {
    sessionStorage.setItem(KUNCI_AKUN, JSON.stringify({ id, pengguna: pengguna ?? '' }))
  } catch {
    /* mode privasi ketat: abaikan, ikon tetap menampilkan daftar akun */
  }
}

function akunTerakhir() {
  try {
    const mentah = sessionStorage.getItem(KUNCI_AKUN)
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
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

  /*
   * Kartu pemberitahuan gaya Proton (26 Des 2026, permintaan Kaka):
   * muncul di pojok kanan atas halaman, bukan di dalam popup ekstensi.
   *   · .simpul-notif        — kartu "Simpan login?" / "Perbarui sandi?"
   *   · .simpul-notif-passkey — kartu "Masuk dengan kunci sandi"
   * Keduanya memakai bayangan yang sama supaya terbaca satu keluarga.
   */
  .simpul-notif {
    position: fixed; z-index: 2147483647; pointer-events: auto;
    top: 16px; right: 16px; width: 360px; padding: 14px;
    border: 1px solid #e2e8f0; border-radius: 14px;
    background: #ffffff; color: #0f172a;
    box-shadow: 0 18px 40px -12px rgba(15,23,42,.45), 0 2px 8px rgba(15,23,42,.08);
    font: 13px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif;
    animation: simpul-muncul .18s ease-out;
  }
  @keyframes simpul-muncul {
    from { opacity: 0; transform: translateY(-6px); }
    to { opacity: 1; transform: none; }
  }
  .simpul-notif-kepala { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
  .simpul-notif-logo { width: 20px; height: 20px; flex: none; }
  .simpul-notif-logo svg { width: 20px; height: 20px; display: block; }
  .simpul-notif-judul { font-weight: 650; font-size: 13.5px; }
  .simpul-notif-teks { color: #475569; font-size: 12.5px; margin: 0 0 10px; word-break: break-word; }
  .simpul-notif-teks b { color: #0f172a; font-weight: 600; }
  .simpul-notif-aksi { display: flex; gap: 8px; justify-content: flex-end; }
  .simpul-tombol {
    padding: 7px 12px; border-radius: 9px; border: 1px solid transparent;
    font: inherit; font-weight: 600; font-size: 12.5px; cursor: pointer;
  }
  .simpul-tombol-utama { background: #2563eb; color: #ffffff; }
  .simpul-tombol-utama:hover { background: #1d4ed8; }
  .simpul-tombol-biasa { background: #ffffff; color: #334155; border-color: #d8dee7; }
  .simpul-tombol-biasa:hover { background: #f1f5f9; }
  .simpul-notif[data-sibuk="1"] .simpul-tombol { opacity: .6; pointer-events: none; }

  /* ---- isi kartu: satu baris bergaya daftar item ---- */
  .simpul-kartu-blok + .simpul-kartu-blok {
    border-top: 1px solid #eef2f7;
    margin-top: 4px;
  }
  .simpul-kartu-label {
    padding-top: 8px;
    font-size: 10.5px; font-weight: 650;
    letter-spacing: .06em; text-transform: uppercase; color: #8a94a6;
  }
  .simpul-kartu-baris {
    display: flex; align-items: center; gap: 10px;
    padding: 6px 0 8px;
  }
  .simpul-kartu-tile {
    flex: none; width: 30px; height: 30px; border-radius: 9px;
    display: grid; place-items: center; overflow: hidden;
    background: #ffffff; box-shadow: inset 0 0 0 1px #e2e8f0;
  }
  .simpul-kartu-tile img { width: 18px; height: 18px; object-fit: contain; }
  .simpul-kartu-tile svg { width: 16px; height: 16px; display: block; }
  .simpul-kartu-teks { min-width: 0; flex: 1 1 auto; }
  .simpul-kartu-akun {
    font-size: 13px; font-weight: 600; color: #0f172a;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .simpul-kartu-sandi { display: flex; align-items: center; gap: 6px; margin-top: 1px; }
  .simpul-kartu-nilai {
    font-size: 12px; color: #64748b; letter-spacing: .06em;
    font-variant-numeric: tabular-nums;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  }
  .simpul-kartu-nilai.terbuka { letter-spacing: 0; font-family: ui-monospace, monospace; }
  .simpul-kartu-mata {
    flex: none; width: 20px; height: 20px; padding: 0;
    display: grid; place-items: center;
    border: 0; border-radius: 5px; background: transparent;
    color: #64748b; cursor: pointer;
  }
  .simpul-kartu-mata:hover { background: #f1f5f9; color: #0f172a; }
  .simpul-kartu-mata svg { width: 14px; height: 14px; display: block; }
  .simpul-kartu-domain {
    padding: 2px 0 0; font-size: 11.5px; color: #8a94a6;
  }
`

/* Ikon mata untuk tombol lihat/sembunyikan sandi di kartu notifikasi. */
const IKON_MATA = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.6-6.5 9.5-6.5S21.5 12 21.5 12s-3.6 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.9"/></svg>`
const IKON_MATA_CORET = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4l16 16"/><path d="M9.9 5.8A9.9 9.9 0 0 1 12 5.5c5.9 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.6"/><path d="M6.3 8.1A17 17 0 0 0 2.5 12S6.1 18.5 12 18.5c1 0 1.9-.2 2.8-.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>`
/* Ikon kunci sebagai ganti favicon kalau domain tidak punya ikon. */
const IKON_KUNCI = `<svg viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="4"/><path d="M10.5 12.5 20 3m-3 3 3 3m-6 0 2 2"/></svg>`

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
function pasangIkon(konteks) {
  const b = document.createElement('button')
  b.className = 'simpul-ikon'
  b.type = 'button'
  b.title = konteks.otp
    ? 'Isi kode 2FA dari SIMPUL'
    : konteks.sandi
      ? 'Isi dari SIMPUL'
      : 'Isi nama pengguna dari SIMPUL'
  b.setAttribute('aria-label', b.title)
  b.innerHTML = IKON
  b.addEventListener('click', (e) => {
    e.preventDefault()
    e.stopPropagation()
    buka(b, konteks)
  })
  akar.appendChild(b)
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

/** Pesan galat kecil di bawah kolom, menggantikan panel pilihan. */
function tampilGalat(ikon, teks) {
  tutupPanel()
  const panel = document.createElement('div')
  panel.className = 'simpul-panel'
  const p = document.createElement('div')
  p.className = 'simpul-galat'
  p.textContent = teks
  panel.appendChild(p)
  akar.appendChild(panel)
  posisikanPanel(panel, ikon)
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

  let daftar = jawab.data?.item ?? []

  /*
   * Kolom 2FA: hanya akun yang punya kode. Bila akun yang tadi dipakai login
   * ada di daftar, langsung isi tanpa memilih — inilah yang diminta Kaka:
   * web minta kode, klik logo SIMPUL, kode masuk berdasarkan akun login tadi.
   */
  if (konteks.otp) {
    daftar = daftar.filter((a) => a.punya2fa)
    const terakhir = akunTerakhir()
    if (terakhir?.id) {
      const pakaiLangsung = daftar.find((a) => a.id === terakhir.id)
      if (pakaiLangsung) {
        await pakai(pakaiLangsung.id, konteks, ikon, panel)
        return
      }
    }
  }

  if (!daftar.length) {
    const p = document.createElement('div')
    p.className = 'simpul-pesan'
    const situs = location.hostname || 'halaman ini'
    p.textContent = konteks.otp
      ? `Tidak ada akun ber-2FA untuk ${situs}.`
      : `Tidak ada akun untuk ${situs}.`
    panel.appendChild(p)
    akar.appendChild(panel)
    posisikanPanel(panel, ikon)
    return
  }

  if (daftar.length > 1) {
    const judul = document.createElement('div')
    judul.className = 'simpul-judul'
    judul.textContent = konteks.otp ? 'Pilih akun untuk kode 2FA' : 'Pilih akun'
    panel.appendChild(judul)
  } else if (konteks.otp) {
    const judul = document.createElement('div')
    judul.className = 'simpul-judul'
    judul.textContent = 'Kode 2FA'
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

async function pakai(id, konteks, ikon, panelLama) {
  ikon.dataset.sibuk = '1'
  const jawab = await tanya({ aksi: 'isi', id })
  ikon.dataset.sibuk = '0'

  /* Kolom 2FA: cukup kodenya, jangan sentuh kolom lain. */
  if (konteks.otp) {
    panelLama?.remove()
    if (!jawab.ok) {
      tampilGalat(ikon, jawab.galat ?? 'Gagal menghubungi SIMPUL.')
      return
    }
    const kodeSaja = jawab.data?.kode
    if (!kodeSaja) {
      tampilGalat(ikon, 'Akun ini tidak punya kode 2FA.')
      return
    }
    if (!isiOtp(konteks.otp, kodeSaja)) {
      tampilGalat(ikon, 'Kolom kode tidak ditemukan.')
    }
    return
  }

  if (!jawab.ok) {
    console.warn('[SIMPUL]', jawab.galat)
    return
  }
  const { pengguna, sandi, kode } = jawab.data ?? {}
  simpanAkunTerakhir(id, pengguna)

  /*
   * Kolom pasangan dicari saat pengisian, bukan saat ikon dipasang: situs
   * seperti Apple baru membuat kolom sandi setelah email diterima, dan ikon
   * bisa dipasang di kolom email lebih dulu.
   */
  const kolomSandiAktif =
    konteks.sandi ??
    [...document.querySelectorAll('input[type="password"]')].filter(siap)[0] ??
    null
  const kolomNama =
    konteks.pengguna ?? (kolomSandiAktif ? kolomPengguna(kolomSandiAktif) : null)

  if (kolomNama && pengguna) isiNilai(kolomNama, pengguna)
  if (kolomSandiAktif && sandi) isiNilai(kolomSandiAktif, sandi)
  if (kode) {
    const otp = kolomOtp()
    if (otp && otp !== kolomNama && otp !== kolomSandiAktif) isiOtp(otp, kode)
  }
}

/* ------------------------------------------------------------------ */
/* Pemasangan dan pemeliharaan                                         */
/* ------------------------------------------------------------------ */

/*
 * Model Proton: ikon TIDAK dipasang terus-menerus. Ikon hanya muncul saat
 * kolom benar-benar dipakai — diklik atau difokus. Ini juga menghapus masalah
 * ikon dobel, karena tidak mungkin ada dua ikon sekaligus.
 */
let kolomAktif = null
let ikonAktif = null
let timerSembunyi = null

function konteksUntuk(kolom) {
  if (kolom.type === 'password') {
    return { sandi: kolom, pengguna: kolomPengguna(kolom) ?? null }
  }
  /* dicek sebelum kolom pengguna: kolom kode bisa saja bernama "userCode" */
  if (kolomOtpCocok(kolom)) {
    return { otp: kolom }
  }
  if (kolomPenggunaSendiri().includes(kolom)) {
    return { sandi: null, pengguna: kolom }
  }
  return null
}

function tampilkanIkon(kolom) {
  if (kolomAktif === kolom && ikonAktif?.isConnected) {
    posisikan(ikonAktif, kolom)
    return
  }
  sembunyikanIkon()
  const konteks = konteksUntuk(kolom)
  if (!konteks) return
  kolomAktif = kolom
  ikonAktif = pasangIkon(konteks)
  posisikan(ikonAktif, kolom)
}

function sembunyikanIkon() {
  window.clearTimeout(timerSembunyi)
  if (ikonAktif?.isConnected) ikonAktif.remove()
  ikonAktif = null
  kolomAktif = null
  tutupPanel()
}

/** Tunggu sebentar sebelum menyembunyikan, supaya klik pada ikon tetap sampai. */
function sembunyikanNanti() {
  window.clearTimeout(timerSembunyi)
  timerSembunyi = window.setTimeout(() => {
    if (akar.activeElement) return
    sembunyikanIkon()
  }, 180)
}

document.addEventListener(
  'focusin',
  (e) => {
    const el = e.target
    if (!(el instanceof HTMLInputElement)) return
    if (akar.contains(el)) return
    if (
      el.type !== 'password' &&
      !kolomPenggunaSendiri().includes(el) &&
      !kolomOtpCocok(el)
    ) {
      return
    }
    tampilkanIkon(el)
  },
  true,
)

document.addEventListener(
  'focusout',
  (e) => {
    if (!akonAktifBukan(e.target)) return
    sembunyikanNanti()
  },
  true,
)

/** true bila yang kehilangan fokus adalah kolom tempat ikon menempel. */
function akonAktifBukan(el) {
  return el === kolomAktif
}

document.addEventListener(
  'mousedown',
  (e) => {
    if (e.composedPath().includes(tuan)) {
      // klik di ikon atau panel: jangan sembunyikan
      window.clearTimeout(timerSembunyi)
      return
    }
    if (kolomAktif && e.target === kolomAktif) return
    tutupPanel()
    // klik di tempat lain menutup ikon; kolom baru akan memunculkannya lagi
    if (e.target !== kolomAktif) sembunyikanIkon()
  },
  true,
)

/*
 * Jaring pengaman: sebagian situs memindahkan fokus tanpa memicu focusout
 * (mis. dengan `display: none` pada kolom lama). Setiap mutation memeriksa
 * apakah kolom aktif masih ada.
 */
new MutationObserver(() => {
  if (kolomAktif && !kolomAktif.isConnected) sembunyikanIkon()
}).observe(document.documentElement, { childList: true, subtree: true })

window.addEventListener('scroll', () => {
  if (ikonAktif?.isConnected && kolomAktif?.isConnected) {
    posisikan(ikonAktif, kolomAktif)
  }
}, { passive: true })

// Kolom yang sudah difokus sebelum skrip ini jalan (mis. ekstensi di-reload).
if (document.activeElement instanceof HTMLInputElement) {
  tampilkanIkon(document.activeElement)
}

/* ------------------------------------------------------------------ */
/* Notifikasi simpan login (gaya Proton)                               */
/* ------------------------------------------------------------------ */

/*
 * Kaka, 26 Des 2026: "saran simpan info login juga pas kita daftar login baru
 * di situs manapun", dan "selalu muncul otomatis, dan bila email atau nama
 * pengguna sama di situs itu namun sandi berbeda tawarkan opsi pembaharuan
 * sandi".
 *
 * Cara kerjanya:
 *   1. Formulir diamati. Sandi dibaca HANYA saat form dikirim, tidak pernah
 *      tiap ketikan, dan nilainya tidak pernah dikirim ke halaman — yang
 *      dikirim ke aplikasi hanya saat pemakai menekan "Simpan".
 *   2. Situs sering mengganti halaman setelah login (redirect). Karena itu
 *      nilai yang tertangkap dititipkan ke `sessionStorage` (per-origin) dan
 *      kartunya digambar ulang setelah halaman baru siap.
 *   3. Jenis kartu diputuskan aplikasi, bukan skrip ini: skrip menanyakan
 *      "sudah ada akun dengan pengguna ini di domain ini?" lalu memilih teks
 *      "Simpan login" atau "Perbarui sandi".
 */
const KUNCI_SIMPAN = 'simpul:simpan-login'

function bacaTertunda() {
  try {
    const mentah = sessionStorage.getItem(KUNCI_SIMPAN)
    return mentah ? JSON.parse(mentah) : null
  } catch {
    return null
  }
}

function tulisTertunda(v) {
  try {
    if (v) sessionStorage.setItem(KUNCI_SIMPAN, JSON.stringify(v))
    else sessionStorage.removeItem(KUNCI_SIMPAN)
  } catch {
    /* mode privasi ketat: kartu tetap tampil di halaman ini saja */
  }
}

/** Kolom sandi di form ini yang benar-benar terisi. */
function sandiTerisi(form) {
  const lingkup = form ?? document
  return [...lingkup.querySelectorAll('input[type="password"]')].find(
    (el) => el.value && el.value.length >= 1,
  )
}

/** Nama pengguna yang sedang dipakai, dari kolom pasangan atau kolom sendiri. */
function penggunaTerisi(sandi) {
  const dariPasangan = sandi ? kolomPengguna(sandi) : null
  if (dariPasangan?.value) return dariPasangan.value
  const sendiri = kolomPenggunaSendiri().find((el) => el.value)
  return sendiri?.value ?? ''
}

/*
 * Tangkap pengiriman formulir.
 *
 * `submit` tidak cukup: banyak situs mengirim lewat `fetch` tanpa memicu
 * submit, dan tombol login kadang bukan type=submit. Karena itu didengar juga
 * klik pada tombol di dalam form DAN penekanan Enter di kolom sandi.
 */
let tertangkap = false

function tangkap(sandi, alasan) {
  if (tertangkap) return
  const sandiNilai = sandi?.value
  if (!sandiNilai) return
  tertangkap = true
  window.setTimeout(() => (tertangkap = false), 1500)

  const data = {
    pengguna: penggunaTerisi(sandi),
    sandi: sandiNilai,
    domain: location.hostname,
    judul: document.title.replace(/\s*[-|·].*$/, '').trim() || location.hostname,
    waktu: Date.now(),
    alasan: alasan ?? 'kirim',
  }
  tulisTertunda(data)
  /* beri waktu halaman melakukan redirect; kalau tidak redirect, kartu tampil
   * di halaman ini juga */
  window.setTimeout(() => tawarkanSimpan(), 400)
}

document.addEventListener(
  'submit',
  (e) => {
    const form = e.target
    if (!(form instanceof HTMLFormElement)) return
    const sandi = sandiTerisi(form)
    if (sandi) tangkap(sandi, 'submit')
  },
  true,
)

document.addEventListener(
  'click',
  (e) => {
    const t = e.target
    if (!(t instanceof Element)) return
    const tombol = t.closest('button, input[type="submit"], [role="button"]')
    if (!tombol) return
    /* Hanya tombol yang memang mengirim formulir. Tombol "tampilkan sandi"
     * atau ikon mata jangan sampai dianggap login. */
    const teks = (tombol.textContent || tombol.value || '').trim()
    const kirim =
      tombol.type === 'submit' ||
      /^(masuk|login|log ?in|sign ?in|lanjut|lanjutkan|continue|next|berikutnya|submit)$/i.test(teks)
    if (!kirim) return
    const sandi = sandiTerisi(tombol.closest('form') ?? document)
    if (sandi) tangkap(sandi, 'klik')
  },
  true,
)

document.addEventListener(
  'keydown',
  (e) => {
    if (e.key !== 'Enter') return
    const t = e.target
    if (!(t instanceof HTMLInputElement) || t.type !== 'password') return
    tangkap(t, 'enter')
  },
  true,
)

/** Apakah situs ini jelas halaman pendaftaran (bukan login)? */
function halamanDaftar() {
  const teks = `${location.pathname} ${document.title}`.toLowerCase()
  if (/(sign[-_]?up|register|daftar|create[-_]?account|join)/.test(teks)) return true
  const tombol = [...document.querySelectorAll('button, input[type="submit"]')]
  return tombol.some((b) => /^(daftar|sign\s?up|register|buat akun|create account)$/i.test(
    (b.textContent || b.value || '').trim(),
  ))
}

let notifAktif = null
/* Halaman kerap memuat formulir login di dalam iframe (mis. widget SSO).
 * Kartunya hanya digambar di bingkai utama supaya tidak muncul berkali-kali. */
const bingkaiUtama = (() => {
  try {
    return window.top === window
  } catch {
    return false
  }
})()

function tutupNotif() {
  notifAktif?.remove()
  notifAktif = null
}

/** Minta aplikasi memutuskan: akun baru, atau perbarui sandi akun yang ada. */
function tanyaSimpan(data) {
  return tanya({
    aksi: 'periksa_simpan',
    domain: data.domain,
    pengguna: data.pengguna,
    sandi: data.sandi,
  })
}

async function tawarkanSimpan() {
  if (!bingkaiUtama) return
  const data = bacaTertunda()
  if (!data) return
  /* sudah lewat 10 menit: bukan lagi login yang baru */
  if (Date.now() - (data.waktu ?? 0) > 10 * 60 * 1000) {
    tulisTertunda(null)
    return
  }
  if (notifAktif?.isConnected) return

  const jawab = await tanyaSimpan(data)
  if (!jawab.ok) {
    /* brankas terkunci: jangan ganggu, simpanan tetap tertunda sampai nanti */
    return
  }
  const { id, perbarui, penggunaLama } = jawab.data ?? {}
  if (!perbarui && !halamanDaftar() && jawab.data?.sama) {
    /* sandi sudah tersimpan persis sama: tidak perlu ditawarkan lagi */
    tulisTertunda(null)
    return
  }

  const kartu = document.createElement('div')
  kartu.className = 'simpul-notif'
  kartu.setAttribute('role', 'dialog')
  kartu.setAttribute(
    'aria-label',
    perbarui ? 'Perbarui sandi di SIMPUL' : 'Simpan info login di SIMPUL',
  )

  const kepala = document.createElement('div')
  kepala.className = 'simpul-notif-kepala'
  const logo = document.createElement('span')
  logo.className = 'simpul-notif-logo'
  logo.innerHTML = IKON
  const judul = document.createElement('span')
  judul.className = 'simpul-notif-judul'
  judul.textContent = perbarui
    ? 'Perbarui info login di SIMPUL?'
    : 'Simpan info login di SIMPUL?'
  kepala.append(logo, judul)

  const situs = data.domain || location.hostname

  /* satu baris bergaya daftar item: tile ikon, nama akun, sandi tersembunyi */
  const baris = (akun, sandi, label) => {
    const luar = document.createElement('div')
    luar.className = 'simpul-kartu-blok'
    if (label) {
      /* label duduk di ATAS baris akun, bukan di kolom kiri */
      const l = document.createElement('div')
      l.className = 'simpul-kartu-label'
      l.textContent = label
      luar.appendChild(l)
    }
    const bungkus = document.createElement('div')
    bungkus.className = 'simpul-kartu-baris'
    const tile = document.createElement('span')
    tile.className = 'simpul-kartu-tile'
    const gambar = document.createElement('img')
    gambar.alt = ''
    gambar.referrerPolicy = 'no-referrer'
    gambar.src = `https://${situs}/favicon.ico`
    gambar.addEventListener('error', () => {
      gambar.remove()
      tile.innerHTML = IKON_KUNCI
    })
    tile.appendChild(gambar)

    const teks = document.createElement('div')
    teks.className = 'simpul-kartu-teks'
    const nama = document.createElement('div')
    nama.className = 'simpul-kartu-akun'
    nama.textContent = akun || '(tanpa nama pengguna)'

    const sandiBaris = document.createElement('div')
    sandiBaris.className = 'simpul-kartu-sandi'
    const nilai = document.createElement('span')
    nilai.className = 'simpul-kartu-nilai'
    nilai.textContent = '••••••••'
    const mata = document.createElement('button')
    mata.type = 'button'
    mata.className = 'simpul-kartu-mata'
    mata.title = 'Lihat sandi'
    mata.setAttribute('aria-label', 'Lihat sandi')
    mata.innerHTML = IKON_MATA
    let tampil = false
    mata.addEventListener('click', async () => {
      tampil = !tampil
      if (tampil) {
        /* `sandi` boleh berupa fungsi: sandi lama diambil dari brankas hanya
         * saat diminta, supaya tidak pernah ada di DOM sebelum diklik. */
        const isi = typeof sandi === 'function' ? await sandi() : sandi
        nilai.textContent = isi || '(kosong)'
      } else {
        nilai.textContent = '••••••••'
      }
      nilai.classList.toggle('terbuka', tampil)
      mata.innerHTML = tampil ? IKON_MATA_CORET : IKON_MATA
      mata.title = tampil ? 'Sembunyikan sandi' : 'Lihat sandi'
      mata.setAttribute('aria-label', mata.title)
    })
    sandiBaris.append(nilai, mata)
    teks.append(nama, sandiBaris)
    bungkus.append(tile, teks)
    luar.appendChild(bungkus)
    return luar
  }

  const domain = document.createElement('div')
  domain.className = 'simpul-kartu-domain'
  domain.textContent = `Domain: ${situs}`

  if (perbarui) {
    /* Bandingkan: baris lama membaca brankas lewat `isi` hanya ketika tombol
     * mata di klik, jadi sandi tersimpan tidak pernah mendarat di DOM halaman
     * sebelum pemakai memintanya. */
    const ambilLama = async () => {
      if (!id) return ''
      const lama = await tanya({ aksi: 'isi', id })
      return lama.ok ? lama.data?.sandi ?? '' : ''
    }
    kartu.append(kepala, baris(penggunaLama || data.pengguna, ambilLama, 'Tersimpan'))
    kartu.append(baris(data.pengguna || penggunaLama, data.sandi, 'Baru'), domain)
  } else {
    kartu.append(kepala, baris(data.pengguna, data.sandi), domain)
  }

  const aksi = document.createElement('div')
  aksi.className = 'simpul-notif-aksi'

  const nanti = document.createElement('button')
  nanti.type = 'button'
  nanti.className = 'simpul-tombol simpul-tombol-biasa'
  nanti.textContent = 'Nanti'
  nanti.addEventListener('click', () => {
    tulisTertunda(null)
    tutupNotif()
  })

  /* jalankan satu aksi tulis, lalu ubah kartu jadi keadaan selesai */
  const jalankan = (tombol, jenis, teksSukses) => {
    tombol.addEventListener('click', async () => {
      kartu.dataset.sibuk = '1'
      const hasil = await tanya({
        aksi: jenis,
        id: jenis === 'simpan_login' ? '' : id ?? '',
        judul: data.judul,
        domain: data.domain,
        pengguna: data.pengguna,
        sandi: data.sandi,
      })
      if (!hasil.ok) {
        kartu.dataset.sibuk = '0'
        judul.textContent =
          hasil.galat === 'brankas terkunci'
            ? 'Buka kunci SIMPUL dulu'
            : 'Gagal menyimpan'
        return
      }
      tulisTertunda(null)
      judul.textContent = teksSukses
      aksi.remove()
      window.setTimeout(tutupNotif, 1400)
    })
  }

  const simpan = document.createElement('button')
  simpan.type = 'button'
  simpan.className = 'simpul-tombol simpul-tombol-utama'
  simpan.textContent = perbarui ? 'Update' : 'Simpan'
  jalankan(simpan, perbarui ? 'perbarui_sandi' : 'simpan_login',
    perbarui ? 'Sandi diperbarui' : 'Login disimpan')

  aksi.append(nanti, simpan)

  if (perbarui) {
    /* akun kedua di situs yang sama: simpan sebagai item baru, jangan timpa */
    const baru = document.createElement('button')
    baru.type = 'button'
    baru.className = 'simpul-tombol simpul-tombol-biasa'
    baru.textContent = 'Buat baru'
    jalankan(baru, 'simpan_login', 'Login baru disimpan')
    aksi.appendChild(baru)
  }

  kartu.appendChild(aksi)
  akar.appendChild(kartu)
  notifAktif = kartu
}

/* Kartu digambar ulang saat halaman selesai dimuat: setelah redirect, skrip
 * ini jalan lagi di halaman baru dan `sessionStorage` masih membawa datanya. */
if (document.readyState === 'complete') {
  window.setTimeout(tawarkanSimpan, 600)
} else {
  window.addEventListener('load', () => window.setTimeout(tawarkanSimpan, 600), { once: true })
}

/* ------------------------------------------------------------------ */
/* Permintaan dari popup ekstensi                                      */
/* ------------------------------------------------------------------ */

/*
 * Popup memilih akun, lalu meminta skrip ini mengisinya ke halaman.
 *
 * `ikon` dipalsukan karena popup tidak berada di halaman dan tidak punya ikon
 * untuk ditandai sibuk — `pakai()` hanya memakai `ikon.dataset.sibuk`.
 *
 * `konteks` sengaja kosong: kolom dicari ulang dari DOM saat pengisian, bukan
 * diingat dari saat popup dibuka. Popup bisa terbuka lama, dan situs sering
 * membuat ulang kolomnya (kolom sandi baru muncul setelah email diterima).
 */
chrome.runtime.onMessage.addListener((pesan, _pengirim, balas) => {
  if (!pesan || pesan.sumber !== 'simpul-popup') return false
  if (pesan.aksi !== 'isi') return false

  pakai(pesan.id, {}, { dataset: {} })
    .then(() => balas({ ok: true }))
    .catch((e) => balas({ ok: false, galat: String(e) }))
  return true
})
