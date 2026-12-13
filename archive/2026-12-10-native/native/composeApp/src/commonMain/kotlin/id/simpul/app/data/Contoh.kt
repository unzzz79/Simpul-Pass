package id.simpul.app.data

/**
 * Data contoh.
 *
 * Hanya dipakai selama mesin brankas belum tersambung ke tampilan. Ketika
 * `BrankasApi` sudah dipanggil dari layar, berkas ini dihapus.
 */
object Contoh {
    val item: List<Item> = listOf(
        Item("1", "Akun Android", "ponsel@contoh.id", "Pribadi"),
        Item("2", "Facebook", "rizky@contoh.id", "Pribadi"),
        Item("3", "Gmail", "rizky@contoh.id", "Pribadi"),
        Item("4", "1Password", "rizky@contoh.id", "Pribadi"),
    )
}

/** Saring menurut judul atau nama pengguna. */
fun List<Item>.cari(kata: String): List<Item> = filter {
    kata.isBlank() ||
        it.judul.contains(kata, ignoreCase = true) ||
        it.pengguna.contains(kata, ignoreCase = true)
}