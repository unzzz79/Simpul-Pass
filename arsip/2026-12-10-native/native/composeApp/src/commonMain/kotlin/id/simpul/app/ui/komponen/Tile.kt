package id.simpul.app.ui.komponen

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.AccountBalance
import androidx.compose.material.icons.filled.Badge
import androidx.compose.material.icons.filled.CardGiftcard
import androidx.compose.material.icons.filled.ConfirmationNumber
import androidx.compose.material.icons.filled.CreditCard
import androidx.compose.material.icons.filled.DirectionsCar
import androidx.compose.material.icons.filled.Fingerprint
import androidx.compose.material.icons.filled.Key
import androidx.compose.material.icons.filled.Lock
import androidx.compose.material.icons.filled.MedicalServices
import androidx.compose.material.icons.filled.MenuBook
import androidx.compose.material.icons.filled.Numbers
import androidx.compose.material.icons.filled.People
import androidx.compose.material.icons.filled.Place
import androidx.compose.material.icons.filled.StickyNote2
import androidx.compose.material.icons.filled.Storage
import androidx.compose.material.icons.filled.Terminal
import androidx.compose.material.icons.filled.VerifiedUser
import androidx.compose.material.icons.filled.Wifi
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import id.simpul.app.data.Jenis
import id.simpul.app.data.Kategori

/**
 * Kotak ikon item: ikon jenis di atas pelat pastel.
 *
 * Versi WebView memakai ikon Lucide per jenis (19 jenis) dan warna pastel yang
 * sama untuk tiap jenis; di sini dipetakan ke ikon Material yang setara supaya
 * warna dan bentuknya masih sejalan.
 */
@Composable
fun Tile(
    kategori: String,
    modifier: Modifier = Modifier,
    ukuran: Dp = 36.dp,
) {
    val jenis: Jenis = Kategori.cari(kategori) ?: Kategori.cari("login")!!
    val warnaIkon = runCatching { Color(jenis.warna.removePrefix("#").toLong(16) or 0xFF000000) }
        .getOrDefault(MaterialTheme.colorScheme.primary)
    val warnaLatar = runCatching { Color(jenis.latar.removePrefix("#").toLong(16) or 0xFF000000) }
        .getOrDefault(MaterialTheme.colorScheme.primary.copy(alpha = 0.10f))

    Box(
        modifier.size(ukuran).clip(RoundedCornerShape(ukuran / 3)),
        contentAlignment = Alignment.Center,
    ) {
        Box(
            Modifier.size(ukuran).clip(RoundedCornerShape(ukuran / 3)).background(warnaLatar),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                ikonJenis(jenis.id),
                contentDescription = jenis.nama,
                tint = warnaIkon,
                modifier = Modifier.size(ukuran * 0.52f),
            )
        }
    }
}

/** Pemetaan id jenis ke ikon Material. */
fun ikonJenis(id: String): ImageVector = when (id) {
    "login" -> Icons.Filled.Lock
    "catatan" -> Icons.Filled.StickyNote2
    "identitas" -> Icons.Filled.Badge
    "katasandi" -> Icons.Filled.Key
    "apikey" -> Icons.Filled.Key
    "lisensi" -> Icons.Filled.VerifiedUser
    "basisdata" -> Icons.Filled.Storage
    "server" -> Icons.Filled.Storage
    "ssh" -> Icons.Filled.Terminal
    "wifi" -> Icons.Filled.Wifi
    "bank" -> Icons.Filled.AccountBalance
    "kartu" -> Icons.Filled.CreditCard
    "crypto" -> Icons.Filled.AccountBalance
    "sim" -> Icons.Filled.DirectionsCar
    "medis" -> Icons.Filled.MedicalServices
    "keanggotaan" -> Icons.Filled.ConfirmationNumber
    "paspor" -> Icons.Filled.MenuBook
    "hadiah" -> Icons.Filled.CardGiftcard
    "ssn" -> Icons.Filled.Numbers
    "kontak" -> Icons.Filled.People
    "alamat" -> Icons.Filled.Place
    "passkey" -> Icons.Filled.Fingerprint
    "produk" -> Icons.Filled.VerifiedUser
    else -> Icons.Filled.Lock
}

/** Ikon brankas: nama ikon dari gaya brankas → ikon Material. */
fun ikonBrankas(nama: String?): ImageVector = when (nama) {
    "kerja" -> Icons.Filled.Badge
    "dompet" -> Icons.Filled.AccountBalance
    "rumah" -> Icons.Filled.Place
    "kunci" -> Icons.Filled.Key
    "medis" -> Icons.Filled.MedicalServices
    else -> Icons.Filled.VerifiedUser
}