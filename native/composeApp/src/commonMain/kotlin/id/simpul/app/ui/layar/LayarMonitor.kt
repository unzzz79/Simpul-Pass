package id.simpul.app.ui.layar

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.Item
import id.simpul.app.data.AturanSandi

/**
 * Monitor: ringkasan kesehatan brankas.
 *
 * Empat pemeriksaan yang juga dipakai versi WebView: sandi lemah, sandi
 * dipakai ulang, item tanpa 2FA, dan item yang belum pernah diubah.
 */
@Composable
fun LayarMonitor(items: List<Item>) {
    val bersandi = items.filter { it.sandi.isNotBlank() }
    val lemah = bersandi.filter { !AturanSandi.periksa(it.sandi).lulus }
    val jumlahSandi = bersandi.groupingBy { it.sandi }.eachCount()
    val kembar = bersandi.filter { (jumlahSandi[it.sandi] ?: 1) > 1 }
    val tanpa2fa = items.filter { it.totp.isBlank() }
    val belumDiubah = items.filter { it.ubahKali == 0 }

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 18.dp),
    ) {
        Text(
            "Monitor",
            style = TextStyle(fontSize = 22.sp, fontWeight = FontWeight(650)),
            color = MaterialTheme.colorScheme.onSurface,
        )
        Text(
            "Ringkasan kesehatan isi brankas. Tidak ada data yang keluar dari perangkat ini.",
            style = TextStyle(fontSize = 13.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(16.dp))

        Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
            Kotak("Item", items.size.toString(), Modifier.weight(1f))
            Kotak("Sandi lemah", lemah.size.toString(), Modifier.weight(1f))
            Kotak("Sandi kembar", kembar.size.toString(), Modifier.weight(1f))
            Kotak("Tanpa 2FA", tanpa2fa.size.toString(), Modifier.weight(1f))
        }

        Spacer(Modifier.height(18.dp))

        Bagian(
            judul = "Sandi lemah",
            ket = "Tidak memenuhi aturan: 15 karakter, huruf besar dan kecil, angka atau simbol.",
            daftar = lemah.map { it.judul },
        )
        Spacer(Modifier.height(12.dp))
        Bagian(
            judul = "Sandi dipakai ulang",
            ket = "Satu sandi dipakai di lebih dari satu item.",
            daftar = kembar.map { it.judul }.distinct(),
        )
        Spacer(Modifier.height(12.dp))
        Bagian(
            judul = "Belum memakai 2FA",
            ket = "Item login tanpa kode 2FA lebih mudah dipakai bila sandinya bocor.",
            daftar = tanpa2fa.map { it.judul },
        )
        Spacer(Modifier.height(12.dp))
        Bagian(
            judul = "Belum pernah diubah",
            ket = "Dibuat dan tidak pernah disunting sejak awal.",
            daftar = belumDiubah.map { it.judul },
        )
    }
}

@Composable
private fun Kotak(judul: String, nilai: String, modifier: Modifier = Modifier) {
    Column(
        modifier.clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            .padding(horizontal = 14.dp, vertical = 12.dp),
    ) {
        Text(
            judul,
            style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(4.dp))
        Text(
            nilai,
            style = TextStyle(fontSize = 20.sp, fontWeight = FontWeight(650)),
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun Bagian(judul: String, ket: String, daftar: List<String>) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            .padding(14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(
                judul,
                style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onSurface,
            )
            Spacer(Modifier.width(8.dp))
            Box(
                Modifier.clip(RoundedCornerShape(999.dp))
                    .background(MaterialTheme.colorScheme.surfaceVariant)
                    .padding(horizontal = 8.dp, vertical = 2.dp),
            ) {
                Text(
                    daftar.size.toString(),
                    style = TextStyle(fontSize = 11.5.sp, fontWeight = FontWeight.Medium),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
        Spacer(Modifier.height(4.dp))
        Text(
            ket,
            style = TextStyle(fontSize = 12.5.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        if (daftar.isNotEmpty()) {
            Spacer(Modifier.height(8.dp))
            daftar.take(8).forEach {
                Text(
                    "• $it",
                    style = TextStyle(fontSize = 13.sp),
                    color = MaterialTheme.colorScheme.onSurface,
                )
            }
            if (daftar.size > 8) {
                Text(
                    "dan ${daftar.size - 8} lainnya",
                    style = TextStyle(fontSize = 12.5.sp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}