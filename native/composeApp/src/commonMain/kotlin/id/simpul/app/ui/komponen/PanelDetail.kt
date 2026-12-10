package id.simpul.app.ui.komponen

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.Star
import androidx.compose.material.icons.filled.StarBorder
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.text.TextStyle
import id.simpul.app.ui.tema.HurufMono
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.Item
import id.simpul.app.data.Kategori

/**
 * Panel kanan: kepala item, tombol sunting/hapus, lalu kartu isian.
 *
 * Kartu hanya menampilkan kolom yang memang terisi, sama seperti versi
 * WebView: kolom kosong tidak dicetak sebagai "Tidak ada".
 */
@Composable
fun PanelDetail(
    item: Item?,
    onSunting: () -> Unit,
    onHapus: () -> Unit,
    onSemat: () -> Unit,
    modifier: Modifier = Modifier,
) {
    if (item == null) {
        Box(
            modifier.fillMaxSize().padding(horizontal = 32.dp),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                "Pilih satu item untuk melihat isinya.",
                style = TextStyle(fontSize = 14.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = androidx.compose.ui.text.style.TextAlign.Center,
            )
        }
        return
    }

    var tampilSandi by remember(item.id) { mutableStateOf(false) }
    val putar by animateFloatAsState(
        targetValue = if (tampilSandi) 180f else 0f,
        animationSpec = tween(180),
        label = "mataDetail",
    )

    Column(
        modifier.fillMaxHeight()
            .verticalScroll(rememberScrollState())
            .padding(start = 24.dp, end = 24.dp, top = 16.dp, bottom = 44.dp),
    ) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.Top) {
            Column(Modifier.weight(1f)) {
                Text(
                    item.judul,
                    style = TextStyle(fontSize = 24.sp, fontWeight = FontWeight(650)),
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 2,
                )
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        Modifier.clip(RoundedCornerShape(8.dp))
                            .background(MaterialTheme.colorScheme.primary.copy(alpha = 0.08f))
                            .padding(horizontal = 8.dp, vertical = 3.dp),
                    ) {
                        Text(
                            item.brankas.ifBlank { "Tanpa brankas" },
                            style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.Medium),
                            color = MaterialTheme.colorScheme.primary,
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    Text(
                        Kategori.nama(item.kategori),
                        style = TextStyle(fontSize = 12.sp),
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Spacer(Modifier.width(12.dp))

            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(32.dp).clip(RoundedCornerShape(8.dp))
                        .clickable(onClick = onSemat),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        if (item.semat) Icons.Filled.Star else Icons.Filled.StarBorder,
                        contentDescription = if (item.semat) "Lepas sematan" else "Sematkan",
                        tint = if (item.semat) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(17.dp),
                    )
                }
                Spacer(Modifier.width(4.dp))
                Box(
                    Modifier.size(32.dp).clip(RoundedCornerShape(8.dp))
                        .clickable(onClick = onSunting),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Filled.Edit,
                        contentDescription = "Sunting",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(17.dp),
                    )
                }
                Spacer(Modifier.width(4.dp))
                Box(
                    Modifier.size(32.dp).clip(RoundedCornerShape(8.dp))
                        .clickable(onClick = onHapus),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        Icons.Filled.Delete,
                        contentDescription = "Pindahkan ke Sampah",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(17.dp),
                    )
                }
            }
        }

        Spacer(Modifier.height(16.dp))

        if (item.pengguna.isNotBlank()) {
            Kartu("Pengguna", item.pengguna)
        }

        if (item.sandi.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            Kolom(
                judul = "Sandi",
                nilai = if (tampilSandi) item.sandi else "•".repeat(item.sandi.length.coerceAtMost(18)),
                mono = true,
                aksi = {
                    Box(
                        Modifier.size(28.dp).clip(RoundedCornerShape(8.dp))
                            .clickable { tampilSandi = !tampilSandi },
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            if (tampilSandi) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                            contentDescription = if (tampilSandi) "Sembunyikan sandi" else "Tampilkan sandi",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.size(16.dp).rotate(putar),
                        )
                    }
                },
            )
        }

        if (item.domainUtama.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            Kartu("Situs web", item.domainUtama)
        }

        if (item.catatan.isNotBlank()) {
            Spacer(Modifier.height(10.dp))
            Kartu("Catatan", item.catatan)
        }

        if (item.tag.isNotEmpty()) {
            Spacer(Modifier.height(10.dp))
            Column(
                Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp))
                    .background(MaterialTheme.colorScheme.surface)
                    .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(13.dp))
                    .padding(16.dp),
            ) {
                Text(
                    "Tag",
                    style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    item.tag.take(6).forEach { t ->
                        Box(
                            Modifier.clip(RoundedCornerShape(999.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                                .padding(horizontal = 10.dp, vertical = 4.dp),
                        ) {
                            Text(
                                t,
                                style = TextStyle(fontSize = 12.sp),
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(16.dp))
        Text(
            "Dibuat ${item.dibuat.ifBlank { "—" }} · diubah ${item.diubah.ifBlank { "—" }}",
            style = TextStyle(fontSize = 12.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun Kartu(judul: String, nilai: String) {
    Kolom(judul = judul, nilai = nilai)
}

@Composable
private fun Kolom(
    judul: String,
    nilai: String,
    mono: Boolean = false,
    aksi: (@Composable () -> Unit)? = null,
) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(13.dp))
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(Modifier.weight(1f)) {
            Text(
                judul,
                style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(4.dp))
            Text(
                nilai,
                style = TextStyle(
                    fontSize = 14.sp,
                    fontFamily = if (mono) HurufMono else FontFamily.Default,
                ),
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
        aksi?.invoke()
    }
}