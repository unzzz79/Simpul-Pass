/**
 * Popup ekstensi SIMPUL — versi mini aplikasi.
 *
 * Alur:
 *   1. tanya status ke jembatan
 *   2. minta daftar item (tanpa sandi)
 *   3. pemakai menyaring (cari / chip kategori) lalu membuka satu akun
 *   4. panel rincian meminta sandi HANYA untuk item itu (`rinci`)
 *   5. tombol "Isi di situs ini" menyuruh content script mengisi, popup menutup
 *
 * Sandi tidak pernah ikut dalam `daftar`. Ia hanya berpindah lewat `rinci`
 * (satu item, setelah barisnya ditekan) dan lewat `isi` ke content script.
 */

const HOST = 'id.simpul.jembatan'

/*
 * Ikon & warna kategori dibaca dari ikon.js (window.SIMPUL_IKON), yang
 * digenerate dari lucide milik aplikasi. Dulu di sini ada salinan tabel warna
 * dan huruf awal judul sebagai lambang; huruf itu tidak dipakai lagi — Kaka
 * minta ikon kategori Login seperti di desktop.
 */
const IKON_KAT = window.SIMPUL_IKON || { KATEGORI: {}, svgKategori: () => '', rupaKategori: () => ({ nama: 'Lainnya', warna: '#64748B', latar: '#E2E8F0' }) }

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
const chipBaris = el('chipBaris')
const rinciPanel = el('rinciPanel')
const rinciKosong = el('rinciKosong')
const rinciTanda = el('rinciTanda')

/* ------------------------------------------------------------------ */
/* Tema                                                                */
/* ------------------------------------------------------------------ */

/*
 * Tema dipaksa lewat `data-tema` di <html> (26 Des 2026). Tanpa nilai,
 * popup ikut setelan sistem seperti sebelumnya; tombol di kepala mengganti
 * antara terang dan gelap dan mengingat pilihannya.
 */
const KUNCI_TEMA = 'simpul-tema-popup'

const IKON_MATAHARI =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/>' +
  '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/></svg>'

const IKON_BULAN =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
  'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M20 14.5A8.2 8.2 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>'

function temaSekarang() {
  const dipaksa = document.documentElement.getAttribute('data-tema')
  if (dipaksa === 'gelap' || dipaksa === 'terang') return dipaksa
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'gelap' : 'terang'
}

function gambarTombolTema() {
  /* ikon menunjukkan tema yang akan DIPILIH, bukan yang sedang aktif */
  const berikutnya = temaSekarang() === 'gelap' ? 'terang' : 'gelap'
  const tombol = el('btnTema')
  tombol.innerHTML = berikutnya === 'gelap' ? IKON_BULAN : IKON_MATAHARI
  tombol.title = berikutnya === 'gelap' ? 'Ganti ke tema gelap' : 'Ganti ke tema terang'
}

function pasangTema() {
  let simpan = null
  try {
    simpan = localStorage.getItem(KUNCI_TEMA)
  } catch {
    /* localStorage bisa dilarang; popup tetap jalan tanpa ingatan tema */
  }
  if (simpan === 'gelap' || simpan === 'terang') {
    document.documentElement.setAttribute('data-tema', simpan)
  }
  gambarTombolTema()
}

pasangTema()

let domainTab = ''
let semuaItem = []
let sorot = -1
let kategoriAktif = ''
let akunAktif = null

/* ------------------------------------------------------------------ */
/* Menggambar                                                          */
/* ------------------------------------------------------------------ */

/**
 * Rupa kategori: nama, warna ikon, latar tile.
 * Kategori tak dikenal jatuh ke Login, sama seperti aplikasi (`KATEGORI[0]`).
 */
function rupa(kategori) {
  const k = IKON_KAT.rupaKategori(kategori)
  return { nama: k.nama, warna: k.warna, latar: k.latar }
}

/** chip: Semua + tiap kategori yang benar-benar ada isinya */
function gambarChip() {
  chipBaris.textContent = ''

  const ada = new Map()
  for (const a of semuaItem) ada.set(a.kategori || 'login', (ada.get(a.kategori || 'login') || 0) + 1)

  const buat = (id, label) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'chip' + (kategoriAktif === id ? ' aktif' : '')
    b.textContent = label
    b.setAttribute('role', 'tab')
    b.setAttribute('aria-selected', String(kategoriAktif === id))
    b.addEventListener('click', () => {
      kategoriAktif = kategoriAktif === id ? '' : id
      gambarChip()
      gambarDaftar()
    })
    chipBaris.append(b)
  }

  buat('', 'Semua')
  for (const [id, jumlah] of ada) {
    if (jumlah === 0) continue
    buat(id, rupa(id).nama)
  }
}

function gambarDaftar() {
  daftar.textContent = ''
  sorot = -1

  const tampil = kategoriAktif
    ? semuaItem.filter((a) => (a.kategori || 'login') === kategoriAktif)
    : semuaItem

  if (!tampil.length) {
    kosong.hidden = false
    el('kosongTeks').textContent = kotakCari.value.trim()
      ? 'Tidak ada akun yang cocok dengan kata itu.'
      : kategoriAktif
        ? 'Tidak ada akun di kategori ini.'
        : 'Brankas belum berisi akun.'
    return
  }
  kosong.hidden = true

  for (const akun of tampil) {
    const r = rupa(akun.kategori)

    const b = document.createElement('button')
    b.className = 'akun' + (akunAktif && akunAktif.id === akun.id ? ' dipilih' : '')
    b.type = 'button'
    b.setAttribute('role', 'option')
    b.setAttribute('aria-selected', String(!!akunAktif && akunAktif.id === akun.id))
    b.dataset.id = akun.id

    /*
     * Tile: gambar kalau ada, ikon kategori kalau tidak (26 Des 2026).
     *
     * Dulu tanpa gambar tile berisi huruf awal judul. Kaka minta ikon kategori
     * — bentuknya sama dengan aplikasi desktop dan langsung memberi tahu jenis
     * itemnya. Gambar unggahan tetap didahulukan; favicon jaringan TIDAK
     * diambil (270 permintaan bikin popup berat dan berkedip).
     */
    const tanda = document.createElement('span')
    if (akun.ikon) {
      tanda.className = 'akun-tanda gambar'
      const img = document.createElement('img')
      img.src = akun.ikon
      img.alt = ''
      img.addEventListener('error', () => {
        /* gambar rusak: jatuh ke ikon kategori, jangan kotak kosong */
        tanda.className = 'akun-tanda'
        tanda.textContent = ''
        tanda.innerHTML = IKON_KAT.svgKategori(akun.kategori, 18)
      })
      tanda.append(img)
    } else {
      tanda.className = 'akun-tanda'
      tanda.innerHTML = IKON_KAT.svgKategori(akun.kategori, 18)
    }
    tanda.style.setProperty('--tile-warna', r.warna)
    tanda.style.setProperty('--tile-latar', r.latar)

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

    b.addEventListener('click', () => bukaRinci(akun))
    daftar.append(b)
  }
}

function perbaruiSorot() {
  const anak = [...daftar.children]
  anak.forEach((a, i) => a.classList.toggle('sorot', i === sorot))
  if (sorot >= 0 && anak[sorot]) anak[sorot].scrollIntoView({ block: 'nearest' })
}

/* ------------------------------------------------------------------ */
/* Panel rincian                                                       */
/* ------------------------------------------------------------------ */

function ikonJalur(d) {
  return (
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'
  )
}

const IKON_SALIN = ikonJalur(
  '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/>',
)
const IKON_MATA = ikonJalur(
  '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
)

/**
 * Satu field di panel rincian — bentuk `.field` aplikasi desktop:
 * ikon di kiri, label kecil di atas nilai, tombol aksi di kanan.
 */
function baris(label, nilai, opsi) {
  const o = opsi || {}
  const b = document.createElement('div')
  b.className = 'rinci-baris'

  const ikon = document.createElement('span')
  ikon.className = 'ikon-field'
  ikon.innerHTML = IKON_KAT.svgIkon(o.ikon || 'dunia', 17)

  const teks = document.createElement('div')
  teks.className = 'rinci-teks'
  const l = document.createElement('div')
  l.className = 'rinci-label'
  l.textContent = label
  const v = document.createElement('div')
  v.className = 'rinci-nilai' + (o.mono ? ' mono' : '')
  v.textContent = o.tersembunyi ? '•'.repeat(10) : nilai
  teks.append(l, v)

  const aksi = document.createElement('div')
  aksi.className = 'rinci-aksi'

  if (o.tersembunyi) {
    const mata = document.createElement('button')
    mata.type = 'button'
    mata.className = 'btn-rinci'
    mata.innerHTML = IKON_MATA
    mata.title = 'Tampilkan'
    mata.addEventListener('click', () => {
      const tampil = v.textContent !== '•'.repeat(10)
      v.textContent = tampil ? '•'.repeat(10) : nilai
      mata.title = tampil ? 'Tampilkan' : 'Sembunyikan'
    })
    aksi.append(mata)
  }

  if (nilai) {
    const salin = document.createElement('button')
    salin.type = 'button'
    salin.className = 'btn-rinci'
    salin.innerHTML = IKON_SALIN
    salin.title = 'Salin'
    salin.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(nilai)
        salin.style.color = 'var(--aman)'
        setTimeout(() => (salin.style.color = ''), 900)
      } catch {
        el('statusKaki').textContent = 'Gagal menyalin.'
      }
    })
    aksi.append(salin)
  }

  b.append(ikon, teks, aksi)
  return b
}

async function bukaRinci(akun) {
  akunAktif = akun
  const jawab = await tanya({ aksi: 'rinci', id: akun.id })
  if (!jawab.ok) {
    el('statusKaki').textContent = jawab.galat ?? 'Gagal membuka akun.'
    return
  }

  const d = jawab.data ?? {}
  const r = rupa(d.kategori)

  el('rinciJudul').textContent = d.judul || akun.judul
  el('rinciKategori').textContent = r.nama

  const wadah = el('rinciIsi')
  wadah.textContent = ''

  /*
   * Urutan dan ikon mengikuti panel detail desktop: pengguna, sandi, 2FA,
   * situs, catatan, tag. Semua dibungkus satu kartu (`.rinci-kartu`) supaya
   * bentuknya sama dengan `.kartu` di aplikasi.
   */
  const kartu = document.createElement('div')
  kartu.className = 'rinci-kartu'
  if (d.pengguna) kartu.append(baris('Email atau nama pengguna', d.pengguna, { ikon: 'surat' }))
  if (d.sandi) kartu.append(baris('Kata sandi', d.sandi, { mono: true, tersembunyi: true, ikon: 'kunciKecil' }))
  if (d.kode) kartu.append(baris('Kode 2FA', d.kode, { mono: true, ikon: 'jam' }))
  if (d.domain) kartu.append(baris('Situs web', d.domain, { ikon: 'dunia' }))
  if (d.catatan) kartu.append(baris('Catatan', d.catatan, { ikon: 'catatan' }))
  if (d.tag?.length) kartu.append(baris('Tag', d.tag.join(', '), { ikon: 'tag' }))
  if (kartu.children.length) wadah.append(kartu)

  /* tanda kategori di kepala rincian memakai warna akun yang dibuka */
  /* tile kepala rincian: ikon kategori, sama dengan daftar */
  rinciTanda.innerHTML = IKON_KAT.svgKategori(d.kategori || akun.kategori, 22)
  rinciTanda.style.setProperty('--tile-warna', r.warna)
  rinciTanda.style.setProperty('--tile-latar', r.latar)

  rinciKosong.hidden = true
  rinciPanel.hidden = false

  /* sorot baris yang sedang terbuka, tanpa menggambar ulang seluruh daftar */
  for (const b of daftar.children) b.classList.remove('dipilih')
  const indeks = [...daftar.children].findIndex((b) => b.dataset.id === akun.id)
  if (indeks >= 0) {
    const baris = daftar.children[indeks]
    baris.classList.add('dipilih')
    baris.setAttribute('aria-selected', 'true')
  }
}

function kembali() {
  rinciPanel.hidden = true
  rinciKosong.hidden = false
  akunAktif = null
  for (const b of daftar.children) {
    b.classList.remove('dipilih')
    b.setAttribute('aria-selected', 'false')
  }
  kotakCari.focus()
}

/* ------------------------------------------------------------------ */
/* Aksi                                                                */
/* ------------------------------------------------------------------ */

async function isiDiSitus() {
  if (!akunAktif) return
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  if (!tab?.id) {
    el('statusKaki').textContent = 'Tidak ada tab aktif.'
    return
  }

  chrome.tabs.sendMessage(
    tab.id,
    { sumber: 'simpul-popup', aksi: 'isi', id: akunAktif.id },
    (jawab) => {
      if (chrome.runtime.lastError || !jawab?.ok) {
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

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
  try {
    const url = new URL(tab?.url ?? '')
    domainTab = url.hostname.replace(/^www\./, '')
  } catch {
    domainTab = ''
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
    gambarChip()
    gambarDaftar()
    el('statusKaki').textContent = jawab.galat ?? 'Gagal membaca brankas.'
    el('titik').className = 'titik bahaya'
    return
  }

  semuaItem = jawab.data?.item ?? []
  /* kategori yang sedang disaring bisa habis setelah pencarian baru */
  if (kategoriAktif && !semuaItem.some((a) => (a.kategori || 'login') === kategoriAktif)) {
    kategoriAktif = ''
  }
  gambarChip()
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
  el('keadaanIkon').innerHTML = ikonJalur(
    '<rect x="4" y="10.5" width="16" height="10" rx="2.5"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5"/>',
  )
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

/*
 * Ganti tema dengan efek MELINGKAR (26 Des 2026).
 *
 * View Transitions membuat tema baru muncul sebagai lingkaran yang melebar
 * dari tombol tema — bukan seluruh popup berkedip. Kalau peramban tidak
 * mendukung (atau pemakai meminta gerak dikurangi), tema berganti langsung;
 * fungsinya tidak boleh bergantung pada animasi.
 */
el('btnTema').addEventListener('click', () => {
  const berikutnya = temaSekarang() === 'gelap' ? 'terang' : 'gelap'
  const tombol = el('btnTema')

  const ganti = () => {
    document.documentElement.setAttribute('data-tema', berikutnya)
    try {
      localStorage.setItem(KUNCI_TEMA, berikutnya)
    } catch {
      /* tanpa localStorage tema hanya berlaku sampai popup ditutup */
    }
    gambarTombolTema()
  }

  const kurangiGerak = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!document.startViewTransition || kurangiGerak) {
    ganti()
    tombol.classList.add('mutar')
    setTimeout(() => tombol.classList.remove('mutar'), 340)
    return
  }

  const kotak = tombol.getBoundingClientRect()
  const x = kotak.left + kotak.width / 2
  const y = kotak.top + kotak.height / 2

  const transisi = document.startViewTransition(ganti)
  transisi.ready.then(() => {
    /* jari-jari sampai sudut terjauh supaya lingkaran menutup seluruh popup */
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      {
        duration: 380,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
        pseudoElement: '::view-transition-new(root)',
      },
    )
  })
  tombol.classList.add('mutar')
  setTimeout(() => tombol.classList.remove('mutar'), 420)
})

el('btnBuat').addEventListener('click', () => {
  chrome.runtime.sendMessage({ sumber: 'simpul-buat-item' })
  window.close()
})

el('btnIsi').addEventListener('click', isiDiSitus)

let jedaCari = 0
kotakCari.addEventListener('input', () => {
  clearTimeout(jedaCari)
  jedaCari = setTimeout(ambilDaftar, 130)
})

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && akunAktif) {
    e.preventDefault()
    kembali()
    return
  }
  if (isi.hidden) return

  const jumlah = daftar.children.length

  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    if (!jumlah) return
    sorot = e.key === 'ArrowDown' ? Math.min(sorot + 1, jumlah - 1) : Math.max(sorot - 1, 0)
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

/* ikon kolom kanan saat belum ada akun dipilih */
el('rinciKosongIkon').innerHTML = ikonJalur(
  '<rect x="4" y="3" width="16" height="18" rx="2.5"/><path d="M8 8h8M8 12h8M8 16h5"/>',
)

/* ------------------------------------------------------------------ */
/* Penyedia passkey (25 Des 2026)                                      */
/* ------------------------------------------------------------------ */

const btnPasskey = el('btnPasskey')

async function muatPasskey() {
  if (!btnPasskey) return
  let keadaan = { didukung: false, aktif: false }
  try {
    keadaan = (await chrome.runtime.sendMessage({ sumber: 'simpul-passkey-status' })) || keadaan
  } catch {
    /* service worker sedang bangun */
  }
  if (!keadaan.didukung) {
    btnPasskey.hidden = true
    return
  }
  btnPasskey.hidden = false
  btnPasskey.classList.toggle('aktif', !!keadaan.aktif)
  btnPasskey.textContent = keadaan.aktif ? 'Passkey: SIMPUL' : 'Passkey: mati'
  btnPasskey.title = keadaan.aktif
    ? 'SIMPUL Pass sedang menjadi penyedia passkey. Klik untuk mematikan.'
    : 'Klik supaya SIMPUL Pass menjadi penyedia passkey di peramban ini.'
}

btnPasskey?.addEventListener('click', async () => {
  const sekarang = (await chrome.runtime.sendMessage({ sumber: 'simpul-passkey-status' })) || {}
  btnPasskey.disabled = true
  try {
    const r = await chrome.runtime.sendMessage({ sumber: 'simpul-passkey', nyala: !sekarang.aktif })
    if (!r || !r.ok) {
      el('statusKaki').textContent = (r && r.galat) || 'Gagal mengatur passkey.'
    }
  } catch (e) {
    el('statusKaki').textContent = String(e)
  }
  btnPasskey.disabled = false
  await muatPasskey()
})

muatPasskey()

muat()
