package id.simpul.app.data

import java.io.File
import uniffi.vault_bridge.Brankas
import uniffi.vault_bridge.ItemKotak
import uniffi.vault_bridge.MedanTambahan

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
    private val jejak = BerkasJejak(berkas)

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
        mesin = try {
            Brankas.baru(sandi, frasa?.joinToString(" "))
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
        return m.semuaItem().map { it.keItem() }
    }

    override fun ambilItem(id: String): Item? {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        return m.ambilItem(id)?.keItem()
    }

    override fun tambahItem(item: Item): String {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        val id = m.tambahItem(item.keKotak())
        simpan()
        return id
    }

    override fun ubahItem(id: String, item: Item) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.ubahItem(id, item.keKotak())
        simpan()
    }

    override fun hapusItem(id: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        try {
            m.hapusItem(id)
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Item gagal dihapus.")
        }
        simpan()
    }

    override fun buangItem(id: String, tanggal: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        try {
            m.buangItem(id, tanggal)
        } catch (e: Exception) {
            throw GalatBrankas(e.message ?: "Item gagal dipindah ke Sampah.")
        }
        simpan()
    }

    override fun daftarSampah(): List<ItemSampah> {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        return m.daftarSampah().map { ItemSampah(it.item.keItem(), it.tanggal) }
    }

    override fun pulihkanItem(id: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.pulihkanItem(id)
        simpan()
    }

    override fun hapusPermanen(id: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.hapusPermanen(id)
        simpan()
    }

    override fun kosongkanSampah(): Int {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        val jumlah = m.kosongkanSampah().toInt()
        simpan()
        return jumlah
    }

    override fun daftarBrankas(): List<String> {
        val m = mesin ?: return emptyList()
        return m.daftarBrankas()
    }

    override fun tambahBrankas(nama: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.tambahBrankas(nama)
        simpan()
    }

    override fun ubahBrankas(lama: String, baru: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.ubahBrankas(lama, baru)
        simpan()
    }

    override fun hapusBrankas(nama: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.hapusBrankas(nama)
        simpan()
    }

    override fun daftarGayaBrankas(): List<GayaBrankas> {
        val m = mesin ?: return emptyList()
        return m.daftarGayaBrankas().map {
            GayaBrankas(it.nama, it.ikon.ifBlank { "kerja" }, it.warna.ifBlank { "#1F4FD8" })
        }
    }

    override fun setGayaBrankas(nama: String, ikon: String, warna: String) {
        val m = mesin ?: throw GalatBrankas("Brankas terkunci.")
        m.setGayaBrankas(nama, ikon, warna)
        simpan()
    }

    override fun idBrankas(): String {
        val m = mesin ?: return ""
        return m.idBrankas()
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

    override fun kodeTotp(seed: String, detik: Long): String =
        try {
            mesin?.kodeTotp(seed, detik.toULong()) ?: ""
        } catch (e: Exception) {
            ""
        }

    override fun hapusItemSinkron(id: String) {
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
}

/** Terjemahan antara tipe tampilan dan tipe jembatan (sisi Android). */
internal fun uniffi.vault_bridge.ItemKotak.keItem(): Item = Item(
    id = id,
    judul = judul,
    pengguna = pengguna,
    sandi = sandi,
    catatan = catatan,
    domain = domain,
    brankas = brankas.ifBlank { "Pribadi" },
    kategori = kategori.ifBlank { "login" },
    tag = tag,
    node = node,
    totp = totp,
    diubah = diubah,
    dibuat = dibuat,
    ubahKali = ubahKali.toInt(),
    semat = semat,
    tambahan = tambahan.associate { it.kunci to it.nilai },
    ikon = ikon,
)

internal fun Item.keKotak(): ItemKotak = ItemKotak(
    id = id,
    kategori = kategori,
    judul = judul,
    pengguna = pengguna,
    sandi = sandi,
    brankas = brankas,
    catatan = catatan,
    totp = totp,
    domain = domain,
    tag = tag,
    node = node,
    diubah = diubah,
    dibuat = dibuat,
    ubahKali = ubahKali.toUInt(),
    semat = semat,
    tambahan = tambahan.map { MedanTambahan(it.key, it.value) },
    ikon = ikon,
)

actual fun brankasLokal(): BrankasApi = BrankasAndroid()