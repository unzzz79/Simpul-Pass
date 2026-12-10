package id.simpul.app.data

/**
 * Kontrak antara tampilan dan mesin brankas.
 *
 * Tampilan hanya berbicara lewat antarmuka ini, sehingga mesin Rust bisa
 * diganti atau diuji tanpa menyentuh satu pun berkas antarmuka.
 *
 * Setiap platform menyediakan penerapannya sendiri:
 * - desktop: `BrankasDesktop` (UniFFI + berkas di disk)
 * - android: menyusul, memakai binding yang sama lewat JNI
 */
interface BrankasApi {

    /** Benar bila brankas sudah pernah dibuat di perangkat ini. */
    val sudahAda: Boolean

    /** Buat brankas baru dan simpan ke disk. Melempar bila sandi tidak memenuhi syarat. */
    /** Buat brankas baru. `frasa` dipakai bila pemulihan dipasang sejak awal. */
    fun buat(sandi: String, frasa: List<String>? = null)

    /** Frasa pemulihan baru, dibuat sebelum brankas ada. */
    fun frasaBaru(jumlahKata: Int = 12): List<String>

    /** Buka brankas yang ada. Melempar bila sandi salah. */
    fun buka(sandi: String)

    /** Kosongkan kunci dari memori. */
    fun kunci()

    /** Semua item, terurut menurut judul. */
    fun daftarItem(): List<Item>

    /** Simpan item baru; mengembalikan id-nya. */
    fun tambahItem(item: Item): String

    /** Nama-nama brankas yang ada di dalam berkas. */
    fun daftarBrankas(): List<String>

    /**
     * Ganti kunci master brankas.
     *
     * Seluruh isi berkas dienkripsi ulang dengan kunci baru; sandi lama harus
     * benar. Aturan sandi baru diperiksa sebelum mesin dipanggil.
     */
    fun gantiSandi(lama: String, baru: String)

    /** Hapus item, lalu catat penanda hapus supaya tidak dikirim ulang perangkat lain. */
    fun hapusItem(id: String)

    /** Semua penanda hapus yang tersimpan di perangkat ini. */
    fun daftarHapus(): List<JejakHapus>

    /**
     * Hapus item lokal yang cocok dengan penanda dari perangkat lain.
     * Mengembalikan jumlah item yang benar-benar terhapus.
     */
    fun terapkanHapus(daftar: List<JejakHapus>): Int
}

/** Galat yang bisa ditampilkan apa adanya ke pengguna. */
class GalatBrankas(pesan: String) : Exception(pesan)