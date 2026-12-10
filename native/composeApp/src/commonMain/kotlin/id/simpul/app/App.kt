package id.simpul.app

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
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
import id.simpul.app.data.Tab
import id.simpul.app.data.brankasLokal
import id.simpul.app.data.cari
import id.simpul.app.ui.StatusBrankas
import id.simpul.app.ui.komponen.Kepala
import id.simpul.app.ui.komponen.NavBawah
import id.simpul.app.ui.komponen.PanelDetail
import id.simpul.app.ui.komponen.SisiBrankas
import id.simpul.app.ui.layar.Beranda
import id.simpul.app.ui.layar.FormItem
import id.simpul.app.ui.layar.LayarBuat
import id.simpul.app.ui.layar.LayarKunci
import id.simpul.app.ui.layar.LayarMonitor
import id.simpul.app.ui.layar.LayarPengaturan
import id.simpul.app.ui.tema.TemaSimpul

/**
 * Akar aplikasi.
 *
 * Berkas ini hanya mengurus dua hal: keadaan yang dipakai bersama, dan
 * susunan mana yang dipakai pada lebar layar tertentu. Semua isi layar ada di
 * `ui/layar`, semua potongan kecil di `ui/komponen`.
 */
@Composable
fun App(statusBrankas: StatusBrankas? = null, formulirAwal: Boolean = false) {
    var gelap by remember { mutableStateOf(false) }
    var tab by remember { mutableStateOf(Tab.Brankas) }
    var cari by remember { mutableStateOf("") }
    var dipilih by remember { mutableStateOf<String?>(null) }

    val status = statusBrankas ?: remember { StatusBrankas(brankasLokal()) }
    var formulir by remember { mutableStateOf(formulirAwal) }

    /* Kunci otomatis: 5 menit tanpa sentuhan sejak ketukan terakhir. */
    val jam = remember { TimeSource.Monotonic }
    var sentuhanTerakhir by remember { mutableStateOf(jam.markNow()) }

    LaunchedEffect(status.terkunci) {
        while (!status.terkunci) {
            delay(15_000)
            if (sentuhanTerakhir.elapsedNow().inWholeMinutes >= MENIT_KUNCI_OTOMATIS) {
                formulir = false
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

            val daftar = status.item.cari(cari)
            val terpilih = daftar.firstOrNull { it.id == dipilih }

            if (formulir) {
                FormItem(
                    brankasTersedia = status.brankas().ifEmpty { listOf("Pribadi") },
                    onSimpan = { baru ->
                        if (status.tambah(baru)) {
                            formulir = false
                            tab = Tab.Brankas
                        }
                    },
                    onBatal = { formulir = false },
                )
                return@Surface
            }

            BoxWithConstraints(Modifier.fillMaxSize()) {
                /* Di bawah 700dp kolom brankas 260dp menyisakan terlalu
                   sedikit ruang untuk daftar, jadi ponsel memakai satu kolom. */
                val sempit = maxWidth < 700.dp

                if (sempit) {
                    Column(Modifier.fillMaxSize()) {
                        Kepala(
                            jumlah = status.item.size,
                            gelap = gelap,
                            onTema = { gelap = !gelap },
                            onKunci = { status.kunci() },
                            onBaru = { formulir = true },
                        )
                        Box(Modifier.weight(1f)) {
                            IsiTab(
                                tab = tab,
                                daftar = daftar,
                                cari = cari,
                                onCari = { cari = it },
                                terpilih = terpilih,
                                onPilih = { dipilih = it.id },
                                jumlahItem = status.item.size,
                                onItemBaru = { formulir = true },
                                status = status,
                            )
                        }
                        NavBawah(tab) { tab = it }
                    }
                } else {
                    Row(Modifier.fillMaxSize()) {
                        SisiBrankas(
                            aktif = tab,
                            jumlahItem = status.item.size,
                            namaBrankas = status.brankas(),
                            onPilih = { tab = it },
                        )

                        Column(Modifier.weight(1f)) {
                            Kepala(
                                jumlah = status.item.size,
                                gelap = gelap,
                                onTema = { gelap = !gelap },
                                onKunci = { status.kunci() },
                                onBaru = { formulir = true },
                            )
                            Box(Modifier.weight(1f)) {
                                if (tab == Tab.Brankas) {
                                    Row(Modifier.fillMaxSize()) {
                                        Box(Modifier.weight(1f)) {
                                            Beranda(
                                                items = daftar,
                                                cari = cari,
                                                onCari = { cari = it },
                                                aktif = terpilih,
                                                onPilih = { dipilih = it.id },
                                            )
                                        }
                                        PanelDetail(
                                            item = terpilih,
                                            modifier = Modifier.width(360.dp),
                                            onHapus = { status.hapus(it.id) },
                                        )
                                    }
                                } else {
                                    IsiTab(
                                        tab = tab,
                                        daftar = daftar,
                                        cari = cari,
                                        onCari = { cari = it },
                                        terpilih = terpilih,
                                        onPilih = { dipilih = it.id },
                                        jumlahItem = status.item.size,
                                        onItemBaru = { formulir = true },
                                        status = status,
                                    )
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

/** Isi untuk tab selain Brankas; dipakai susunan ponsel dan desktop. */
@Composable
private fun IsiTab(
    tab: Tab,
    daftar: List<Item>,
    cari: String,
    onCari: (String) -> Unit,
    terpilih: Item?,
    onPilih: (Item) -> Unit,
    jumlahItem: Int,
    onItemBaru: () -> Unit,
    status: StatusBrankas,
) {
    when (tab) {
        Tab.Brankas -> Beranda(daftar, cari, onCari, terpilih, onPilih)
        Tab.Buat -> LayarBuat(onItemBaru)
        Tab.Monitor -> LayarMonitor(jumlahItem = jumlahItem, itemTanpa2fa = jumlahItem)
        Tab.Pengaturan -> LayarPengaturan(
            menitKunciOtomatis = MENIT_KUNCI_OTOMATIS,
            galat = status.galat,
            onGantiSandi = status::gantiSandi,
            sinkronMenyala = status.sinkronMenyala,
            alamatSinkron = status.alamatSinkron,
            kodeSinkron = status.kodeSinkron,
            onNyalakanSinkron = { status.nyalakanSinkron() },
            onHentikanSinkron = { status.hentikanSinkron() },
            tersambung = status.tersambung,
            alamatDesktop = status.alamatDesktop,
            pesanSinkron = status.pesanSinkron,
            onHubungkan = status::hubungkanKeDesktop,
            onSinkronSekarang = { status.sinkronSekarang() },
            onPutuskan = { status.putuskanDariDesktop() },
        )
    }
}

/** Lama brankas boleh menganggur sebelum terkunci sendiri. */
private const val MENIT_KUNCI_OTOMATIS = 5