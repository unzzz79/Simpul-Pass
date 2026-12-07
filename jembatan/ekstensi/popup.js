/**
 * Popup ekstensi SIMPUL.
 *
 * Alur:
 *   1. tanya status ke jembatan
 *   2. minta daftar item (tanpa sandi)
 *   3. pemakai mencari / memilih
 *   4. popup minta content script mengisi, lalu menutup diri
 *
 * Popup tidak pernah menerima sandi. Sandi hanya berpindah dari aplikasi ke
 * content script lewat aksi `isi`, dan tetap tidak melewati popup.
 */

const HOST = 'id.simpul.jembatan'

/** kirim satu permintaan ke host native */
function tanya(isi) {
  return new Promise((selesai) => {
    try {
      chrome.runtime.sendNativeMessage(HOST, isi, (jawaban) => {
        if (chrome.runtime.lastError) {
          selesai({ ok: false, galat: chrome.runtime.lastError.message })
          return
        }
        selesai(jawaban ?? { ok: false, galat: 'Tidak ada jawaban dari SIMPUL.' })
      })
    } catch (e) {
      selesai({ ok: false, galat: String(e) })
    }
  })
}

const el = (id) => document.getElementById(id)
const keadaan = el('keadaan')
const isi = el('isi')
const daftar = el('daftar')
const kotakCari = el('cari')
const kosong = el('kosong')

/** domain tab aktif, tanpa "www." */
let domainTab = ''

let semuaItem = []
let sorot = -1

/* ------------------------------------------------------------------ */
/* Menggambar                                                          */
/* ------------------------------------------------------------------ */

function inisial(judul) {
  const t = (judul || '?').trim()
  return t ? t[0] : '?'
}

function gambarDaftar() {
  daftar.textContent = ''
  sorot = -1

  if (!semuaItem.length) {
    kosong.hidden = false
    el('kosongTeks').textContent = kotakCari.value.trim()
      ? 'Tidak ada akun yang cocok dengan kata itu.'
      : 'Brankas belum berisi akun.'
    return
  }
  kosong.hidden = true

  for (const akun of semuaItem) {
    const b = document.createElement('button')
    b.className = 'akun'
    b.type = 'button'
    b.setAttribute('role', 'option')

    const tanda = document.createElement('span')
    tanda.className = 'akun-tanda'
    tanda.textContent = inisial(akun.judul)

    const teks = document.createElement('span')
    teks.className = 'akun-teks'
    const judul = document.createElement('span')
    judul.className = 'akun-judul'
    judul.textContent = akun.judul || akun.domain || 'Tanpa judul'
    const pengguna = document.createElement('span')
    pengguna.className = 'akun-pengguna'
    pengguna.textContent = akun.pengguna || 'tanpa nama pengguna'
    teks.append(judul, pengguna)

    b.append(tanda, teks)

    if (akun.cocokDomain) {
      const lencana = document.createElement('span')
      lencana.className = 'akun-lencana'
      lencana.textContent = 'situs ini'
      b.append(lencana)
    } else if (akun.punya2fa) {
      const lencana = document.createElement('span')
      lencana.className = 'akun-lencana'
      lencana.textContent = '2FA'
      b.append(lencana)
    }

    b.addEventListener('click', () => pilih(akun))
    daftar.append(b)
  }
}

function perbaruiSorot() {
  const anak = [...daftar.children]
  anak.forEach((a, i) => a.classList.toggle('sorot', i === sorot))
  if (sorot >= 0 && anak[sorot]) {
    anak[sorot].scrollIntoView({ block: 'nearest' })
  }
}

/* ------------------------------------------------------------------ */
/* Aksi                                                                */
/* ------------------------------------------------------------------ */

async function pilih(akun) {
  // 1. minta tab aktif mengisi
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) {
    el('statusKaki').textContent = 'Tidak ada tab aktif.'
    return
  }

  chrome.tabs.sendMessage(
    tab.id,
    { sumber: 'simpul-popup', aksi: 'isi', id: akun.id },
    (jawab) => {
      if (chrome.runtime.lastError || !jawab?.ok) {
        // halaman belum punya skrip isi (mis. chrome:// atau tab lama)
        el('statusKaki').textContent =
          'Halaman ini tidak bisa diisi. Muat ulang halaman lalu coba lagi.'
        return
      }
      window.close()
    },
  )
}

async function muat() {
  const status = await tanya({ aksi: 'status' })

  if (!status.ok) {
    tampilKeadaan(
      'Aplikasi SIMPUL tidak berjalan. Buka aplikasinya, lalu tekan tombol di bawah.',
      'Buka SIMPUL',
    )
    return
  }

  if (!status.data?.terbuka) {
    tampilKeadaan(
      'Brankas terkunci. Buka kuncinya di aplikasi SIMPUL, lalu coba lagi.',
      'Buka SIMPUL',
    )
    return
  }

  // domain tab aktif, untuk menandai akun yang cocok
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  try {
    const url = new URL(tab?.url ?? '')
    domainTab = url.hostname.replace(/^www\./, '')
  } catch {
    domainTab = ''
  }

  /*
   * Hanya domain web yang pantas ditampilkan.
   *
   * Tab aktif bisa berupa halaman internal: `chrome-extension://` (popup ini
   * sendiri kalau dibuka sebagai tab), `chrome://`, atau `about:`. Menampilkan
   * id ekstensi di situ tidak berarti apa-apa bagi pemakai.
   */
  const domainWeb = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/i.test(domainTab)
  if (domainWeb) {
    el('konteks').hidden = false
    el('konteksDomain').textContent = domainTab
  }

  await ambilDaftar()
  tampilIsi()
}

async function ambilDaftar() {
  const jawab = await tanya({
    aksi: 'daftar',
    domain: domainTab,
    kata: kotakCari.value.trim(),
  })

  if (!jawab.ok) {
    semuaItem = []
    gambarDaftar()
    el('statusKaki').textContent = jawab.galat ?? 'Gagal membaca brankas.'
    el('titik').className = 'titik bahaya'
    return
  }

  semuaItem = jawab.data?.item ?? []
  gambarDaftar()

  const cocok = semuaItem.filter((a) => a.cocokDomain).length
  el('titik').className = 'titik aman'
  el('statusKaki').textContent = cocok
    ? `${cocok} akun untuk situs ini, ${semuaItem.length} total`
    : `${semuaItem.length} akun`
  el('sub').textContent = 'Brankas terbuka'
}

function tampilKeadaan(teks, labelTombol) {
  keadaan.hidden = false
  isi.hidden = true
  el('keadaanJudul').textContent = 'Brankas belum siap'
  el('keadaanTeks').textContent = teks
  el('btnTindakan').textContent = labelTombol
  el('keadaanIkon').innerHTML =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
    '<rect x="4" y="10.5" width="16" height="10" rx="2.5"/>' +
    '<path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/></svg>'
  el('titik').className = 'titik waspada'
  el('statusKaki').textContent = 'Menunggu aplikasi'
  el('sub').textContent = 'Belum terhubung'
}

function tampilIsi() {
  keadaan.hidden = true
  isi.hidden = false
  kotakCari.focus()
}

/* ------------------------------------------------------------------ */
/* Kejadian                                                            */
/* ------------------------------------------------------------------ */

el('btnTindakan').addEventListener('click', () => {
  chrome.runtime.sendMessage({ sumber: 'simpul-buka-app' })
  window.close()
})

el('btnBuka').addEventListener('click', () => {
  chrome.runtime.sendMessage({ sumber: 'simpul-buka-app' })
  window.close()
})

let jedaCari = 0
kotakCari.addEventListener('input', () => {
  clearTimeout(jedaCari)
  jedaCari = setTimeout(ambilDaftar, 130)
})

// panah atas/bawah memilih, Enter mengisi
document.addEventListener('keydown', (e) => {
  if (isi.hidden) return
  const jumlah = daftar.children.length

  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (!jumlah) return
    sorot = e.key === 'ArrowDown'
      ? Math.min(sorot + 1, jumlah - 1)
      : Math.max(sorot - 1, 0)
    perbaruiSorot()
    return
  }

  if (e.key === 'Enter') {
    const anak = daftar.children[sorot >= 0 ? sorot : 0]
    if (anak) {
      e.preventDefault()
      anak.click()
    }
  }
})

muat()
