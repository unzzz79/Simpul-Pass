package id.simpul.app.ui.layar

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp

/**
 * Layar Monitor.
 *
 * Masih menghitung satu hal saja (item tanpa 2FA). Pemeriksaan lengkap —
 * sandi lemah, sandi dipakai ulang, sandi bocor — menyusul setelah mesin
 * membaca medan 2FA dari brankas.
 */
@Composable
fun LayarMonitor(jumlahItem: Int, itemTanpa2fa: Int) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("SIMPUL Monitor", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(4.dp))
        Text(
            "Diperiksa dari $jumlahItem item di perangkat ini",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(16.dp))
        Card(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Text("Skor Keamanan", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(6.dp))
                Text(
                    "$itemTanpa2fa item tanpa 2FA",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}