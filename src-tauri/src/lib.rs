//! SIMPUL — lapisan aplikasi.

pub mod perintah;
pub mod sambungan;
pub use perintah::*;

/// Titik masuk aplikasi. Dipakai oleh `main.rs` desktop dan oleh
/// `tauri::mobile_entry_point` saat dibangun untuk Android.
#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Kondisi::default())
        .setup(|app| {
            // jembatan isi otomatis: hanya hidup selama aplikasi berjalan
            sambungan::mulai(app.handle().clone());
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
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
            kode_2fa,
            tambah_lampiran,
            baca_lampiran,
            baca_lampiran_kecil,
            hapus_lampiran
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan SIMPUL");
}
