package id.simpul.app

import id.simpul.app.data.BrankasDesktop
import id.simpul.app.data.Item
import id.simpul.app.data.ItemJaringan
import id.simpul.app.data.JawabanPasang
import id.simpul.app.data.MuatanItem
import id.simpul.app.data.SinkronDesktop
import id.simpul.app.data.KlienSinkronJvm
import id.simpul.app.data.JejakHapus
import kotlinx.serialization.json.Json
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.nio.file.Files

/**
 * Uji sinkronisasi tanpa antarmuka: server desktop melayani satu klien tiruan.
 *
 * Yang diperiksa: server menyala, kode pasangan salah ditolak, token bekerja,
 * perangkat lain bisa menarik item, dan item yang dikirim ditambahkan ke
 * brankas tanpa menghapus yang sudah ada.
 */
fun main() {
    val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }
    val dir = Files.createTempDirectory("simpul-sinkron").toFile()
    val berkas = File(dir, "brankas.simpul")
    val sandi = "SinkronUji#2026!panjang"

    val api = BrankasDesktop(berkas)
    api.buat(sandi)
    api.tambahItem(Item(judul = "Gmail", pengguna = "rizky@contoh.id", sandi = "SandiGmail#2026!"))

    var lulus = 0
    var total = 0

    fun periksa(nama: String, hasil: Boolean) {
        total++
        if (hasil) lulus++
        println((if (hasil) "  ok   " else "  GAGAL") + "  $nama")
    }

    val server = SinkronDesktop()
    server.setSumberItem { api.daftarItem() }
    server.setSumberHapus { api.daftarHapus() }
    server.setPenampungItem { masuk, hapusMasuk ->
        runCatching { api.terapkanHapus(hapusMasuk) }
        val sudahAda = api.daftarItem().map { JejakHapus.kunciDari(it) }.toSet()
        val terkunci = sudahAda + api.daftarHapus().map { it.kunci }
        masuk.forEach { baru ->
            if (JejakHapus.kunciDari(baru) !in terkunci) {
                api.tambahItem(baru)
            }
        }
        api.daftarItem()
    }
    server.mulai(8788)

    periksa("server menyala", server.menyala)
    periksa("kode enam angka", server.kodePasangan.length == 6)
    periksa("alamat tersedia", server.alamat.isNotEmpty())
    println("         alamat: ${server.alamat}")

    val dasar = "http://127.0.0.1:8788"

    // 1. info
    val info = ambil("$dasar/info")
    periksa("info menjawab", info.contains("SIMPUL"))
    periksa("info minta pasangan", info.contains("\"butuhPasangan\":true"))

    // 2. kode salah
    val salah = kirim("$dasar/pasang", """{"kode":"000000","perangkat":"uji"}""")
    periksa("kode salah ditolak", !salah.contains("token"))

    // 3. kode benar
    val benar = kirim("$dasar/pasang", """{"kode":"${server.kodePasangan}","perangkat":"uji"}""")
    val token = runCatching {
        json.decodeFromString(JawabanPasang.serializer(), benar).token
    }.getOrNull()
    periksa("kode benar menghasilkan token", !token.isNullOrBlank())

    // 4. tanpa token ditolak
    val tanpaToken = ambil("$dasar/item")
    periksa("tanpa token ditolak", tanpaToken.contains("tidak sah"))

    // 5. tarik item
    val tarik = ambil("$dasar/item", token)
    val isiTarik = runCatching {
        json.decodeFromString(MuatanItem.serializer(), tarik).item
    }.getOrDefault(emptyList())
    periksa("klien menerima item", isiTarik.any { it.judul == "Gmail" })

    // 6. kirim item baru dari "perangkat lain"
    val baru = listOf(
        ItemJaringan(
            id = "",
            judul = "Facebook",
            pengguna = "rizky@contoh.id",
            sandi = "SandiFacebook#2026!",
        ),
    )
    val kirim = kirim(
        "$dasar/item",
        json.encodeToString(MuatanItem.serializer(), MuatanItem(baru)),
        token,
    )
    periksa("kiriman diterima", kirim.contains("Facebook"))

    val setelah = api.daftarItem()
    periksa("item lama tetap ada", setelah.any { it.judul == "Gmail" })
    periksa("item baru masuk", setelah.any { it.judul == "Facebook" })
    periksa("jumlah item benar", setelah.size == 2)

    // 7. kirim ulang item yang sama tidak menggandakan
    kirim("$dasar/item", json.encodeToString(MuatanItem.serializer(), MuatanItem(baru)), token)
    periksa("tidak menggandakan item", api.daftarItem().count { it.judul == "Facebook" } == 1)


    // 8. klien sungguhan (yang dipakai HP) terhadap server ini
    val klien = id.simpul.app.data.KlienSinkronJvm()
    val tokenKlien = klien.pasang(dasar, server.kodePasangan, "uji-hp")
    periksa("klien terpasang", tokenKlien.isNotBlank())

    val ditarik = klien.tarik(dasar, tokenKlien)
    periksa("klien menarik item", ditarik.any { it.judul == "Gmail" })

    val hasilKirim = klien.kirim(
        dasar,
        tokenKlien,
        listOf(Item(judul = "Twitter", pengguna = "rizky@contoh.id", sandi = "SandiTwitter#2026!")),
    )
    periksa("klien mengirim item", hasilKirim.any { it.judul == "Twitter" })
    periksa("desktop menerima kiriman", api.daftarItem().any { it.judul == "Twitter" })

    // 9. hapus + penanda hapus
    val gmail = api.daftarItem().firstOrNull { it.judul == "Gmail" }
    if (gmail != null) api.hapusItem(gmail.id)
    periksa("item terhapus dari brankas", api.daftarItem().none { it.judul == "Gmail" })
    periksa("penanda hapus tercatat", api.daftarHapus().isNotEmpty())

    val hapusKlien = klien.ambilHapus(dasar, tokenKlien)
    periksa("klien menerima penanda hapus", hapusKlien.isNotEmpty())

    // kirim ulang item yang sudah dihapus tidak boleh masuk kembali
    klien.kirim(
        dasar,
        tokenKlien,
        listOf(Item(judul = "Gmail", pengguna = "rizky@contoh.id", sandi = "SandiGmail#2026!")),
    )
    periksa("item terhapus tidak kembali", api.daftarItem().none { it.judul == "Gmail" })

    server.hentikan()
    periksa("server berhenti", !server.menyala)

    println()
    println("LULUS $lulus dari $total")
    dir.deleteRecursively()
    if (lulus != total) throw IllegalStateException("uji sinkron tidak lolos")
}

private fun ambil(alamat: String, token: String? = null): String {
    val sambungan = URL(alamat).openConnection() as HttpURLConnection
    sambungan.requestMethod = "GET"
    token?.let { sambungan.setRequestProperty("Authorization", "Bearer $it") }
    val aliran = if (sambungan.responseCode in 200..299) sambungan.inputStream else sambungan.errorStream
    return aliran.bufferedReader().readText()
}

private fun kirim(alamat: String, badan: String, token: String? = null): String {
    val sambungan = URL(alamat).openConnection() as HttpURLConnection
    sambungan.requestMethod = "POST"
    sambungan.doOutput = true
    sambungan.setRequestProperty("Content-Type", "application/json")
    token?.let { sambungan.setRequestProperty("Authorization", "Bearer $it") }
    sambungan.outputStream.use { it.write(badan.toByteArray()) }
    val aliran = if (sambungan.responseCode in 200..299) sambungan.inputStream else sambungan.errorStream
    return aliran.bufferedReader().readText()
}