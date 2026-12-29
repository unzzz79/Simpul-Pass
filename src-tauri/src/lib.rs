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

/// Jawaban antarmuka atas permintaan passkey dari peramban (desktop).
///
/// `id` adalah nomor permintaan dari peristiwa `passkey-minta`; `ok` true
/// berisi `respons` (JSON PublicKeyCredential siap dikirim ke situs).
#[tauri::command]
fn passkey_jawab(id: u64, ok: bool, respons: String, galat: String) -> Result<(), String> {
    crate::sambungan::jawab_passkey(id, ok, respons, galat)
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
    /*
     * Satu jendela saja (26 Des 2026).
     *
     * Ekstensi punya tombol "Buka aplikasi" yang menjalankan simpul.exe; dulu
     * setiap klik menghasilkan jendela baru dan hanya yang pertama memegang
     * jembatan, jadi jendela lain tampak kosong dan menjawab galat. Sekarang
     * proses kedua menyerahkan permintaan ke jendela yang sudah ada lalu
     * berhenti sebelum jendela apa pun dibuat.
     */
    #[cfg(desktop)]
    if crate::sambungan::alihkan_ke_instance_lama(baru) {
        return;
    }

    MINTA_BARU.store(baru, std::sync::atomic::Ordering::SeqCst);
    let mut bangun = tauri::Builder::default();
    /* Plugin updater hanya untuk desktop: di Android APK dipasang manual. */
    #[cfg(desktop)]
    {
        bangun = bangun.plugin(tauri_plugin_updater::Builder::new().build());
    }
    bangun
        /*
         * Izin kamera untuk pemindai QR 2FA.
         *
         * Tanpa ini WebView2 menjawab permintaan `getUserMedia` dengan tolak,
         * pratinjau kamera hitam dan tidak ada galat yang menjelaskan sebabnya.
         * Hanya kamera yang dibuka; mikrofon dan lokasi tetap ditolak.
         */
        .on_permission_request(|_jendela, jenis| match jenis {
            tauri::webview::PermissionKind::Camera => tauri::webview::PermissionResponse::Allow,
            _ => tauri::webview::PermissionResponse::Default,
        })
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

            // Menu klik-kanan bawaan WebView2 memuat "Save as..." yang menulis
            // seluruh isi layar menjadi HTML terbaca — termasuk judul item,
            // surel, catatan, dan kode 2FA yang sedang tampil. Di aplikasi
            // pengelola sandi itu tidak boleh ada.
            #[cfg(windows)]
            matikan_menu_bawaan(app.handle());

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
            siapkan_cadangan,
            siapkan_cadangan_berkas,
            hapus_vault,
            periksa_cadangan,
            pulihkan_cadangan,
            pratinjau_impor,
            jalankan_impor,
            pindahkan_impor,
            kode_2fa,
            passkey_buat,
            passkey_registrasi,
            passkey_asersi,
            passkey_jawab,
            tambah_lampiran,
            baca_lampiran,
            baca_lampiran_kecil,
            hapus_lampiran
        ])
        .run(tauri::generate_context!())
        .expect("gagal menjalankan SIMPUL");
}

/// Matikan menu klik-kanan bawaan WebView2 pada satu jendela.
///
/// Tipe COM-nya tidak diimpor: `controller()` mengembalikan tipe dari
/// dependensi Tauri sendiri, dan metodenya bisa dipanggil tanpa menyebut
/// crate-nya. Menambah `webview2-com` sebagai dependensi langsung membuat dua
/// salinan crate dengan fitur berbeda dan tautan gagal.
#[cfg(windows)]
pub(crate) fn matikan_menu_bawaan_jendela(jendela: &tauri::WebviewWindow) {
    use webview2_com::ContextMenuRequestedEventHandler;
    use webview2_com::Microsoft::Web::WebView2::Win32::ICoreWebView2_11;
    use windows_core::Interface;

    let _ = jendela.with_webview(|w| unsafe {
        let Ok(inti) = w.controller().CoreWebView2() else {
            return;
        };

        if let Ok(setelan) = inti.Settings() {
            let _ = setelan.SetAreDefaultContextMenusEnabled(false);
        }

        // Lapis kedua, dan yang benar-benar bekerja di mesin ini: sifat
        // `AreDefaultContextMenusEnabled` bisa terbaca `false` namun menu
        // Back/Refresh/Save as/Print tetap muncul. Peristiwa ini datang
        // sebelum menu digambar, jadi menu dibatalkan di sini.
        // Peristiwa ini baru ada di antarmuka ICoreWebView2_11, jadi
        // CoreWebView2 harus di-cast dulu.
        let Ok(inti11) = inti.cast::<ICoreWebView2_11>() else {
            return;
        };
        let mut token = 0i64;
        let penangan = ContextMenuRequestedEventHandler::create(Box::new(|_, args| {
            if let Some(args) = args {
                let _ = args.SetHandled(true);
            }
            Ok(())
        }));
        let _ = inti11.add_ContextMenuRequested(&penangan, &mut token);
    });
}

/// Pasang penutup menu bawaan pada setiap jendela aplikasi.
///
/// Dua sebab tidak cukup sekali pasang:
///   * jendela dari konfigurasi belum tentu siap saat `setup` berjalan;
///   * jendela pratinjau lampiran dibuat belakangan dan punya webview sendiri.
/// Karena itu utas ini memeriksa daftar jendela selama 30 detik dan memasang
/// penutup hanya pada label yang belum pernah ditangani.
///
/// Nilai setelan dibaca ulang sesudahnya dan ditulis ke
/// `%APPDATA%/SIMPUL/menu-klik-kanan.txt`, supaya bisa diperiksa dari luar
/// aplikasi - bukan sekadar "seharusnya sudah dimatikan".
#[cfg(windows)]
fn matikan_menu_bawaan(app: &tauri::AppHandle) {
    use std::collections::HashSet;
    use std::sync::{Arc, Mutex};

    let app = app.clone();
    std::thread::spawn(move || {
        let mut sudah: HashSet<String> = HashSet::new();

        for _ in 0..60 {
            std::thread::sleep(std::time::Duration::from_millis(500));
            for (label, jendela) in app.webview_windows() {
                if sudah.insert(label) {
                    matikan_menu_bawaan_jendela(&jendela);
                }
            }
        }

        let catatan: Arc<Mutex<String>> = Arc::new(Mutex::new(String::new()));
        let isi = Arc::clone(&catatan);

        if let Some(jendela) = app.get_webview_window("main") {
            let _ = jendela.with_webview(move |w| unsafe {
                let tulis = |teks: String| {
                    if let Ok(mut c) = isi.lock() {
                        *c = teks;
                    }
                };

                let Ok(inti) = w.controller().CoreWebView2() else {
                    tulis(String::from("CoreWebView2 tidak tersedia"));
                    return;
                };
                let Ok(setelan) = inti.Settings() else {
                    tulis(String::from("Settings tidak tersedia"));
                    return;
                };

                let mut nilai = Default::default();
                match setelan.AreDefaultContextMenusEnabled(&mut nilai) {
                    Ok(()) => tulis(format!("menu bawaan aktif: {}", nilai.as_bool())),
                    Err(e) => tulis(format!("gagal dibaca: {e}")),
                }
            });

            // `with_webview` menitipkan pekerjaan ke utas utama; hasilnya belum
            // tentu siap saat baris ini tercapai.
            let mut hasil = String::new();
            for _ in 0..60 {
                if let Ok(c) = catatan.lock() {
                    if !c.is_empty() {
                        hasil = c.clone();
                        break;
                    }
                }
                std::thread::sleep(std::time::Duration::from_millis(100));
            }

            let jumlah = sudah.len();
            if let Ok(dasar) = std::env::var("APPDATA") {
                let berkas = std::path::PathBuf::from(dasar)
                    .join("SIMPUL")
                    .join("menu-klik-kanan.txt");
                let _ = std::fs::write(berkas, format!("{hasil}\njendela ditangani: {jumlah}\n"));
            }
        }
    });
}
