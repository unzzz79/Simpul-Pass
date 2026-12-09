package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.Tab

/**
 * Bilah navigasi bawah untuk ponsel.
 *
 * Empat tab saja: Brankas, Buat, Monitor, Pengaturan. Kalau ditambah lagi,
 * labelnya akan terpotong di layar 360dp.
 */
@Composable
fun NavBawah(aktif: Tab, onPilih: (Tab) -> Unit) {
    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
    Row(
        Modifier.fillMaxWidth()
            .background(MaterialTheme.colorScheme.surface)
            .padding(6.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
    ) {
        Tab.entries.forEach { tab ->
            val hidup = tab == aktif
            Column(
                Modifier.weight(1f)
                    .clip(RoundedCornerShape(9.dp))
                    .background(
                        if (hidup) MaterialTheme.colorScheme.primaryContainer else Color.Transparent,
                    )
                    .clickable { onPilih(tab) }
                    .padding(vertical = 7.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(
                    ikonTab(tab),
                    contentDescription = null,
                    tint = if (hidup) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.onSurfaceVariant
                    },
                    modifier = Modifier.size(19.dp),
                )
                Spacer(Modifier.height(3.dp))
                Text(
                    tab.label,
                    fontSize = 10.5.sp,
                    fontWeight = if (hidup) FontWeight.SemiBold else FontWeight.Medium,
                    color = if (hidup) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.onSurfaceVariant
                    },
                )
            }
        }
    }
}

private fun ikonTab(tab: Tab) = when (tab) {
    Tab.Brankas -> Icons.Filled.Shield
    Tab.Buat -> Icons.Filled.Add
    Tab.Monitor -> Icons.Filled.Visibility
    Tab.Pengaturan -> Icons.Filled.Settings
}