package id.simpul.app.data

/**
 * Penerapan `BrankasApi` untuk platform yang sedang berjalan.
 *
 * Satu titik sambung: tampilan memanggil ini sekali, lalu berbicara hanya
 * lewat antarmuka `BrankasApi`.
 */
expect fun brankasLokal(): BrankasApi
/** Tanggal hari ini dalam bentuk ISO `YYYY-MM-DD`. */
expect fun hariIni(): String
