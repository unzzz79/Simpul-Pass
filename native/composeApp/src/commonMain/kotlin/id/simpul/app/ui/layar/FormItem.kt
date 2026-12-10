package id.simpul.app.ui.layar

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.Item
import id.simpul.app.data.Kategori
import id.simpul.app.ui.tema.HurufInter

/**
 * Kartu isian item: tambah baru atau sunting yang sudah ada.
 *
 * Tampil sebagai panel melayang di atas tirai gelap, sama seperti `KartuItem`
 * di versi WebView. Ukuran kartu dibatasi 520 px supaya baris isian tidak
 * melebar mengikuti jendela.
 */
@Composable
fun FormItem(
    awal: Item?,
    brankasTersedia: List<String>,
    brankasAwal: String,
    onSimpan: (id: String?, item: Item) -> Unit,
    onBatal: () -> Unit,
) {
    var kategori by remember(awal) { mutableStateOf(awal?.kategori ?: "login") }
    var judul by remember(awal) { mutableStateOf(awal?.judul ?: "") }
    var pengguna by remember(awal) { mutableStateOf(awal?.pengguna ?: "") }
    var sandi by remember(awal) { mutableStateOf(awal?.sandi ?: "") }
    var domain by remember(awal) { mutableStateOf(awal?.domainUtama ?: "") }
    var catatan by remember(awal) { mutableStateOf(awal?.catatan ?: "") }
    var brankas by remember(awal) {
        mutableStateOf(awal?.brankas?.ifBlank { brankasAwal } ?: brankasAwal)
    }

    val siap = judul.isNotBlank()

    Box(
        Modifier.fillMaxSize().background(Color(0x571_F293A)).padding(24.dp),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            Modifier.widthIn(max = 520.dp).fillMaxWidth()
                .clip(RoundedCornerShape(21.dp))
                .background(MaterialTheme.colorScheme.surface)
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(21.dp))
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 24.dp, vertical = 22.dp),
        ) {
            Text(
                if (awal == null) "Item baru" else "Sunting item",
                style = TextStyle(
                    fontFamily = HurufInter,
                    fontSize = 17.sp,
                    fontWeight = FontWeight(650),
                ),
                color = MaterialTheme.colorScheme.onSurface,
            )

            Spacer(Modifier.height(14.dp))

            Label("Jenis")
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.fillMaxWidth()) {
                Kategori.semua.take(4).forEach { (kode, nama) ->
                    Pilihan(nama, kode == kategori) { kategori = kode }
                }
            }

            Spacer(Modifier.height(12.dp))
            Label("Judul")
            Isian(judul, { judul = it }, "Contoh: Gmail kantor")

            Spacer(Modifier.height(12.dp))
            Label("Pengguna")
            Isian(pengguna, { pengguna = it }, "Contoh: nama@perusahaan.id")

            Spacer(Modifier.height(12.dp))
            Label("Sandi")
            Isian(sandi, { sandi = it }, "Sandi item", mono = true)

            Spacer(Modifier.height(12.dp))
            Label("Situs web")
            Isian(domain, { domain = it }, "Contoh: mail.google.com")

            Spacer(Modifier.height(12.dp))
            Label("Catatan")
            Isian(catatan, { catatan = it }, "Catatan tambahan (tidak wajib)", banyak = true)

            Spacer(Modifier.height(12.dp))
            Label("Brankas")
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                brankasTersedia.take(5).forEach { nama ->
                    Pilihan(nama, nama == brankas) { brankas = nama }
                }
            }

            Spacer(Modifier.height(20.dp))

            Row(
                Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Box(
                    Modifier.height(36.dp).clip(RoundedCornerShape(8.dp))
                        .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
                        .clickable(onClick = onBatal)
                        .padding(horizontal = 14.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        "Batal",
                        style = TextStyle(fontSize = 14.sp),
                        color = MaterialTheme.colorScheme.onSurface,
                    )
                }
                Spacer(Modifier.width(8.dp))
                Box(
                    Modifier.height(36.dp).clip(RoundedCornerShape(8.dp))
                        .background(
                            MaterialTheme.colorScheme.primary.copy(alpha = if (siap) 1f else 0.5f),
                        )
                        .clickable(enabled = siap) {
                            onSimpan(
                                awal?.id,
                                Item(
                                    id = awal?.id ?: "",
                                    judul = judul.trim(),
                                    pengguna = pengguna.trim(),
                                    sandi = sandi,
                                    catatan = catatan.trim(),
                                    domain = if (domain.isBlank()) emptyList() else listOf(domain.trim()),
                                    brankas = brankas,
                                    kategori = kategori,
                                    tag = awal?.tag ?: emptyList(),
                                    totp = awal?.totp ?: "",
                                    diubah = awal?.diubah ?: "",
                                    dibuat = awal?.dibuat ?: "",
                                    ubahKali = awal?.ubahKali ?: 0,
                                    semat = awal?.semat ?: false,
                                    tambahan = awal?.tambahan ?: emptyMap(),
                                    ikon = awal?.ikon ?: "",
                                ),
                            )
                        }
                        .padding(horizontal = 16.dp),
                    contentAlignment = Alignment.Center,
                ) {
                    Text(
                        if (awal == null) "Simpan item" else "Simpan perubahan",
                        style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
                        color = MaterialTheme.colorScheme.onPrimary,
                    )
                }
            }
        }
    }
}

@Composable
private fun Label(teks: String) {
    Text(
        teks,
        style = TextStyle(fontSize = 12.5.sp, fontWeight = FontWeight.SemiBold),
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        modifier = Modifier.padding(bottom = 6.dp),
    )
}

@Composable
private fun Isian(
    nilai: String,
    onNilai: (String) -> Unit,
    petunjuk: String,
    mono: Boolean = false,
    banyak: Boolean = false,
) {
    Box(
        Modifier.fillMaxWidth()
            .height(if (banyak) 88.dp else 40.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
            .padding(horizontal = 12.dp, vertical = if (banyak) 10.dp else 0.dp),
        contentAlignment = if (banyak) Alignment.TopStart else Alignment.CenterStart,
    ) {
        if (nilai.isEmpty()) {
            Text(
                petunjuk,
                style = TextStyle(fontSize = 14.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.75f),
            )
        }
        BasicTextField(
            value = nilai,
            onValueChange = onNilai,
            textStyle = TextStyle(
                fontSize = 14.sp,
                color = MaterialTheme.colorScheme.onSurface,
                fontFamily = if (mono) androidx.compose.ui.text.font.FontFamily.Monospace
                else HurufInter,
            ),
            cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
            modifier = Modifier.fillMaxWidth(),
        )
    }
}

@Composable
private fun Pilihan(teks: String, aktif: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.height(30.dp).clip(RoundedCornerShape(8.dp))
            .background(
                if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
            )
            .border(
                1.dp,
                if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                RoundedCornerShape(8.dp),
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 11.dp),
        contentAlignment = Alignment.Center,
    ) {
        Text(
            teks,
            style = TextStyle(fontSize = 13.sp),
            color = if (aktif) MaterialTheme.colorScheme.onPrimary
            else MaterialTheme.colorScheme.onSurface,
        )
    }
}