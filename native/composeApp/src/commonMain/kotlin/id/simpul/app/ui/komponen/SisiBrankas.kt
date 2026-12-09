package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import id.simpul.app.data.Tab

/**
 * Kolom brankas di sisi kiri, khusus jendela lebar.
 *
 * Di ponsel kolom ini tidak dipakai; daftar brankas nanti muncul sebagai
 * kartu melayang kalau tombol di kepala ditekan.
 */
@Composable
fun SisiBrankas(
    aktif: Tab,
    jumlahItem: Int,
    namaBrankas: List<String>,
    onPilih: (Tab) -> Unit,
) {
    Column(
        Modifier.width(260.dp)
            .fillMaxHeight()
            .background(MaterialTheme.colorScheme.surface)
            .padding(12.dp),
    ) {
        Text(
            "BRANKAS",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))

        NavSisi("Semua item", jumlahItem, aktif == Tab.Brankas) { onPilih(Tab.Brankas) }

        namaBrankas.forEach { nama ->
            NavSisi(nama, null, false) { onPilih(Tab.Brankas) }
        }

        Spacer(Modifier.height(14.dp))
        HorizontalDivider(color = MaterialTheme.colorScheme.outline)
        Spacer(Modifier.height(10.dp))

        NavSisi("Monitor", null, aktif == Tab.Monitor) { onPilih(Tab.Monitor) }
        NavSisi("Pengaturan", null, aktif == Tab.Pengaturan) { onPilih(Tab.Pengaturan) }
    }
    VerticalDivider(color = MaterialTheme.colorScheme.outline)
}

@Composable
private fun NavSisi(teks: String, jumlah: Int?, aktif: Boolean, onKlik: () -> Unit) {
    Row(
        Modifier.fillMaxWidth()
            .clip(RoundedCornerShape(9.dp))
            .background(
                if (aktif) MaterialTheme.colorScheme.primaryContainer else Color.Transparent,
            )
            .clickable(onClick = onKlik)
            .padding(horizontal = 10.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            teks,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (aktif) FontWeight.SemiBold else FontWeight.Normal,
            color = if (aktif) {
                MaterialTheme.colorScheme.primary
            } else {
                MaterialTheme.colorScheme.onSurface
            },
            modifier = Modifier.weight(1f),
        )
        if (jumlah != null) {
            Text(
                jumlah.toString(),
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}