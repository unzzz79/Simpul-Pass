package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import id.simpul.app.data.Item
import id.simpul.app.ui.tema.Warna

/**
 * Panel rincian di sisi kanan untuk jendela lebar.
 *
 * Sandi selalu tampil tersamar di sini; pembukaan sandi hanya lewat tindakan
 * sadar pengguna di layar detail.
 */
@Composable
fun PanelDetail(item: Item?, modifier: Modifier = Modifier) {
    if (item == null) {
        Box(modifier.fillMaxHeight(), contentAlignment = Alignment.Center) {
            Text(
                "Pilih satu item",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        return
    }

    Column(
        modifier.fillMaxHeight()
            .background(MaterialTheme.colorScheme.background)
            .padding(18.dp),
    ) {
        Text(item.judul, style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(4.dp))
        Text(
            item.brankas,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.primary,
        )

        Spacer(Modifier.height(16.dp))

        KartuDetail("Email atau nama pengguna", item.pengguna)
        Spacer(Modifier.height(10.dp))
        KartuDetail("Kata sandi", "•".repeat(10))
        Spacer(Modifier.height(10.dp))
        KartuDetail("Situs web", "contoh.id")
    }
}

@Composable
private fun KartuDetail(label: String, nilai: String) {
    Column(
        Modifier.fillMaxWidth()
            .clip(RoundedCornerShape(13.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(13.dp))
            .padding(12.dp),
    ) {
        Text(
            label,
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(2.dp))
        Text(nilai, style = MaterialTheme.typography.bodyMedium)
    }
}