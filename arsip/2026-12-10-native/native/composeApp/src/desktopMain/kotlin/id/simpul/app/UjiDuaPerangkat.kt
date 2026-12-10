package id.simpul.app

import id.simpul.app.data.BrankasDesktop
import id.simpul.app.data.Item
import id.simpul.app.data.JejakHapus
import id.simpul.app.data.terapkanMasuk
import id.simpul.app.data.KlienSinkronJvm
import id.simpul.app.data.SinkronDesktop
import java.io.File
import kotlin.system.exitProcess

/**
 * Uji sinkronisasi dengan DUA brankas terpisah — satu bertindak sebagai
 * desktop (tuan rumah), satu sebagai HP (klien).
 *
 * `UjiSinkron` menguji protokolnya, tetapi memakai satu brankas untuk kedua
 * peran, sehingga tidak bisa menangkap kesalahan yang hanya muncul ketika dua
 * berkas berbeda saling menimpa. Uji ini memakai dua berkas, seperti dua
 * perangkat sungguhan.
 */
private var lulus = 0
private var gagal = 0

private fun periksa(nama: String, syarat: Boolean) {
    if (syarat) {
        lulus++
        println("  ok     $nama")
    } else {
        gagal++
        println("  GAGAL  $nama")
    }
}

private const val SANDI = "RahasiaKuat#2026"

fun main() {
    val folder = File(System.getProperty("java.io.tmpdir"), "simpul-dua-perangkat")
    folder.deleteRecursively()
    folder.mkdirs()

    val berkasHp = File(folder, "hp.simpul")
    val berkasDesktop = File(folder, "desktop.simpul")

    val hp = BrankasDesktop(berkasHp)
    val desktop = BrankasDesktop(berkasDesktop)

    hp.buat(SANDI)
    desktop.buat(SANDI)
    periksa("dua brankas terpisah dibuat", berkasHp.isFile && berkasDesktop.isFile)

    // isi awal berbeda di kedua perangkat
    hp.tambahItem(Item(judul = "Gmail", pengguna = "hp@contoh.id", sandi = "SandiHp#2026!"))
    desktop.tambahItem(Item(judul = "Facebook", pengguna = "desktop@contoh.id", sandi = "SandiPc#2026!"))
    periksa("hp punya 1 item", hp.daftarItem().size == 1)
    periksa("desktop punya 1 item", desktop.daftarItem().size == 1)

    // desktop menjadi tuan rumah
    val server = SinkronDesktop()
    server.setSumberItem { desktop.daftarItem() }
    server.setSumberHapus { desktop.daftarHapus() }
    server.setPenampungItem { masuk, hapusMasuk ->
        runCatching { desktop.terapkanHapus(hapusMasuk) }
        val sudahAda = desktop.daftarItem().map { JejakHapus.kunciDari(it) }.toSet()
        val terkunci = sudahAda + desktop.daftarHapus().map { it.kunci }
        masuk.forEach { baru ->
            if (JejakHapus.kunciDari(baru) !in terkunci) desktop.tambahItem(baru)
        }
        desktop.daftarItem()
    }

    server.mulai(8791)
    periksa("server menyala", server.menyala)

    val alamat = "http://127.0.0.1:8791"
    val kode = server.kodePasangan
    periksa("kode enam angka", kode.length == 6 && kode.all { it.isDigit() })

    val klien = KlienSinkronJvm()
    val token = klien.pasang(alamat, kode, "hp-uji")
    periksa("kode ditukar menjadi token", token.isNotEmpty())

    // ---------------------------------------------------------------- pertama

    // HP menarik isi desktop, lalu mengirim isinya sendiri
    val dariDesktop = klien.tarik(alamat, token)
    periksa("hp menerima item desktop", dariDesktop.any { it.judul == "Facebook" })

    hp.terapkanMasuk(dariDesktop)
    val terkirim = klien.kirim(alamat, token, hp.daftarItem(), hp.daftarHapus())
    hp.terapkanMasuk(terkirim)

    periksa("hp sekarang punya 2 item", hp.daftarItem().size == 2)
    periksa("desktop menerima item hp", desktop.daftarItem().any { it.judul == "Gmail" })
    periksa("desktop tidak menggandakan", desktop.daftarItem().size == 2)

    // ---------------------------------------------------- item baru di HP
    hp.tambahItem(Item(judul = "Tokopedia", pengguna = "hp@contoh.id", sandi = "BeliAman#2026!"))
    val kirim2 = klien.kirim(alamat, token, hp.daftarItem(), hp.daftarHapus())
    hp.terapkanMasuk(kirim2)
    periksa("item baru di hp masuk ke desktop", desktop.daftarItem().any { it.judul == "Tokopedia" })

    // ------------------------------------------------------- hapus di desktop
    val gmailDiDesktop = desktop.daftarItem().firstOrNull { it.judul == "Gmail" }
    if (gmailDiDesktop != null) desktop.hapusItem(gmailDiDesktop.id)

    val tarikHapus = klien.ambilHapus(alamat, token)
    periksa("penanda hapus sampai ke hp", tarikHapus.isNotEmpty())
    val jumlahHapus = hp.terapkanHapus(tarikHapus)
    periksa("hp ikut menghapus item", jumlahHapus >= 1)
    periksa("Gmail hilang di hp", hp.daftarItem().none { it.judul == "Gmail" })

    // HP mengirim ulang keadaannya; Gmail tidak boleh kembali ke desktop
    klien.kirim(alamat, token, hp.daftarItem(), hp.daftarHapus())
    periksa("Gmail tidak kembali ke desktop", desktop.daftarItem().none { it.judul == "Gmail" })

    // ------------------------------------------------------------ keadaan akhir
    val judulHp = hp.daftarItem().map { it.judul }.sorted()
    val judulDesktop = desktop.daftarItem().map { it.judul }.sorted()
    println("  hp      : $judulHp")
    println("  desktop : $judulDesktop")
    periksa("dua perangkat berisi sama", judulHp == judulDesktop)

    server.hentikan()
    periksa("server berhenti", !server.menyala)

    println()
    println("LULUS $lulus dari ${lulus + gagal}")
    if (gagal > 0) exitProcess(1)
}