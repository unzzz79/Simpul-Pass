package id.simpul.app

import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState

/**
 * Titik masuk desktop.
 *
 * Ukuran awal 1240x820 — sama dengan versi WebView. Jendela selebar ponsel
 * (420px) di Windows adalah kesalahan: batas minimum desktop memang 865px,
 * dan di bawah itu susunan tiga kolom tidak mungkin ditampilkan.
 */
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "SIMPUL",
        state = rememberWindowState(size = DpSize(1240.dp, 820.dp)),
        resizable = true,
    ) {
        // batas minimum sama dengan versi WebView: 865x580
        androidx.compose.runtime.LaunchedEffect(Unit) {
            window.minimumSize = java.awt.Dimension(865, 580)
        }
        App()
    }
}