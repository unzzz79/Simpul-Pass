package id.simpul.app

import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState
import id.simpul.app.data.BrankasDesktop
import id.simpul.app.data.Item
import id.simpul.app.ui.StatusBrankas
import java.io.File
import java.nio.file.Files

/**
 * Jendela pratinjau untuk memeriksa tampilan tanpa mengetik kunci master.
 *
 * Brankas sementara dibuat di folder sementara, diisi beberapa item contoh,
 * lalu langsung dibuka. **Tidak menyentuh** berkas brankas pengguna.
 *
 * Jalankan dengan mengarahkan `mainClass` ke `id.simpul.app.UjiTampilanKt`.
 */
fun main() {
    val dir = Files.createTempDirectory("simpul-pratinjau").toFile()
    val berkas = File(dir, "brankas.simpul")
    val sandi = "Pratinjau#2026!panjang"

    val api = BrankasDesktop(berkas)
    api.buat(sandi)
    listOf(
        ("Akun Android" to "ponsel@contoh.id") to ("SandiAndroid#2026!" to "android.com"),
        ("Facebook" to "rizky@contoh.id") to ("SandiFacebook#2026!" to "facebook.com"),
        ("Gmail" to "rizky@contoh.id") to ("SandiGmail#2026!panjang" to "gmail.com"),
        ("1Password" to "rizky@contoh.id") to ("SandiSatuPass#2026!" to "1password.com"),
    ).forEach { (judulPengguna, sandiDomain) ->
        val (judul, pengguna) = judulPengguna
        val (sandiItem, domain) = sandiDomain
        api.tambahItem(
            Item(
                judul = judul,
                pengguna = pengguna,
                sandi = sandiItem,
                domain = if (domain.isBlank()) emptyList() else listOf(domain),
                brankas = "Pribadi",
            ),
        )
    }

    val status = StatusBrankas(api)
    status.bukaDengan(sandi)

    application {
        Window(
            onCloseRequest = {
                dir.deleteRecursively()
                exitApplication()
            },
            title = "SIMPUL",
            state = rememberWindowState(size = DpSize(1240.dp, 820.dp)),
        ) {
            App(status, formulirAwal = true)
        }
    }
}