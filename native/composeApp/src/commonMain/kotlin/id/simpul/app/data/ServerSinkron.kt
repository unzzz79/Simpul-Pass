package id.simpul.app.data

/**
 * Server sinkronisasi yang berjalan di perangkat ini.
 *
 * Desktop menjadi tuan rumah: aplikasi menyalakan server kecil di jaringan
 * rumah (atau jaringan Tailscale), lalu perangkat lain menarik dan mengirim
 * perubahan. Tidak ada data yang keluar dari jaringan pribadi pemilik.
 */
interface ServerSinkron {

    /** Benar bila server sedang menyala. */
    val menyala: Boolean

    /** Kode enam angka yang harus dimasukkan di perangkat lain. */
    val kodePasangan: String

    /** Alamat yang bisa dibuka dari perangkat lain, mis. `http://192.168.1.33:8787`. */
    val alamat: List<String>

    /** Nyalakan server pada port tertentu. */
    fun mulai(port: Int = 8787)

    fun hentikan()

    /** Dipanggil server setiap ada perangkat yang meminta daftar item. */
    fun setSumberItem(sumber: () -> List<Item>)

    /** Penanda hapus yang ikut dikirim ke perangkat lain. */
    fun setSumberHapus(sumber: () -> List<JejakHapus>)

    /** Dipanggil server saat perangkat lain mengirim item; hasilnya item yang sudah digabung. */
    fun setPenampungItem(penampung: (List<Item>, List<JejakHapus>) -> List<Item>)
}

/** Membuat server sinkron sesuai platform. */
expect fun serverSinkron(): ServerSinkron