package id.simpul.app.data

/**
 * Android belum menjadi tuan rumah sinkronisasi.
 *
 * Alasannya bukan teknis semata: HP sering berpindah jaringan dan tidur, jadi
 * alamatnya tidak tetap. Peran tuan rumah dipegang desktop; HP yang menjadi
 * tamu. Kalau nanti diperlukan, penerapannya bisa ditambahkan tanpa mengubah
 * antarmuka.
 */
private class SinkronTidakAda : ServerSinkron {
    override val menyala = false
    override val kodePasangan = ""
    override val alamat = emptyList<String>()
    override fun mulai(port: Int) = Unit
    override fun hentikan() = Unit
    override fun setSumberItem(sumber: () -> List<Item>) = Unit
    override fun setSumberHapus(sumber: () -> List<JejakHapus>) = Unit
    override fun setPenampungItem(penampung: (List<Item>, List<JejakHapus>) -> List<Item>) = Unit
}

actual fun serverSinkron(): ServerSinkron = SinkronTidakAda()