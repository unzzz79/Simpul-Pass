package id.simpul.app.data

/**
 * Kontrak antara tampilan dan mesin brankas.
 *
 * Tampilan hanya berbicara lewat antarmuka ini, sehingga mesin Rust bisa
 * diganti atau diuji tanpa menyentuh satu pun berkas antarmuka.
 */
interface BrankasApi {

    /** Benar bila brankas sudah pernah dibuat di perangkat ini. */
    val sudahAda: Boolean

    /** Buat brankas baru. `frasa` dipakai bila pemulihan dipasang sejak awal. */
    fun buat(sandi: String, frasa: List<String>? = null)

    /** Frasa pemulihan baru, dibuat sebelum brankas ada. */
    fun frasaBaru(jumlahKata: Int = 12): List<String>

    /** Buka brankas yang ada. Melempar bila sandi salah. */
    fun buka(sandi: String)

    /** Kosongkan kunci dari memori. */
    fun kunci()

    /** Semua item aktif (tanpa isi Sampah), terurut menurut judul. */
    fun daftarItem(): List<Item>

    /** Item terkini menurut id; null bila tidak ada. */
    fun ambilItem(id: String): Item?

    /** Simpan item baru; mengembalikan id-nya. */
    fun tambahItem(item: Item): String

    /** Ubah item yang sudah ada. */
    fun ubahItem(id: String, item: Item)

    /** Hapus permanen. Untuk memindahkan ke Sampah, pakai [buangItem]. */
    fun hapusItem(id: String)

    /** Pindahkan item ke Sampah (tanggal ISO YYYY-MM-DD). */
    fun buangItem(id: String, tanggal: String)

    /** Isi Sampah. */
    fun daftarSampah(): List<ItemSampah>

    fun pulihkanItem(id: String)

    fun hapusPermanen(id: String)

    /** Kosongkan Sampah; mengembalikan jumlah yang dibuang. */
    fun kosongkanSampah(): Int

    /** Nama-nama brankas yang ada di dalam berkas. */
    fun daftarBrankas(): List<String>

    fun tambahBrankas(nama: String)

    fun ubahBrankas(lama: String, baru: String)

    fun hapusBrankas(nama: String)

    /** Rupa brankas: ikon dan warna. */
    fun daftarGayaBrankas(): List<GayaBrankas>

    fun setGayaBrankas(nama: String, ikon: String, warna: String)

    /** Id brankas (dipakai monitor dan impor). */
    fun idBrankas(): String

    /**
     * Ganti kunci master brankas.
     *
     * Seluruh isi berkas dienkripsi ulang dengan kunci baru; sandi lama harus
     * benar. Aturan sandi baru diperiksa sebelum mesin dipanggil.
     */
    fun gantiSandi(lama: String, baru: String)

    /** Kode 2FA untuk seed base32 pada detik tertentu. */
    fun kodeTotp(seed: String, detik: Long): String

    /** Hapus item, lalu catat penanda hapus supaya tidak dikirim ulang perangkat lain. */
    fun hapusItemSinkron(id: String)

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
