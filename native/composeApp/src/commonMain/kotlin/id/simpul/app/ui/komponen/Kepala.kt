package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

/**
 * Kepala aplikasi: nama daftar, jumlah item, tombol kunci dan tema.
 *
 * Di ponsel ini juga tempat ruang untuk bilah notifikasi disisakan lewat
 * padding dari pemanggil, bukan dari sini.
 */
@Composable
fun Kepala(
    jumlah: Int,
    gelap: Boolean,
    onTema: () -> Unit,
    onKunci: () -> Unit,
    onBaru: (() -> Unit)? = null,
) {
    Column(
        Modifier.fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(34.dp).clip(RoundedCornerShape(9.dp))
                    .background(MaterialTheme.colorScheme.primary),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    Icons.Filled.Shield,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(18.dp),
                )
            }

            Spacer(Modifier.width(10.dp))

            Column(Modifier.weight(1f)) {
                Text("Semua item", style = MaterialTheme.typography.titleMedium)
                Text(
                    "$jumlah item",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            onBaru?.let {
                IconButton(it) {
                    Icon(Icons.Filled.Add, contentDescription = "Item baru")
                }
            }
            IconButton(onKunci) {
                Icon(Icons.Filled.Lock, contentDescription = "Kunci brankas")
            }
            IconButton(onTema) {
                Icon(
                    if (gelap) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                    contentDescription = "Ganti tema",
                )
            }
        }
    }
    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
}