package id.simpul.app

import java.io.File
import java.nio.file.Files

/**
 * Uji jembatan tanpa antarmuka: membuktikan brankas yang dibuat dari Kotlin
 * bisa dibuka lagi, dan sandi salah ditolak.
 */
fun main() {
    val dir = Files.createTempDirectory("simpul-jembatan").toFile()
    simpanPustaka(dir)
    System.setProperty("jna.library.path", dir.absolutePath)

    val sandi = "BrankasUji#2026!panjang"
    val hasil = mutableListOf<String>()

    val brankas = uniffi.vault_bridge.Brankas.baru(sandi, null)
    hasil += "versi jembatan       : ${uniffi.vault_bridge.versiJembatan()}"
    hasil += "id brankas           : ${brankas.idBrankas().take(8)}..."

    val id = brankas.tambahItem(
        uniffi.vault_bridge.ItemKotak(
            id = "",
            kategori = "login",
            judul = "Gmail",
            pengguna = "rizky@contoh.id",
            sandi = "rahasia-panjang-2026",
            brankas = "Pribadi",
            catatan = "",
            totp = "",
            domain = listOf("gmail.com"),
            tag = listOf("kerja"),
            node = emptyList(),
            diubah = "2026-01-01",
            dibuat = "2026-01-01",
            ubahKali = 0u,
            semat = false,
            tambahan = emptyList(),
            ikon = "",
        ),
    )
    hasil += "item ditambah        : $id"

    val teks = brankas.keTeks()
    hasil += "berkas terenkripsi   : ${teks.length} bita"

    /* dibuka ulang dengan sandi benar */
    val lagi = uniffi.vault_bridge.Brankas.buka(teks, sandi)
    val item = lagi.semuaItem()
    hasil += "dibuka ulang         : ${item.size} item"
    hasil += "judul tersimpan      : ${item.firstOrNull()?.judul}"
    hasil += "sandi utuh           : ${item.firstOrNull()?.sandi == "rahasia-panjang-2026"}"

    /* sandi salah harus ditolak */
    val ditolak = try {
        uniffi.vault_bridge.Brankas.buka(teks, "sandi-salah-sama-sekali")
        "TIDAK DITOLAK (buruk)"
    } catch (e: Exception) {
        "ditolak: ${e.message?.take(40)}"
    }
    hasil += "sandi salah          : $ditolak"

    /* kunci tidak boleh ada di dalam berkas */
    hasil += "sandi mentah di berkas: ${teks.contains("rahasia-panjang-2026")}"

    hasil.forEach { println(it) }
    dir.deleteRecursively()
}

/** Ambil vault_bridge.dll dari dalam jar ke folder sementara. */
private fun simpanPustaka(dir: File) {
    val nama = "vault_bridge.dll"
    val aliran = object {}.javaClass.getResourceAsStream("/$nama")
        ?: error("$nama tidak ada di resources")
    File(dir, nama).outputStream().use { aliran.copyTo(it) }
}