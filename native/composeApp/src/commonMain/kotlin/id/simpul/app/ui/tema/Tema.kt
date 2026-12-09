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

private val huruf = Typography(
    titleLarge = TextStyle(fontSize = 21.sp, fontWeight = FontWeight.SemiBold),
    titleMedium = TextStyle(fontSize = 15.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 14.sp),
    bodyMedium = TextStyle(fontSize = 13.sp),
    bodySmall = TextStyle(fontSize = 12.sp),
    labelSmall = TextStyle(fontSize = 10.5.sp, fontWeight = FontWeight.Medium),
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

    MaterialTheme(colorScheme = skema, typography = huruf, content = isi)
}