package id.simpul.app.data

/**
 * Satu item seperti yang ditampilkan antarmuka.
 *
 * Ini bukan tipe mesin: nilainya sudah diterjemahkan dari brankas Rust supaya
 * lapisan tampilan tidak perlu tahu soal UniFFI.
 */
data class Item(
    val id: String,
    val judul: String,
    val pengguna: String,
    val brankas: String,
    val kategori: String = "login",
)

/** Tab navigasi. Urutan di sini menentukan urutan di bilah bawah. */
enum class Tab(val label: String) {
    Brankas("Brankas"),
    Buat("Buat"),
    Monitor("Monitor"),
    Pengaturan("Pengaturan"),
}