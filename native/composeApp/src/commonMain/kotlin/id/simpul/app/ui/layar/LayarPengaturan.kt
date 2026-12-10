package id.simpul.app.ui.layar

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import id.simpul.app.data.AturanSandi
import id.simpul.app.ui.komponen.Syarat

/**
 * Layar Pengaturan.
 *
 * Berisi kebijakan yang masih tetap dan formulir ganti kunci master. Aturan
 * sandi baru sama dengan aturan pembuatan brankas — satu sumber di
 * `AturanSandi`, tidak ditulis ulang di sini.
 */
@Composable
fun LayarPengaturan(
    menitKunciOtomatis: Int,
    galat: String?,
    onGantiSandi: (lama: String, baru: String) -> Boolean,
    sinkronMenyala: Boolean,
    alamatSinkron: List<String>,
    kodeSinkron: String,
    onNyalakanSinkron: () -> Unit,
    onHentikanSinkron: () -> Unit,
    tersambung: Boolean,
    alamatDesktop: String,
    pesanSinkron: String?,
    onHubungkan: (alamat: String, kode: String) -> Boolean,
    onSinkronSekarang: () -> Unit,
    onPutuskan: () -> Unit,
) {
    var lama by remember { mutableStateOf("") }
    var baru by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var pesan by remember { mutableStateOf<String?>(null) }
    var berhasil by remember { mutableStateOf(false) }
    var alamat by remember { mutableStateOf("") }
    var kode by remember { mutableStateOf("") }

    val hasil = AturanSandi.periksa(baru)
    val sama = baru.isNotEmpty() && baru == ulang
    val siap = lama.isNotEmpty() && hasil.lulus && sama

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),
    ) {
        Text("Pengaturan", style = MaterialTheme.typography.titleLarge)
        Spacer(Modifier.height(14.dp))

        BarisPengaturan("Kunci otomatis", "$menitKunciOtomatis menit")
        BarisPengaturan("Bersihkan clipboard", "30 detik")
        BarisPengaturan("Bahasa", "Indonesia")

        Spacer(Modifier.height(22.dp))

        Text("Sinkronisasi", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(
            "Komputer ini menjadi tuan rumah. Perangkat lain di jaringan rumah " +
                "menarik dan mengirim item lewat alamat di bawah.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))

        if (!sinkronMenyala) {
            Button(
                onClick = onNyalakanSinkron,
                modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth().height(46.dp),
            ) { Text("Nyalakan sinkronisasi", fontWeight = FontWeight.SemiBold) }
        } else {
            Text(
                kodeSinkron,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold,
            )
            Spacer(Modifier.height(2.dp))
            Text(
                "Masukkan kode ini di perangkat lain. Berlaku selama server menyala.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(8.dp))
            alamatSinkron.forEach { Text(it, style = MaterialTheme.typography.bodyMedium) }
            Spacer(Modifier.height(10.dp))
            Button(
                onClick = onHentikanSinkron,
                modifier = Modifier.widthIn(max = 460.dp).fillMaxWidth().height(46.dp),
            ) { Text("Hentikan sinkronisasi") }
        }

        Spacer(Modifier.height(20.dp))

        Text("Hubungkan ke desktop", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(
            "Isi alamat dan kode yang tampil di komputer. Setelah terhubung, " +
                "item di kedua perangkat bisa disamakan kapan saja.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(12.dp))

        Column(
            Modifier.widthIn(max = 460.dp).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            OutlinedTextField(
                value = alamat,
                onValueChange = { alamat = it; pesan = null },
                label = { Text("Alamat desktop") },
                placeholder = { Text("contoh: 192.168.1.33:8787") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = kode,
                onValueChange = { kode = it; pesan = null },
                label = { Text("Kode 6 angka") },
                placeholder = { Text("contoh: 123456") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Number,
                    imeAction = ImeAction.Done,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            if (!tersambung) {
                Button(
                    onClick = {
                        val sukses = onHubungkan(alamat, kode)
                        if (sukses) { alamat = ""; kode = "" }
                    },
                    enabled = alamat.isNotBlank() && kode.length >= 6,
                    modifier = Modifier.fillMaxWidth().height(46.dp),
                ) { Text("Hubungkan", fontWeight = FontWeight.SemiBold) }
            } else {
                Text(
                    "Terhubung ke $alamatDesktop",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                )
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    Button(
                        onClick = onSinkronSekarang,
                        modifier = Modifier.weight(1f).height(46.dp),
                    ) { Text("Sinkron sekarang") }
                    TextButton(onClick = onPutuskan, modifier = Modifier.height(46.dp)) {
                        Text("Putuskan")
                    }
                }
            }

            if (pesanSinkron != null) {
                Text(
                    pesanSinkron,
                    style = MaterialTheme.typography.bodySmall,
                    color = if (tersambung) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.error
                    },
                )
            }
        }

        Spacer(Modifier.height(22.dp))

        Text("Kunci master", style = MaterialTheme.typography.titleMedium)
        Spacer(Modifier.height(4.dp))
        Text(
            "Mengganti kunci master akan mengenkripsi ulang seluruh isi brankas.",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(12.dp))

        Column(
            Modifier.widthIn(max = 460.dp).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            OutlinedTextField(
                value = lama,
                onValueChange = { lama = it; pesan = null },
                label = { Text("Kunci master sekarang") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = baru,
                onValueChange = { baru = it; pesan = null; berhasil = false },
                label = { Text("Kunci master baru") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = ulang,
                onValueChange = { ulang = it; pesan = null; berhasil = false },
                label = { Text("Ulangi kunci master baru") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                visualTransformation = PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                modifier = Modifier.fillMaxWidth(),
            )

            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Syarat("Minimal ${AturanSandi.PANJANG_MINIMAL} karakter", hasil.panjangCukup)
                Syarat("Huruf besar dan huruf kecil", hasil.besarKecil)
                Syarat("Mengandung angka atau simbol", hasil.angkaAtauSimbol)
                Syarat("Tanpa spasi", hasil.tanpaSpasi)
            }

            if (baru.isNotEmpty() && ulang.isNotEmpty() && !sama) {
                Text(
                    "Kedua kunci master baru belum sama.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error,
                )
            }

            val tampilGalat = pesan ?: galat
            if (tampilGalat != null) {
                Text(
                    tampilGalat,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error,
                )
            }

            if (berhasil) {
                Text(
                    "Kunci master berhasil diganti.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.primary,
                )
            }

            Button(
                onClick = {
                    val sukses = onGantiSandi(lama, baru)
                    berhasil = sukses
                    pesan = if (sukses) null else "Kunci master lama salah."
                    if (sukses) {
                        lama = ""
                        baru = ""
                        ulang = ""
                    }
                },
                enabled = siap,
                modifier = Modifier.fillMaxWidth().height(46.dp),
            ) { Text("Ganti kunci master", fontWeight = FontWeight.SemiBold) }
        }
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