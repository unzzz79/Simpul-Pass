package id.simpul.app.data

/**
 * Klien sinkronisasi: sisi yang menghubungi desktop.
 *
 * Dipakai di HP (dan di desktop mana pun yang ingin menarik dari desktop
 * lain). Penerapannya ada di `jvmMain` karena desktop dan Android sama-sama
 * JVM, jadi satu kode cukup untuk keduanya.
 */
interface KlienSinkron {

    /**
     * Tukar kode 6 angka menjadi token. Melempar `GalatBrankas` bila kode
     * salah atau alamat tidak dapat dihubungi.
     */
    fun pasang(alamat: String, kode: String, namaPerangkat: String): String

    /** Ambil seluruh item dari desktop. */
    fun tarik(alamat: String, token: String): List<Item>

    /** Ambil hanya penanda hapus dari desktop. */
    fun ambilHapus(alamat: String, token: String): List<JejakHapus>

    /** Kirim item dan penanda hapus ke desktop; desktop mengembalikan daftar gabungan. */
    fun kirim(
        alamat: String,
        token: String,
        item: List<Item>,
        hapus: List<JejakHapus> = emptyList(),
    ): List<Item>
}

expect fun klienSinkron(): KlienSinkron
/** Rapi-rapi alamat: tambahkan http:// bila belum ada, buang garis miring di akhir. */
fun rapikanAlamat(alamat: String): String {
    var a = alamat.trim()
    if (!a.startsWith("http://") && !a.startsWith("https://")) a = "http://$a"
    return a.trimEnd('/')
}
