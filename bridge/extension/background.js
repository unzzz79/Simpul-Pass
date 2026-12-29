/**
 * Jembatan antara content script dan aplikasi SIMPUL.
 *
 * Peramban MV3 mematikan service worker saat menganggur, jadi setiap pesan
 * membuat koneksi native baru. Itu memang disengaja: `sendNativeMessage`
 * menutup proses host setiap kali, sehingga host tidak pernah menyimpan
 * token atau sandi di memori lebih lama dari satu permintaan.
 *
 * Sejak 25 Des 2026 ekstensi juga menjadi penyedia passkey lewat
 * `chrome.webAuthenticationProxy` (Chromium/Brave):
 *
 *   situs --navigator.credentials--> [proxy ekstensi] --native--> simpul-host
 *        --> aplikasi SIMPUL (konfirmasi pemakai + tanda tangan ES256)
 *
 * API proxy tidak mengirim origin, jadi origin diambil dari tab aktif dan
 * dicocokkan dengan rpId sebelum permintaan diteruskan.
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

  /* Popup: nyalakan/matikan SIMPUL sebagai penyedia passkey. */
  if (pesan.sumber === 'simpul-passkey') {
    ;(async () => {
      if (pesan.nyala) {
        const r = await pasangProxy()
        if (r.ok) await chrome.storage.local.set({ [KUNCI_PASSKEY]: true })
        balas(r)
      } else {
        await lepasProxy()
        await chrome.storage.local.set({ [KUNCI_PASSKEY]: false })
        balas({ ok: true })
      }
    })()
    return true
  }

  /* Popup: baca keadaan passkey sekarang. */
  if (pesan.sumber === 'simpul-passkey-status') {
    ;(async () => {
      const { [KUNCI_PASSKEY]: aktif } = await chrome.storage.local.get(KUNCI_PASSKEY)
      balas({ ok: true, didukung: punyaProxy(), aktif: !!aktif })
    })()
    return true
  }

  /*
   * CACHE DAFTAR DI MEMORI SERVICE WORKER (26 Des 2026).
   *
   * Proton Pass terasa ringan karena popup-nya tidak memanggil apa pun saat
   * dibuka: isinya datang dari salinan terenkripsi di dalam peramban. Kita
   * tidak bisa menyalin isi brankas ke peramban (itu melanggar model
   * keamanan SIMPUL), tetapi kita bisa menghindari PROSES BARU tiap popup:
   * hasil `daftar_item` disimpan di memori service worker dan dipakai ulang.
   *
   * Aturan cache:
   *   · hanya metadata daftar (judul, pengguna, domain, kategori) — TIDAK ada
   *     sandi, TIDAK ada seed 2FA. Sandi tetap hanya lewat `rinci`.
   *   · dibuang saat brankas dikunci, saat item ditambah/ubah/hapus, dan
   *     paling lama 60 detik (supaya perubahan dari jendela aplikasi ikut
   *     terlihat walau pemberitahuannya terlewat).
   *   · service worker mati = cache hilang, dan itu tidak apa-apa.
   */
  if (pesan.sumber === 'simpul-daftar-cache') {
    ;(async () => {
      const sekarang = Date.now()
      if (cacheDaftar && sekarang - cacheDaftar.waktu < UMUR_CACHE && !pesan.paksa) {
        balas({ ok: true, dariCache: true, ...cacheDaftar })
        return
      }
      chrome.runtime.sendNativeMessage(
        HOST,
        { aksi: 'perintah', perintah: 'muat_awal', args: {} },
        (jawaban) => {
          if (chrome.runtime.lastError) {
            balas({ ok: false, galat: chrome.runtime.lastError.message })
            return
          }
          if (!jawaban?.ok) {
            balas({ ok: false, galat: jawaban?.galat ?? 'Gagal membaca brankas.' })
            return
          }
          cacheDaftar = {
            waktu: Date.now(),
            item: jawaban.data?.item ?? [],
            brankas: jawaban.data?.brankas ?? [],
            status: jawaban.data?.status ?? null,
            gaya: jawaban.data?.gaya ?? {},
            sampah: jawaban.data?.sampah ?? [],
          }
          balas({ ok: true, dariCache: false, ...cacheDaftar })
        },
      )
    })()
    return true
  }

  /* Brankas berubah / dikunci: buang cache supaya popup berikutnya segar. */
  if (pesan.sumber === 'simpul-lupakan-cache') {
    cacheDaftar = null
    balas({ ok: true })
    return false
  }

  /*
   * Jendela ekstensi = bundel aplikasi yang sama (26 Des 2026).
   *
   * Halaman popup memanggil `invoke('...')` seperti di dalam Tauri; jembatan
   * tiruan di `aplikasi/` mengubahnya menjadi pesan ini, lalu diteruskan ke
   * aplikasi lewat native messaging. Daftar perintah yang boleh dijawab
   * ditentukan di Rust (`IZIN_EKSTENSI`), bukan di sini.
   */
  if (pesan.sumber === 'simpul-perintah') {
    /* perintah yang mengubah data: cache daftar tidak lagi benar */
    if (PERINTAH_UBAH.has(pesan.perintah)) cacheDaftar = null
    chrome.runtime.sendNativeMessage(
      HOST,
      { aksi: 'perintah', perintah: pesan.perintah, args: pesan.args ?? {} },
      (jawaban) => {
        if (chrome.runtime.lastError) {
          balas({ ok: false, galat: chrome.runtime.lastError.message })
          return
        }
        balas(jawaban ?? { ok: false, galat: 'Tidak ada jawaban dari SIMPUL.' })
      },
    )
    return true
  }

  /* Bilah bawah popup: keadaan sambungan + jumlah item. */
  if (pesan.sumber === 'simpul-keadaan') {
    chrome.runtime.sendNativeMessage(HOST, { aksi: 'status' }, (status) => {
      if (chrome.runtime.lastError || !status?.ok) {
        /* Sebabnya diteruskan ke popup. Dulu semua kegagalan dijawab
           { terbuka: false } saja, jadi popup hanya bisa menulis "Aplikasi
           SIMPUL tidak berjalan" walau sebabnya lain - host belum terdaftar,
           brankas terkunci, atau aplikasi baru saja ditutup saat build
           (Kaka, 29 Des 2026: "layanan ga aktif mulu"). */
        balas({
          terbuka: false,
          jumlah: 0,
          galat: chrome.runtime.lastError?.message || status?.galat || 'Tidak ada jawaban dari SIMPUL.',
        })
        return
      }
      if (!status.data?.terbuka) {
        balas({ terbuka: false, jumlah: 0 })
        return
      }
      chrome.runtime.sendNativeMessage(
        HOST,
        { aksi: 'perintah', perintah: 'daftar_item', args: {} },
        (daftar) => {
          if (chrome.runtime.lastError || !daftar?.ok) {
            balas({ terbuka: true, jumlah: 0 })
            return
          }
          balas({ terbuka: true, jumlah: (daftar.data ?? []).length })
        },
      )
    })
    return true
  }

  /* "Isi di situs ini" tanpa memilih baris: pakai akun pertama yang cocok. */
  if (pesan.sumber === 'simpul-isi-tab') {
    chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
      if (!tab?.id || !tab.url) {
        balas({ ok: false, galat: 'Tab aktif tidak terbaca.' })
        return
      }
      let host = ''
      try {
        host = new URL(tab.url).hostname.replace(/^www\./, '')
      } catch {
        balas({ ok: false, galat: 'Halaman ini tidak bisa diisi.' })
        return
      }
      chrome.runtime.sendNativeMessage(HOST, { aksi: 'cari', domain: host }, (jawab) => {
        if (chrome.runtime.lastError || !jawab?.ok) {
          balas({ ok: false, galat: jawab?.galat ?? 'Gagal membaca brankas.' })
          return
        }
        const daftar = jawab.data?.item ?? []
        const akun = daftar.find((a) => a.punyaSandi) ?? daftar[0]
        if (!akun) {
          balas({ ok: false, galat: `Tidak ada akun untuk ${host}.` })
          return
        }
        chrome.tabs.sendMessage(
          tab.id,
          { sumber: 'simpul-popup', aksi: 'isi', id: akun.id },
          (hasil) => {
            if (chrome.runtime.lastError || !hasil?.ok) {
              balas({ ok: false, galat: 'Halaman ini tidak bisa diisi. Muat ulang lalu coba lagi.' })
              return
            }
            balas({ ok: true })
          },
        )
      })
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

/* ================================================================ */
/* Passkey — penyedia lewat chrome.webAuthenticationProxy           */
/* ================================================================ */

const KUNCI_PASSKEY = 'passkeyAktif'

/* cache daftar (lihat blok 'simpul-daftar-cache'); hilang saat worker mati */
const UMUR_CACHE = 60_000
let cacheDaftar = null

/* perintah yang mengubah isi brankas — cache harus dibuang setelahnya */
const PERINTAH_UBAH = new Set([
  'tambah_item', 'ubah_item', 'hapus_item', 'pulihkan_item', 'hapus_permanen',
  'buka_vault', 'kunci_vault', 'ganti_sandi', 'jalankan_impor', 'pindahkan_impor',
])

function punyaProxy() {
  return !!(chrome.webAuthenticationProxy && chrome.webAuthenticationProxy.attach)
}

/** kirim satu permintaan ke host native */
function tanyaHost(isi) {
  return new Promise((selesai) => {
    /* Permintaan passkey menunggu pemakai menekan konfirmasi di aplikasi;
     * panggilan API berkala menjaga service worker MV3 tetap hidup. */
    const napas = setInterval(() => {
      try {
        chrome.runtime.getPlatformInfo(() => {})
      } catch {
        /* abaikan */
      }
    }, 20000)
    const akhiri = (v) => {
      clearInterval(napas)
      selesai(v)
    }
    try {
      chrome.runtime.sendNativeMessage(HOST, isi, (jawaban) => {
        if (chrome.runtime.lastError) {
          akhiri({ ok: false, galat: chrome.runtime.lastError.message })
          return
        }
        akhiri(jawaban ?? { ok: false, galat: 'Tidak ada jawaban dari SIMPUL.' })
      })
    } catch (e) {
      akhiri({ ok: false, galat: String(e) })
    }
  })
}

/**
 * Origin + hostname tab aktif.
 *
 * CreateRequest/GetRequest dari API proxy hanya membawa opsi WebAuthn, bukan
 * origin pemanggil. Sama seperti pengelola sandi lain, origin diambil dari
 * tab aktif lalu rpId dicocokkan dengan hostname-nya.
 */
async function originTabAktif() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
    if (!tab || !tab.url) return null
    const u = new URL(tab.url)
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null
    return { origin: u.origin, host: u.hostname }
  } catch {
    return null
  }
}

/**
 * Konteks permintaan: origin + hostname pemanggil.
 *
 * CreateRequest/GetRequest dari API proxy tidak membawa origin di akar, tetapi
 * Chromium menyuntik `extensions.remoteDesktopClientOverride` yang sudah
 * diverifikasi peramban (origin halaman + sameOriginWithAncestors). Itu yang
 * dipakai lebih dulu — lebih aman daripada menebak dari tab aktif, karena tab
 * aktif bisa saja bukan halaman yang memanggil WebAuthn. Tab aktif hanya
 * cadangan bila konteks itu tidak ada.
 */
async function konteksPermintaan(opsi) {
  const ctx = opsi && opsi.extensions && opsi.extensions.remoteDesktopClientOverride
  if (ctx && typeof ctx.origin === 'string') {
    try {
      const u = new URL(ctx.origin)
      if (u.protocol === 'https:' || u.protocol === 'http:') {
        return { origin: u.origin, host: u.hostname, tab: false }
      }
    } catch {
      /* jatuh ke tab aktif */
    }
  }
  const t = await originTabAktif()
  if (!t) return null
  return { ...t, tab: true }
}

/** requestDetailsJson Chrome = opsi W3C di akar; terima juga yang dibungkus `publicKey`. */
function opsiDari(teks) {
  const akar = JSON.parse(teks || '{}')
  const opsi = (akar && akar.publicKey) || akar || {}
  if (opsi.extensions === undefined && akar && akar.extensions) opsi.extensions = akar.extensions
  return opsi
}

/** Nama peramban + sistem untuk ditampilkan di popup passkey, mis. "Brave · Windows". */
async function namaPerangkat() {
  const ua = navigator.userAgent || ''
  let browser = 'Chrome'
  try {
    if (navigator.brave && (await navigator.brave.isBrave())) browser = 'Brave'
    else if (/Edg\//.test(ua)) browser = 'Edge'
    else if (/OPR\//.test(ua)) browser = 'Opera'
  } catch {
    /* biarkan Chrome */
  }
  const os = /Windows/.test(ua)
    ? 'Windows'
    : /Android/.test(ua)
      ? 'Android'
      : /Mac OS X|Macintosh/.test(ua)
        ? 'macOS'
        : /Linux/.test(ua)
          ? 'Linux'
          : ''
  return os ? `${browser} · ${os}` : browser
}

function rpCocok(rpId, host) {
  const a = String(rpId || '').toLowerCase()
  const b = String(host || '').toLowerCase()
  return !!a && (b === a || b.endsWith('.' + a))
}

function galatPk(pesan, nama) {
  const e = new Error(pesan)
  e.nama = nama || 'NotAllowedError'
  return e
}

async function pasangProxy() {
  if (!punyaProxy()) {
    return { ok: false, galat: 'Peramban ini belum mendukung API passkey (butuh Chromium 115+).' }
  }
  try {
    await chrome.webAuthenticationProxy.attach()
    return { ok: true }
  } catch (e) {
    return { ok: false, galat: String((e && e.message) || e) }
  }
}

async function lepasProxy() {
  try {
    await chrome.webAuthenticationProxy.detach()
  } catch {
    /* sudah terlepas */
  }
}

/** pulihkan status attach setiap service worker bangun */
async function pulihkanProxy() {
  if (!punyaProxy()) return
  try {
    const { [KUNCI_PASSKEY]: aktif } = await chrome.storage.local.get(KUNCI_PASSKEY)
    if (aktif) await chrome.webAuthenticationProxy.attach()
  } catch {
    /* sudah terpasang atau ditolak: popup akan menunjukkan keadaan */
  }
}

pulihkanProxy()
chrome.runtime.onStartup.addListener(pulihkanProxy)
chrome.runtime.onInstalled.addListener(pulihkanProxy)

if (punyaProxy()) {
  chrome.webAuthenticationProxy.onCreateRequest.addListener(async (info) => {
    try {
      const opsi = opsiDari(info.requestDetailsJson)
      const rp = opsi.rp || {}
      const user = opsi.user || {}
      const t = await konteksPermintaan(opsi)
      if (!t) throw galatPk('Tidak ada konteks situs untuk permintaan passkey.')
      if (!rp.id || !rpCocok(rp.id, t.host)) {
        throw galatPk('Domain permintaan passkey tidak cocok dengan situs pemanggil.')
      }
      if (!opsi.challenge) throw galatPk('Permintaan passkey tanpa challenge.')
      const clientDataJSON = JSON.stringify({
        type: 'webauthn.create',
        challenge: opsi.challenge,
        origin: t.origin,
        crossOrigin: !!(opsi.extensions && opsi.extensions.remoteDesktopClientOverride && opsi.extensions.remoteDesktopClientOverride.sameOriginWithAncestors === false),
      })
      /* Situs seperti Google meminta `credProps` untuk tahu passkey-nya
       * discoverable. Chrome meneruskan clientExtensionResults dari
       * responseJson apa adanya ke halaman. */
      const mintaCredProps = !!(opsi.extensions && opsi.extensions.credProps)
      const excludeIds = Array.isArray(opsi.excludeCredentials)
        ? opsi.excludeCredentials.map((c) => c && c.id).filter(Boolean)
        : []
      const jawab = await tanyaHost({
        aksi: 'passkey_buat',
        rpId: rp.id,
        rpNama: rp.name || '',
        userId: user.id || '',
        userName: user.name || '',
        userDisplay: user.displayName || '',
        challenge: opsi.challenge,
        origin: t.origin,
        clientDataJSON,
        excludeIds,
        perangkat: await namaPerangkat(),
      })
      if (!jawab.ok || !jawab.data || !jawab.data.respons) {
        throw galatPk(jawab.galat || 'Passkey tidak dibuat.', jawab.galat && /sudah ada/i.test(jawab.galat) ? 'InvalidStateError' : undefined)
      }
      let respons = jawab.data.respons
      if (mintaCredProps) {
        try {
          const obj = JSON.parse(respons)
          obj.clientExtensionResults = Object.assign({}, obj.clientExtensionResults, { credProps: { rk: true } })
          respons = JSON.stringify(obj)
        } catch {
          /* biarkan apa adanya */
        }
      }
      await chrome.webAuthenticationProxy.completeCreateRequest({
        requestId: info.requestId,
        responseJson: respons,
      })
    } catch (e) {
      try {
        await chrome.webAuthenticationProxy.completeCreateRequest({
          requestId: info.requestId,
          error: { name: e.nama || 'NotAllowedError', message: String((e && e.message) || e) },
        })
      } catch {
        /* permintaan sudah dibatalkan */
      }
    }
  })

  chrome.webAuthenticationProxy.onGetRequest.addListener(async (info) => {
    try {
      const opsi = opsiDari(info.requestDetailsJson)
      const rpId = opsi.rpId || ''
      const t = await konteksPermintaan(opsi)
      if (!t) throw galatPk('Tidak ada konteks situs untuk permintaan passkey.')
      if (!rpId || !rpCocok(rpId, t.host)) {
        throw galatPk('Domain permintaan passkey tidak cocok dengan situs pemanggil.')
      }
      if (!opsi.challenge) throw galatPk('Permintaan passkey tanpa challenge.')
      const allowIds = Array.isArray(opsi.allowCredentials)
        ? opsi.allowCredentials.map((c) => c && c.id).filter(Boolean)
        : []
      const clientDataJSON = JSON.stringify({
        type: 'webauthn.get',
        challenge: opsi.challenge,
        origin: t.origin,
        crossOrigin: !!(opsi.extensions && opsi.extensions.remoteDesktopClientOverride && opsi.extensions.remoteDesktopClientOverride.sameOriginWithAncestors === false),
      })
      const jawab = await tanyaHost({
        aksi: 'passkey_pakai',
        rpId,
        challenge: opsi.challenge,
        origin: t.origin,
        clientDataJSON,
        credId: allowIds.length === 1 ? allowIds[0] : '',
        allowIds,
      })
      if (!jawab.ok || !jawab.data || !jawab.data.respons) {
        throw galatPk(jawab.galat || 'Passkey tidak ditemukan.')
      }
      await chrome.webAuthenticationProxy.completeGetRequest({
        requestId: info.requestId,
        responseJson: jawab.data.respons,
      })
    } catch (e) {
      try {
        await chrome.webAuthenticationProxy.completeGetRequest({
          requestId: info.requestId,
          error: { name: e.nama || 'NotAllowedError', message: String((e && e.message) || e) },
        })
      } catch {
        /* permintaan sudah dibatalkan */
      }
    }
  })

  /* SIMPUL menyediakan verifikasi pengguna (konfirmasi di aplikasi). */
  chrome.webAuthenticationProxy.onIsUvpaaRequest.addListener(async (info) => {
    try {
      await chrome.webAuthenticationProxy.completeIsUvpaaRequest({
        requestId: info.requestId,
        isUvpaa: true,
      })
    } catch {
      /* permintaan sudah dibatalkan */
    }
  })

  chrome.webAuthenticationProxy.onRequestCanceled.addListener(() => {
    /* sisi aplikasi akan menunggu sampai pemakai menjawab atau batas waktu */
  })
}
