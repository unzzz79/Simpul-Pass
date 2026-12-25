/*
 * Passkey (WebAuthn) versi peramban — untuk demo dan uji UI tanpa Tauri.
 *
 * Di aplikasi sungguhan (Tauri), kriptografi passkey dijalankan Rust
 * (`vault-core::passkey`). Berkas ini hanya pengganti saat berjalan di
 * peramban biasa: memakai WebCrypto ECDSA P-256 untuk membuat kunci,
 * menyusun attestation "none", dan menandatangani asersi.
 *
 * Bentuk keluaran sama persis dengan versi Rust (JSON Passkey + JSON
 * PublicKeyCredential) supaya alur UI bisa diuji ujung ke ujung.
 */

export type PasskeyDemo = {
  id: string
  rp_id: string
  rp_nama: string
  user_id: string
  nama_pengguna: string
  nama_tampil: string
  kunci_publik: string
  kunci_privat: string
  hitungan: number
  dibuat: string
  terakhir: string
  cadangan: boolean
  perangkat?: string
  dibuat_pada?: string
}

const TEKS = new TextEncoder()

function b64uEnc(b: Uint8Array): string {
  let s = ''
  for (const x of b) s += String.fromCharCode(x)
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function b64uDec(s: string): Uint8Array {
  const t = s.replace(/-/g, '+').replace(/_/g, '/')
  const penuh = t + '='.repeat((4 - (t.length % 4)) % 4)
  const b = atob(penuh)
  const out = new Uint8Array(b.length)
  for (let i = 0; i < b.length; i++) out[i] = b.charCodeAt(i)
  return out
}

async function sha256(b: Uint8Array): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', b as BufferSource))
}

/* ------------------------------ CBOR mini ------------------------------ */

function kepala(out: number[], mayor: number, n: number) {
  const m = mayor << 5
  if (n < 24) out.push(m | n)
  else if (n < 0x100) out.push(m | 24, n)
  else if (n < 0x10000) out.push(m | 25, (n >> 8) & 0xff, n & 0xff)
  else out.push(m | 26, (n >>> 24) & 0xff, (n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff)
}
const cu = (o: number[], n: number) => kepala(o, 0, n)
const cn = (o: number[], n: number) => kepala(o, 1, n)
const cb = (o: number[], b: Uint8Array) => {
  kepala(o, 2, b.length)
  for (const x of b) o.push(x)
}
const cstr = (o: number[], s: string) => {
  const b = TEKS.encode(s)
  kepala(o, 3, b.length)
  for (const x of b) o.push(x)
}
const cmap = (o: number[], n: number) => kepala(o, 5, n)

function coseKunci(x: Uint8Array, y: Uint8Array): Uint8Array {
  const o: number[] = []
  cmap(o, 5)
  cu(o, 1)
  cu(o, 2) // kty EC2
  cu(o, 3)
  cn(o, 6) // alg -7 ES256
  cn(o, 0)
  cu(o, 1) // crv P-256
  cn(o, 1)
  cb(o, x)
  cn(o, 2)
  cb(o, y)
  return new Uint8Array(o)
}

function attestationNone(authData: Uint8Array): Uint8Array {
  const o: number[] = []
  cmap(o, 3)
  cstr(o, 'fmt')
  cstr(o, 'none')
  cstr(o, 'attStmt')
  cmap(o, 0)
  cstr(o, 'authData')
  cb(o, authData)
  return new Uint8Array(o)
}

function gabung(...bagian: Uint8Array[]): Uint8Array {
  const n = bagian.reduce((a, b) => a + b.length, 0)
  const out = new Uint8Array(n)
  let p = 0
  for (const b of bagian) {
    out.set(b, p)
    p += b.length
  }
  return out
}

async function authDasar(rpId: string, flags: number, hitungan: number): Promise<Uint8Array> {
  const hash = await sha256(TEKS.encode(rpId))
  const b = new Uint8Array(37)
  b.set(hash, 0)
  b[32] = flags
  new DataView(b.buffer).setUint32(33, hitungan, false)
  return b
}

function derDariRaw(raw: Uint8Array): Uint8Array {
  const potong = (a: Uint8Array) => {
    let i = 0
    while (i < a.length - 1 && a[i] === 0) i++
    let r: Uint8Array = a.slice(i)
    if (r[0] & 0x80) r = gabung(new Uint8Array([0]), r)
    return r
  }
  const r = potong(raw.slice(0, 32))
  const s = potong(raw.slice(32))
  return gabung(new Uint8Array([0x30, 2 + r.length + 2 + s.length, 0x02, r.length]), r, new Uint8Array([0x02, s.length]), s)
}

/* ------------------------------ operasi -------------------------------- */

export async function buatDemo(opsi: {
  rp_id: string
  rp_nama?: string
  user_id?: string
  nama_pengguna?: string
  nama_tampil?: string
  cadangan?: boolean
  hari?: string
  perangkat?: string
  dibuat_pada?: string
}): Promise<PasskeyDemo> {
  const rp = opsi.rp_id.trim()
  if (!rp) throw new Error('rp_id passkey kosong')
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
  const jwk = await crypto.subtle.exportKey('jwk', kp.privateKey)
  if (!jwk.x || !jwk.y || !jwk.d) throw new Error('kunci P-256 gagal dibuat')
  const cose = coseKunci(b64uDec(jwk.x), b64uDec(jwk.y))
  const id = new Uint8Array(32)
  crypto.getRandomValues(id)
  const uid = opsi.user_id?.trim()
    ? opsi.user_id.trim()
    : b64uEnc((() => {
        const u = new Uint8Array(16)
        crypto.getRandomValues(u)
        return u
      })())
  return {
    id: b64uEnc(id),
    rp_id: rp,
    rp_nama: (opsi.rp_nama ?? '').trim(),
    user_id: uid,
    nama_pengguna: (opsi.nama_pengguna ?? '').trim(),
    nama_tampil: (opsi.nama_tampil ?? '').trim(),
    kunci_publik: b64uEnc(cose),
    kunci_privat: jwk.d,
    hitungan: 0,
    dibuat: opsi.hari ?? '',
    terakhir: '',
    cadangan: !!opsi.cadangan,
    perangkat: (opsi.perangkat ?? '').trim(),
    dibuat_pada: (opsi.dibuat_pada ?? '').trim(),
  }
}

export async function registrasiDemo(k: PasskeyDemo, clientDataJSON: string): Promise<string> {
  const flags = 0x45 | (k.cadangan ? 0x18 : 0) // UP|UV|AT (+BE|BS)
  const dasar = await authDasar(k.rp_id, flags, k.hitungan)
  const cred = b64uDec(k.id)
  const cose = b64uDec(k.kunci_publik)
  const panjang = new Uint8Array(2)
  new DataView(panjang.buffer).setUint16(0, cred.length, false)
  const auth = gabung(dasar, new Uint8Array(16), panjang, cred, cose)
  const att = attestationNone(auth)
  const cd = TEKS.encode(clientDataJSON)
  return JSON.stringify({
    id: k.id,
    rawId: k.id,
    type: 'public-key',
    authenticatorAttachment: 'platform',
    clientExtensionResults: {},
    response: {
      clientDataJSON: b64uEnc(cd),
      attestationObject: b64uEnc(att),
      authenticatorData: b64uEnc(auth),
      publicKeyAlgorithm: -7,
      publicKey: k.kunci_publik,
      transports: ['internal'],
    },
  })
}

async function kunciTandaTangan(k: PasskeyDemo): Promise<CryptoKey> {
  const cose = b64uDec(k.kunci_publik)
  // Ambil x dan y dari COSE: setelah header 1:2, 3:-7, -1:1, -2:bstr(32), -3:bstr(32)
  // indeks: [0]=map5, [1..6]=kty/alg/crv, [7..9]=header bstr(-2), [10..41]=x,
  // [42..44]=header bstr(-3), [45..76]=y
  const x = cose.slice(10, 42)
  const y = cose.slice(45, 77)
  return crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: b64uEnc(x), y: b64uEnc(y), d: k.kunci_privat, ext: true },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  )
}

export async function asersiDemo(
  k: PasskeyDemo,
  clientDataJSON: string,
  clientDataHash?: string,
): Promise<{ respons: string; passkey: string }> {
  const baru = (k.hitungan + 1) >>> 0
  const flags = 0x05 | (k.cadangan ? 0x18 : 0) // UP|UV (+BE|BS)
  const auth = await authDasar(k.rp_id, flags, baru)
  const hash = clientDataHash ? b64uDec(clientDataHash) : await sha256(TEKS.encode(clientDataJSON))
  const pesan = gabung(auth, hash)
  const kunci = await kunciTandaTangan(k)
  const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kunci, pesan as BufferSource))
  const sig = derDariRaw(raw)
  const cd = TEKS.encode(clientDataJSON)
  const hasil = {
    id: k.id,
    rawId: k.id,
    type: 'public-key',
    authenticatorAttachment: 'platform',
    clientExtensionResults: {},
    response: {
      clientDataJSON: b64uEnc(cd),
      authenticatorData: b64uEnc(auth),
      signature: b64uEnc(sig),
      userHandle: k.user_id,
    },
  }
  const baruK: PasskeyDemo = { ...k, hitungan: baru }
  return { respons: JSON.stringify(hasil), passkey: JSON.stringify(baruK) }
}
