package id.simpul.app.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Penanda bahwa sebuah item sudah dihapus.
 *
 * Tanpa penanda ini, perangkat lain akan terus mengirim salinan lamanya, dan
 * item yang sudah dihapus akan muncul kembali setiap sinkron. Penanda disimpan
 * terpisah dari berkas brankas supaya format brankas tidak berubah.
 *
 * `kunci` memakai gabungan judul dan nama pengguna, bukan id: setiap
 * perangkat membuat id sendiri, jadi id tidak bisa dicocokkan antar perangkat.
 */
@Serializable
data class JejakHapus(
    @SerialName("kunci") val kunci: String,
    @SerialName("dihapusPada") val dihapusPada: Long = 0,
) {
    companion object {
        /** Kunci pembanding yang dipakai di semua tempat. */
        fun kunciDari(judul: String, pengguna: String): String =
            judul.trim().lowercase() + "\u0000" + pengguna.trim().lowercase()

        fun kunciDari(item: Item): String = kunciDari(item.judul, item.pengguna)
    }
}

/** Isi berkas jejak. */
@Serializable
data class IsiJejak(
    @SerialName("hapus") val hapus: List<JejakHapus> = emptyList(),
)