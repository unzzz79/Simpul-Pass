package id.simpul.app.data

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/**
 * Bentuk data yang berpindah antar perangkat.
 *
 * Sengaja terpisah dari `Item` supaya perubahan bentuk tampilan tidak
 * merusak protokol, dan sebaliknya.
 */
@Serializable
data class ItemJaringan(
    @SerialName("id") val id: String,
    @SerialName("judul") val judul: String,
    @SerialName("pengguna") val pengguna: String = "",
    @SerialName("sandi") val sandi: String = "",
    @SerialName("catatan") val catatan: String = "",
    @SerialName("domain") val domain: String = "",
    @SerialName("brankas") val brankas: String = "Pribadi",
    @SerialName("kategori") val kategori: String = "login",
    /** Diisi perangkat asal saat item terakhir diubah (milidetik epoch). */
    @SerialName("diubahPada") val diubahPada: Long = 0,
)

/** Jawaban `GET /info` — dipakai untuk memastikan alamatnya benar. */
@Serializable
data class InfoServer(
    @SerialName("aplikasi") val aplikasi: String = "SIMPUL",
    @SerialName("versi") val versi: String,
    @SerialName("perangkat") val perangkat: String,
    @SerialName("butuhPasangan") val butuhPasangan: Boolean,
)

/** Permintaan penukaran kode pasangan menjadi token. */
@Serializable
data class PermintaanPasang(
    @SerialName("kode") val kode: String,
    @SerialName("perangkat") val perangkat: String,
)

@Serializable
data class JawabanPasang(
    @SerialName("token") val token: String,
    @SerialName("pesan") val pesan: String = "",
)

/** Isi pertukaran item. */
@Serializable
data class MuatanItem(
    @SerialName("item") val item: List<ItemJaringan> = emptyList(),
    @SerialName("hapus") val hapus: List<JejakHapus> = emptyList(),
)

@Serializable
data class JawabanItem(
    @SerialName("item") val item: List<ItemJaringan> = emptyList(),
    @SerialName("hapus") val hapus: List<JejakHapus> = emptyList(),
    @SerialName("pesan") val pesan: String = "",
)

/** Terjemahan antar tipe. */
fun Item.keJaringan(diubahPada: Long = 0L) = ItemJaringan(
    id = id,
    judul = judul,
    pengguna = pengguna,
    sandi = sandi,
    catatan = catatan,
    domain = domain.firstOrNull().orEmpty(),
    brankas = brankas,
    kategori = kategori,
    diubahPada = diubahPada,
)

fun ItemJaringan.keItem() = Item(
    id = id,
    judul = judul,
    pengguna = pengguna,
    sandi = sandi,
    catatan = catatan,
    domain = if (domain.isBlank()) emptyList() else listOf(domain),
    brankas = brankas,
    kategori = kategori,
)

/**
 * Sinkronisasi tingkat berkas: siapa yang terakhir mengubah, dia yang menang.
 *
 * Aturan sederhana ini cukup untuk satu orang dengan dua perangkat. Yang
 * penting: item yang tidak ada di salah satu sisi **tidak** dihapus — item
 * hanya bisa hilang lewat tindakan pengguna.
 */
fun gabung(lokal: List<ItemJaringan>, jauh: List<ItemJaringan>): List<ItemJaringan> {
    val hasil = lokal.associateBy { it.id }.toMutableMap()
    jauh.forEach { masuk ->
        val ada = hasil[masuk.id]
        if (ada == null || masuk.diubahPada >= ada.diubahPada) {
            hasil[masuk.id] = masuk
        }
    }
    return hasil.values.sortedBy { it.judul.lowercase() }
}