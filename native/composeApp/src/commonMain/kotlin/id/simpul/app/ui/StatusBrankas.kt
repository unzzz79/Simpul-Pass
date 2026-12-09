package id.simpul.app.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import id.simpul.app.data.BrankasApi
import id.simpul.app.data.ServerSinkron
import id.simpul.app.data.serverSinkron
import id.simpul.app.data.Item

/**
 * Pemegang keadaan brankas untuk lapisan tampilan.
 *
 * Semua pemanggilan mesin lewat sini, dan kegagalan mesin diubah menjadi
 * kalimat yang bisa dibaca pengguna. Tampilan tidak pernah menyentuh
 * `BrankasApi` secara langsung.
 */
class StatusBrankas(private val api: BrankasApi) {

    private val server: ServerSinkron = serverSinkron()

    var sinkronMenyala by mutableStateOf(false)
        private set

    var alamatSinkron by mutableStateOf<List<String>>(emptyList())
        private set

    val kodeSinkron: String
        get() = server.kodePasangan

    var adaBrankas by mutableStateOf(api.sudahAda)
        private set

    /** Terkunci sampai kunci master dimasukkan. */
    var terkunci by mutableStateOf(true)
        private set

    var item by mutableStateOf<List<Item>>(emptyList())
        private set

    var galat by mutableStateOf<String?>(null)
        private set

    var sibuk by mutableStateOf(false)
        private set

    fun bersihkanGalat() {
        galat = null
    }

    /**
     * Bila brankas belum ada, buat; bila sudah ada, buka.
     *
     * Kegagalan tidak melempar ke tampilan: ditangkap, disimpan sebagai
     * `galat`, dan brankas tetap terkunci.
     */
    fun bukaDengan(sandi: String) {
        if (sibuk) return
        sibuk = true
        galat = null
        try {
            if (adaBrankas) {
                api.buka(sandi)
            } else {
                api.buat(sandi)
                adaBrankas = true
            }
            terkunci = false
            segarkan()
        } catch (e: Exception) {
            galat = e.message ?: "Brankas tidak dapat dibuka."
            terkunci = true
        } finally {
            sibuk = false
        }
    }

    fun kunci() {
        api.kunci()
        item = emptyList()
        terkunci = true
    }

    /** Baca ulang daftar item dari mesin. */
    fun segarkan() {
        item = try {
            api.daftarItem().sortedBy { it.judul.lowercase() }
        } catch (e: Exception) {
            galat = e.message ?: "Daftar item tidak dapat dibaca."
            emptyList()
        }
    }

    fun tambah(itemBaru: Item): Boolean = try {
        api.tambahItem(itemBaru)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat disimpan."
        false
    }

    fun brankas(): List<String> = try {
        api.daftarBrankas()
    } catch (e: Exception) {
        emptyList()
    }

    /**
     * Ganti kunci master. Mengembalikan `true` bila berhasil.
     *
     * Sandi lama diverifikasi oleh mesin Rust; galatnya diterjemahkan menjadi
     * kalimat yang menenangkan, bukan pesan teknis.
     */
    fun gantiSandi(lama: String, baru: String): Boolean = try {
        api.gantiSandi(lama, baru)
        galat = null
        true
    } catch (e: Exception) {
        galat = e.message ?: "Kunci master gagal diganti."
        false
    }

    /* ---------- sinkronisasi ---------- */

    /**
     * Nyalakan server sinkron.
     *
     * Server membaca daftar item langsung dari brankas yang sedang terbuka,
     * dan menelan item dari perangkat lain dengan aturan "yang belum ada
     * ditambahkan". Item yang hilang tidak pernah dihapus dari sini.
     */
    fun nyalakanSinkron(port: Int = 8787) {
        server.setSumberItem { item }

        server.setPenampungItem { masuk ->
            val sudahAda = api.daftarItem()
            val kunciLokal = sudahAda.map { it.judul.lowercase() to it.pengguna.lowercase() }.toSet()

            masuk.forEach { baru ->
                val kunci = baru.judul.lowercase() to baru.pengguna.lowercase()
                if (kunci !in kunciLokal) {
                    runCatching { api.tambahItem(baru) }
                }
            }
            segarkan()
            item
        }

        runCatching {
            server.mulai(port)
            sinkronMenyala = server.menyala
            alamatSinkron = server.alamat
        }.onFailure {
            galat = "Sinkronisasi tidak dapat dinyalakan: ${it.message}"
            sinkronMenyala = false
        }
    }

    fun hentikanSinkron() {
        server.hentikan()
        sinkronMenyala = false
        alamatSinkron = emptyList()
    }
}