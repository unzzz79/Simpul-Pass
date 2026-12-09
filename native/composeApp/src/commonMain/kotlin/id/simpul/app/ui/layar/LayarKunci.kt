package id.simpul.app.ui.layar

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Shield
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import id.simpul.app.data.AturanSandi
import id.simpul.app.ui.komponen.Syarat

/**
 * Layar kunci: sekaligus pembuatan brankas pertama.
 *
 * `adaBrankas` menentukan judul dan jumlah kolom: brankas baru minta sandi
 * dua kali, brankas yang sudah ada cukup sekali.
 */
@Composable
fun LayarKunci(
    adaBrankas: Boolean,
    sedangBekerja: Boolean,
    galat: String?,
    onBuka: (String) -> Unit,
) {
    var sandi by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var tampil by remember { mutableStateOf(false) }

    val hasil = AturanSandi.periksa(sandi)
    val sama = !adaBrankas || (sandi.isNotEmpty() && sandi == ulang)
    val siap = hasil.lulus && sama && !sedangBekerja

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
            Icon(
                Icons.Filled.Shield,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(28.dp),
            )
        }

        Spacer(Modifier.height(16.dp))
        Text(
            if (adaBrankas) "Buka brankas SIMPUL" else "Buat brankas SIMPUL",
            style = MaterialTheme.typography.titleLarge,
        )
        Spacer(Modifier.height(6.dp))
        Text(
            if (adaBrankas) {
                "Masukkan kunci master untuk membuka brankas di perangkat ini."
            } else {
                "Kunci master mengunci seluruh isi brankas di perangkat ini."
            },
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        Spacer(Modifier.height(20.dp))

        Column(Modifier.widthIn(max = 420.dp).fillMaxWidth()) {
            OutlinedTextField(
                value = sandi,
                onValueChange = { sandi = it },
                label = { Text("Kunci master") },
                singleLine = true,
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

            if (!adaBrankas) {
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(
                    value = ulang,
                    onValueChange = { ulang = it },
                    label = { Text("Ulangi kunci master") },
                    singleLine = true,
                    visualTransformation = if (tampil) {
                        VisualTransformation.None
                    } else {
                        PasswordVisualTransformation()
                    },
                    keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(14.dp))

                Column(
                    Modifier.fillMaxWidth(),
                    verticalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Syarat(
                        "Minimal ${AturanSandi.PANJANG_MINIMAL} karakter",
                        hasil.panjangCukup,
                    )
                    Syarat("Huruf besar dan huruf kecil", hasil.besarKecil)
                    Syarat("Mengandung angka atau simbol", hasil.angkaAtauSimbol)
                    Syarat("Tanpa spasi", hasil.tanpaSpasi)
                }

                if (sandi.isNotEmpty() && ulang.isNotEmpty() && !sama) {
                    Spacer(Modifier.height(8.dp))
                    Text(
                        "Kedua kunci master belum sama.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.error,
                    )
                }
            }

            if (galat != null) {
                Spacer(Modifier.height(10.dp))
                Text(
                    galat,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.error,
                )
            }

            Spacer(Modifier.height(18.dp))

            Button(
                onClick = { onBuka(sandi) },
                enabled = siap,
                modifier = Modifier.fillMaxWidth().height(46.dp),
            ) {
                if (sedangBekerja) {
                    CircularProgressIndicator(
                        Modifier.size(18.dp),
                        strokeWidth = 2.dp,
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                    Spacer(Modifier.widthIn(min = 8.dp))
                }
                Text(
                    if (adaBrankas) "Buka brankas" else "Buat brankas",
                    fontWeight = FontWeight.SemiBold,
                )
            }
        }
    }
}