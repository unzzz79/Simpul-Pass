package id.simpul.app.data

/**
 * Gabungkan item yang datang dari perangkat lain ke brankas lokal.
 *
 * Aturan yang harus sama di semua jalur (server desktop maupun klien):
 * 1. penanda hapus diterapkan lebih dulu oleh pemanggil;
 * 2. item yang sudah ada tidak ditambahkan lagi — kalau tidak, sinkron
 *    berulang akan menggandakan isi;
 * 3. item yang punya penanda hapus tidak boleh masuk kembali.
 *
 * Sebelumnya aturan ini ditulis ulang di dua tempat dan sempat berbeda;
 * sekarang satu sumber saja.
 *
 * Mengembalikan jumlah item yang benar-benar ditambahkan.
 */
fun BrankasApi.terapkanMasuk(masuk: List<Item>): Int {
    if (masuk.isEmpty()) return 0

    val sudahAda = daftarItem().map { JejakHapus.kunciDari(it) }.toSet()
    val terkunci = sudahAda + daftarHapus().map { it.kunci }

    var jumlah = 0
    masuk.forEach { baru ->
        if (JejakHapus.kunciDari(baru) !in terkunci) {
            runCatching { tambahItem(baru) }.onSuccess { jumlah++ }
        }
    }
    return jumlah
}