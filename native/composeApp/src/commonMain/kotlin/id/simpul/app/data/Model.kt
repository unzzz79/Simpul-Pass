package id.simpul.app.data

/**
 * Satu item seperti yang ditampilkan antarmuka.
 *
 * Ini bukan tipe mesin: nilainya sudah diterjemahkan dari brankas Rust supaya
 * lapisan tampilan tidak perlu tahu soal UniFFI.
 *
 * Kolomnya mengikuti versi WebView, termasuk `semat`, `tag`, `totp`, `ikon`,
 * dan isian khusus per jenis item, supaya kedua versi bisa membuka berkas
 * brankas yang sama tanpa kehilangan apa pun.
 */
data class Item(
    val id: String = "",
    val judul: String,
    val pengguna: String = "",
    val sandi: String = "",
    val catatan: String = "",
    val domain: List<String> = emptyList(),
    val brankas: String = "Pribadi",
    val kategori: String = "login",
    val tag: List<String> = emptyList(),
    val node: List<String> = emptyList(),
    val totp: String = "",
    val diubah: String = "",
    val dibuat: String = "",
    val ubahKali: Int = 0,
    val semat: Boolean = false,
    val tambahan: Map<String, String> = emptyMap(),
    val ikon: String = "",
) {
    /** Domain pertama, dipakai untuk favicon dan baris meta. */
    val domainUtama: String get() = domain.firstOrNull().orEmpty()

    /** Satu baris keterangan di daftar: pengguna, domain, atau nama kategori. */
    val keterangan: String
        get() = pengguna.ifBlank { domainUtama.ifBlank { Kategori.nama(kategori) } }
}

/** Satu item di Sampah. */
data class ItemSampah(
    val item: Item,
    val tanggal: String,
)

/** Rupa satu brankas. */
data class GayaBrankas(
    val nama: String,
    val ikon: String = "kerja",
    val warna: String = "#1F4FD8",
)

/** Jenis item beserta nama yang ditampilkan. */
object Kategori {
    val semua = listOf(
        "login" to "Login",
        "catatan" to "Catatan aman",
        "kartu" to "Kartu",
        "identitas" to "Identitas",
        "wifi" to "Wi-Fi",
        "ssh" to "SSH",
        "lain" to "Lainnya",
    )

    fun nama(kode: String): String =
        semua.firstOrNull { it.first == kode }?.second ?: kode
}

/** Tab navigasi. Urutan di sini menentukan urutan di bilah bawah. */
enum class Tab(val label: String) {
    Brankas("Brankas"),
    Buat("Buat"),
    Monitor("Monitor"),
    Pengaturan("Pengaturan"),
}
