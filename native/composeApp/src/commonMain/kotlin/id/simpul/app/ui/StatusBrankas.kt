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
import id.simpul.app.data.GayaBrankas
import id.simpul.app.data.hariIni
import id.simpul.app.data.Item
import id.simpul.app.data.ItemSampah
import id.simpul.app.data.JejakHapus
import id.simpul.app.data.terapkanMasuk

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

    /** Isi Sampah. */
    var sampah by mutableStateOf<List<ItemSampah>>(emptyList())
        private set

    /** Nama brankas beserta rupanya. */
    var brankasDaftar by mutableStateOf<List<String>>(emptyList())
        private set

    var gayaBrankas by mutableStateOf<Map<String, GayaBrankas>>(emptyMap())
        private set

    var idBrankas by mutableStateOf("")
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
    fun bukaDengan(sandi: String, frasa: List<String>? = null) {
        if (sibuk) return
        sibuk = true
        galat = null
        try {
            if (adaBrankas) {
                api.buka(sandi)
            } else {
                api.buat(sandi, frasa)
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

    /** Frasa pemulihan baru untuk brankas yang belum dibuat. */
    fun frasaPemulihan(jumlahKata: Int = 12): List<String> = api.frasaBaru(jumlahKata)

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
        sampah = runCatching { api.daftarSampah() }.getOrDefault(emptyList())
        brankasDaftar = runCatching { api.daftarBrankas() }.getOrDefault(emptyList())
        gayaBrankas = runCatching { api.daftarGayaBrankas().associateBy { it.nama } }
            .getOrDefault(emptyMap())
        idBrankas = runCatching { api.idBrankas() }.getOrDefault("")
    }

    /* ---------- item ---------- */

    fun ubah(id: String, baru: Item): Boolean = try {
        api.ubahItem(id, baru)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat disimpan."
        false
    }

    fun ambil(id: String): Item? = try {
        api.ambilItem(id)
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat dibaca."
        null
    }

    /** Pindahkan ke Sampah, bukan hapus permanen. */
    fun buang(id: String): Boolean = try {
        api.buangItem(id, hariIni())
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat dibuang."
        false
    }

    fun pulihkan(id: String): Boolean = try {
        api.pulihkanItem(id)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat dipulihkan."
        false
    }

    fun hapusPermanen(id: String): Boolean = try {
        api.hapusPermanen(id)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Item tidak dapat dihapus."
        false
    }

    fun kosongkanSampah(): Int = try {
        val jumlah = api.kosongkanSampah()
        segarkan()
        jumlah
    } catch (e: Exception) {
        galat = e.message ?: "Sampah tidak dapat dikosongkan."
        0
    }

    fun sematkan(itemAwal: Item, jadi: Boolean): Boolean {
        val baru = itemAwal.copy(semat = jadi)
        return ubah(itemAwal.id, baru)
    }

    /* ---------- brankas ---------- */

    fun tambahBrankas(nama: String): Boolean = try {
        api.tambahBrankas(nama)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Brankas tidak dapat dibuat."
        false
    }

    fun ubahBrankas(lama: String, baru: String): Boolean = try {
        api.ubahBrankas(lama, baru)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Nama brankas tidak dapat diubah."
        false
    }

    fun hapusBrankas(nama: String): Boolean = try {
        api.hapusBrankas(nama)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Brankas tidak dapat dihapus."
        false
    }

    fun setGayaBrankas(nama: String, ikon: String, warna: String): Boolean = try {
        api.setGayaBrankas(nama, ikon, warna)
        segarkan()
        true
    } catch (e: Exception) {
        galat = e.message ?: "Rupa brankas tidak dapat disimpan."
        false
    }

    /** Kode 2FA untuk seed tertentu; kosong bila gagal. */
    fun totp(seed: String, detik: Long): String = runCatching { api.kodeTotp(seed, detik) }
        .getOrDefault("")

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

            api.terapkanMasuk(masuk)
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