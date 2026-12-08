/**
 * Kolom buatan sendiri ("kustom") — Kakak bisa menambah medan apa pun yang
 * tidak ada di template kategori.
 *
 * Penyimpanan: label ikut ditulis di kunci, `kustom:Nama kolom` -> isi.
 * Dengan begitu tidak perlu mengubah skema brankas di Rust sama sekali, dan
 * label tetap terbaca meski daftar template berubah di kemudian hari.
 *
 * Batasan: label tidak boleh mengandung titik dua (`:`), karena itu pemisah
 * antara penanda dan label.
 */
export const AWALAN_KUSTOM = 'kustom:'

export type KolomKustom = { label: string; nilai: string }

/** Ambil semua kolom kustom dari `tambahan`, urut sesuai kunci. */
export function bacaKustom(tambahan: Record<string, string> | undefined): KolomKustom[] {
  if (!tambahan) return []
  return Object.entries(tambahan)
    .filter(([k]) => k.startsWith(AWALAN_KUSTOM))
    .map(([k, v]) => ({ label: k.slice(AWALAN_KUSTOM.length), nilai: v }))
}

/**
 * Tulis ulang kolom kustom ke dalam `tambahan` tanpa menyentuh kunci lain.
 *
 * Label kosong dibuang; label ganda diberi akhiran angka supaya tidak saling
 * menimpa (kunci objek harus unik).
 */
export function tulisKustom(
  tambahan: Record<string, string>,
  kolom: KolomKustom[],
): Record<string, string> {
  const bersih: Record<string, string> = {}
  for (const [k, v] of Object.entries(tambahan)) {
    if (!k.startsWith(AWALAN_KUSTOM)) bersih[k] = v
  }
  const dipakai = new Set<string>()
  for (const { label, nilai } of kolom) {
    const nama = label.trim()
    if (!nama) continue
    let kunci = AWALAN_KUSTOM + nama
    let n = 2
    while (dipakai.has(kunci)) kunci = AWALAN_KUSTOM + nama + ' ' + n++
    dipakai.add(kunci)
    bersih[kunci] = nilai
  }
  return bersih
}

/** Label dari sebuah kunci kustom, atau null bila bukan kunci kustom. */
export function labelKustom(kunci: string): string | null {
  return kunci.startsWith(AWALAN_KUSTOM) ? kunci.slice(AWALAN_KUSTOM.length) : null
}