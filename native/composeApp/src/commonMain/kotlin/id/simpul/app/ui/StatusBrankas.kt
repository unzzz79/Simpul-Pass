package id.simpul.app.ui

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import id.simpul.app.data.BrankasApi
import id.simpul.app.data.Item

/**
 * Pemegang keadaan brankas untuk lapisan tampilan.
 *
 * Semua pemanggilan mesin lewat sini, dan kegagalan mesin diubah menjadi
 * kalimat yang bisa dibaca pengguna. Tampilan tidak pernah menyentuh
 * `BrankasApi` secara langsung.
 */
class StatusBrankas(private val api: BrankasApi) {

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
}