package id.simpul.app.ui.komponen

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.dp

/**
 * Latar berhias titik halus.
 *
 * Sengaja bukan gradien dan bukan kaca buram: pola titik hanya untuk memberi
 * tekstur pada bidang kosong, tanpa menarik perhatian dari formulir. Warnanya
 * diturunkan dari warna aksen dengan kepekatan sangat rendah, jadi tetap
 * terbaca di tema terang maupun gelap.
 */
@Composable
fun LatarPola(
    warnaTitik: Color,
    modifier: Modifier = Modifier,
    jarak: Float = 22f,
    radiusTitik: Float = 1.1f,
) {
    Canvas(modifier.fillMaxSize()) {
        gambarTitik(warnaTitik, jarak.dp.toPx(), radiusTitik.dp.toPx())
    }
}

private fun DrawScope.gambarTitik(warna: Color, jarak: Float, radius: Float) {
    if (jarak <= 0f) return
    var y = jarak / 2f
    while (y < size.height) {
        var x = jarak / 2f
        while (x < size.width) {
            drawCircle(warna, radius, Offset(x, y))
            x += jarak
        }
        y += jarak
    }
}

/**
 * Bidang berhias pola, dipakai sebagai latar layar penuh.
 */
@Composable
fun LatarBerpola(
    warnaDasar: Color,
    warnaTitik: Color,
    isi: @Composable () -> Unit,
) {
    Box(Modifier.fillMaxSize().background(warnaDasar)) {
        LatarPola(warnaTitik)
        isi()
    }
}