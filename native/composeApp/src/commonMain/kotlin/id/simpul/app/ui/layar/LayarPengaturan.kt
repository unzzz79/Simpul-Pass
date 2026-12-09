package id.simpul.app.ui.layar

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/** Layar Pengaturan: nilai yang masih tetap, belum bisa diubah. */
@Composable
fun LayarPengaturan() {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Pengaturan", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(14.dp))
        BarisPengaturan("Kunci otomatis", "5 menit")
        BarisPengaturan("Bersihkan clipboard", "30 detik")
        BarisPengaturan("Bahasa", "Indonesia")
    }
}

@Composable
private fun BarisPengaturan(judul: String, nilai: String) {
    Row(
        Modifier.fillMaxWidth().padding(vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(judul, style = MaterialTheme.typography.bodyMedium, modifier = Modifier.weight(1f))
        Text(
            nilai,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
}