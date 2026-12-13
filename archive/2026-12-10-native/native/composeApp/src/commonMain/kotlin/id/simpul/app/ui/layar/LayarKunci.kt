package id.simpul.app.ui.layar

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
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
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.text.TextStyle
import id.simpul.app.ui.tema.HurufMono
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import id.simpul.app.data.AturanSandi
import org.jetbrains.compose.resources.painterResource
import simpul_native.composeapp.generated.resources.Res
import simpul_native.composeapp.generated.resources.logo_simpul

/**
 * Layar buat / buka brankas.
 *
 * Disamakan dengan versi WebView (`komponen/Gerbang.tsx` + `styles/app.css`):
 *
 * - tanpa kartu; isi diletakkan langsung di tengah latar `#f8fafc`
 * - logo 104 px, judul 22 px dengan renggang 0.14em, subjudul 14 px maks 380 px
 * - formulir selebar 340 px, kolom berbentuk pil (tinggi 46 px, sudut penuh)
 * - syarat sandi: lingkaran 13 px, merah saat belum lulus, biru bercentang saat lulus
 * - pilihan panjang frasa 12 / 24 kata, seperti segmen di versi WebView
 *
 * Warna diambil dari token yang sama (`Warna` / `WarnaGelap`), jadi kedua versi
 * tetap terlihat sebagai satu produk.
 */
@Composable
fun LayarKunci(
    adaBrankas: Boolean,
    sedangBekerja: Boolean,
    galat: String?,
    mintaFrasa: (Int) -> List<String>,
    onMasuk: (sandi: String, frasa: List<String>?) -> Unit,
) {
    var sandi by remember { mutableStateOf("") }
    var ulang by remember { mutableStateOf("") }
    var tampil by remember { mutableStateOf(false) }
    var tampilUlang by remember { mutableStateOf(false) }
    var jumlahKata by remember { mutableStateOf(12) }
    var langkah by remember { mutableStateOf(1) }
    var frasa by remember { mutableStateOf<List<String>>(emptyList()) }
    var dicatat by remember { mutableStateOf(false) }
    var galatFrasa by remember { mutableStateOf<String?>(null) }

    val hasil = AturanSandi.periksa(sandi)
    val cocok = if (adaBrankas) {
        sandi.isNotEmpty()
    } else {
        hasil.lulus && sandi == ulang
    }

    LatarGerbang {
        if (langkah == 1) {
            Column(
                Modifier.fillMaxSize()
                    .verticalScroll(rememberScrollState())
                    .padding(start = 24.dp, end = 24.dp, top = 40.dp, bottom = 76.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center,
            ) {
                Logo(Modifier.size(104.dp))

                Spacer(Modifier.height(24.dp))
                Text(
                    if (adaBrankas) "Buka kunci SIMPUL sekarang" else "Buat brankas SIMPUL",
                    style = TextStyle(
                        fontSize = 24.sp,
                        fontWeight = FontWeight(650),
                        letterSpacing = 0.sp,
                    ),
                    color = MaterialTheme.colorScheme.onBackground,
                    textAlign = TextAlign.Center,
                )

                Spacer(Modifier.height(10.dp))
                Text(
                    if (adaBrankas) {
                        "Masukkan kunci master Anda"
                    } else {
                        "Kunci master mengunci seluruh isi brankas di perangkat ini."
                    },
                    style = TextStyle(fontSize = 14.sp, lineHeight = 24.sp),
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.widthIn(max = 380.dp),
                )

                Spacer(Modifier.height(20.dp))

                Column(
                    Modifier.width(340.dp),
                    verticalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    KolomPil(
                        nilai = sandi,
                        onNilai = { sandi = it },
                        petunjuk = "Kunci master",
                        tampil = tampil,
                        onTampil = { tampil = !tampil },
                        imeAction = if (adaBrankas) ImeAction.Done else ImeAction.Next,
                    )

                    if (!adaBrankas) {
                        KolomPil(
                            nilai = ulang,
                            onNilai = { ulang = it },
                            petunjuk = "Ulangi kunci master",
                            tampil = tampilUlang,
                            onTampil = { tampilUlang = !tampilUlang },
                            imeAction = ImeAction.Done,
                            rapat = true,
                        )

                        KriteriaSandi(sandi)

                        Row(
                            Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                        ) {
                            Text(
                                "Frasa pemulihan",
                                style = TextStyle(fontSize = 12.sp),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            SegmenKata(jumlahKata) { jumlahKata = it }
                        }
                    }

                    Spacer(Modifier.height(4.dp))

                    TombolPil(
                        teks = when {
                            sedangBekerja -> "Memproses…"
                            adaBrankas -> "Lanjutkan"
                            else -> "Buat brankas"
                        },
                        aktif = cocok && !sedangBekerja,
                        sibuk = sedangBekerja,
                        onClick = {
                            if (adaBrankas) {
                                onMasuk(sandi, null)
                            } else {
                                galatFrasa = null
                                frasa = runCatching { mintaFrasa(jumlahKata) }.getOrElse {
                                    galatFrasa = "Frasa pemulihan gagal dibuat."
                                    emptyList()
                                }
                                if (frasa.isNotEmpty()) langkah = 2
                            }
                        },
                    )

                    if (adaBrankas) {
                        Text(
                            "Lupa kunci master?",
                            style = TextStyle(fontSize = 14.sp),
                            color = MaterialTheme.colorScheme.primary,
                            modifier = Modifier
                                .align(Alignment.CenterHorizontally)
                                .clickable(
                                    interactionSource = remember { MutableInteractionSource() },
                                    indication = null,
                                    onClick = { },
                                )
                                .padding(horizontal = 8.dp, vertical = 4.dp),
                        )
                    }

                    val pesan = galat ?: galatFrasa
                    if (pesan != null) {
                        Text(
                            pesan,
                            style = TextStyle(fontSize = 14.sp),
                            color = MaterialTheme.colorScheme.error,
                            textAlign = TextAlign.Center,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }
        } else {
            LayarFrasa(
                frasa = frasa,
                dicatat = dicatat,
                onDicatat = { dicatat = !dicatat },
                galat = galat ?: galatFrasa,
                sedangBekerja = sedangBekerja,
                onBatal = { langkah = 1 },
                onMasuk = { onMasuk(sandi, frasa) },
            )
        }
    }
}

/* ------------------------------------------------------------------ latar */

/**
 * Latar layar gerbang: bidang `#f8fafc` dengan pola logo samar di sudut kiri
 * bawah dan kanan atas, seperti `.buka::before` / `.buka::after` di WebView.
 *
 * Versi WebView memakai pola berulang 62 px yang dipudarkan ke tengah lewat
 * mask radial. Di sini pudar dihitung per ubin, jadi tidak perlu mode campur.
 */
@Composable
fun LatarGerbang(isi: @Composable () -> Unit) {
    Box(Modifier.fillMaxSize().background(MaterialTheme.colorScheme.background)) {
        PolaLogo(Modifier.align(Alignment.BottomStart), dariKiriBawah = true)
        PolaLogo(Modifier.align(Alignment.TopEnd), dariKiriBawah = false)

        /*
         * Semua TextStyle di layar ini hanya menyebut ukuran dan bobot, tanpa
         * fontFamily. Tanpa penyediaan di sini, Compose memakai huruf sistem
         * dan Inter tidak pernah terpakai.
         */
        androidx.compose.runtime.CompositionLocalProvider(
            androidx.compose.material3.LocalTextStyle provides MaterialTheme.typography.bodyLarge,
        ) {
            isi()
        }
    }
}

@Composable
private fun PolaLogo(modifier: Modifier, dariKiriBawah: Boolean) {
    val alphaDasar = 0.05f
    val ubin = 62
    val jumlah = 5

    Box(modifier.offset(x = (-70).dp, y = (-70).dp).size(360.dp)) {
        Column(Modifier.fillMaxSize().rotate(-12f)) {
            repeat(jumlah) { baris ->
                Row(Modifier.fillMaxWidth()) {
                    repeat(jumlah) { kolom ->
                        /* jarak ke sudut menentukan kepekatan, meniru mask radial */
                        val jauh = if (dariKiriBawah) {
                            (baris + kolom) / (2f * (jumlah - 1))
                        } else {
                            (baris + (jumlah - 1 - kolom)) / (2f * (jumlah - 1))
                        }
                        val alpha = (alphaDasar * (1f - jauh)).coerceIn(0f, alphaDasar)
                        Logo(
                            Modifier.padding(8.dp).size(ubin.dp)
                                .alpha(alpha)
                                .rotate(90f),
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun Logo(modifier: Modifier) {
    androidx.compose.foundation.Image(
        painter = painterResource(Res.drawable.logo_simpul),
        contentDescription = null,
        modifier = modifier,
    )
}

/* ------------------------------------------------------------- komponen */

/** Kolom isian berbentuk pil, sama dengan `.input` di dalam `.input-pil`. */
@Composable
private fun KolomPil(
    nilai: String,
    onNilai: (String) -> Unit,
    petunjuk: String,
    tampil: Boolean,
    onTampil: () -> Unit,
    imeAction: ImeAction,
    rapat: Boolean = false,
) {
    val interaksi = remember { MutableInteractionSource() }
    val putar by animateFloatAsState(
        targetValue = if (tampil) 180f else 0f,
        animationSpec = tween(200),
        label = "mata",
    )

    Box(Modifier.fillMaxWidth()) {
        Box(
            Modifier.fillMaxWidth()
                .height(if (rapat) 46.dp else 46.dp)
                .clip(RoundedCornerShape(999.dp))
                .background(MaterialTheme.colorScheme.surface)
                .border(
                    1.dp,
                    MaterialTheme.colorScheme.outline,
                    RoundedCornerShape(999.dp),
                )
                .padding(start = 20.dp, end = if (rapat) 20.dp else 60.dp),
            contentAlignment = Alignment.CenterStart,
        ) {
            if (nilai.isEmpty()) {
                Text(
                    petunjuk,
                    style = TextStyle(
                        fontSize = if (rapat) 14.sp else 14.sp,
                        fontWeight = FontWeight.Normal,
                    ),
                    color = MaterialTheme.colorScheme.onSurfaceVariant.copy(alpha = 0.72f),
                )
            }
            BasicTextField(
                value = nilai,
                onValueChange = onNilai,
                singleLine = true,
                interactionSource = interaksi,
                textStyle = TextStyle(
                    fontSize = if (rapat) 14.sp else 14.sp,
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

        if (!rapat) {
            Box(
                Modifier.align(Alignment.CenterEnd)
                    .padding(end = 10.dp)
                    .size(34.dp)
                    .clip(CircleShape)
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
                    modifier = Modifier.size(15.dp).rotate(putar),
                )
            }
        }
    }
}

/**
 * Daftar syarat sandi, sama seperti `KriteriaSandi.tsx`:
 * lingkaran 13 px, teks merah `#b42318` saat belum lulus, biru bercentang saat lulus.
 */
@Composable
private fun KriteriaSandi(sandi: String) {
    val merah = androidx.compose.ui.graphics.Color(0xFFB42318)
    val baris = listOf(
        "Minimal ${AturanSandi.PANJANG_MINIMAL} karakter" to (sandi.length >= AturanSandi.PANJANG_MINIMAL),
        "Huruf besar dan huruf kecil" to (sandi.any { it.isLowerCase() } && sandi.any { it.isUpperCase() }),
        "Mengandung angka" to sandi.any { it.isDigit() },
        "Mengandung simbol" to sandi.any { !it.isLetterOrDigit() && !it.isWhitespace() },
    )

    Column(
        Modifier.fillMaxWidth().padding(top = 12.dp),
        verticalArrangement = Arrangement.spacedBy(4.dp),
    ) {
        baris.forEach { (teks, lulus) ->
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(13.dp).clip(CircleShape)
                        .background(
                            if (lulus) MaterialTheme.colorScheme.primary
                            else androidx.compose.ui.graphics.Color.Transparent,
                        )
                        .border(1.5.dp, if (lulus) MaterialTheme.colorScheme.primary else merah, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    if (lulus) {
                        Text(
                            "✓",
                            style = TextStyle(fontSize = 8.sp, fontWeight = FontWeight.Bold),
                            color = MaterialTheme.colorScheme.onPrimary,
                        )
                    }
                }
                Spacer(Modifier.width(8.dp))
                Text(
                    teks,
                    style = TextStyle(fontSize = 12.sp),
                    color = if (lulus) MaterialTheme.colorScheme.primary else merah,
                )
            }
        }

        /* baris tambahan hanya muncul kalau memang ada spasi, seperti versi web */
        if (sandi.any { it.isWhitespace() }) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    Modifier.size(13.dp).clip(CircleShape)
                        .border(1.5.dp, merah, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    Text("×", style = TextStyle(fontSize = 8.sp), color = merah)
                }
                Spacer(Modifier.width(8.dp))
                Text("Tanpa spasi", style = TextStyle(fontSize = 12.sp), color = merah)
            }
        }
    }
}

/** Segmen 12 / 24 kata, sama dengan `.segmen` di WebView. */
@Composable
private fun SegmenKata(nilai: Int, onPilih: (Int) -> Unit) {
    Row(
        Modifier.clip(RoundedCornerShape(8.dp))
            .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp)),
    ) {
        listOf(12, 24).forEach { n ->
            val aktif = n == nilai
            Box(
                Modifier
                    .background(
                        if (aktif) MaterialTheme.colorScheme.primary
                        else MaterialTheme.colorScheme.surface,
                    )
                    .clickable { onPilih(n) }
                    .padding(horizontal = 12.dp, vertical = 8.dp),
            ) {
                Text(
                    "$n kata",
                    style = TextStyle(fontSize = 14.sp),
                    color = if (aktif) {
                        MaterialTheme.colorScheme.onPrimary
                    } else {
                        MaterialTheme.colorScheme.onSurfaceVariant
                    },
                )
            }
        }
    }
}

/** Tombol utama berbentuk pil; saat nonaktif dibuat 50% transparan seperti `.btn-utama:disabled`. */
@Composable
private fun TombolPil(teks: String, aktif: Boolean, sibuk: Boolean, onClick: () -> Unit) {
    Box(
        Modifier.fillMaxWidth()
            .height(46.dp)
            .clip(RoundedCornerShape(999.dp))
            .background(
                MaterialTheme.colorScheme.primary.copy(alpha = if (aktif) 1f else 0.5f),
            )
            .clickable(enabled = aktif, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            if (sibuk) {
                CircularProgressIndicator(
                    Modifier.size(13.dp),
                    strokeWidth = 2.dp,
                    color = MaterialTheme.colorScheme.onPrimary,
                )
                Spacer(Modifier.width(8.dp))
            }
            Text(
                teks,
                style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.Medium),
                color = MaterialTheme.colorScheme.onPrimary,
            )
        }
    }
}

/** Layar frasa pemulihan, mengikuti `FrasePemulihan.tsx`. */
@Composable
private fun LayarFrasa(
    frasa: List<String>,
    dicatat: Boolean,
    onDicatat: () -> Unit,
    galat: String?,
    sedangBekerja: Boolean,
    onBatal: () -> Unit,
    onMasuk: () -> Unit,
) {
    Column(
        Modifier.fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(horizontal = 24.dp, vertical = 40.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(
                Icons.Filled.Visibility,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.onBackground,
                modifier = Modifier.size(18.dp),
            )
            Spacer(Modifier.width(8.dp))
            Text(
                "Frasa pemulihan",
                style = TextStyle(fontSize = 14.sp, fontWeight = FontWeight.SemiBold),
                color = MaterialTheme.colorScheme.onBackground,
            )
        }

        Spacer(Modifier.height(8.dp))
        Text(
            "Catat ${frasa.size} kata berikut berurutan. Frasa ini memulihkan brankas bila " +
                "kunci master terlupa, dan tidak ditampilkan lagi setelah langkah ini.",
            style = TextStyle(fontSize = 14.sp, lineHeight = 18.sp),
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            textAlign = TextAlign.Center,
            modifier = Modifier.widthIn(max = 460.dp),
        )

        Spacer(Modifier.height(12.dp))

        /* kisi empat kolom, sama seperti `.frasa-kisi` */
        Column(Modifier.widthIn(max = 560.dp).fillMaxWidth()) {
            frasa.chunked(4).forEach { baris ->
                Row(
                    Modifier.fillMaxWidth().padding(bottom = 8.dp),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    baris.forEachIndexed { _, kata ->
                        val nomor = frasa.indexOf(kata) + 1
                        Row(
                            Modifier.weight(1f)
                                .clip(RoundedCornerShape(8.dp))
                                .background(MaterialTheme.colorScheme.surfaceVariant)
                                .padding(horizontal = 10.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                nomor.toString(),
                                style = TextStyle(fontSize = 12.sp),
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.width(14.dp),
                                textAlign = TextAlign.End,
                            )
                            Spacer(Modifier.width(8.dp))
                            Text(
                                kata,
                                style = TextStyle(
                                    fontSize = 14.sp,
                                    fontFamily = HurufMono,
                                ),
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                        }
                    }
                }
            }
        }

        Spacer(Modifier.height(8.dp))

        Box(
            Modifier.clip(RoundedCornerShape(8.dp))
                .border(1.dp, MaterialTheme.colorScheme.outline, RoundedCornerShape(8.dp))
                .clickable { }
                .padding(horizontal = 16.dp, vertical = 8.dp),
        ) {
            Text(
                "Salin frasa",
                style = TextStyle(fontSize = 14.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(12.dp))

        Row(
            Modifier.clickable(
                interactionSource = remember { MutableInteractionSource() },
                indication = null,
                onClick = onDicatat,
            ),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            KotakCentang(dicatat)
            Spacer(Modifier.width(8.dp))
            Text(
                "Saya sudah mencatat frasa ini di tempat aman",
                style = TextStyle(fontSize = 12.sp),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(12.dp))

        Box(Modifier.width(340.dp)) {
            TombolPil(
                teks = if (sedangBekerja) "Memproses…" else "Masuk ke brankas",
                aktif = dicatat && !sedangBekerja,
                sibuk = sedangBekerja,
                onClick = onMasuk,
            )
        }

        Spacer(Modifier.height(8.dp))

        Text(
            "Kembali ke kunci master",
            style = TextStyle(fontSize = 14.sp),
            color = MaterialTheme.colorScheme.primary,
            modifier = Modifier
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = onBatal,
                )
                .padding(horizontal = 8.dp, vertical = 4.dp),
        )

        if (galat != null) {
            Spacer(Modifier.height(8.dp))
            Text(
                galat,
                style = TextStyle(fontSize = 14.sp),
                color = MaterialTheme.colorScheme.error,
                textAlign = TextAlign.Center,
            )
        }
    }
}

@Composable
private fun KotakCentang(aktif: Boolean) {
    Box(
        Modifier.size(15.dp)
            .clip(RoundedCornerShape(8.dp))
            .background(if (aktif) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.surface)
            .border(1.dp, MaterialTheme.colorScheme.primary, RoundedCornerShape(8.dp)),
        contentAlignment = Alignment.Center,
    ) {
        if (aktif) {
            Text(
                "✓",
                style = TextStyle(fontSize = 9.sp, fontWeight = FontWeight.Bold),
                color = MaterialTheme.colorScheme.onPrimary,
            )
        }
    }
}