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
import androidx.compose.material3.VerticalDivider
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
    var dipilih by remember { mutableStateOf<Item?>(null) }

    TemaSimpul(gelap) {
        Surface(color = MaterialTheme.colorScheme.background, modifier = Modifier.fillMaxSize()) {
            if (!terbuka) {
                LayarKunci { terbuka = true }
            } else {
                /*
                 * Satu kode, tiga susunan: lebar jendela yang menentukan.
                 * Komponennya sama, hanya disusun berbeda.
                 */
                BoxWithConstraints(Modifier.fillMaxSize()) {
                    val sempit = maxWidth < 700.dp

                    if (sempit) {
                        Column(Modifier.fillMaxSize()) {
                            Kepala(
                                jumlah = contoh.size,
                                gelap = gelap,
                                onTema = { gelap = !gelap },
                                onKunci = { terbuka = false },
                            )
                            Box(Modifier.weight(1f)) {
                                when (tab) {
                                    Tab.Brankas -> Beranda(saring(cari), cari, { cari = it }, dipilih, { dipilih = it })
                                    Tab.Buat -> LayarBuat()
                                    Tab.Monitor -> LayarMonitor(contoh.size)
                                    Tab.Pengaturan -> LayarPengaturan()
                                }
                            }
                            NavBawah(tab) { tab = it }
                        }
                    } else {
                        Row(Modifier.fillMaxSize()) {
                            SisiBrankas(tab) { tab = it }

                            Column(Modifier.weight(1f)) {
                                Kepala(
                                    jumlah = contoh.size,
                                    gelap = gelap,
                                    onTema = { gelap = !gelap },
                                    onKunci = { terbuka = false },
                                )
                                Box(Modifier.weight(1f)) {
                                    when (tab) {
                                        Tab.Brankas -> Row(Modifier.fillMaxSize()) {
                                            Box(Modifier.weight(1f)) {
                                                Beranda(
                                                    items = saring(cari),
                                                    cari = cari,
                                                    onCari = { cari = it },
                                                    aktif = dipilih,
                                                    onPilih = { dipilih = it },
                                                )
                                            }
                                            PanelDetail(
                                                item = dipilih ?: saring(cari).firstOrNull(),
                                                modifier = Modifier.width(360.dp),
                                            )
                                        }

                                        Tab.Buat -> LayarBuat()
                                        Tab.Monitor -> LayarMonitor(contoh.size)
                                        Tab.Pengaturan -> LayarPengaturan()
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** daftar item yang lolos pencarian */
private fun saring(kata: String) = contoh.filter {
    kata.isBlank() ||
        it.judul.contains(kata, true) ||
        it.pengguna.contains(kata, true)
}

/* ---------- sisi brankas (desktop) ---------- */

@Composable
private fun SisiBrankas(aktif: Tab, onPilih: (Tab) -> Unit) {
    Column(
        Modifier.width(260.dp).fillMaxHeight()
            .background(MaterialTheme.colorScheme.surface)
            .padding(12.dp),
    ) {
        Text(
            "BRANKAS",
            style = MaterialTheme.typography.labelSmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(8.dp))

        NavSisi("Semua item", contoh.size, aktif == Tab.Brankas) { onPilih(Tab.Brankas) }
        NavSisi("Pribadi", contoh.count { it.brankas == "Pribadi" }, false) { onPilih(Tab.Brankas) }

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
        Modifier.fillMaxWidth().clip(RoundedCornerShape(9.dp))
            .background(if (aktif) MaterialTheme.colorScheme.primaryContainer else Color.Transparent)
            .clickable(onClick = onKlik)
            .padding(horizontal = 10.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            teks,
            style = MaterialTheme.typography.bodyMedium,
            fontWeight = if (aktif) FontWeight.SemiBold else FontWeight.Normal,
            color = if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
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

/* ---------- panel detail (desktop) ---------- */

@Composable
private fun PanelDetail(item: Item?, modifier: Modifier = Modifier) {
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
        KartuDetail("Kata sandi", "••••••••••")
        Spacer(Modifier.height(10.dp))
        KartuDetail("Situs web", "contoh.id")
    }
}

@Composable
private fun KartuDetail(label: String, nilai: String) {
    Column(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp))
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
private fun Beranda(
    items: List<Item>,
    cari: String,
    onCari: (String) -> Unit,
    aktif: Item? = null,
    onPilih: (Item) -> Unit = {},
) {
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
                BarisItem(item, item.id == aktif?.id) { onPilih(item) }
            }
            item { Spacer(Modifier.height(80.dp)) }
        }
    }
}

@Composable
private fun BarisItem(item: Item, terpilih: Boolean, onKlik: () -> Unit) {
    Row(
        Modifier.fillMaxWidth().clip(RoundedCornerShape(13.dp))
            .background(
                if (terpilih) MaterialTheme.colorScheme.primaryContainer
                else MaterialTheme.colorScheme.surface,
            )
            .border(
                1.dp,
                if (terpilih) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                RoundedCornerShape(13.dp),
            )
            .clickable(onClick = onKlik)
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