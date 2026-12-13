package id.simpul.app

import id.simpul.app.data.BrankasDesktop
import id.simpul.app.data.Item
import java.io.File

/**
 * Mengisi brankas contoh untuk pemeriksaan tampilan.
 *
 * Berkas tujuan diambil dari `%APPDATA%/SIMPUL-native/brankas.simpul`, sama
 * seperti aplikasi, sehingga pemeriksaan memakai jalur yang sebenarnya.
 * Tidak menyentuh brankas pemakai selama `APPDATA` diarahkan ke folder lain.
 */
fun main() {
    val berkas = BrankasDesktop.berkasBawaan()
    if (berkas.isFile) {
        println("Berkas sudah ada, tidak ditimpa: $berkas")
        return
    }

    val brankas = BrankasDesktop(berkas)
    brankas.buat("RahasiaKuat#2026")

    brankas.tambahBrankas("Kerja")
    brankas.tambahBrankas("Keuangan")
    brankas.setGayaBrankas("Kerja", "kerja", "#1F4FD8")
    brankas.setGayaBrankas("Keuangan", "dompet", "#059669")

    val contoh = listOf(
        Item(
            judul = "Gmail kantor",
            pengguna = "rizky@perusahaan.id",
            sandi = "SuratKantor#2026!",
            domain = listOf("mail.google.com"),
            brankas = "Kerja",
            kategori = "login",
            semat = true,
            diubah = "2026-12-08",
            dibuat = "2026-11-02",
            ubahKali = 4,
        ),
        Item(
            judul = "GitHub",
            pengguna = "unzzz",
            sandi = "KodeRahasia#2026!",
            domain = listOf("github.com"),
            brankas = "Kerja",
            kategori = "login",
            tag = listOf("kerja", "kode"),
            diubah = "2026-12-01",
            dibuat = "2026-10-15",
            ubahKali = 2,
        ),
        Item(
            judul = "Bank BRI",
            pengguna = "1234-5678-9012",
            sandi = "SimpananAman#2026!",
            domain = listOf("bri.co.id"),
            brankas = "Keuangan",
            kategori = "login",
            diubah = "2026-11-20",
            dibuat = "2026-11-20",
            ubahKali = 0,
        ),
        Item(
            judul = "Wi-Fi rumah",
            pengguna = "SIMPUL-HOME",
            sandi = "SinyalKuat#2026!",
            brankas = "Pribadi",
            kategori = "wifi",
            tambahan = mapOf("ssid" to "SIMPUL-HOME"),
            diubah = "2026-12-05",
            dibuat = "2026-09-01",
            ubahKali = 1,
        ),
        Item(
            judul = "Catatan pemulihan",
            catatan = "Kode cadangan disimpan di laci meja kerja.",
            brankas = "Pribadi",
            kategori = "catatan",
            diubah = "2026-12-09",
            dibuat = "2026-12-09",
            ubahKali = 0,
        ),
        Item(
            judul = "Router kantor",
            pengguna = "admin",
            sandi = "Lemah123",
            domain = listOf("192.168.1.1"),
            brankas = "Kerja",
            kategori = "login",
            diubah = "2026-12-02",
            dibuat = "2026-12-02",
            ubahKali = 0,
        ),
    )

    contoh.forEach { brankas.tambahItem(it) }

    val dibuang = brankas.daftarItem().firstOrNull { it.judul == "Router kantor" }
    if (dibuang != null) brankas.buangItem(dibuang.id, "2026-12-09")

    println("Brankas contoh dibuat di $berkas")
    println("Item: ${brankas.daftarItem().size}, sampah: ${brankas.daftarSampah().size}")
}