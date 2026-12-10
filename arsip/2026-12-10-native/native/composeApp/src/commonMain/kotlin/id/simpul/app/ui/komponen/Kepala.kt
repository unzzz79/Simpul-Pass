package id.simpul.app.ui.komponen

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Search
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import org.jetbrains.compose.resources.painterResource
import simpul_native.composeapp.generated.resources.Res
import simpul_native.composeapp.generated.resources.logo_simpul

/**
 * Kepala jendela: merek, kolom cari, dan tombol Buat.
 *
 * Tinggi 56 px, latar putih, garis bawah 1 px — sama dengan `.header` di
 * `app.css`.
 */
@Composable
fun Kepala(
    cari: String,
    onCari: (String) -> Unit,
    onBuat: () -> Unit,
    modifier: Modifier = Modifier,
    /** Pengganti sidebar saat jendela sempit (di bawah 885 px). */
    kecil: (@Composable () -> Unit)? = null,
    /** Sembunyikan merek: perilaku `.merek { display: none }`. */
    tanpaMerek: Boolean = false,
) {
    Row(
        modifier.fillMaxWidth().height(56.dp)
            .background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (tanpaMerek && kecil != null) {
            kecil()
            Spacer(Modifier.width(12.dp))
        } else {
            Image(
                painter = painterResource(Res.drawable.logo_simpul),
                contentDescription = null,
                modifier = Modifier.size(22.dp),
            )
            Spacer(Modifier.width(8.dp))
            Text(
                "SIMPUL",
                style = TextStyle(
                    fontSize = 14.sp,
                    fontWeight = FontWeight(650),
                    letterSpacing = 1.sp,
                ),
                color = MaterialTheme.colorScheme.onSurface,
            )

            Spacer(Modifier.width(12.dp))
            if (kecil != null) {
                kecil()
                Spacer(Modifier.width(12.dp))
            }
        }

        /* Kolom cari mengisi sisa lebar, seperti `.cari { flex: 1 }`. */
        Row(
            Modifier.weight(1f).height(36.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.45f))
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
                .padding(horizontal = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(
                Icons.Filled.Search,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(15.dp),
            )
            Spacer(Modifier.width(8.dp))
            Box(Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                if (cari.isEmpty()) {
                    Text(
                        "Cari item, pengguna, atau situs",
                        style = TextStyle(fontSize = 14.sp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.75f),
                    )
                }
                BasicTextField(
                    value = cari,
                    onValueChange = onCari,
                    singleLine = true,
                    textStyle = TextStyle(
                        fontSize = 14.sp,
                        color = MaterialTheme.colorScheme.onSurface,
                    ),
                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }

        Spacer(Modifier.width(12.dp))

        Row(
            Modifier.height(36.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(MaterialTheme.colorScheme.primary)
                .clickable(onClick = onBuat)
                .padding(horizontal = 16.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Icon(
                Icons.Filled.Add,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier.size(14.dp),
            )
            Spacer(Modifier.width(8.dp))
            Text(
                "Buat",
                style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
                color = MaterialTheme.colorScheme.onPrimary,
            )
        }
    }
}
