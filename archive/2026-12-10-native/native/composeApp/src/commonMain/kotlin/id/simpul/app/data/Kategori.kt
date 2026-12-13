package id.simpul.app.data

/**
 * Jenis item, disalin dari `app/src/data/kategori.ts`.
 *
 * Versi WebView punya 19 jenis dalam empat kelompok. Jumlah dan namanya
 * dipertahankan supaya item yang dibuat di salah satu versi tetap dikenali di
 * versi lain — `id` inilah yang tersimpan di dalam brankas.
 *
 * `warna` untuk ikon, `latar` untuk pelat tile. Keduanya nilai pastel yang
 * sudah dipakai versi web, bukan karangan baru.
 */
data class Jenis(
    val id: String,
    val nama: String,
    val warna: String,
    val latar: String,
    val kelompok: String,
    /** Jenis lama: hanya untuk item tersimpan, tidak ditawarkan saat membuat. */
    val lama: Boolean = false,
)

object Kategori {

    val semua: List<Jenis> = listOf(
        /* Umum */
        Jenis("login", "Login", "#2563EB", "#EFF6FF", "Umum"),
        Jenis("catatan", "Catatan", "#64748B", "#E2E8F0", "Umum"),
        Jenis("identitas", "Identitas", "#4F46E5", "#E0E7FF", "Umum"),
        Jenis("katasandi", "Kata sandi", "#0891B2", "#CFFAFE", "Umum"),

        /* Teknologi */
        Jenis("apikey", "API Key", "#9333EA", "#F3E8FF", "Teknologi"),
        Jenis("lisensi", "Software lisensi", "#0D9488", "#CCFBF1", "Teknologi"),
        Jenis("basisdata", "Basis data", "#4F46E5", "#E0E7FF", "Teknologi"),
        Jenis("server", "Server", "#475569", "#E2E8F0", "Teknologi"),
        Jenis("ssh", "Kunci SSH", "#B91C1C", "#FEE2E2", "Teknologi"),
        Jenis("wifi", "WiFi", "#0D9488", "#CCFBF1", "Teknologi"),

        /* Keuangan */
        Jenis("bank", "Akun bank", "#059669", "#D1FAE5", "Keuangan"),
        Jenis("kartu", "Kartu kredit", "#7C3AED", "#EDE9FE", "Keuangan"),
        Jenis("crypto", "Wallet crypto", "#EA580C", "#FFEDD5", "Keuangan"),

        /* Pribadi */
        Jenis("sim", "Surat izin mengemudi", "#0284C7", "#E0F2FE", "Pribadi"),
        Jenis("medis", "Rekam medis", "#DC2626", "#FEE2E2", "Pribadi"),
        Jenis("keanggotaan", "Keanggotaan", "#DB2777", "#FCE7F3", "Pribadi"),
        Jenis("paspor", "Paspor", "#1D4ED8", "#DBEAFE", "Pribadi"),
        Jenis("hadiah", "Program hadiah", "#D97706", "#FEF3C7", "Pribadi"),
        Jenis("ssn", "Nomor jaminan sosial", "#7C3AED", "#EDE9FE", "Pribadi"),

        /* Lama */
        Jenis("kontak", "Kontak", "#DB2777", "#FCE7F3", "Lama", lama = true),
        Jenis("alamat", "Alamat", "#D97706", "#FEF3C7", "Lama", lama = true),
        Jenis("passkey", "Passkey", "#2563EB", "#DBEAFE", "Lama", lama = true),
        Jenis("produk", "Kunci produk", "#0891B2", "#CFFAFE", "Lama", lama = true),
    )

    fun cari(id: String): Jenis? = semua.firstOrNull { it.id == id }

    fun nama(id: String): String = cari(id)?.nama ?: id

    /** Jenis yang boleh dipilih saat membuat item baru. */
    val baru: List<Jenis> = semua.filter { !it.lama }
}