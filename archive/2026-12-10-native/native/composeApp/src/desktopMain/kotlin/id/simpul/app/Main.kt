package id.simpul.app

import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState

/**
 * Titik masuk desktop.
 *
 * Ukuran awal 1180x780, tetapi tidak pernah melebihi layar: pada layar
 * 1080x1920 (mesin ini) jendela 1240 px lebih lebar daripada layarnya
 * sendiri, sehingga sisi kanan berada di luar layar dan terlihat terpotong.
 *
 * Batas minimum 865x580 — sama dengan versi WebView. Sesudah 885 px isi,
 * tata letak berganti sendiri jadi dua kolom, jadi batas ini tetap aman.
 */
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "SIMPUL",
        state = rememberWindowState(
            size = run {
                val layar = java.awt.Toolkit.getDefaultToolkit().screenSize
                val lebar = minOf(1180, layar.width - 40)
                val tinggi = minOf(780, layar.height - 80)
                DpSize(lebar.dp, tinggi.dp)
            },
            position = androidx.compose.ui.window.WindowPosition.Aligned(
                androidx.compose.ui.Alignment.Center,
            ),
        ),
        resizable = true,
    ) {
        // batas minimum sama dengan versi WebView: 865x580
        androidx.compose.runtime.LaunchedEffect(Unit) {
            window.minimumSize = java.awt.Dimension(865, 580)
        }
        App()
    }
}