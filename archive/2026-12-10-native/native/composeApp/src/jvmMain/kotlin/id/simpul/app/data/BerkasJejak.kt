package id.simpul.app.data

import kotlinx.serialization.json.Json
import java.io.File

/**
 * Berkas jejak hapus, disimpan di samping brankas (`brankas.simpul.jejak`).
 *
 * Sengaja terpisah dari brankas: format brankas yang dipakai aplikasi WebView
 * tidak boleh berubah. Berkas ini hanya berisi kunci item yang sudah dihapus
 * beserta waktunya, dan aman kalau hilang — akibatnya hanya item lama bisa
 * muncul kembali.
 */
class BerkasJejak(berkas: File) {

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    private val berkas: File = File(berkas.parentFile, berkas.name + ".jejak")

    fun semua(): List<JejakHapus> {
        if (!berkas.isFile) return emptyList()
        return runCatching {
            json.decodeFromString(IsiJejak.serializer(), berkas.readText()).hapus
        }.getOrDefault(emptyList())
    }

    fun tambah(varian: List<JejakHapus>) {
        if (varian.isEmpty()) return
        val lama = semua().associateBy { it.kunci }.toMutableMap()
        varian.forEach { masuk ->
            val ada = lama[masuk.kunci]
            if (ada == null || masuk.dihapusPada >= ada.dihapusPada) lama[masuk.kunci] = masuk
        }
        tulis(lama.values.toList())
    }

    fun tambah(kunci: String, waktu: Long) = tambah(listOf(JejakHapus(kunci, waktu)))

    private fun tulis(isi: List<JejakHapus>) {
        berkas.parentFile?.mkdirs()
        val sementara = File(berkas.parentFile, berkas.name + ".baru")
        sementara.writeText(json.encodeToString(IsiJejak.serializer(), IsiJejak(isi)))
        if (!sementara.renameTo(berkas)) {
            sementara.copyTo(berkas, overwrite = true)
            sementara.delete()
        }
    }
}