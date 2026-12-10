package id.simpul.app.ui.layar

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Visibility
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.AturanSandi
import id.simpul.app.ui.komponen.LatarBerpola
import id.simpul.app.ui.komponen.Syarat
import org.jetbrains.compose.resources.painterResource
import simpul_native.composeapp.generated.resources.Res
import simpul_native.composeapp.generated.resources.logo_simpul

/**
 * Layar kunci SIMPUL, sekaligus pembuatan brankas pertama.
 *
 * Dua langkah saat brankas belum ada:
 *
 * 1. kunci master, dengan aturan yang sama seperti saat mengganti sandi;
 * 2. frasa pemulihan 12 kata, ditampilkan sekali dan wajib dicatat dulu.
 *
 * Brankas yang sudah ada hanya memakai langkah 1.
 */
@Composable
fun LayarKunci(
    adaBrankas: Boolean,
    sedangBekerja: Boolean,
    galat: String?,
    mintaFrasa: () -> List<String>,
    onMasuk: (sandi: String, frasa: List<String>?) -> Unit,
) {
    var sandi by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var tampil by remember { mutableStateOf(false) }
    var langkah by remember { mutableStateOf(1) }
    var frasa by remember { mutableStateOf<List<String>>(emptyList()) }
    var dicatat by remember { mutableStateOf(false) }
    var galatFrasa by remember { mutableStateOf<String?>(null) }

    val hasil = AturanSandi.periksa(sandi)
    /*
     * Saat membuka brankas cukup satu kolom. Saat membuat, kedua kolom harus
     * sama dan terisi. Sebelumnya `!adaBrankas` membuat syarat ini selalu
     * benar, sehingga tombol Lanjut sempat aktif walau kolom ulangi kosong.
     */
    val sama = if (adaBrankas) true else (sandi.isNotEmpty() && sandi == ulang)
    val siap = hasil.lulus && sama && !sedangBekerja

    LatarBerpola(
        warnaDasar = MaterialTheme.colorScheme.background,
        warnaTitik = MaterialTheme.colorScheme.primary.copy(alpha = 0.10f),
    ) {
        Column(Modifier.fillMaxSize()) {
            BarisMerek()

            Box(
                Modifier.fillMaxSize().padding(horizontal = 20.dp, vertical = 20.dp),
                contentAlignment = Alignment.Center,
            ) {
                Surface(
                    shape = RoundedCornerShape(22.dp),
                    color = MaterialTheme.colorScheme.surface,
                    border = BorderStroke(1.dp, MaterialTheme.colorScheme.outlineVariant),
                    shadowElevation = 2.dp,
                    modifier = Modifier.widthIn(max = 400.dp).fillMaxWidth(),
                ) {
                    Column(
                        Modifier
                            .verticalScroll(rememberScrollState())
                            .padding(horizontal = 26.dp, vertical = 24.dp),
                    ) {
                        if (langkah == 1) {
                            IsiSandi(
                                adaBrankas = adaBrankas,
                                sandi = sandi,
                                onSandi = { sandi = it },
                                ulang = ulang,
                                onUlang = { ulang = it },
                                tampil = tampil,
                                onTampil = { tampil = !tampil },
                                hasil = hasil,
                                sama = sama,
                                galat = galat ?: galatFrasa,
                                sedangBekerja = sedangBekerja,
                                siap = siap,
                                onLanjut = {
                                    if (adaBrankas) {
                                        onMasuk(sandi, null)
                                    } else {
                                        galatFrasa = null
                                        frasa = runCatching { mintaFrasa() }.getOrElse {
                                            galatFrasa = "Frasa pemulihan gagal dibuat."
                                            emptyList()
                                        }
                                        if (frasa.isNotEmpty()) langkah = 2
                                    }
                                },
                            )
                        } else {
                            IsiFrasa(
                                frasa = frasa,
                                dicatat = dicatat,
                                onDicatat = { dicatat = !dicatat },
                                galat = galat ?: galatFrasa,
                                sedangBekerja = sedangBekerja,
                                onKembali = { langkah = 1 },
                                onBuat = { onMasuk(sandi, frasa) },
                            )
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun BarisMerek() {
    Row(
        Modifier.fillMaxWidth().padding(start = 24.dp, top = 18.dp, end = 24.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Image(
            painter = painterResource(Res.drawable.logo_simpul),
            contentDescription = null,
            modifier = Modifier.size(26.dp),
        )
        Spacer(Modifier.width(10.dp))
        Text(
            "SIMPUL",
            style = MaterialTheme.typography.titleSmall,
            fontWeight = FontWeight.SemiBold,
            letterSpacing = 2.4.sp,
            color = MaterialTheme.colorScheme.onSurface,
        )
    }
}

@Composable
private fun IsiSandi(
    adaBrankas: Boolean,
    sandi: String,
    onSandi: (String) -> Unit,
    ulang: String,
    onUlang: (String) -> Unit,
    tampil: Boolean,
    onTampil: () -> Unit,
    hasil: AturanSandi.Hasil,
    sama: Boolean,
    galat: String?,
    sedangBekerja: Boolean,
    siap: Boolean,
    onLanjut: () -> Unit,
) {
    Text(
        if (adaBrankas) "Buka brankas" else "Buat brankas",
        style = MaterialTheme.typography.headlineSmall,
        fontWeight = FontWeight.SemiBold,
    )
    Spacer(Modifier.height(6.dp))
    Text(
        if (adaBrankas) {
            "Masukkan kunci master untuk membuka brankas di perangkat ini."
        } else {
            "Tentukan kunci master. Kunci ini membuka seluruh isi brankas di perangkat ini."
        },
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(Modifier.height(22.dp))

    KolomRahasia(
        label = "Kunci master",
        nilai = sandi,
        onNilai = onSandi,
        tampil = tampil,
        onTampil = onTampil,
        imeAction = if (adaBrankas) ImeAction.Done else ImeAction.Next,
        bantuan = if (sandi.isEmpty()) "Minimal ${AturanSandi.PANJANG_MINIMAL} karakter" else null,
    )

    if (!adaBrankas) {
        Spacer(Modifier.height(12.dp))
        KolomRahasia(
            label = "Ulangi kunci master",
            nilai = ulang,
            onNilai = onUlang,
            tampil = tampil,
            onTampil = onTampil,
            imeAction = ImeAction.Done,
            bantuan = null,
        )

        Spacer(Modifier.height(16.dp))

        /* Selama kolom kosong, semua syarat ditampilkan netral. Sebelumnya
           "Tanpa spasi" langsung hijau karena sandi kosong memang tanpa spasi. */
        val kosong = sandi.isEmpty()
        Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(5.dp)) {
            Syarat(
                "Minimal ${AturanSandi.PANJANG_MINIMAL} karakter",
                hasil.panjangCukup,
                netral = kosong,
            )
            Syarat("Huruf besar dan huruf kecil", hasil.besarKecil, netral = kosong)
            Syarat("Mengandung angka atau simbol", hasil.angkaAtauSimbol, netral = kosong)
            Syarat("Tanpa spasi", hasil.tanpaSpasi, netral = kosong)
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

    Spacer(Modifier.height(22.dp))

    TombolUtama(
        teks = if (adaBrankas) "Buka brankas" else "Lanjut",
        aktif = siap,
        sibuk = sedangBekerja,
        onClick = onLanjut,
    )
}

@Composable
private fun IsiFrasa(
    frasa: List<String>,
    dicatat: Boolean,
    onDicatat: () -> Unit,
    galat: String?,
    sedangBekerja: Boolean,
    onKembali: () -> Unit,
    onBuat: () -> Unit,
) {
    Text(
        "Frasa pemulihan",
        style = MaterialTheme.typography.headlineSmall,
        fontWeight = FontWeight.SemiBold,
    )
    Spacer(Modifier.height(6.dp))
    Text(
        "Catat ${frasa.size} kata berikut berurutan. Frasa ini memulihkan brankas bila " +
            "kunci master terlupa, dan tidak ditampilkan lagi setelah langkah ini.",
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
    )

    Spacer(Modifier.height(18.dp))

    /* Tiga kolom, bukan satu daftar panjang: lebih mudah dibaca sekaligus. */
    val perKolom = (frasa.size + 2) / 3
    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
        repeat(3) { kolom ->
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                frasa.drop(kolom * perKolom).take(perKolom).forEachIndexed { i, kata ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(
                            (kolom * perKolom + i + 1).toString().padStart(2, '0'),
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                            modifier = Modifier.width(20.dp),
                        )
                        Text(
                            kata,
                            style = MaterialTheme.typography.bodyMedium,
                            fontWeight = FontWeight.Medium,
                        )
                    }
                }
            }
        }
    }

    Spacer(Modifier.height(20.dp))

    Row(
        Modifier.fillMaxWidth()
            .clip(RoundedCornerShape(12.dp))
            .clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onDicatat,
            )
            .padding(vertical = 4.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        KotakCentang(dicatat)
        Spacer(Modifier.width(10.dp))
        Text(
            "Saya sudah mencatat frasa ini di tempat aman",
            style = MaterialTheme.typography.bodySmall,
        )
    }

    if (galat != null) {
        Spacer(Modifier.height(10.dp))
        Text(
            galat,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.error,
        )
    }

    Spacer(Modifier.height(20.dp))

    TombolUtama(
        teks = "Buat brankas",
        aktif = dicatat && !sedangBekerja,
        sibuk = sedangBekerja,
        onClick = onBuat,
    )

    TextButton(onClick = onKembali, modifier = Modifier.fillMaxWidth()) {
        Text("Kembali ke kunci master")
    }
}

/**
 * Kolom sandi bergaya isi, bukan garis luar: bidang lembut, sudut 12, dan
 * garis aksen tipis saat difokuskan.
 *
 * Ikon mata beranimasi dan berganti ke mata tercoret saat sandi terlihat.
 */
@Composable
fun KolomRahasia(
    label: String,
    nilai: String,
    onNilai: (String) -> Unit,
    tampil: Boolean,
    onTampil: () -> Unit,
    imeAction: ImeAction = ImeAction.Next,
    bantuan: String? = null,
    aktif: Boolean = true,
) {
    val interaksi = remember { MutableInteractionSource() }
    val fokus by interaksi.collectIsFocusedAsState()
    val putar by animateFloatAsState(
        targetValue = if (tampil) 180f else 0f,
        animationSpec = tween(180),
        label = "mata",
    )

    Column(Modifier.fillMaxWidth()) {
        Text(
            label,
            style = MaterialTheme.typography.labelMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            modifier = Modifier.padding(start = 2.dp, bottom = 6.dp),
        )

        Row(
            Modifier.fillMaxWidth()
                .clip(RoundedCornerShape(12.dp))
                .background(
                    if (fokus) {
                        MaterialTheme.colorScheme.surface
                    } else {
                        MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f)
                    },
                )
                .border(
                    width = if (fokus) 1.5.dp else 1.dp,
                    color = if (fokus) {
                        MaterialTheme.colorScheme.primary
                    } else {
                        MaterialTheme.colorScheme.outlineVariant
                    },
                    shape = RoundedCornerShape(12.dp),
                )
                .padding(start = 14.dp, end = 6.dp)
                .height(50.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(Modifier.weight(1f), contentAlignment = Alignment.CenterStart) {
                if (nilai.isEmpty() && bantuan != null) {
                    Text(
                        bantuan,
                        style = MaterialTheme.typography.bodyMedium,
                        color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.55f),
                    )
                }
                BasicTextField(
                    value = nilai,
                    onValueChange = onNilai,
                    enabled = aktif,
                    singleLine = true,
                    interactionSource = interaksi,
                    textStyle = MaterialTheme.typography.bodyLarge.copy(
                        color = MaterialTheme.colorScheme.onSurface,
                    ),
                    cursorBrush = SolidColor(MaterialTheme.colorScheme.primary),
                    visualTransformation = if (tampil) {
                        VisualTransformation.None
                    } else {
                        PasswordVisualTransformation()
                    },
                    keyboardOptions = KeyboardOptions(imeAction = imeAction),
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            Box(
                Modifier.size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = onTampil,
                    ),
                contentAlignment = Alignment.Center,
            ) {
                Icon(
                    if (tampil) Icons.Filled.VisibilityOff else Icons.Filled.Visibility,
                    contentDescription = if (tampil) "Sembunyikan sandi" else "Tampilkan sandi",
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(20.dp).rotate(putar),
                )
            }
        }
    }
}

@Composable
private fun KotakCentang(aktif: Boolean) {
    Box(
        Modifier.size(18.dp)
            .clip(RoundedCornerShape(5.dp))
            .background(
                if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface,
            )
            .border(
                1.dp,
                if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.outline,
                RoundedCornerShape(5.dp),
            ),
        contentAlignment = Alignment.Center,
    ) {
        if (aktif) {
            Text("✓", color = MaterialTheme.colorScheme.onPrimary, fontSize = 11.sp)
        }
    }
}

@Composable
private fun TombolUtama(teks: String, aktif: Boolean, sibuk: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.fillMaxWidth()
            .height(50.dp)
            .clip(RoundedCornerShape(12.dp))
            .background(
                if (aktif) {
                    MaterialTheme.colorScheme.primary
                } else {
                    MaterialTheme.colorScheme.surfaceVariant
                },
            )
            .clickable(enabled = aktif, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (sibuk) {
                CircularProgressIndicator(
                    Modifier.size(16.dp),
                    strokeWidth = 2.dp,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
                Spacer(Modifier.width(10.dp))
            }
            Text(
                teks,
                color = if (aktif) {
                    MaterialTheme.colorScheme.onPrimary
                } else {
                    MaterialTheme.colorScheme.onSurfaceVariant
                },
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.SemiBold,
            )
        }
    }
}