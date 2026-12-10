package id.simpul.app.ui.komponen

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.GridView
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupProperties

/**
 * Tombol brankas untuk jendela sempit.
 *
 * Di bawah 885 px sidebar hilang dan brankas pindah jadi tombol di kepala —
 * keputusan yang sama dengan `@media (max-width: 884px)` di `app.css`. Isi
 * panelnya memakai `SisiBrankas` yang sama, bukan salinan, supaya huruf dan
 * jaraknya tidak mungkin menyimpang.
 *
 * Gerak: 140 ms ease-out, opacity + skala 0,98 → 1 (tabel gerak DESIGN.md).
 */
@Composable
fun MenuBrankas(
    isi: @Composable () -> Unit,
    modifier: Modifier = Modifier,
) {
    var terbuka by remember { mutableStateOf(false) }
    var sudahMasuk by remember { mutableStateOf(false) }

    val alfa by animateFloatAsState(
        targetValue = if (terbuka) 1f else 0f,
        animationSpec = tween(durationMillis = 140),
        label = "alfa-menu-brankas",
    )
    val skala by animateFloatAsState(
        targetValue = if (terbuka) 1f else 0.98f,
        animationSpec = tween(durationMillis = 140),
        label = "skala-menu-brankas",
    )

    Box {
        Box(
            modifier.height(36.dp).width(36.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f))
                .clickable {
                    sudahMasuk = true
                    terbuka = !terbuka
                },
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                Icons.Filled.GridView,
                contentDescription = "Brankas",
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                modifier = Modifier.size(17.dp),
            )
        }

        if (terbuka && sudahMasuk) {
            Popup(
                onDismissRequest = { terbuka = false },
                properties = PopupProperties(focusable = true),
                offset = androidx.compose.ui.unit.IntOffset(0, 46),
            ) {
                Box(
                    Modifier.width(272.dp).height(520.dp)
                        .alpha(alfa).scale(skala)
                        .shadow(24.dp, RoundedCornerShape(13.dp))
                        .clip(RoundedCornerShape(13.dp))
                        .background(MaterialTheme.colorScheme.background)
                        .border(
                            1.dp,
                            MaterialTheme.colorScheme.outline,
                            RoundedCornerShape(13.dp),
                        ),
                ) {
                    Box(Modifier.fillMaxHeight()) { isi() }
                }
            }
        }
    }
}