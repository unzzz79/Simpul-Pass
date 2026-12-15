/**
 * Menyampaikan tema aplikasi ke bilah sistem Android.
 *
 * Kenapa ada: warna ikon bilah status (jam, baterai, sinyal) dan bilah
 * navigasi diatur oleh sistem Android, bukan oleh CSS. Dulu tema aplikasi
 * berganti ke gelap tetapi ikon tetap hitam - tidak terbaca.
 *
 * Jembatannya dipasang `MainActivity.onWebViewCreate` (lihat
 * `src-tauri/gen/android/.../MainActivity.kt`) sebagai `window.SimpulBilah`.
 *
 * Di desktop dan peramban tidak ada jembatan itu, jadi fungsi ini tidak
 * melakukan apa pun - bukan kesalahan.
 */
type Jembatan = { atur(gelap: boolean): void }

export function aturBilahSistem(gelap: boolean): void {
  const jembatan = (window as unknown as { SimpulBilah?: Jembatan }).SimpulBilah
  if (!jembatan) return

  try {
    jembatan.atur(gelap)
  } catch {
    /* jembatan hilang setelah WebView dibuat ulang; abaikan */
  }
}