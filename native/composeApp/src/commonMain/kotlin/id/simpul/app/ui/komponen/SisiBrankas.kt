package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.DarkMode
import androidx.compose.material.icons.filled.Edit
import androidx.compose.material.icons.filled.LightMode
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.PhoneAndroid
import androidx.compose.material.icons.filled.Security
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.GayaBrankas

/** Layar yang bisa dibuka dari sidebar. */
enum class LayarSisi { Brankas, Monitor, Sampah, Setelan }

/**
 * Sidebar 270 px: daftar brankas dan aksi di bagian kaki.
 *
 * Susunan, ukuran, dan warnanya mengikuti `.sidebar` + `.nav-item` di
 * `app.css`: butir aktif berlatar aksen dengan teks putih, butir lain
 * berwarna teks biasa, dan jumlah item ditulis kecil di kanan.
 */
@Composable
fun SisiBrankas(
    layar: LayarSisi,
    brankasAktif: String?,
    brankas: List<String>,
    gaya: Map<String, GayaBrankas>,
    itemPerBrankas: (String) -> Int,
    jumlahSemua: Int,
    jumlahSampah: Int,
    gelap: Boolean,
    onPilih: (String?) -> Unit,
    onBrankasBaru: () -> Unit,
    onUbahBrankas: (String) -> Unit,
    onMonitor: () -> Unit,
    onSampah: () -> Unit,
    onKunci: () -> Unit,
    onTema: () -> Unit,
    onSetelan: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Column(
        modifier.width(270.dp).fillMaxHeight()
            .background(MaterialTheme.colorScheme.background)
            .border(0.dp, Color.Transparent)
            .padding(12.dp),
    ) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Text(
                "BRANKAS",
                style = TextStyle(
                    fontSize = 12.sp,
                    fontWeight = FontWeight.SemiBold,
                    letterSpacing = 1.sp,
                ),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Box(
                Modifier.size(22.dp).clip(RoundedCornerShape(6.dp))
                    .clickable(onClick = onBrankasBaru),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    Icons.Filled.Add,
                    contentDescription = "Brankas baru",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(13.dp),
                )
            }
        }

        Column(
            Modifier.weight(1f).verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            ButirSisi(
                nama = "Semua item",
                jumlah = jumlahSemua,
                aktif = layar == LayarSisi.Brankas && brankasAktif == null,
                ikon = { warna ->
                    Icon(
                        Icons.Filled.Shield,
                        contentDescription = null,
                        tint = warna,
                        modifier = Modifier.size(17.dp),
                    )
                },
                onClick = { onPilih(null) },
            )

            brankas.forEach { nama ->
                val rupa = gaya[nama]
                val aktif = layar == LayarSisi.Brankas && brankasAktif == nama
                ButirSisi(
                    nama = nama,
                    jumlah = itemPerBrankas(nama),
                    aktif = aktif,
                    warna = rupa?.warna ?: "#1F4FD8",
                    ikon = { warna ->
                        Icon(
                            ikonBrankas(rupa?.ikon),
                            contentDescription = null,
                            tint = warna,
                            modifier = Modifier.size(16.dp),
                        )
                    },
                    onClick = { onPilih(nama) },
                    onUbah = { onUbahBrankas(nama) },
                )
            }
        }

        HorizontalDivider(Modifier.padding(vertical = 8.dp), color = MaterialTheme.colorScheme.outline)

        Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
            ButirKaki("Monitor", layar == LayarSisi.Monitor, onMonitor) {
                Icon(Icons.Filled.Security, null, modifier = Modifier.size(16.dp))
            }
            ButirKaki(
                "Sampah" + if (jumlahSampah > 0) "  $jumlahSampah" else "",
                layar == LayarSisi.Sampah,
                onSampah,
            ) {
                Icon(Icons.Filled.Delete, null, modifier = Modifier.size(16.dp))
            }
            ButirKaki("Kunci", false, onKunci) {
                Icon(Icons.Filled.Lock, null, modifier = Modifier.size(16.dp))
            }
            ButirKaki("Seluler", false, {}) {
                Icon(Icons.Filled.PhoneAndroid, null, modifier = Modifier.size(16.dp))
            }
            ButirKaki(if (gelap) "Mode terang" else "Mode gelap", false, onTema) {
                Icon(
                    if (gelap) Icons.Filled.LightMode else Icons.Filled.DarkMode,
                    null,
                    modifier = Modifier.size(16.dp),
                )
            }
            ButirKaki("Setelan", layar == LayarSisi.Setelan, onSetelan) {
                Icon(Icons.Filled.Settings, null, modifier = Modifier.size(16.dp))
            }
        }
    }
}

@Composable
private fun ButirSisi(
    nama: String,
    jumlah: Int?,
    aktif: Boolean,
    warna: String = "#1F4FD8",
    ikon: @Composable (Color) -> Unit,
    onClick: () -> Unit,
    onUbah: (() -> Unit)? = null,
) {
    val latarAktif = MaterialTheme.colorScheme.primary
    val warnaIkon = runCatching {
        Color(warna.removePrefix("#").toLong(16) or 0xFF000000)
    }.getOrDefault(MaterialTheme.colorScheme.primary)

    Row(
        Modifier.fillMaxWidth().height(38.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(if (aktif) latarAktif else Color.Transparent)
            .clickable(onClick = onClick)
            .padding(horizontal = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(26.dp).clip(RoundedCornerShape(7.dp))
                .background(
                    if (aktif) Color.White.copy(alpha = 0.2f) else warnaIkon.copy(alpha = 0.10f),
                ),
            contentAlignment = Alignment.Center,
        ) {
            ikon(if (aktif) Color.White else warnaIkon)
        }

        Spacer(Modifier.width(9.dp))

        Column(Modifier.weight(1f)) {
            Text(
                nama,
                style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
                color = if (aktif) MaterialTheme.colorScheme.onPrimary
                else MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
            )
        }

        if (jumlah != null) {
            Text(
                jumlah.toString(),
                style = TextStyle(fontSize = 12.sp),
                color = if (aktif) MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.85f)
                else MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (onUbah != null) {
            Spacer(Modifier.width(4.dp))
            Box(
                Modifier.size(22.dp).clip(RoundedCornerShape(6.dp)).clickable(onClick = onUbah),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    Icons.Filled.Edit,
                    contentDescription = "Ubah $nama",
                    tint = if (aktif) MaterialTheme.colorScheme.onPrimary.copy(alpha = 0.9f)
                    else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(13.dp),
                )
            }
        }
    }
}

@Composable
private fun ButirKaki(
    nama: String,
    aktif: Boolean,
    onClick: () -> Unit,
    ikon: @Composable () -> Unit,
) {
    Row(
        Modifier.fillMaxWidth().height(34.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(
                if (aktif) MaterialTheme.colorScheme.primary else Color.Transparent,
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.material3.LocalContentColor provides
                if (aktif) MaterialTheme.colorScheme.onPrimary
                else MaterialTheme.colorScheme.onSurfaceVariant,
        ) { ikon() }
        Spacer(Modifier.width(9.dp))
        Text(
            nama,
            style = TextStyle(fontSize = 14.sp),
            color = if (aktif) MaterialTheme.colorScheme.onPrimary
            else MaterialTheme.colorScheme.onSurfaceVariant,
            maxLines = 1,
        )
    }
}