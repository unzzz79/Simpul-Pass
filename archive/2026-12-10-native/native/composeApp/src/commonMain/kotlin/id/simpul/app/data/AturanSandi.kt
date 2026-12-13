package id.simpul.app.data

/**
 * Aturan sandi SIMPUL.
 *
 * Ditulis sekali di sini dan dipakai semua layar (kunci master, ganti sandi,
 * pembuat sandi). Kalau aturan berubah, hanya berkas ini yang disentuh —
 * dan tidak ada layar yang bisa diam-diam memakai aturan berbeda.
 *
 * Aturan yang berlaku:
 * - minimal 15 karakter
 * - wajib ada huruf besar dan huruf kecil
 * - wajib ada angka atau simbol
 * - tidak boleh mengandung spasi
 */
object AturanSandi {

    const val PANJANG_MINIMAL = 15

    /** Hasil pemeriksaan: lulus atau tidak, beserta alasan yang bisa ditampilkan. */
    data class Hasil(
        val panjangCukup: Boolean,
        val besarKecil: Boolean,
        val angkaAtauSimbol: Boolean,
        val tanpaSpasi: Boolean,
    ) {
        val lulus: Boolean
            get() = panjangCukup && besarKecil && angkaAtauSimbol && tanpaSpasi
    }

    fun periksa(sandi: String): Hasil = Hasil(
        panjangCukup = sandi.length >= PANJANG_MINIMAL,
        besarKecil = sandi.any { it.isUpperCase() } && sandi.any { it.isLowerCase() },
        angkaAtauSimbol = sandi.any { it.isDigit() } || sandi.any { !it.isLetterOrDigit() },
        tanpaSpasi = sandi.none { it.isWhitespace() },
    )

    /**
     * Lempar `GalatBrankas` bila sandi tidak memenuhi aturan.
     *
     * Dipakai sebelum menyentuh mesin Rust, supaya galat yang muncul adalah
     * kalimat yang dimengerti pengguna, bukan pesan dari lapisan bawah.
     */
    fun wajib(sandi: String) {
        val hasil = periksa(sandi)
        when {
            !hasil.panjangCukup ->
                throw GalatBrankas("Sandi minimal $PANJANG_MINIMAL karakter.")
            !hasil.besarKecil ->
                throw GalatBrankas("Sandi wajib memuat huruf besar dan huruf kecil.")
            !hasil.angkaAtauSimbol ->
                throw GalatBrankas("Sandi wajib memuat angka atau simbol.")
            !hasil.tanpaSpasi ->
                throw GalatBrankas("Sandi tidak boleh mengandung spasi.")
        }
    }
}