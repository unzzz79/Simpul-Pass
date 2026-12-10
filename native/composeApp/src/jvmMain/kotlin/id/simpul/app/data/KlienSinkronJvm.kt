package id.simpul.app.data

import kotlinx.serialization.json.Json
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/**
 * Klien sinkron berbasis `HttpURLConnection`.
 *
 * Dipakai bersama oleh desktop dan Android: keduanya JVM, jadi tidak perlu
 * pustaka HTTP tambahan dan tidak ada kode yang digandakan.
 */
class KlienSinkronJvm : KlienSinkron {

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    override fun pasang(alamat: String, kode: String, namaPerangkat: String): String {
        val badan = json.encodeToString(
            PermintaanPasang.serializer(),
            PermintaanPasang(kode = kode.trim(), perangkat = namaPerangkat),
        )
        val jawab = panggil("$alamat/pasang", "POST", badan, null)
        val isi = runCatching {
            json.decodeFromString(JawabanPasang.serializer(), jawab)
        }.getOrNull() ?: throw GalatBrankas("Jawaban desktop tidak dikenali.")

        if (isi.token.isBlank()) {
            throw GalatBrankas(isi.pesan.ifBlank { "Kode pasangan salah." })
        }
        return isi.token
    }

    override fun tarik(alamat: String, token: String): List<Item> {
        val jawab = panggil("$alamat/item", "GET", null, token)
        val isi = runCatching {
            json.decodeFromString(MuatanItem.serializer(), jawab)
        }.getOrNull() ?: throw GalatBrankas("Daftar item dari desktop tidak terbaca.")
        return isi.item.map { it.keItem() }
    }

    override fun ambilHapus(alamat: String, token: String): List<JejakHapus> {
        val jawab = panggil("$alamat/item", "GET", null, token)
        val isi = runCatching {
            json.decodeFromString(MuatanItem.serializer(), jawab)
        }.getOrNull() ?: return emptyList()
        return isi.hapus
    }

    override fun kirim(
        alamat: String,
        token: String,
        item: List<Item>,
        hapus: List<JejakHapus>,
    ): List<Item> {
        val badan = json.encodeToString(
            MuatanItem.serializer(),
            MuatanItem(
                item = item.map { it.keJaringan(System.currentTimeMillis()) },
                hapus = hapus,
            ),
        )
        val jawab = panggil("$alamat/item", "POST", badan, token)
        val isi = runCatching {
            json.decodeFromString(JawabanItem.serializer(), jawab)
        }.getOrNull() ?: throw GalatBrankas("Jawaban desktop tidak dikenali.")
        return isi.item.map { it.keItem() }
    }

    /** Satu pintu untuk semua permintaan, supaya penanganan galat seragam. */
    private fun panggil(alamat: String, metode: String, badan: String?, token: String?): String {
        val sambungan = try {
            URL(alamat).openConnection() as HttpURLConnection
        } catch (e: IOException) {
            throw GalatBrankas("Alamat tidak sah: ${e.message}")
        } catch (e: IllegalArgumentException) {
            throw GalatBrankas("Alamat tidak sah. Contoh: http://192.168.1.33:8787")
        }

        try {
            sambungan.requestMethod = metode
            sambungan.connectTimeout = 6000
            sambungan.readTimeout = 8000
            token?.let { sambungan.setRequestProperty("Authorization", "Bearer $it") }

            if (badan != null) {
                sambungan.doOutput = true
                sambungan.setRequestProperty("Content-Type", "application/json")
                sambungan.outputStream.use { it.write(badan.toByteArray()) }
            }

            val kode = sambungan.responseCode
            val aliran = if (kode in 200..299) sambungan.inputStream else sambungan.errorStream
            val teks = aliran?.bufferedReader()?.readText().orEmpty()

            if (kode == 401) throw GalatBrankas("Kode pasangan atau token tidak sah.")
            if (kode !in 200..299) throw GalatBrankas("Desktop menolak: ${teks.take(120)}")
            return teks
        } catch (e: GalatBrankas) {
            throw e
        } catch (e: IOException) {
            throw GalatBrankas(
                "Tidak dapat menghubungi desktop. Pastikan server menyala dan alamatnya benar.",
            )
        } finally {
            sambungan.disconnect()
        }
    }
}

actual fun klienSinkron(): KlienSinkron = KlienSinkronJvm()