package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import id.simpul.app.ui.tema.Warna

/**
 * Satu butir syarat sandi: titik kecil berwarna dan keterangannya.
 *
 * Titik berubah hijau begitu syarat terpenuhi, supaya pengguna tahu aturan
 * mana yang belum lulus tanpa harus menebak.
 */
@Composable
fun Syarat(teks: String, lulus: Boolean, netral: Boolean = false) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier.size(8.dp)
                .clip(CircleShape)
                .background(
                    when {
                        netral -> MaterialTheme.colorScheme.outline.copy(alpha = 0.6f)
                        lulus -> Warna.aman
                        else -> MaterialTheme.colorScheme.outline
                    },
                ),
        )
        Spacer(Modifier.width(8.dp))
        Text(
            teks,
            style = MaterialTheme.typography.bodySmall,
            color = when {
                netral -> MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.6f)
                lulus -> Warna.aman
                else -> MaterialTheme.colorScheme.onSurfaceVariant
            },
        )
    }
}