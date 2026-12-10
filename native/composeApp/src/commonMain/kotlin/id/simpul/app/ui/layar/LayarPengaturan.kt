package id.simpul.app.ui.layar

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.verticalScroll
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
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.ui.StatusBrankas
import id.simpul.app.ui.komponen.LatarBerpola

/**
 * Setelan: ringkasan brankas, ganti kunci master, dan sinkronisasi.
 *
 * Sinkronisasi dipisah ke bagiannya sendiri dan masih ditandai belum aktif
 * penuh — antar perangkat belum diuji, jadi tombolnya jujur menyebut keadaan.
 */
@Composable
fun LayarPengaturan(status: StatusBrankas) {
    var lama by remember { mutableStateOf("") }
    var baru by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var pesan by remember { mutableStateOf<String?>(null) }
    var tampil by remember { mutableStateOf(false) }

    val siapGanti = lama.isNotEmpty() && baru == ulang && baru.isNotEmpty()

    Column(
        Modifier.fillMaxSize().verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 18.dp),
    ) {
        Text(
            "Setelan",
            style = TextStyle(fontSize = 22.sp, fontWeight = FontWeight(650)),
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(14.dp))

        Kartu("Brankas ini") {
            Baris("Jumlah item", status.item.size.toString())
            Baris("Jumlah brankas", status.brankasDaftar.size.toString())
            Baris("Item di sampah", status.sampah.size.toString())
            Baris("Id brankas", status.idBrankas.ifBlank { "—" }, kecil = true)
        }

        Spacer(Modifier.height(12.dp))

        Kartu("Ganti kunci master") {
            Text(
                "Aturannya sama seperti saat membuat brankas: minimal 15 karakter, huruf besar " +
                    "dan kecil, ada angka atau simbol, tanpa spasi.",
                style = TextStyle(fontSize = 12.5.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Spacer(Modifier.height(10.dp))
            Kolom("Kunci master sekarang", lama, { lama = it }, tampil, { tampil = !tampil })
            Spacer(Modifier.height(8.dp))
            Kolom("Kunci baru", baru, { baru = it }, tampil, { tampil = !tampil })
            Spacer(Modifier.height(8.dp))
            Kolom("Ulangi kunci baru", ulang, { ulang = it }, tampil, { tampil = !tampil })

            if (pesan != null) {
                Spacer(Modifier.height(8.dp))
                Text(
                    pesan!!,
                    style = TextStyle(fontSize = 12.5.sp),
                    color = MaterialTheme.colorScheme.primary,
                )
            }

            Spacer(Modifier.height(12.dp))
            Tombol("Simpan kunci baru", siapGanti) {
                pesan = if (status.gantiSandi(lama, baru)) {
                    lama = ""; baru = ""; ulang = ""
                    "Kunci master sudah diganti."
                } else {
                    status.galat ?: "Kunci master gagal diganti."
                }
            }
        }

        Spacer(Modifier.height(12.dp))

        Kartu("Sinkronisasi antar perangkat") {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.clip(RoundedCornerShape(999.dp))
                        .background(
                            if (status.sinkronMenyala) {
                                MaterialTheme.colorScheme.primary.copy(alpha = 0.12f)
                            } else {
                                MaterialTheme.colorScheme.surfaceVariant
                            },
                        )
                        .padding(horizontal = 9.dp, vertical = 3.dp),
                ) {
                    Text(
                        if (status.sinkronMenyala) "Menyala" else "Mati",
                        style = TextStyle(fontSize = 11.5.sp, fontWeight = FontWeight.Medium),
                        color = if (status.sinkronMenyala) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                Spacer(Modifier.width(8.dp))
                Text(
                    "Belum diuji antar perangkat sungguhan.",
                    style = TextStyle(fontSize = 12.5.sp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            if (status.sinkronMenyala) {
                Spacer(Modifier.height(8.dp))
                Baris("Kode pasangan", status.kodeSinkron, kecil = true)
                status.alamatSinkron.forEach { Baris("Alamat", it, kecil = true) }
            }

            Spacer(Modifier.height(10.dp))
            Tombol(
                if (status.sinkronMenyala) "Hentikan sinkronisasi" else "Nyalakan sinkronisasi",
                true,
            ) {
                if (status.sinkronMenyala) status.hentikanSinkron() else status.nyalakanSinkron()
            }

            status.pesanSinkron?.let {
                Spacer(Modifier.height(8.dp))
                Text(
                    it,
                    style = TextStyle(fontSize = 12.5.sp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}

@Composable
private fun Kartu(judul: String, isi: @Composable ColumnScope.() -> Unit) {
    Column(
        Modifier.widthIn(max = 620.dp).fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(12.dp))
            .padding(16.dp),
    ) {
        Text(
            judul,
            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(8.dp))
        isi()
    }
}

@Composable
private fun Baris(nama: String, nilai: String, kecil: Boolean = false) {
    Row(Modifier.fillMaxWidth().padding(vertical = 2.dp)) {
        Text(
            nama,
            style = TextStyle(fontSize = if (kecil) 12.sp else 13.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.width(150.dp),
        )
        Text(
            nilai,
            style = TextStyle(fontSize = if (kecil) 12.sp else 13.sp),
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun Kolom(
    label: String,
    nilai: String,
    onNilai: (String) -> Unit,
    tampil: Boolean,
    onTampil: () -> Unit,
) {
    Column(Modifier.fillMaxWidth()) {
        Text(
            label,
            style = TextStyle(fontSize = 12.sp, fontWeight = FontWeight.SemiBold),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
        Spacer(Modifier.height(5.dp))
        Box(
            Modifier.fillMaxWidth().height(40.dp)
                .clip(RoundedCornerShape(8.dp))
                .background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
                .padding(horizontal = 12.dp),
            contentAlignment = Alignment.CenterStart,
        ) {
            BasicTextField(
                value = nilai,
                onValueChange = onNilai,
                singleLine = true,
                textStyle = TextStyle(
                    fontSize = 14.sp,
                    color = MaterialTheme.colorScheme.onSurface,
                ),
                cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                visualTransformation = if (tampil) VisualTransformation.None
                else PasswordVisualTransformation(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

@Composable
private fun Tombol(teks: String, aktif: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.height(36.dp).clip(RoundedCornerShape(8.dp))
            .background(MaterialTheme.colorScheme.primary.copy(alpha = if (aktif) 1f else 0.45f))
            .clickable(enabled = aktif, onClick = onClick)
            .padding(horizontal = 16.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            teks,
            style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
            color = MaterialTheme.colorScheme.onPrimary,
        )
    }
}