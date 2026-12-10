package id.simpul.app.data

import java.io.File
import java.nio.file.Files
import uniffi.vault_bridge.Brankas
import uniffi.vault_bridge.ItemKotak

/**
 * Penerapan `BrankasApi` untuk desktop.
 *
 * Dua hal yang dikerjakan berkas ini: menyiapkan pustaka Rust (JNA) sekali di
 * awal, dan menyimpan berkas brankas di folder data pengguna.
 *
 * Berkas brankas sengaja memakai nama berbeda dari versi WebView supaya
 * pekerjaan versi native tidak bisa merusak brankas yang sedang dipakai.
 */
class BrankasDesktop(
    private val berkas: File = berkasBawaan(),
) : BrankasApi {

    private var mesin: Brankas? = null
    private val jejak = BerkasJejak(berkas)

    init {
        siapkanPustaka()
    }

    override fun frasaBaru(jumlahKata: Int): List<String> =
        try {
            uniffi.vault_bridge.buatFrasaPemulihan(jumlahKata.toUInt())
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Frasa pemulihan gagal dibuat.")
        }

    override val sudahAda: Boolean
        get() = berkas.isFile && berkas.length() > 0

    override fun buat(sandi: String, frasa: List<String>?) {
        AturanSandi.wajib(sandi)
        val baru = try {
            Brankas.baru(sandi, frasa?.joinToString(" "))
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Brankas gagal dibuat.")
        }
        mesin = baru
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

    /** Tulis isi terenkripsi ke disk lewat berkas sementara. */
    override fun hapusItem(id: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        val sasaran = daftarItem().firstOrNull { it.id == id }
        try {
            m.hapusItem(id)
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Item gagal dihapus.")
        }
        if (sasaran != null) {
            jejak.tambah(JejakHapus.kunciDari(sasaran), System.currentTimeMillis())
        }
        simpan()
    }

    override fun daftarHapus(): List<JejakHapus> = jejak.semua()

    override fun terapkanHapus(daftar: List<JejakHapus>): Int {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        if (daftar.isEmpty()) return 0
        val kunci = daftar.map { it.kunci }.toSet()
        var jumlah = 0
        daftarItem()
            .filter { JejakHapus.kunciDari(it) in kunci }
            .forEach { cocok ->
                runCatching { m.hapusItem(cocok.id) }.onSuccess { jumlah++ }
            }
        if (jumlah > 0) {
            jejak.tambah(daftar)
            simpan()
        }
        return jumlah
    }

    private fun simpan() {
        val m = mesin ?: return
        berkas.parentFile?.mkdirs()
        val sementara = File(berkas.parentFile, berkas.name + ".baru")
        sementara.writeText(m.keTeks())
        if (!sementara.renameTo(berkas)) {
            sementara.copyTo(berkas, overwrite = true)
            sementara.delete()
        }
    }

    companion object {
        /** `%APPDATA%/SIMPUL-native/brankas.simpul` di Windows. */
        fun berkasBawaan(): File {
            val appData = System.getenv("APPDATA")
                ?: System.getProperty("user.home")
            return File(appData, "SIMPUL-native").resolve("brankas.simpul")
        }
    }
}

private var pustakaSiap = false

/**
 * Salin `vault_bridge.dll` ke folder sementara lalu tunjuk JNA ke sana.
 *
 * Dilakukan sekali per proses: memuat pustaka dua kali membuat JNA gagal.
 */
private fun siapkanPustaka() {
    if (pustakaSiap) return
    val nama = "vault_bridge.dll"
    val dir = Files.createTempDirectory("simpul-jembatan").toFile()
    val aliran = object {}.javaClass.getResourceAsStream("/$nama")
        ?: throw GalatBrankas("Pustaka $nama tidak ditemukan di dalam aplikasi.")
    File(dir, nama).outputStream().use { aliran.copyTo(it) }
    System.setProperty("jna.library.path", dir.absolutePath)
    pustakaSiap = true
}

/** Titik sambung platform: dipanggil sekali oleh tampilan. */
actual fun brankasLokal(): BrankasApi = BrankasDesktop()