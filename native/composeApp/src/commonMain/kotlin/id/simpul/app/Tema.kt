package id.simpul.app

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
 * Warna SIMPUL, disalin dari `app/src/styles/tokens.css`.
 *
 * Versi native dan versi lama harus terlihat seperti produk yang sama, jadi
 * nilainya tidak dikarang ulang di sini.
 */
object Warna {
    val aksen = Color(0xFF1F4FD8)
    val aksenMuda = Color(0xFFEEF2FE)
    val latar = Color(0xFFF8FAFC)
    val surface = Color(0xFFFFFFFF)
    val surface2 = Color(0xFFF1F5F9)
    val garis = Color(0xFFE5E7EB)
    val garisKuat = Color(0xFFCBD5E1)
    val teks = Color(0xFF111827)
    val teks2 = Color(0xFF565F6B)
    val teks3 = Color(0xFF6B7280)
    val aman = Color(0xFF059669)
    val waspada = Color(0xFFD97706)
    val bahaya = Color(0xFFDC2626)
}

object WarnaGelap {
    val aksen = Color(0xFF5B82E8)
    val aksenMuda = Color(0xFF182142)
    val latar = Color(0xFF0F1219)
    val surface = Color(0xFF161A23)
    val surface2 = Color(0xFF1E2430)
    val garis = Color(0xFF262D3A)
    val garisKuat = Color(0xFF3D4A63)
    val teks = Color(0xFFF1F3F7)
    val teks2 = Color(0xFFB8C1CF)
    val teks3 = Color(0xFF9AA4B5)
    val aman = Color(0xFF34D399)
    val waspada = Color(0xFFFBBF24)
    val bahaya = Color(0xFFF87171)
}

private val huruf = Typography(
    titleLarge = TextStyle(fontSize = 21.sp, fontWeight = FontWeight.SemiBold),
    titleMedium = TextStyle(fontSize = 15.sp, fontWeight = FontWeight.SemiBold),
    bodyLarge = TextStyle(fontSize = 14.sp),
    bodyMedium = TextStyle(fontSize = 13.sp),
    bodySmall = TextStyle(fontSize = 12.sp),
    labelSmall = TextStyle(fontSize = 10.5.sp, fontWeight = FontWeight.Medium),
)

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