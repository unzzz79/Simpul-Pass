package id.simpul.app.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import id.simpul.app.data.BrankasApi
import id.simpul.app.data.KlienSinkron
import id.simpul.app.data.ServerSinkron
import id.simpul.app.data.klienSinkron
import id.simpul.app.data.rapikanAlamat
import id.simpul.app.data.serverSinkron
import id.simpul.app.data.Item
import id.simpul.app.data.JejakHapus

/**
 * Pemegang keadaan brankas untuk lapisan tampilan.
 *
 * Semua pemanggilan mesin lewat sini, dan kegagalan mesin diubah menjadi
 * kalimat yang bisa dibaca pengguna. Tampilan tidak pernah menyentuh
 * `BrankasApi` secara langsung.
 */
class StatusBrankas(private val api: BrankasApi) {

    private val server: ServerSinkron = serverSinkron()
    private val klien: KlienSinkron = klienSinkron()
    private var tokenDesktop: String? = null

    /** Alamat desktop yang terakhir dipakai. */
    var alamatDesktop by mutableStateOf("")
        private set

    /** Benar bila sudah dipasangkan dengan desktop. */
    var tersambung by mutableStateOf(false)
        private set

    /** Keterangan hasil sinkron terakhir, ditampilkan apa adanya. */
    var pesanSinkron by mutableStateOf<String?>(null)
        private set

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

    /** Hapus satu item; penanda hapusnya otomatis dicatat oleh lapisan data. */
    fun hapus(id: String): Boolean = try {
        api.hapusItem(id)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item gagal dihapus."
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

        server.setSumberHapus { api.daftarHapus() }

        server.setPenampungItem { masuk, hapusMasuk ->
            /* penanda hapus diterapkan lebih dulu, supaya item yang sudah
               dihapus di perangkat lain tidak sempat ditambahkan kembali */
            runCatching { api.terapkanHapus(hapusMasuk) }

            val sudahAda = api.daftarItem().map { JejakHapus.kunciDari(it) }.toSet()
            val terkunci = sudahAda +
                api.daftarHapus().map { it.kunci } +
                hapusMasuk.map { it.kunci }

            masuk.forEach { baru ->
                if (JejakHapus.kunciDari(baru) !in terkunci) {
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

    /* ---------- sebagai tamu: menghubungi desktop ---------- */

    /**
     * Pasangkan perangkat ini ke desktop memakai kode 6 angka.
     *
     * Setelah token didapat, daftar item langsung ditarik sekali supaya
     * pengguna melihat hasilnya tanpa menunggu.
     */
    fun hubungkanKeDesktop(alamat: String, kode: String): Boolean {
        pesanSinkron = null
        return try {
            val rapi = rapikanAlamat(alamat)
            val baru = klien.pasang(rapi, kode, "simpul")
            tokenDesktop = baru
            alamatDesktop = rapi
            tersambung = true
            pesanSinkron = "Terhubung ke $rapi."
            sinkronSekarang()
            true
        } catch (e: Exception) {
            tersambung = false
            pesanSinkron = e.message ?: "Gagal terhubung ke desktop."
            false
        }
    }

    fun putuskanDariDesktop() {
        tokenDesktop = null
        tersambung = false
        alamatDesktop = ""
        pesanSinkron = null
    }

    /**
     * Tarik dari desktop, gabungkan dengan lokal, lalu kirim balik.
     *
     * Aturan gabung sama dengan sisi server: item yang belum ada ditambahkan,
     * tidak ada penghapusan otomatis.
     */
    fun sinkronSekarang(): Boolean {
        val token = tokenDesktop
        val alamat = alamatDesktop
        if (token == null || alamat.isBlank()) {
            pesanSinkron = "Belum terhubung ke desktop."
            return false
        }

        return try {
            val dariDesktop = klien.tarik(alamat, token)

            /* 1. penanda hapus dari desktop diterapkan dulu */
            val terhapus = runCatching { api.terapkanHapus(klien.ambilHapus(alamat, token)) }
                .getOrDefault(0)

            /* 2. item baru ditambahkan, kecuali yang sudah bertanda hapus */
            val lokal = api.daftarItem()
            val terkunci = (lokal.map { JejakHapus.kunciDari(it) } + api.daftarHapus().map { it.kunci }).toSet()
            val baru = dariDesktop.filter { JejakHapus.kunciDari(it) !in terkunci }
            baru.forEach { runCatching { api.tambahItem(it) } }

            /* 3. kirim keadaan lokal beserta penanda hapusnya */
            val setelahTarik = api.daftarItem()
            klien.kirim(alamat, token, setelahTarik, api.daftarHapus())
            segarkan()

            pesanSinkron = "Tersinkron: ${baru.size} item baru, $terhapus dihapus, " +
                "${setelahTarik.size} item di perangkat ini."
            true
        } catch (e: Exception) {
            pesanSinkron = e.message ?: "Sinkronisasi gagal."
            false
        }
    }
}