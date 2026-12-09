package id.simpul.app.ui.layar

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import id.simpul.app.data.Item

/**
 * Formulir item baru.
 *
 * Aturan sandi 15 karakter **tidak** dipaksakan di sini: aturan itu milik
 * kunci master dan penggantian sandi brankas. Sandi item boleh apa saja,
 * karena banyak layanan lama masih membatasi panjang sandi.
 */
@Composable
fun FormItem(
    brankasTersedia: List<String>,
    onSimpan: (Item) -> Unit,
    onBatal: () -> Unit,
) {
    var judul by remember { mutableStateOf("") }
    var pengguna by remember { mutableStateOf("") }
    var sandi by remember { mutableStateOf("") }
    var domain by remember { mutableStateOf("") }
    var catatan by remember { mutableStateOf("") }
    var tampil by remember { mutableStateOf(false) }

    val brankas = brankasTersedia.firstOrNull() ?: "Pribadi"
    val siap = judul.isNotBlank()

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(horizontal = 16.dp, vertical = 14.dp),
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) {
                Text("Item baru", style = MaterialTheme.typography.titleLarge)
                Spacer(Modifier.height(2.dp))
                Text(
                    "Disimpan di brankas $brankas.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        Spacer(Modifier.height(16.dp))

        Column(
            Modifier.widthIn(max = 520.dp).fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            OutlinedTextField(
                value = judul,
                onValueChange = { judul = it },
                label = { Text("Judul") },
                placeholder = { Text("contoh: Gmail") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = pengguna,
                onValueChange = { pengguna = it },
                label = { Text("Email atau nama pengguna") },
                placeholder = { Text("contoh: nama@contoh.id") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = sandi,
                onValueChange = { sandi = it },
                label = { Text("Kata sandi") },
                placeholder = { Text("contoh: SandiPanjang#2026") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                visualTransformation = if (tampil) {
                    VisualTransformation.None
                } else {
                    PasswordVisualTransformation()
                },
                trailingIcon = {
                    IconButton({ tampil = !tampil }) {
                        Icon(
                            if (tampil) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                            contentDescription = if (tampil) "Sembunyikan sandi" else "Tampilkan sandi",
                        )
                    }
                },
                keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = domain,
                onValueChange = { domain = it },
                label = { Text("Situs web") },
                placeholder = { Text("contoh: gmail.com") },
                singleLine = true,
                shape = RoundedCornerShape(9.dp),
                keyboardOptions = KeyboardOptions(
                    keyboardType = KeyboardType.Uri,
                    imeAction = ImeAction.Next,
                ),
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = catatan,
                onValueChange = { catatan = it },
                label = { Text("Catatan") },
                placeholder = { Text("contoh: akun kerja, dipakai bersama tim") },
                shape = RoundedCornerShape(9.dp),
                modifier = Modifier.fillMaxWidth().heightIn(min = 90.dp),
            )
        }

        Spacer(Modifier.height(18.dp))

        Row(
            Modifier.widthIn(max = 520.dp).fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Button(
                onClick = {
                    onSimpan(
                        Item(
                            judul = judul.trim(),
                            pengguna = pengguna.trim(),
                            sandi = sandi,
                            domain = domain.trim(),
                            catatan = catatan.trim(),
                            brankas = brankas,
                        ),
                    )
                },
                enabled = siap,
                modifier = Modifier.weight(1f).height(46.dp),
            ) {
                Text("Simpan item", fontWeight = FontWeight.SemiBold)
            }

            TextButton(
                onClick = onBatal,
                modifier = Modifier.height(46.dp),
            ) { Text("Batal") }
        }
    }
}