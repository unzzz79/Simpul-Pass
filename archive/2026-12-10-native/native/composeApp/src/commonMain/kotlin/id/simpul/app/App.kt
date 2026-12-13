package id.simpul.app

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.VerticalDivider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.delay
import kotlin.time.TimeSource
import id.simpul.app.data.Item
import id.simpul.app.data.brankasLokal
import id.simpul.app.data.cari
import id.simpul.app.ui.StatusBrankas
import id.simpul.app.ui.komponen.Kepala
import id.simpul.app.ui.komponen.LayarSisi
import id.simpul.app.ui.komponen.MenuBrankas
import id.simpul.app.ui.komponen.PanelDetail
import id.simpul.app.ui.komponen.SisiBrankas
import id.simpul.app.ui.layar.DaftarItem
import id.simpul.app.ui.layar.FormItem
import id.simpul.app.ui.layar.LayarKunci
import id.simpul.app.ui.layar.LayarMonitor
import id.simpul.app.ui.layar.LayarPengaturan
import id.simpul.app.ui.layar.LayarSampah
import id.simpul.app.ui.tema.TemaSimpul

/**
 * Lebar minimum tiga kolom, dihitung dari CSS versi WebView:
 * 270 (sidebar) + 190 (daftar) + 425 (detail) = 885 px.
 *
 * Di bawah angka ini brankas pindah jadi tombol di kepala dan tinggal dua
 * kolom, sama dengan `@media (max-width: 884px)` di `app.css`. Ambangnya
 * lebar isi halaman, bukan lebar jendela berikut bingkai Windows.
 */
private val AMBANG_TIGA_KOLOM = 885.dp

/**
 * Akar aplikasi desktop.
 *
 * Kepala 56 px, lalu kolom yang mengikuti lebar jendela: tiga kolom di atas
 * 885 px, dua kolom di bawahnya.
 */
@Composable
fun App(statusBrankas: StatusBrankas? = null, formulirAwal: Boolean = false) {
    var gelap by remember { mutableStateOf(false) }
    var cari by remember { mutableStateOf("") }
    var dipilih by remember { mutableStateOf<String?>(null) }
    var layar by remember { mutableStateOf(LayarSisi.Brankas) }
    var brankasAktif by remember { mutableStateOf<String?>(null) }
    var urutNaik by remember { mutableStateOf(true) }

    val status = statusBrankas ?: remember { StatusBrankas(brankasLokal()) }
    var formulir by remember { mutableStateOf(formulirAwal) }
    var sunting by remember { mutableStateOf<Item?>(null) }

    /* Kunci otomatis: 5 menit tanpa sentuhan sejak ketukan terakhir. */
    val jam = remember { TimeSource.Monotonic }
    var sentuhanTerakhir by remember { mutableStateOf(jam.markNow()) }

    LaunchedEffect(status.terkunci) {
        while (!status.terkunci) {
            delay(15_000)
            if (sentuhanTerakhir.elapsedNow().inWholeMinutes >= MENIT_KUNCI_OTOMATIS) {
                formulir = false
                sunting = null
                status.kunci()
            }
        }
    }

    TemaSimpul(gelap) {
        Surface(
            color = MaterialTheme.colorScheme.background,
            modifier = Modifier.fillMaxSize().pointerInput(Unit) {
                awaitPointerEventScope {
                    while (true) {
                        awaitPointerEvent(PointerEventPass.Initial)
                        sentuhanTerakhir = jam.markNow()
                    }
                }
            },
        ) {
            if (status.terkunci) {
                LayarKunci(
                    adaBrankas = status.adaBrankas,
                    sedangBekerja = status.sibuk,
                    galat = status.galat,
                    mintaFrasa = { jumlah -> status.frasaPemulihan(jumlah) },
                ) { sandi, frasa -> status.bukaDengan(sandi, frasa) }
                return@Surface
            }

            if (formulir) {
                FormItem(
                    awal = sunting,
                    brankasTersedia = status.brankasDaftar.ifEmpty { listOf("Pribadi") },
                    brankasAwal = brankasAktif ?: status.brankasDaftar.firstOrNull() ?: "Pribadi",
                    onSimpan = { id, baru ->
                        val berhasil = if (id.isNullOrBlank()) status.tambah(baru) else status.ubah(id, baru)
                        if (berhasil) {
                            formulir = false
                            sunting = null
                            layar = LayarSisi.Brankas
                        }
                    },
                    onBatal = {
                        formulir = false
                        sunting = null
                    },
                )
                return@Surface
            }

            val daftarSemua = status.item.cari(cari)
            val daftar = if (brankasAktif == null) {
                daftarSemua
            } else {
                daftarSemua.filter { it.brankas == brankasAktif }
            }.let { if (urutNaik) it else it.reversed() }

            val terpilih = status.item.firstOrNull { it.id == dipilih }

/* Isi sidebar dipakai dua tempat: kolom kiri dan menu sempit. */
            val isiBrankas: @Composable () -> Unit = {
                SisiBrankas(
                    layar = layar,
                    brankasAktif = brankasAktif,
                    brankas = status.brankasDaftar,
                    gaya = status.gayaBrankas,
                    itemPerBrankas = { nama -> status.item.count { it.brankas == nama } },
                    jumlahSemua = status.item.size,
                    jumlahSampah = status.sampah.size,
                    gelap = gelap,
                    onPilih = { nama ->
                        layar = LayarSisi.Brankas
                        brankasAktif = nama
                        dipilih = null
                    },
                    onBrankasBaru = {
                        status.tambahBrankas("Brankas ${status.brankasDaftar.size + 1}")
                    },
                    onUbahBrankas = { },
                    onMonitor = { layar = LayarSisi.Monitor },
                    onSampah = { layar = LayarSisi.Sampah },
                    onKunci = { status.kunci() },
                    onTema = { gelap = !gelap },
                    onSetelan = { layar = LayarSisi.Setelan },
                )
            }

            BoxWithConstraints(Modifier.fillMaxSize()) {
                val sempit = maxWidth < AMBANG_TIGA_KOLOM

                Column(Modifier.fillMaxSize()) {
                    Kepala(
                        cari = cari,
                        onCari = { cari = it },
                        onBuat = {
                            sunting = null
                            formulir = true
                        },
                        kecil = if (sempit) {
                            { MenuBrankas(isi = isiBrankas) }
                        } else {
                            null
                        },
                        tanpaMerek = sempit,
                    )
                    HorizontalDivider(color = MaterialTheme.colorScheme.outline)

                    Row(Modifier.fillMaxSize()) {
                        if (!sempit) {
                            isiBrankas()
                            VerticalDivider(color = MaterialTheme.colorScheme.outline)
                        }

                        when (layar) {
                            LayarSisi.Brankas -> {
                                DaftarItem(
                                    daftar = daftar,
                                    totalItem = status.item.size,
                                    judul = brankasAktif ?: "Semua item",
                                    aktifId = dipilih,
                                    urutNaik = urutNaik,
                                    onBalikUrut = { urutNaik = !urutNaik },
                                    onPilih = { dipilih = it.id },
                                    onBuat = {
                                        sunting = null
                                        formulir = true
                                    },
                                    modifier = if (sempit) {
                                        Modifier.weight(350f).widthIn(min = 190.dp)
                                    } else {
                                        Modifier.weight(695f).widthIn(min = 190.dp)
                                    },
                                )
                                VerticalDivider(color = MaterialTheme.colorScheme.outline)
                                Box(
                                    Modifier.weight(if (sempit) 499f else 955f)
                                        .widthIn(min = 425.dp)
                                        .fillMaxHeight(),
                                ) {
                                    PanelDetail(
                                        item = terpilih,
                                        onSunting = {
                                            sunting = terpilih
                                            formulir = true
                                        },
                                        onHapus = {
                                            terpilih?.let {
                                                status.buang(it.id)
                                                dipilih = null
                                            }
                                        },
                                        onSemat = {
                                            terpilih?.let { status.sematkan(it, !it.semat) }
                                        },
                                    )
                                }
                            }

                            LayarSisi.Monitor -> Box(Modifier.weight(1f).fillMaxHeight()) {
                                LayarMonitor(status.item)
                            }

                            LayarSisi.Sampah -> Box(Modifier.weight(1f).fillMaxHeight()) {
                                LayarSampah(
                                    isi = status.sampah,
                                    onPulihkan = { status.pulihkan(it) },
                                    onHapusPermanen = { status.hapusPermanen(it) },
                                    onKosongkan = { status.kosongkanSampah() },
                                )
                            }

                            LayarSisi.Setelan -> Box(Modifier.weight(1f).fillMaxHeight()) {
                                LayarPengaturan(status = status)
                            }
                        }
                    }
                }
            }
        }
    }
}private const val MENIT_KUNCI_OTOMATIS = 5