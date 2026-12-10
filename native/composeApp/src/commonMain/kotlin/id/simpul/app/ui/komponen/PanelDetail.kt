package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.TextButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.unit.dp
import id.simpul.app.data.Item

/**
 * Panel rincian di sisi kanan untuk jendela lebar.
 *
 * Sandi tampil tersamar sampai pengguna menekan ikon mata. Ikonnya mengikuti
 * aturan yang sama dengan formulir: mata biasa saat tersamar, mata dicoret
 * saat sandi sedang terbuka.
 */
@Composable
fun PanelDetail(
    item: Item?,
    modifier: Modifier = Modifier,
    onHapus: ((Item) -> Unit)? = null,
) {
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

    var tampil by remember(item.id) { mutableStateOf(false) }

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

        KartuDetail("Email atau nama pengguna", item.pengguna.ifBlank { "—" })

        Spacer(Modifier.height(10.dp))

        KartuDetail(
            label = "Kata sandi",
            nilai = when {
                item.sandi.isBlank() -> "—"
                tampil -> item.sandi
                else -> "•".repeat(item.sandi.length.coerceIn(8, 24))
            },
            aksi = if (item.sandi.isBlank()) {
                null
            } else {
                {
                    IconButton({ tampil = !tampil }) {
                        Icon(
                            if (tampil) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                            contentDescription = if (tampil) "Sembunyikan sandi" else "Tampilkan sandi",
                            modifier = Modifier.size(18.dp),
                        )
                    }
                }
            },
        )

        if (item.domain.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            KartuDetail("Situs web", item.domain)
        }

        if (item.catatan.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            KartuDetail("Catatan", item.catatan)
        }

        if (onHapus != null) {
            var mintaKonfirmasi by remember(item.id) { mutableStateOf(false) }

            Spacer(Modifier.height(18.dp))
            TextButton(
                onClick = { mintaKonfirmasi = true },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Hapus item", color = MaterialTheme.colorScheme.error)
            }

            if (mintaKonfirmasi) {
                AlertDialog(
                    onDismissRequest = { mintaKonfirmasi = false },
                    title = { Text("Hapus \"${item.judul}\"?") },
                    text = {
                        Text(
                            "Item ini akan dihapus dari perangkat ini dan perangkat lain " +
                                "yang tersambung. Tindakan ini tidak bisa dibatalkan.",
                        )
                    },
                    confirmButton = {
                        TextButton(
                            onClick = {
                                mintaKonfirmasi = false
                                onHapus(item)
                            },
                        ) { Text("Hapus", color = MaterialTheme.colorScheme.error) }
                    },
                    dismissButton = {
                        TextButton({ mintaKonfirmasi = false }) { Text("Batal") }
                    },
                )
            }
        }
    }
}

@Composable
private fun KartuDetail(
    label: String,
    nilai: String,
    aksi: (@Composable () -> Unit)? = null,
) {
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
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                nilai,
                style = MaterialTheme.typography.bodyMedium,
                modifier = Modifier.weight(1f),
            )
            aksi?.invoke()
        }
    }
}