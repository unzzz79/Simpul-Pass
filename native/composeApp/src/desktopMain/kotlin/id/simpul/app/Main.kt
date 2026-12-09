package id.simpul.app

import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Window
import androidx.compose.ui.window.application
import androidx.compose.ui.window.rememberWindowState

/**
 * Titik masuk desktop.
 *
 * Ukuran awal 420x880: meniru layar ponsel supaya tata letak yang sama bisa
 * dinilai di Windows sebelum dibawa ke Android.
 */
fun main() = application {
    Window(
        onCloseRequest = ::exitApplication,
        title = "SIMPUL",
        state = rememberWindowState(size = DpSize(420.dp, 880.dp)),
    ) {
        App()
    }
}