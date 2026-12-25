import type { Item } from '../hook/useVault'
import type { Passkey } from '../jembatan'

/**
 * Passkey menempel ke item Login (25 Des 2026).
 *
 * Sebelumnya passkey disimpan sebagai item berkategori `passkey` sendiri —
 * hasilnya satu akun punya dua baris (login dan passkey) dan kartunya kosong
 * karena kategori itu tidak punya medan. Sekarang kredensialnya tinggal di
 * `item.tambahan.passkey` milik item Login yang sama, seperti sandi dan TOTP.
 *
 * Item lama berkategori `passkey` tetap dibaca lewat fungsi ini supaya tidak
 * ada kredensial yang hilang saat brankas lama dibuka.
 */

/** Ambil kredensial passkey dari sebuah item; null bila tidak ada/rusak. */
export function bacaPasskey(item: Item | null | undefined): Passkey | null {
  const teks = item?.tambahan?.passkey
  if (!teks) return null
  try {
    const pk = JSON.parse(teks) as Passkey
    return pk && pk.id ? pk : null
  } catch {
    return null
  }
}

/** Apakah item ini menyimpan passkey. */
export function punyaPasskey(item: Item | null | undefined): boolean {
  return bacaPasskey(item) !== null
}

/**
 * Apakah item Login ini milik domain + akun yang diminta situs.
 *
 * Domain dicocokkan sebagai sufiks (accounts.google.com cocok dengan
 * google.com), akun dibandingkan tanpa membedakan besar-kecil huruf.
 * Nama pengguna yang dikirim situs bisa berupa email atau username; item
 * menyimpannya di `email`.
 */
export function cocokDenganLogin(item: Item, rpId: string, akun: string): boolean {
  if (item.kategori !== 'login' && item.kategori !== 'passkey') return false
  const rp = (rpId || '').trim().toLowerCase()
  if (!rp) return false
  const domainCocok = (item.domain ?? []).some((d) => {
    let host = String(d).trim().toLowerCase()
    host = host.replace(/^[a-z]+:\/\//, '').replace(/\/.*$/, '')
    if (!host) return false
    return host === rp || host.endsWith('.' + rp) || rp.endsWith('.' + host)
  })
  if (!domainCocok) return false
  const mau = (akun || '').trim().toLowerCase()
  if (!mau) return true
  const ada = (item.email ?? '').trim().toLowerCase()
  const pengguna = (item.tambahan?.pengguna ?? '').trim().toLowerCase()
  return ada === mau || pengguna === mau
}

/**
 * Cari item Login yang pantas menerima passkey baru.
 *
 * Urutan: (1) domain + akun sama, (2) kalau di domain itu cuma ada satu item
 * Login, pakai itu — situs sering mengirim `user.name` berupa username pendek
 * ("aca") sedangkan item menyimpan email lengkap, jadi mencocokkan akun saja
 * terlalu kaku dan bikin baris ganda. Kalau di domain itu ada beberapa akun
 * dan tidak satu pun cocok, kembalikan null (biar pemanggil bikin baru).
 */
export function cariLoginPasangan(
  items: Item[],
  rpId: string,
  akun: string,
): Item | null {
  const kena = items.filter((i) => cocokDenganLogin(i, rpId, akun))
  if (kena.length) return kena[0]

  const rp = (rpId || '').trim().toLowerCase()
  if (!rp) return null
  const sedomain = items.filter(
    (i) =>
      i.kategori === 'login' &&
      (i.domain ?? []).some((d) => {
        let host = String(d).trim().toLowerCase()
        host = host.replace(/^[a-z]+:\/\//, '').replace(/\/.*$/, '')
        return host === rp || host.endsWith('.' + rp) || rp.endsWith('.' + host)
      }),
  )
  return sedomain.length === 1 ? sedomain[0] : null
}

/** Item yang menyimpan passkey — untuk daftar ringkas ke layanan native. */
export function semuaPasskey(items: Item[]): { item: Item; pk: Passkey }[] {
  const hasil: { item: Item; pk: Passkey }[] = []
  for (const item of items) {
    const pk = bacaPasskey(item)
    if (pk) hasil.push({ item, pk })
  }
  return hasil
}

/** Cari pemilik passkey berdasarkan id kredensial / daftar yang diizinkan situs. */
export function cariPasskey(
  items: Item[],
  rpId: string,
  credId: string,
  allowIds: string[],
): { item: Item; pk: Passkey } | null {
  const semua = semuaPasskey(items)
  if (credId) {
    const kena = semua.find((x) => x.pk.id === credId)
    if (kena) return kena
  }
  if (allowIds && allowIds.length) {
    const kena = semua.find((x) => allowIds.includes(x.pk.id))
    if (kena) return kena
  }
  const rp = (rpId || '').trim().toLowerCase()
  if (!rp) return null
  return (
    semua.find(
      (x) =>
        x.pk.rp_id.toLowerCase() === rp ||
        x.pk.rp_id.toLowerCase().endsWith('.' + rp) ||
        rp.endsWith('.' + x.pk.rp_id.toLowerCase()),
    ) ?? null
  )
}