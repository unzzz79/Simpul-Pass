package id.simpul.app.ui.tema

import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import org.jetbrains.compose.resources.Font
import simpul_native.composeapp.generated.resources.Res
import simpul_native.composeapp.generated.resources.inter_400
import simpul_native.composeapp.generated.resources.inter_500
import simpul_native.composeapp.generated.resources.inter_600
import simpul_native.composeapp.generated.resources.inter_650
import simpul_native.composeapp.generated.resources.inter_700
import simpul_native.composeapp.generated.resources.jetbrains_mono_400
import simpul_native.composeapp.generated.resources.jetbrains_mono_500
import simpul_native.composeapp.generated.resources.jetbrains_mono_600

/**
 * Inter, huruf yang sama dengan versi WebView.
 *
 * Versi WebView membawa `Inter Variable`. Compose belum tentu menerapkan
 * sumbu variabel dengan benar di semua mesin, jadi berkasnya dipecah dulu
 * menjadi lima bobot tetap (400 / 500 / 600 / 650 / 700) memakai fontTools.
 * Dengan begitu bentuk huruf dan bobotnya sama seperti di WebView.
 */
val HurufInter: FontFamily
    @androidx.compose.runtime.Composable
    get() = FontFamily(
        Font(Res.font.inter_400, FontWeight.Normal),
        Font(Res.font.inter_500, FontWeight.Medium),
        Font(Res.font.inter_600, FontWeight.SemiBold),
        Font(Res.font.inter_650, FontWeight(650)),
        Font(Res.font.inter_700, FontWeight.Bold),
    )

/**
 * JetBrains Mono untuk angka, sandi, dan kode 2FA.
 *
 * `docs/DESIGN.md` mewajibkan mono di sini dengan alasan yang jelas: `l` dan
 * `1`, `O` dan `0` tidak boleh tertukar saat dibaca cepat. Huruf mono sistem
 * (Consolas, Courier) berbeda di tiap mesin, jadi mono-nya ikut dibundel.
 */
val HurufMono: FontFamily
    @androidx.compose.runtime.Composable
    get() = FontFamily(
        Font(Res.font.jetbrains_mono_400, FontWeight.Normal),
        Font(Res.font.jetbrains_mono_500, FontWeight.Medium),
        Font(Res.font.jetbrains_mono_600, FontWeight.SemiBold),
    )