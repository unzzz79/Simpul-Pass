//! SIMPUL — lapisan aplikasi.

use tauri::Manager;

pub mod perintah;
pub mod sambungan;
pub use perintah::*;

/// Titik masuk aplikasi. Dipakai oleh `main.rs` desktop dan oleh
/// `tauri::mobile_entry_point` saat dibangun untuk Android.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    run_dengan(false)
}

/// Apakah proses ini diminta langsung membuka formulir item baru.
///
/// Dipakai popup ekstensi: tombol + mengirim `--baru` ke aplikasi. Tanpa
/// argumen ini, pengguna harus menekan tombol Buat sendiri setelah jendela
/// terbuka — persis yang ingin dihindari.
static MINTA_BARU: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// Perintah satu kali: dipanggil antarmuka saat siap, lalu bendera direset.
#[tauri::command]
fn minta_buka_baru() -> bool {
    MINTA_BARU.swap(false, std::sync::atomic::Ordering::SeqCst)
}

/// Di mana brankas disimpan.
///
/// Desktop mempertahankan `%APPDATA%\SIMPULault.simpul` — kalau diganti ke
/// `app_data_dir()`, folder ikut berubah menjadi `%APPDATA%\id.simpul.app` dan
/// brankas yang sudah ada seolah hilang. Android tidak punya `%APPDATA%`,
/// jadi di sana dipakai folder milik aplikasi.
fn lokasi_vault(_app: &tauri::AppHandle) -> std::path::PathBuf {
    #[cfg(desktop)]
    {
        let dasar = std::env::var("APPDATA")
            .map(std::path::PathBuf::from)
            .unwrap_or_else(|_| std::path::PathBuf::from("."));
        dasar.join("SIMPUL").join("vault.simpul")
    }
    #[cfg(not(desktop))]
    {
        let dasar = _app
            .path()
            .app_data_dir()
            .unwrap_or_else(|_| std::path::PathBuf::from("."));
        dasar.join("vault.simpul")
    }
}

pub fn run_dengan(baru: bool) {
    MINTA_BARU.store(baru, std::sync::atomic::Ordering::SeqCst);
    tauri::Builder::default()
        .setup(|app| {
            /*
             * Lokasi brankas ditentukan di sini, bukan lewat `Default`.
             *
             * Di Android tidak ada variabel `%APPDATA%`, jadi `Default` jatuh
             * ke folder kerja proses — yang tidak bisa ditulis di Android.
             * `app_data_dir()` mengembalikan folder milik aplikasi sendiri di
             * setiap sistem.
             */
            let lokasi = lokasi_vault(app.handle());
            // Sisa `.tmp` dari penulisan yang terputus tidak pernah dipakai.
            perintah::bersihkan_sisa_sementara(&lokasi);
            app.manage(Kondisi::di(lokasi));

            // jembatan isi otomatis hanya ada di desktop: peramban ekstensi
            // memanggil proses lokal, sedangkan di ponsel tidak ada host-nya.
            #[cfg(desktop)]
            sambungan::mulai(app.handle().clone());

            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            minta_buka_baru,
            buka_tautan,
            simpan_lampiran,
            buka_pratinjau_lampiran,
            info_pratinjau,
            periksa_kunci,
            status_vault,
            buat_vault,
            buat_vault_frasa,
            pulihkan_vault,
            pulihkan_vault_ganti_kunci,
            buat_frasa,
            periksa_frasa,
            cocokkan_frasa,
            ganti_frasa,
            buka_vault,
            kunci_vault,
            daftar_item,
            tambah_item,
            daftar_brankas,
            buat_brankas,
            daftar_gaya_brankas,
            ubah_gaya_brankas,
            ubah_brankas,
            hapus_brankas,
            hitung_item_brankas,
            ubah_item,
            hapus_item,
            daftar_sampah,
            pulihkan_item,
            hapus_permanen,
            ganti_sandi,
            cadangkan_vault,
            hapus_vault,
            periksa_cadangan,
            pulihkan_cadangan,
            pratinjau_impor,
            jalankan_impor,
            pindahkan_impor,
            kode_2fa,
            tambah_lampiran,
            baca_lampiran,
            baca_lampiran_kecil,
            hapus_lampiran
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan SIMPUL");
}
