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
      const opsi = JSON.parse(info.requestDetailsJson || '{}')
      const rp = opsi.rp || {}
      const user = opsi.user || {}
      const t = await originTabAktif()
      if (!t) throw galatPk('Tab aktif bukan situs web.')
      if (!rp.id || !rpCocok(rp.id, t.host)) {
        throw galatPk('Domain permintaan passkey tidak cocok dengan tab aktif.')
      }
      if (!opsi.challenge) throw galatPk('Permintaan passkey tanpa challenge.')
      const clientDataJSON = JSON.stringify({
        type: 'webauthn.create',
        challenge: opsi.challenge,
        origin: t.origin,
        crossOrigin: false,
      })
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
      })
      if (!jawab.ok || !jawab.data || !jawab.data.respons) {
        throw galatPk(jawab.galat || 'Passkey tidak dibuat.')
      }
      await chrome.webAuthenticationProxy.completeCreateRequest({
        requestId: info.requestId,
        responseJson: jawab.data.respons,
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
      const opsi = JSON.parse(info.requestDetailsJson || '{}')
      const rpId = opsi.rpId || ''
      const t = await originTabAktif()
      if (!t) throw galatPk('Tab aktif bukan situs web.')
      if (!rpId || !rpCocok(rpId, t.host)) {
        throw galatPk('Domain permintaan passkey tidak cocok dengan tab aktif.')
      }
      if (!opsi.challenge) throw galatPk('Permintaan passkey tanpa challenge.')
      const allowIds = Array.isArray(opsi.allowCredentials)
        ? opsi.allowCredentials.map((c) => c && c.id).filter(Boolean)
        : []
      const clientDataJSON = JSON.stringify({
        type: 'webauthn.get',
        challenge: opsi.challenge,
        origin: t.origin,
        crossOrigin: false,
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
