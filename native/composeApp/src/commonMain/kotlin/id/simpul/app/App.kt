package id.simpul.app

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Create
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.Search
import androidx.compose.material.icons.filled.Settings
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/* ---------- model sementara ---------- */

/**
 * Item contoh. Nanti diisi oleh mesin Rust (`vault-core`) lewat UniFFI;
 * sekarang masih di memori supaya tata letak bisa dinilai lebih dulu.
 */
data class Item(
    val id: String,
    val judul: String,
    val pengguna: String,
    val brankas: String,
)

private val contoh = listOf(
    Item("1", "Akun Android", "ponsel@contoh.id", "Pribadi"),
    Item("2", "Facebook", "rizky@contoh.id", "Pribadi"),
    Item("3", "Gmail", "rizky@contoh.id", "Pribadi"),
    Item("4", "1Password", "rizky@contoh.id", "Pribadi"),
)

private enum class Tab(val label: String) {
    Brankas("Brankas"),
    Buat("Buat"),
    Monitor("Monitor"),
    Pengaturan("Pengaturan"),
}

/* ---------- akar ---------- */

@Composable
fun App() {
    var gelap by remember { mutableStateOf(false) }
    var terbuka by remember { mutableStateOf(false) }
    var tab by remember { mutableStateOf(Tab.Brankas) }
    var cari by remember { mutableStateOf("") }

    TemaSimpul(gelap) {
        Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
            if (!terbuka) {
                LayarKunci { terbuka = true }
            } else {
                Column(Modifier.fillMaxSize()) {
                    Kepala(
                        jumlah = contoh.size,
                        gelap = gelap,
                        onTema = { gelap = !gelap },
                        onKunci = { terbuka = false },
                    )

                    Box(Modifier.weight(1f)) {
                        when (tab) {
                            Tab.Brankas -> Beranda(
                                items = contoh.filter {
                                    cari.isBlank() ||
                                        it.judul.contains(cari, true) ||
                                        it.pengguna.contains(cari, true)
                                },
                                cari = cari,
                                onCari = { cari = it },
                            )

                            Tab.Buat -> LayarBuat()
                            Tab.Monitor -> LayarMonitor(contoh.size)
                            Tab.Pengaturan -> LayarPengaturan()
                        }
                    }

                    NavBawah(tab) { tab = it }
                }
            }
        }
    }
}

/* ---------- layar kunci ---------- */

@Composable
private fun LayarKunci(onBuka: () -> Unit) {
    var sandi by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var tampil by remember { mutableStateOf(false) }

    val panjang = sandi.length >= 15
    val besarKecil = sandi.any { it.isUpperCase() } && sandi.any { it.isLowerCase() }
    val angka = sandi.any { it.isDigit() }
    val simbol = sandi.any { !it.isLetterOrDigit() }
    val sama = sandi.isNotEmpty() && sandi == ulang
    val siap = panjang && besarKecil && angka && simbol && sama

    Column(
        Modifier.fillMaxSize().padding(24.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            Modifier.size(56.dp).clip(RoundedCornerShape(14.dp))
                .background(MaterialTheme.colorScheme.primary),
            contentAlignment = Alignment.Center,
        ) {
            Icon(Icons.Filled.Shield, null, tint = Color.White, modifier = Modifier.size(28.dp))
        }

        Spacer(Modifier.height(16.dp))
        Text("Buat brankas SIMPUL", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(6.dp))
        Text(
            "Kunci master mengunci seluruh isi brankas di perangkat ini.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(20.dp))

        OutlinedTextField(
            value = sandi,
            onValueChange = { sandi = it },
            label = { Text("Kunci master") },
            singleLine = true,
            visualTransformation = if (tampil) VisualTransformation.None else PasswordVisualTransformation(),
            trailingIcon = {
                IconButton({ tampil = !tampil }) {
                    Icon(if (tampil) Icons.Filled.VisibilityOff else Icons.Filled.Visibility, null)
                }
            },
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(Modifier.height(10.dp))

        OutlinedTextField(
            value = ulang,
            onValueChange = { ulang = it },
            label = { Text("Ulangi kunci master") },
            singleLine = true,
            visualTransformation = if (tampil) VisualTransformation.None else PasswordVisualTransformation(),
            modifier = Modifier.fillMaxWidth(),
        )

        Spacer(Modifier.height(14.dp))

        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Syarat("Minimal 15 karakter", panjang)
            Syarat("Huruf besar dan huruf kecil", besarKecil)
            Syarat("Mengandung angka", angka)
            Syarat("Mengandung simbol", simbol)
        }

        Spacer(Modifier.height(18.dp))

        Button(
            onClick = onBuka,
            enabled = siap,
            modifier = Modifier.fillMaxWidth().height(46.dp),
        ) { Text("Buat brankas", fontWeight = FontWeight.SemiBold) }
    }
}

@Composable
private fun Syarat(teks: String, lulus: Boolean) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(
            Modifier.size(8.dp).clip(CircleShape)
                .background(if (lulus) Warna.aman else MaterialTheme.colorScheme.outline),
        )
        Spacer(Modifier.width(8.dp))
        Text(
            teks,
            style = MaterialTheme.typography.bodySmall,
            color = if (lulus) Warna.aman else MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

/* ---------- kepala ---------- */

@Composable
private fun Kepala(jumlah: Int, gelap: Boolean, onTema: () -> Unit, onKunci: () -> Unit) {
    Column(
        Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface)
            .padding(horizontal = 16.dp, vertical = 12.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                Modifier.size(34.dp).clip(RoundedCornerShape(9.dp))
                    .background(MaterialTheme.colorScheme.primary),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Filled.Shield, null, tint = Color.White, modifier = Modifier.size(18.dp)) }

            Spacer(Modifier.width(10.dp))

            Column(Modifier.weight(1f)) {
                Text("Semua item", style = MaterialTheme.typography.titleMedium)
                Text(
                    "$jumlah item",
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            IconButton(onKunci) { Icon(Icons.Filled.Lock, "Kunci") }
            IconButton(onTema) {
                Icon(
                    if (gelap) Icons.Filled.Visibility else Icons.Filled.VisibilityOff,
                    "Ganti tema",
                )
            }
        }
    }
    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
}

/* ---------- beranda ---------- */

@Composable
private fun Beranda(items: List<Item>, cari: String, onCari: (String) -> Unit) {
    Column(Modifier.fillMaxSize()) {
        OutlinedTextField(
            value = cari,
            onValueChange = onCari,
            placeholder = { Text("Cari di semua item…") },
            leadingIcon = { Icon(Icons.Filled.Search, null, modifier = Modifier.size(18.dp)) },
            singleLine = true,
            shape = RoundedCornerShape(9.dp),
            modifier = Modifier.fillMaxWidth().padding(16.dp, 12.dp),
        )

        LazyColumn(
            Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
            verticalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            items(items) { item ->
                BarisItem(item)
            }
            item { Spacer(Modifier.height(80.dp)) }
        }
    }
}

@Composable
private fun BarisItem(item: Item) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(13.dp))
            .clickable { }
            .padding(12.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Box(
            Modifier.size(34.dp).clip(RoundedCornerShape(9.dp))
                .background(MaterialTheme.colorScheme.primaryContainer),
            contentAlignment = Alignment.Center,
        ) { Icon(Icons.Filled.Lock, null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(16.dp)) }

        Spacer(Modifier.width(11.dp))

        Column(Modifier.weight(1f)) {
            Text(item.judul, style = MaterialTheme.typography.bodyMedium, fontWeight = FontWeight.Medium)
            Text(
                item.pengguna,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

/* ---------- layar lain ---------- */

@Composable
private fun LayarBuat() {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("Buat", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(4.dp))
        Text(
            "Tambahkan item baru, atau buat sandi kuat lebih dulu.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(14.dp))
        Button(onClick = {}, modifier = Modifier.fillMaxWidth().height(46.dp)) {
            Icon(Icons.Filled.Add, null, modifier = Modifier.size(18.dp))
            Spacer(Modifier.width(8.dp))
            Text("Item baru", fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
private fun LayarMonitor(jumlah: Int) {
    Column(Modifier.fillMaxSize().padding(16.dp)) {
        Text("SIMPUL Monitor", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(4.dp))
        Text(
            "Diperiksa dari $jumlah item di perangkat ini",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(16.dp))
        Card(Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp)) {
                Text("Skor Keamanan", style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(6.dp))
                Text(
                    "$jumlah item tanpa 2FA",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun LayarPengaturan() {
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

/* ---------- navigasi bawah ---------- */

@Composable
private fun NavBawah(aktif: Tab, onPilih: (Tab) -> Unit) {
    HorizontalDivider(color = MaterialTheme.colorScheme.outline)
    Row(
        Modifier.fillMaxWidth().background(MaterialTheme.colorScheme.surface).padding(6.dp),
        horizontalArrangement = Arrangement.SpaceEvenly,
    ) {
        Tab.entries.forEach { tab ->
            val hidup = tab == aktif
            val ikon = when (tab) {
                Tab.Brankas -> Icons.Filled.Shield
                Tab.Buat -> Icons.Filled.Add
                Tab.Monitor -> Icons.Filled.Visibility
                Tab.Pengaturan -> Icons.Filled.Settings
            }
            Column(
                Modifier.weight(1f).clip(RoundedCornerShape(9.dp))
                    .background(if (hidup) MaterialTheme.colorScheme.primaryContainer else Color.Transparent)
                    .clickable { onPilih(tab) }
                    .padding(vertical = 7.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
            ) {
                Icon(
                    ikon,
                    null,
                    tint = if (hidup) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(19.dp),
                )
                Spacer(Modifier.height(3.dp))
                Text(
                    tab.label,
                    fontSize = 10.5.sp,
                    fontWeight = if (hidup) FontWeight.SemiBold else FontWeight.Medium,
                    color = if (hidup) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

/* tetap dipakai nanti untuk menampilkan sandi dengan huruf monospace */
@Suppress("unused")
private val mono = FontFamily.Monospace