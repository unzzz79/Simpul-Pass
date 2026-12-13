package id.simpul.app.data

import com.sun.net.httpserver.HttpExchange
import com.sun.net.httpserver.HttpServer
import kotlinx.serialization.json.Json
import java.net.Inet4Address
import java.net.InetSocketAddress
import java.net.NetworkInterface
import java.security.MessageDigest
import java.security.SecureRandom

/**
 * Server sinkron di desktop.
 *
 * Memakai `HttpServer` bawaan JDK — tidak ada pustaka tambahan, tidak ada
 * proses terpisah. Endpoint:
 *
 * ```
 * GET  /info              keterangan server (tanpa token)
 * POST /pasang            tukar kode 6 angka menjadi token
 * GET  /item              daftar item (butuh token)
 * POST /item              kirim item dari perangkat lain (butuh token)
 * ```
 */
class SinkronDesktop : ServerSinkron {

    private val acak = SecureRandom()
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private var server: HttpServer? = null
    private var token: String? = null
    private var kode: String = ""
    private var port: Int = 8787

    private var sumber: () -> List<Item> = { emptyList() }
    private var sumberHapus: () -> List<JejakHapus> = { emptyList() }
    private var penampung: (List<Item>, List<JejakHapus>) -> List<Item> = { _, _ -> emptyList() }

    override val menyala: Boolean
        get() = server != null

    override val kodePasangan: String
        get() = kode

    override val alamat: List<String>
        get() = if (server == null) emptyList() else alamatLokal(port)

    override fun setSumberItem(sumber: () -> List<Item>) {
        this.sumber = sumber
    }

    override fun setSumberHapus(sumber: () -> List<JejakHapus>) {
        this.sumberHapus = sumber
    }

    override fun setPenampungItem(penampung: (List<Item>, List<JejakHapus>) -> List<Item>) {
        this.penampung = penampung
    }

    @Synchronized
    override fun mulai(port: Int) {
        if (server != null) return
        this.port = port
        kode = (100000 + acak.nextInt(900000)).toString()

        val baru = HttpServer.create(InetSocketAddress(port), 0)
        baru.createContext("/info") { tukar -> jawab(tukar) { info(tukar) } }
        baru.createContext("/pasang") { tukar -> jawab(tukar) { pasang(tukar) } }
        baru.createContext("/item") { tukar -> jawab(tukar) { item(tukar) } }
        /*
         * Thread daemon: kalau tidak, proses tetap hidup setelah sinkron
         * dihentikan (uji menggantung, aplikasi tidak bisa ditutup bersih).
         */
        baru.executor = java.util.concurrent.Executors.newFixedThreadPool(2) { tugas ->
            Thread(tugas, "simpul-sinkron").apply { isDaemon = true }
        }
        baru.start()
        server = baru
    }

    @Synchronized
    override fun hentikan() {
        server?.stop(0)
        server = null
        token = null
        kode = ""
    }

    /* ---------- endpoint ---------- */

    private fun info(tukar: HttpExchange) {
        if (tukar.requestMethod != "GET") {
            kirim(tukar, 405, """{"pesan":"metode tidak dikenal"}""")
            return
        }
        val isi = InfoServer(
            versi = "0.1.0",
            perangkat = namaPerangkat(),
            butuhPasangan = token == null,
        )
        kirim(tukar, 200, json.encodeToString(InfoServer.serializer(), isi))
    }

    private fun pasang(tukar: HttpExchange) {
        if (tukar.requestMethod != "POST") {
            kirim(tukar, 405, """{"pesan":"metode tidak dikenal"}""")
            return
        }
        val badan = tukar.requestBody.readBytes().decodeToString()
        val minta = runCatching {
            json.decodeFromString(PermintaanPasang.serializer(), badan)
        }.getOrNull()

        if (minta == null || minta.kode.trim() != kode) {
            kirim(tukar, 401, """{"pesan":"kode pasangan salah"}""")
            return
        }

        val baru = (1..32).map { "%02x".format(acak.nextInt(256)) }.joinToString("")
        token = baru
        kirim(
            tukar,
            200,
            json.encodeToString(
                JawabanPasang.serializer(),
                JawabanPasang(token = baru, pesan = "perangkat ${minta.perangkat} terpasang"),
            ),
        )
    }

    private fun item(tukar: HttpExchange) {
        if (!boleh(tukar)) {
            kirim(tukar, 401, """{"pesan":"token tidak sah"}""")
            return
        }

        when (tukar.requestMethod) {
            "GET" -> {
                val isi = MuatanItem(
                    item = sumber().map { it.keJaringan(sekarang()) },
                    hapus = sumberHapus(),
                )
                kirim(tukar, 200, json.encodeToString(MuatanItem.serializer(), isi))
            }

            "POST" -> {
                val badan = tukar.requestBody.readBytes().decodeToString()
                val masuk = runCatching {
                    json.decodeFromString(MuatanItem.serializer(), badan)
                }.getOrNull()
                if (masuk == null) {
                    kirim(tukar, 400, """{"pesan":"isi tidak terbaca"}""")
                    return
                }
                val hasil = penampung(masuk.item.map { it.keItem() }, masuk.hapus)
                val isi = JawabanItem(item = hasil.map { it.keJaringan(sekarang()) })
                kirim(tukar, 200, json.encodeToString(JawabanItem.serializer(), isi))
            }

            else -> kirim(tukar, 405, """{"pesan":"metode tidak dikenal"}""")
        }
    }

    /* ---------- bantu ---------- */

    private fun boleh(tukar: HttpExchange): Boolean {
        val kepala = tukar.requestHeaders.getFirst("Authorization") ?: return false
        val diberikan = kepala.removePrefix("Bearer ").trim()
        val diharapkan = token ?: return false
        // perbandingan waktu-tetap, supaya token tidak bisa ditebak dari waktu balasan
        return MessageDigest.isEqual(diberikan.toByteArray(), diharapkan.toByteArray())
    }

    private inline fun jawab(tukar: HttpExchange, blok: () -> Unit) {
        try {
            blok()
        } catch (e: Exception) {
            runCatching {
                kirim(tukar, 500, """{"pesan":"${e.message ?: "galat"}"}""")
            }
        } finally {
            tukar.close()
        }
    }

    private fun kirim(tukar: HttpExchange, status: Int, isi: String) {
        val bita = isi.toByteArray()
        tukar.responseHeaders.add("Content-Type", "application/json; charset=utf-8")
        tukar.sendResponseHeaders(status, bita.size.toLong())
        tukar.responseBody.use { it.write(bita) }
    }

    private fun sekarang() = System.currentTimeMillis()

    private fun namaPerangkat(): String =
        System.getenv("COMPUTERNAME") ?: "desktop"

    /** Semua alamat IPv4 aktif: LAN rumah dan Tailscale. */
    private fun alamatLokal(port: Int): List<String> = runCatching {
        NetworkInterface.getNetworkInterfaces().asSequence()
            .filter { it.isUp && !it.isLoopback }
            .flatMap { it.inetAddresses.asSequence() }
            .filterIsInstance<Inet4Address>()
            .map { "http://${it.hostAddress}:$port" }
            .toList()
    }.getOrDefault(emptyList())
}

actual fun serverSinkron(): ServerSinkron = SinkronDesktop()