package id.simpul.app.data

import java.io.File

/**
 * Tempat penyimpanan berkas untuk Android.
 *
 * Diisi sekali oleh `MainActivity` dengan `filesDir` milik aplikasi. Android
 * tidak punya konsep "folder data pengguna" seperti desktop, jadi folder
 * privat aplikasi inilah yang dipakai.
 */
object PenyimpananAndroid {

    private var folder: File? = null

    fun siapkan(filesDir: File) {
        folder = filesDir
    }

    fun berkasBrankas(): File {
        val dasar = folder ?: error("PenyimpananAndroid belum disiapkan.")
        return File(dasar, "brankas.simpul")
    }
}