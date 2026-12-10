package id.simpul.app.ui.tema

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

/**
 * Skala huruf mengikuti token WebView: 12 / 12.5 / 14 / 17 / 22 / 32 px,
 * bobot 650 untuk judul, 600 untuk label, 450 untuk isi.
 */
private fun huruf(keluarga: androidx.compose.ui.text.font.FontFamily) = Typography(
    headlineSmall = TextStyle(
        fontFamily = keluarga,
        fontSize = 22.sp,
        fontWeight = FontWeight(650),
        letterSpacing = 0.sp,
    ),
    titleLarge = TextStyle(
        fontFamily = keluarga,
        fontSize = 17.sp,
        fontWeight = FontWeight(650),
    ),
    titleMedium = TextStyle(
        fontFamily = keluarga,
        fontSize = 15.sp,
        fontWeight = FontWeight.SemiBold,
    ),
    titleSmall = TextStyle(
        fontFamily = keluarga,
        fontSize = 14.sp,
        fontWeight = FontWeight.SemiBold,
    ),
    bodyLarge = TextStyle(
        fontFamily = keluarga,
        fontSize = 14.sp,
        fontWeight = FontWeight(450),
    ),
    bodyMedium = TextStyle(
        fontFamily = keluarga,
        fontSize = 13.sp,
        fontWeight = FontWeight(450),
    ),
    bodySmall = TextStyle(
        fontFamily = keluarga,
        fontSize = 12.sp,
        fontWeight = FontWeight(450),
    ),
    labelMedium = TextStyle(
        fontFamily = keluarga,
        fontSize = 12.5.sp,
        fontWeight = FontWeight.SemiBold,
    ),
    labelSmall = TextStyle(
        fontFamily = keluarga,
        fontSize = 12.sp,
        fontWeight = FontWeight.Medium,
    ),
)

/** Terang dan gelap memakai token yang sama, hanya nilainya berbeda. */
@Composable
fun TemaSimpul(gelap: Boolean, isi: @Composable () -> Unit) {
    val skema = if (gelap) {
        darkColorScheme(
            primary = WarnaGelap.aksen,
            onPrimary = Color.White,
            primaryContainer = WarnaGelap.aksenMuda,
            onPrimaryContainer = WarnaGelap.aksen,
            background = WarnaGelap.latar,
            onBackground = WarnaGelap.teks,
            surface = WarnaGelap.surface,
            onSurface = WarnaGelap.teks,
            surfaceVariant = WarnaGelap.surface2,
            onSurfaceVariant = WarnaGelap.teks2,
            outline = WarnaGelap.garis,
            error = WarnaGelap.bahaya,
        )
    } else {
        lightColorScheme(
            primary = Warna.aksen,
            onPrimary = Color.White,
            primaryContainer = Warna.aksenMuda,
            onPrimaryContainer = Warna.aksen,
            background = Warna.latar,
            onBackground = Warna.teks,
            surface = Warna.surface,
            onSurface = Warna.teks,
            surfaceVariant = Warna.surface2,
            onSurfaceVariant = Warna.teks2,
            outline = Warna.garis,
            error = Warna.bahaya,
        )
    }

    MaterialTheme(
        colorScheme = skema.copy(
            outlineVariant = if (gelap) WarnaGelap.garis else Warna.garis,
        ),
        typography = huruf(HurufInter),
        content = isi,
    )
}