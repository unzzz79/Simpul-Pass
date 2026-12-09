package id.simpul.app.data

import java.io.File
import uniffi.vault_bridge.Brankas
import uniffi.vault_bridge.ItemKotak

/**
 * Penerapan `BrankasApi` untuk Android.
 *
 * Berbeda dari desktop hanya pada dua hal: pustaka Rust sudah ikut di dalam
 * APK (`jniLibs`), dan berkas brankas disimpan di folder privat aplikasi.
 */
class BrankasAndroid(
    private val berkas: File = PenyimpananAndroid.berkasBrankas(),
) : BrankasApi {

    private var mesin: Brankas? = null

    override val sudahAda: Boolean
        get() = berkas.isFile && berkas.length() > 0

    override fun buat(sandi: String) {
        AturanSandi.wajib(sandi)
        mesin = try {
            Brankas.baru(sandi, null)
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Brankas gagal dibuat.")
        }
        simpan()
    }

    override fun buka(sandi: String) {
        if (!sudahAda) throw GalatBrankas("Brankas belum ada di perangkat ini.")
        mesin = try {
            Brankas.buka(berkas.readText(), sandi)
        } catch (e: Exception) {
            throw GalatBrankas("Kunci master salah, atau berkas brankas rusak.")
        }
    }

    override fun kunci() {
        mesin = null
    }

    override fun daftarItem(): List<Item> {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        return m.semuaItem().map {
            Item(
                id = it.id,
                judul = it.judul,
                pengguna = it.pengguna,
                sandi = it.sandi,
                catatan = it.catatan,
                domain = it.domain,
                brankas = it.brankas.ifBlank { "Pribadi" },
                kategori = it.kategori.ifBlank { "login" },
            )
        }
    }

    override fun tambahItem(item: Item): String {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        val id = m.tambahItem(
            ItemKotak(
                id = item.id,
                kategori = item.kategori,
                judul = item.judul,
                pengguna = item.pengguna,
                sandi = item.sandi,
                brankas = item.brankas,
                catatan = item.catatan,
                totp = "",
                domain = item.domain,
                tag = emptyList(),
            ),
        )
        simpan()
        return id
    }

    override fun daftarBrankas(): List<String> {
        val m = mesin ?: return emptyList()
        return m.daftarBrankas()
    }

    override fun gantiSandi(lama: String, baru: String) {
        AturanSandi.wajib(baru)
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        try {
            m.gantiSandi(lama, baru)
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Kunci master gagal diganti.")
        }
        simpan()
    }

    private fun simpan() {
        val m = mesin ?: return
        val sementara = File(berkas.parentFile, berkas.name + ".baru")
        sementara.writeText(m.keTeks())
        if (!sementara.renameTo(berkas)) {
            sementara.copyTo(berkas, overwrite = true)
            sementara.delete()
        }
    }
}

actual fun brankasLokal(): BrankasApi = BrankasAndroid()