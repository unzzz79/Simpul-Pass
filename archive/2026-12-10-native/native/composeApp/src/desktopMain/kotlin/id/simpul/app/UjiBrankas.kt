package id.simpul.app

import id.simpul.app.data.BrankasDesktop
import id.simpul.app.data.GalatBrankas
import id.simpul.app.data.Item
import java.io.File
import java.nio.file.Files

/**
 * Uji lapisan data tanpa antarmuka.
 *
 * Dijalankan dengan mengarahkan `mainClass` ke `id.simpul.app.UjiBrankasKt`
 * lalu `gradle :composeApp:run`. Yang diperiksa: brankas tersimpan, item
 * bertahan setelah ditutup dan dibuka lagi, sandi salah ditolak, dan aturan
 * sandi benar-benar ditegakkan sebelum menyentuh mesin Rust.
 */
fun main() {
    val dir = Files.createTempDirectory("simpul-uji").toFile()
    val berkas = File(dir, "brankas.simpul")
    val sandi = "BrankasUji#2026!panjang"
    val hasil = mutableListOf<Pair<String, Boolean>>()

    fun periksa(nama: String, lulus: Boolean) {
        hasil += nama to lulus
        println((if (lulus) "  ok   " else "  GAGAL") + "  $nama")
    }

    // 1. brankas baru
    val a = BrankasDesktop(berkas)
    periksa("belum ada sebelum dibuat", !a.sudahAda)
    a.buat(sandi)
    periksa("berkas dibuat", a.sudahAda && berkas.length() > 0)
    periksa("daftar awal kosong", a.daftarItem().isEmpty())

    // 2. simpan item
    a.tambahItem(
        Item(
            judul = "Gmail",
            pengguna = "rizky@contoh.id",
            sandi = "SandiItem#2026!panjang",
            domain = listOf("gmail.com"),
            catatan = "akun kerja",
            brankas = "Pribadi",
        ),
    )
    val isi = a.daftarItem()
    periksa("satu item tersimpan", isi.size == 1)
    periksa("judul benar", isi.firstOrNull()?.judul == "Gmail")
    periksa("brankas benar", isi.firstOrNull()?.brankas == "Pribadi")
    periksa("sandi item tersimpan", isi.firstOrNull()?.sandi == "SandiItem#2026!panjang")
    periksa("domain tersimpan", isi.firstOrNull()?.domain == listOf("gmail.com"))
    periksa("catatan tersimpan", isi.firstOrNull()?.catatan == "akun kerja")

    // 3. tutup lalu buka lagi dengan sandi benar
    a.kunci()
    val b = BrankasDesktop(berkas)
    b.buka(sandi)
    val lagi = b.daftarItem()
    periksa("item bertahan setelah dibuka ulang", lagi.size == 1 && lagi[0].judul == "Gmail")

    // 4. sandi salah harus ditolak
    val c = BrankasDesktop(berkas)
    val ditolak = try {
        c.buka("SandiSalah#2026!panjang")
        false
    } catch (e: GalatBrankas) {
        true
    }
    periksa("sandi salah ditolak", ditolak)

    // 5. aturan sandi ditegakkan sebelum mesin dipanggil
    val d = BrankasDesktop(File(dir, "lain.simpul"))
    val lemah = listOf(
        "Pendek#1a" to "kurang dari 15",
        "hanyahurufkecilsekali" to "tanpa huruf besar",
        "HANYAHURUFBESARSAJA" to "tanpa huruf kecil",
        "TanpaAngkaSimbolPjg" to "tanpa angka atau simbol",
        "Ada Spasi Didalamnya1A" to "mengandung spasi",
    )
    lemah.forEach { (s, alasan) ->
        val gagal = try {
            d.buat(s)
            false
        } catch (e: GalatBrankas) {
            true
        }
        periksa("ditolak: $alasan", gagal)
    }
    periksa("berkas tidak tercipta dari sandi lemah", !File(dir, "lain.simpul").isFile)

    val lulus = hasil.count { it.second }
    println()
    println("LULUS $lulus dari ${hasil.size}")
    dir.deleteRecursively()

    if (lulus != hasil.size) {
        hasil.filterNot { it.second }.forEach { println("  gagal: ${it.first}") }
        throw IllegalStateException("uji brankas tidak lolos")
    }
}