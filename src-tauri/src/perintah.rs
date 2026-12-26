//! Perintah Tauri dan state aplikasi.
//!
//! Dipisah dari `lib.rs` karena `#[tauri::command]` menaruh makro di akar
//! crate; kalau perintah ditulis di akar juga, namanya bentrok.
//!
//! Setiap perintah hanya membungkus satu fungsi `*_inti`. Fungsi inti itu
//! yang diuji di `tests/alur_vault.rs` — tanpa jendela, tanpa Tauri.

use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use vault_core::{totp, Item, Vault};

/// Folder tempat `vault.simpul` berada. Lampiran disimpan di subfolder
/// `lampiran/` di sebelahnya, bukan di dalam payload item.
fn dasar_lampiran(kondisi: &Kondisi) -> PathBuf {
    kondisi
        .lokasi
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| PathBuf::from("."))
}

/// Isi cadangan lengkap sebagai teks paket: vault + semua lampiran.
fn teks_paket(kondisi: &Kondisi) -> Result<String, String> {
    let vault_teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|e| format!("gagal membaca vault: {e}"))?;
    vault_core::paket::buat(&vault_teks, &dasar_lampiran(kondisi)).map_err(|e| e.to_string())
}

/// Pisahkan vault dari paket cadangan. Cadangan format lama (vault saja)
/// dikembalikan apa adanya dengan `None`.
fn pisah_paket(teks: &str) -> Result<(String, Option<vault_core::paket::Paket>), String> {
    match vault_core::paket::urai(teks).map_err(|e| e.to_string())? {
        Some(p) => Ok((p.vault.to_string(), Some(p))),
        None => Ok((teks.to_string(), None)),
    }
}

pub struct Kondisi {
    pub vault: Mutex<Option<Vault>>,
    pub lokasi: PathBuf,
}

impl Default for Kondisi {
    fn default() -> Self {
        let dasar = std::env::var("APPDATA")
            .map(PathBuf::from)
            .unwrap_or_else(|_| PathBuf::from("."));
        Kondisi::di(dasar.join("SIMPUL").join("vault.simpul"))
    }
}

impl Kondisi {
    pub fn di(lokasi: PathBuf) -> Self {
        Kondisi {
            vault: Mutex::new(None),
            lokasi,
        }
    }
}

/// Bentuk item yang dipakai UI. Nilai rahasia sudah didekripsi di sini;
/// UI yang bertanggung jawab menyembunyikannya.
#[derive(Serialize, Deserialize, Clone, Default)]
pub struct ItemUi {
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub kategori: String,
    #[serde(default)]
    pub judul: String,
    #[serde(default)]
    pub email: Option<String>,
    #[serde(default)]
    pub sandi: Option<String>,
    #[serde(default)]
    pub domain: Vec<String>,
    #[serde(default)]
    pub catatan: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    /// node otomatis; dari UI hanya dibaca, dihitung ulang Rust saat simpan
    #[serde(default)]
    pub nodes: Option<Vec<String>>,
    /// tautan buatan pemakai (judul item lain); disimpan apa adanya
    #[serde(default)]
    pub tautan: Option<Vec<String>>,
    #[serde(default)]
    pub totp: Option<String>,
    #[serde(default)]
    pub diubah: String,
    #[serde(default)]
    pub dibuat: String,
    #[serde(default)]
    pub ubah_kali: u32,
    #[serde(default)]
    pub semat: bool,
    /// 22 Des 2026: akun ini dikecualikan dari penilaian Monitor (blacklist).
    /// Disimpan sebagai `kecuali_monitor: true` di fields supaya berkas vault
    /// lama tetap terbaca tanpa migrasi.
    #[serde(default)]
    pub kecuali_monitor: bool,
    /// Nama brankas tempat item ini tinggal.
    #[serde(default)]
    pub brankas: String,
    /// Isian khusus per jenis item (SSID, nomor kartu, host SSH, dan seterusnya).
    #[serde(default)]
    pub tambahan: std::collections::BTreeMap<String, String>,
    /// Ikon khusus (data URL). Kosong = pakai favicon domain, lalu huruf pertama.
    #[serde(default)]
    pub ikon: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Status {
    pub ada_file: bool,
    pub terbuka: bool,
    pub lokasi: String,
    pub jumlah: usize,
    pub id_brankas: String,
    /// Tanggal frasa pemulihan terakhir (YYYY-MM-DD). Kosong = belum pernah.
    pub frasa_dibuat: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Kode2fa {
    pub kode: String,
    pub sisa: u64,
}

/* ---------- util ---------- */

fn hari_ini() -> String {
    let detik = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    tanggal_dari_detik(detik)
}

/// Waktu sekarang dalam ISO UTC (YYYY-MM-DDTHH:MM:SSZ).
///
/// Dipakai untuk cap waktu frasa pemulihan supaya pengaturan bisa
/// menampilkan jam:menit, bukan hanya tanggal (Kaka, 19 Des 2026).
fn waktu_ini() -> String {
    let detik = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    format!(
        "{}T{:02}:{:02}:{:02}Z",
        tanggal_dari_detik(detik),
        (detik % 86_400) / 3_600,
        (detik % 3_600) / 60,
        detik % 60
    )
}

pub fn tanggal_dari_detik(detik: u64) -> String {
    let hari = (detik / 86_400) as i64;
    // hari-sejak-epoch → tanggal kalender (Hinnant, civil_from_days)
    let z = hari + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}")
}

fn ke_item(ui: &ItemUi) -> Item {
    let mut fields = serde_json::Map::new();
    for (k, v) in [
        ("email", &ui.email),
        ("sandi", &ui.sandi),
        ("catatan", &ui.catatan),
        ("totp", &ui.totp),
    ] {
        if let Some(isi) = v {
            if !isi.is_empty() {
                fields.insert(k.to_string(), serde_json::Value::String(isi.clone()));
            }
        }
    }
    let hari = hari_ini();
    fields.insert(
        "diubah".into(),
        serde_json::Value::String(if ui.diubah.is_empty() {
            hari.clone()
        } else {
            ui.diubah.clone()
        }),
    );
    fields.insert(
        "dibuat".into(),
        serde_json::Value::String(if ui.dibuat.is_empty() {
            hari
        } else {
            ui.dibuat.clone()
        }),
    );
    fields.insert(
        "ubah_kali".into(),
        serde_json::Value::Number(ui.ubah_kali.into()),
    );
    fields.insert(
        "brankas".into(),
        serde_json::Value::String(ui.brankas.clone()),
    );
    if !ui.tambahan.is_empty() {
        let peta: serde_json::Map<String, serde_json::Value> = ui
            .tambahan
            .iter()
            .map(|(k, v)| (k.clone(), serde_json::Value::String(v.clone())))
            .collect();
        fields.insert("tambahan".into(), serde_json::Value::Object(peta));
    }
    if !ui.ikon.is_empty() {
        fields.insert("ikon".into(), serde_json::Value::String(ui.ikon.clone()));
    }
    if ui.semat {
        fields.insert("semat".into(), serde_json::Value::Bool(true));
    }
    if ui.kecuali_monitor {
        fields.insert(
            "kecuali_monitor".into(),
            serde_json::Value::Bool(true),
        );
    }

    Item {
        kategori: ui.kategori.clone(),
        judul: ui.judul.clone(),
        fields,
        tags: ui.tags.clone(),
        domains: ui.domain.clone(),
        nodes: ui.nodes.clone().unwrap_or_default(),
        tautan: ui.tautan.clone().unwrap_or_default(),
    }
}

/// Bentuk ItemUi dari item tersimpan. Dipakai modul lain yang perlu membaca
/// satu item penuh (mis. perbarui sandi dari halaman) tanpa menyalin logika
/// pemetaan field.
pub fn dari_item_publik(id: &str, item: &Item) -> ItemUi {
    dari_item(id, item)
}

fn dari_item(id: &str, item: &Item) -> ItemUi {
    let ambil = |k: &str| -> Option<String> {
        item.fields
            .get(k)
            .and_then(|v| v.as_str())
            .filter(|s| !s.is_empty())
            .map(|s| s.to_string())
    };
    ItemUi {
        id: id.to_string(),
        kategori: item.kategori.clone(),
        judul: item.judul.clone(),
        email: ambil("email"),
        sandi: ambil("sandi"),
        domain: item.domains.clone(),
        catatan: ambil("catatan"),
        totp: ambil("totp"),
        tags: item.tags.clone(),
        nodes: Some(item.nodes.clone()),
        tautan: Some(item.tautan.clone()),
        diubah: ambil("diubah").unwrap_or_default(),
        dibuat: ambil("dibuat")
            .or_else(|| ambil("diubah"))
            .unwrap_or_default(),
        ubah_kali: item
            .fields
            .get("ubah_kali")
            .and_then(|v| v.as_u64())
            .unwrap_or(0) as u32,
        semat: item
            .fields
            .get("semat")
            .and_then(|v| v.as_bool())
            .unwrap_or(false),
        kecuali_monitor: item
            .fields
            .get("kecuali_monitor")
            .and_then(|v| v.as_bool())
            .unwrap_or(false),
        brankas: ambil("brankas").unwrap_or_default(),
        tambahan: item
            .fields
            .get("tambahan")
            .and_then(|v| v.as_object())
            .map(|o| {
                o.iter()
                    .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_string())))
                    .collect()
            })
            .unwrap_or_default(),
        ikon: ambil("ikon").unwrap_or_default(),
    }
}

/// Tulis berkas dengan pola tulis-lalu-ganti-nama (atomic replace).
///
/// Kenapa tidak `std::fs::write` langsung: perintah itu memotong berkas tujuan
/// lebih dulu, jadi bila listrik mati atau aplikasi dibunuh di tengah penulisan,
/// isi vault tinggal separuh dan seluruh brankas hilang. Yang dipakai di sini:
/// tulis ke berkas sementara di folder yang sama, `sync_all` supaya byte benar-
/// benar sampai ke disk, baru `rename` menimpa berkas asli. `rename` di NTFS
/// bersifat atomik — pembaca melihat versi lama atau versi baru, tidak pernah
/// campuran.
///
/// `rename` di Windows bisa gagal sesaat bila antivirus atau indekser sedang
/// memegang berkas tujuan, jadi dicoba beberapa kali sebelum menyerah. Berkas
/// sementara selalu dibersihkan walau gagal.
fn tulis_aman(jalur: &std::path::Path, isi: &[u8]) -> Result<(), String> {
    use std::io::Write;

    if let Some(induk) = jalur.parent() {
        std::fs::create_dir_all(induk).map_err(|e| format!("gagal buat folder: {e}"))?;
    }

    let mut nama = jalur
        .file_name()
        .ok_or_else(|| "nama berkas tidak valid".to_string())?
        .to_os_string();
    nama.push(".tmp");
    let sementara = jalur.with_file_name(nama);

    let hasil = (|| -> Result<(), String> {
        let mut berkas = std::fs::File::create(&sementara)
            .map_err(|e| format!("gagal buat berkas sementara: {e}"))?;
        berkas
            .write_all(isi)
            .map_err(|e| format!("gagal tulis berkas sementara: {e}"))?;
        berkas
            .sync_all()
            .map_err(|e| format!("gagal sync ke disk: {e}"))?;
        drop(berkas);

        let mut galat = String::new();
        for percobaan in 0..5 {
            match std::fs::rename(&sementara, jalur) {
                Ok(()) => return Ok(()),
                Err(e) => {
                    galat = e.to_string();
                    if percobaan < 4 {
                        std::thread::sleep(std::time::Duration::from_millis(30));
                    }
                }
            }
        }
        Err(format!("gagal pindah berkas: {galat}"))
    })();

    if hasil.is_err() {
        let _ = std::fs::remove_file(&sementara);
    }
    hasil
}

/// Buang sisa berkas sementara dari penulisan yang terputus (listrik mati,
/// proses dibunuh). Isinya tidak pernah dipakai, dan kalau dibiarkan menumpuk
/// di folder brankas ia bisa membingungkan saat memeriksa berkas.
pub fn bersihkan_sisa_sementara(jalur: &std::path::Path) {
    if let Some(nama) = jalur.file_name() {
        let mut calon = nama.to_os_string();
        calon.push(".tmp");
        let sisa = jalur.with_file_name(calon);
        if sisa.exists() {
            let _ = std::fs::remove_file(sisa);
        }
    }
}

fn simpan(kondisi: &Kondisi, vault: &Vault) -> Result<(), String> {
    let teks = vault.to_json().map_err(|e| e.to_string())?;
    tulis_aman(&kondisi.lokasi, teks.as_bytes()).map_err(|e| format!("gagal menulis vault: {e}"))
}

fn status_dari(kondisi: &Kondisi) -> Status {
    let slot = kondisi.vault.lock().ok();
    let (isi, id) = match slot.as_ref().and_then(|v| v.as_ref()) {
        Some(v) => (Some(v.file.items.len()), v.id_vault()),
        None => (None, String::new()),
    };
    let tanggal_frasa = slot
        .as_ref()
        .and_then(|v| v.as_ref())
        .map(|v| v.tanggal_frasa().to_string())
        .unwrap_or_default();
    Status {
        ada_file: kondisi.lokasi.exists(),
        terbuka: isi.is_some(),
        lokasi: kondisi.lokasi.display().to_string(),
        jumlah: isi.unwrap_or(0),
        id_brankas: id,
        frasa_dibuat: tanggal_frasa,
    }
}

/* ---------- inti (tanpa Tauri, bisa diuji) ---------- */

pub fn status_inti(kondisi: &Kondisi) -> Status {
    status_dari(kondisi)
}

/// Hasil membuat brankas: status + frasa pemulihan yang WAJIB ditunjukkan
/// sekali ke pemakai. Frasa tidak disimpan di mana pun.
#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct HasilBuat {
    pub status: Status,
    pub frasa: String,
}

pub fn buat_inti(kondisi: &Kondisi, password: &str) -> Result<Status, String> {
    buat_inti_frasa(kondisi, password, 12).map(|h| h.status)
}

/// Buat brankas sekaligus frasa pemulihan `jumlah_kata` (12 atau 24).
pub fn buat_inti_frasa(
    kondisi: &Kondisi,
    password: &str,
    jumlah_kata: usize,
) -> Result<HasilBuat, String> {
    if kondisi.lokasi.exists() {
        return Err("vault sudah ada di perangkat ini".into());
    }
    let frasa = vault_core::frasa::buat(jumlah_kata).map_err(|e| e.to_string())?;
    let mut vault = Vault::create(password, Some(&frasa)).map_err(|e| e.to_string())?;
    let waktu = waktu_ini();
    vault.set_tanggal_frasa(&waktu);
    simpan(kondisi, &vault)?;
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(HasilBuat {
        status: status_dari(kondisi),
        frasa,
    })
}

/// Buka brankas memakai frasa pemulihan, bukan kata sandi.
pub fn pulihkan_inti(kondisi: &Kondisi, frasa: &str) -> Result<Status, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    let vault =
        Vault::pulihkan(file, frasa).map_err(|_| "frasa pemulihan tidak cocok".to_string())?;
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
}

/// Pulihkan dengan frasa **dan** pasang kunci master baru sekaligus.
///
/// Tanpa ini, pengguna yang lupa kunci master hanya bisa melihat isi brankas
/// sekali, lalu terkunci lagi pada pembukaan berikutnya.
pub fn pulihkan_ganti_inti(
    kondisi: &Kondisi,
    frasa: &str,
    kunci_baru: &str,
) -> Result<Status, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    let mut vault =
        Vault::pulihkan(file, frasa).map_err(|_| "frasa pemulihan tidak cocok".to_string())?;
    vault
        .set_password_setelah_pulihkan(kunci_baru)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, &vault)?;
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
}

/// Buat frasa pemulihan baru tanpa menyentuh brankas sama sekali.
pub fn frasa_baru_inti(jumlah_kata: usize) -> Result<String, String> {
    vault_core::frasa::buat(jumlah_kata).map_err(|e| e.to_string())
}

/// Ganti frasa pemulihan brankas yang sedang terbuka.
pub fn ganti_frasa_inti(kondisi: &Kondisi, frasa: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    let waktu = waktu_ini();
    vault
        .set_pemulihan(frasa, &waktu)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, vault)
}

/// Periksa frasa tanpa membuka apa pun — untuk menandai kata yang salah.
pub fn periksa_frasa_inti(frasa: &str) -> Result<Vec<String>, String> {
    vault_core::frasa::periksa(frasa).map_err(|e| e.to_string())
}

/// Cocokkan frasa dengan brankas di perangkat: benar-benar bisa membuka?
///
/// Berbeda dari `periksa_frasa` yang hanya memeriksa ejaan kata. Perintah ini
/// menurunkan kunci dan mencoba membuka bungkus pemulihan — tanpa membuka
/// brankas atau mengubah isinya.
pub fn cocokkan_frasa_inti(kondisi: &Kondisi, frasa: &str) -> Result<bool, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    match Vault::pulihkan(file, frasa) {
        Ok(_) => Ok(true),
        Err(_) => Err("frasa pemulihan tidak cocok".to_string()),
    }
}

pub fn buka_inti(kondisi: &Kondisi, password: &str) -> Result<Status, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    let mut vault = Vault::unlock(file, password).map_err(|e| e.to_string())?;
    // lampiran bentuk lama (data URL di dalam item) dipindah ke berkas terpisah
    let dasar = dasar_lampiran(kondisi);
    if vault.migrasi_lampiran(&dasar).unwrap_or(0) > 0 {
        simpan(kondisi, &vault)?;
    }
    // item lama (sebelum fitur node ada) ikut dihitung sekali di sini
    if vault.perbarui_node().unwrap_or(0) > 0 {
        simpan(kondisi, &vault)?;
    }
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
}

/// Periksa apakah kunci master benar, tanpa mengubah brankas yang sedang terbuka.
///
/// Dipakai sebelum menyalin frasa pemulihan dompet: membuka vault sementara
/// lalu membuangnya lagi, jadi status terbuka/terkunci tidak berubah.
pub fn periksa_kunci_inti(kondisi: &Kondisi, password: &str) -> Result<bool, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    Ok(Vault::unlock(file, password).is_ok())
}

pub fn kunci_inti(kondisi: &Kondisi) -> Result<(), String> {
    // Drop pada Vault men-zeroize kunci.
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = None;
    Ok(())
}

pub fn daftar_inti(kondisi: &Kondisi) -> Result<Vec<ItemUi>, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let semua = vault.all_items().map_err(|e| e.to_string())?;
    Ok(semua.iter().map(|(id, item)| dari_item(id, item)).collect())
}

pub fn tambah_inti(kondisi: &Kondisi, item: ItemUi) -> Result<String, String> {
    if item.judul.trim().is_empty() {
        return Err("judul tidak boleh kosong".into());
    }
    if item.brankas.trim().is_empty() {
        return Err("pilih brankas dulu — buat brankas kalau belum ada".into());
    }
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault
        .add_brankas(&item.brankas)
        .or_else(|e| {
            // brankas yang sudah ada bukan kesalahan di sini
            if e.to_string().contains("sudah ada") {
                Ok(())
            } else {
                Err(e)
            }
        })
        .map_err(|e| e.to_string())?;
    let mut item = item;
    item.diubah = hari_ini();
    item.dibuat = item.diubah.clone();
    let id = vault.add_item(&ke_item(&item)).map_err(|e| e.to_string())?;
    // node otomatis dihitung ulang supaya item baru langsung punya penanda
    let _ = vault.perbarui_node();
    simpan(kondisi, vault)?;
    Ok(id)
}

pub fn ubah_inti(kondisi: &Kondisi, id: &str, item: ItemUi) -> Result<(), String> {
    if item.judul.trim().is_empty() {
        return Err("judul tidak boleh kosong".into());
    }
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;

    // tanggal dibuat dan jumlah perubahan tidak boleh diubah dari UI
    let lama = vault.get_item(id).map_err(|e| e.to_string())?;
    let dibuat = lama
        .fields
        .get("dibuat")
        .and_then(|v| v.as_str())
        .unwrap_or_default()
        .to_string();
    let kali = lama
        .fields
        .get("ubah_kali")
        .and_then(|v| v.as_u64())
        .unwrap_or(0);

    let mut item = item;
    item.dibuat = if dibuat.is_empty() {
        hari_ini()
    } else {
        dibuat
    };
    item.diubah = hari_ini();
    item.ubah_kali = (kali + 1) as u32;

    vault
        .update_item(id, &ke_item(&item))
        .map_err(|e| e.to_string())?;
    let _ = vault.perbarui_node();
    simpan(kondisi, vault)
}

/// Pindahkan item ke Sampah (bukan hapus permanen).
pub fn hapus_inti(kondisi: &Kondisi, id: &str) -> Result<(), String> {
    buang_inti(kondisi, id)
}

pub fn buang_inti(kondisi: &Kondisi, id: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    let hari = hari_ini();
    vault.buang_item(id, &hari).map_err(|e| e.to_string())?;
    let _ = vault.perbarui_node();
    simpan(kondisi, vault)
}

pub fn ambil_dari_sampah_inti(kondisi: &Kondisi, id: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault.pulihkan_item(id).map_err(|e| e.to_string())?;
    let _ = vault.perbarui_node();
    simpan(kondisi, vault)
}

pub fn hapus_permanen_inti(kondisi: &Kondisi, id: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    // berkas lampiran ikut dibuang, bukan hanya metadatanya
    if let Ok(item) = vault.get_item(id) {
        vault.hapus_lampiran_item(&dasar_lampiran(kondisi), &item);
    }
    vault.hapus_permanen(id).map_err(|e| e.to_string())?;
    let _ = vault.perbarui_node();
    simpan(kondisi, vault)
}

/// Satu baris di layar Sampah.
#[derive(Serialize, Deserialize, Clone)]
pub struct ItemSampah {
    pub item: ItemUi,
    pub dibuang: String,
}

pub fn sampah_inti(kondisi: &Kondisi) -> Result<Vec<ItemSampah>, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let isi = vault.sampah_items().map_err(|e| e.to_string())?;
    Ok(isi
        .into_iter()
        .map(|(id, item, dibuang)| ItemSampah {
            item: dari_item(&id, &item),
            dibuang,
        })
        .collect())
}

pub fn ganti_inti(kondisi: &Kondisi, lama: &str, baru: &str) -> Result<(), String> {
    if baru.trim().len() < 10 {
        return Err("kata sandi baru minimal 10 karakter".into());
    }
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault
        .change_password(lama, baru)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, vault)
}

/// Salin berkas vault ke folder Dokumen sebagai cadangan bertanggal.
pub fn cadangkan_inti(kondisi: &Kondisi) -> Result<String, String> {
    if !kondisi.lokasi.exists() {
        return Err("belum ada vault untuk dicadangkan".into());
    }
    let dasar = std::env::var("USERPROFILE")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."));
    let folder = dasar.join("Documents");
    std::fs::create_dir_all(&folder).map_err(|e| format!("gagal buat folder: {e}"))?;

    let hari = hari_ini();
    let tujuan = folder.join(format!("SIMPUL-cadangan-{hari}.simpul"));
    // satu paket: vault + semua lampiran (Kaka, 21 Des 2026)
    let teks = teks_paket(kondisi)?;
    std::fs::write(&tujuan, teks.as_bytes()).map_err(|e| format!("gagal menulis: {e}"))?;
    Ok(tujuan.display().to_string())
}

/// Isi brankas (base64) + nama berkas cadangan untuk jembatan Android.
///
/// Di Android Rust tidak bisa menulis ke folder publik; jembatan Kotlin
/// (`SimpulCadangan`) yang menyimpannya ke Download lewat MediaStore.
#[derive(Serialize)]
pub struct CadanganSiap {
    pub nama: String,
    pub isi: String,
}

pub fn siapkan_cadangan_inti(kondisi: &Kondisi) -> Result<CadanganSiap, String> {
    if !kondisi.lokasi.exists() {
        return Err("belum ada vault untuk dicadangkan".into());
    }
    let teks = teks_paket(kondisi)?;
    Ok(CadanganSiap {
        nama: format!("SIMPUL-cadangan-{}.simpul", hari_ini()),
        isi: ke_base64(teks.as_bytes()),
    })
}

/// Hapus vault dari disk. Kunci di memori ikut dilepas.
pub fn hapus_vault_inti(kondisi: &Kondisi) -> Result<(), String> {
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = None;
    if kondisi.lokasi.exists() {
        std::fs::remove_file(&kondisi.lokasi).map_err(|e| format!("gagal menghapus: {e}"))?;
    }
    Ok(())
}

pub fn kode_inti(seed: &str) -> Result<Kode2fa, String> {
    let detik = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);
    let kode = totp::hitung(seed, detik, 6).map_err(|e| e.to_string())?;
    Ok(Kode2fa {
        kode,
        sisa: totp::sisa(detik),
    })
}

/* ---------- perintah Tauri ---------- */

#[tauri::command]
pub fn status_vault(kondisi: tauri::State<Kondisi>) -> Status {
    status_inti(&kondisi)
}

#[tauri::command]
pub fn buat_vault(kondisi: tauri::State<Kondisi>, password: String) -> Result<Status, String> {
    buat_inti(&kondisi, &password)
}

#[tauri::command]
pub fn buat_vault_frasa(
    kondisi: tauri::State<Kondisi>,
    password: String,
    jumlah_kata: Option<usize>,
) -> Result<HasilBuat, String> {
    buat_inti_frasa(&kondisi, &password, jumlah_kata.unwrap_or(12))
}

#[tauri::command]
pub fn cocokkan_frasa(kondisi: tauri::State<Kondisi>, frasa: String) -> Result<bool, String> {
    cocokkan_frasa_inti(&kondisi, &frasa)
}

#[tauri::command]
pub fn pulihkan_vault_ganti_kunci(
    kondisi: tauri::State<Kondisi>,
    frasa: String,
    kunci_baru: String,
) -> Result<Status, String> {
    pulihkan_ganti_inti(&kondisi, &frasa, &kunci_baru)
}

#[tauri::command]
pub fn pulihkan_vault(kondisi: tauri::State<Kondisi>, frasa: String) -> Result<Status, String> {
    pulihkan_inti(&kondisi, &frasa)
}

#[tauri::command]
pub fn buat_frasa(jumlah_kata: Option<usize>) -> Result<String, String> {
    frasa_baru_inti(jumlah_kata.unwrap_or(12))
}

#[tauri::command]
pub fn periksa_frasa(frasa: String) -> Result<Vec<String>, String> {
    periksa_frasa_inti(&frasa)
}

#[tauri::command]
pub fn ganti_frasa(kondisi: tauri::State<Kondisi>, frasa: String) -> Result<(), String> {
    ganti_frasa_inti(&kondisi, &frasa)
}

#[tauri::command]
pub fn periksa_kunci(kondisi: tauri::State<Kondisi>, password: String) -> Result<bool, String> {
    periksa_kunci_inti(&kondisi, &password)
}

#[tauri::command]
pub fn buka_vault(kondisi: tauri::State<Kondisi>, password: String) -> Result<Status, String> {
    buka_inti(&kondisi, &password)
}

#[tauri::command]
pub fn kunci_vault(kondisi: tauri::State<Kondisi>) -> Result<(), String> {
    kunci_inti(&kondisi)
}

#[tauri::command]
pub fn daftar_item(kondisi: tauri::State<Kondisi>) -> Result<Vec<ItemUi>, String> {
    daftar_inti(&kondisi)
}

#[tauri::command]
pub fn tambah_item(kondisi: tauri::State<Kondisi>, item: ItemUi) -> Result<String, String> {
    tambah_inti(&kondisi, item)
}

pub fn brankas_inti(kondisi: &Kondisi) -> Result<Vec<String>, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    Ok(vault.brankas_list())
}

pub fn buat_brankas_inti(kondisi: &Kondisi, nama: &str) -> Result<Vec<String>, String> {
    buat_brankas_gaya_inti(kondisi, nama, None, None)
}

/// Buat brankas sekaligus memasang rupa (ikon + warna) bila dikirim.
pub fn buat_brankas_gaya_inti(
    kondisi: &Kondisi,
    nama: &str,
    ikon: Option<String>,
    warna: Option<String>,
) -> Result<Vec<String>, String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault.add_brankas(nama).map_err(|e| e.to_string())?;
    if let (Some(i), Some(w)) = (ikon, warna) {
        vault
            .set_gaya(nama.trim(), &i, &w)
            .map_err(|e| e.to_string())?;
    }
    simpan(kondisi, vault)?;
    Ok(vault.brankas_list())
}

/// Berapa item yang masih berada di dalam satu brankas.
pub fn jumlah_item_brankas_inti(kondisi: &Kondisi, nama: &str) -> Result<usize, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let semua = vault.all_items().map_err(|e| e.to_string())?;
    Ok(semua
        .iter()
        .filter(|(_, it)| it.fields.get("brankas").and_then(|v| v.as_str()) == Some(nama))
        .count())
}

/// Ubah nama/ikon/warna brankas. Item di dalamnya ikut dipindahkan namanya.
pub fn ubah_brankas_inti(
    kondisi: &Kondisi,
    lama: &str,
    baru: &str,
    ikon: &str,
    warna: &str,
) -> Result<Vec<String>, String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;

    let bersih = baru.trim();
    // nama berubah → pindahkan setiap item yang menunjuk brankas lama
    if bersih != lama {
        let semua = vault.all_items().map_err(|e| e.to_string())?;
        for (id, mut item) in semua {
            let sekarang = item
                .fields
                .get("brankas")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string();
            if sekarang == lama {
                item.fields.insert(
                    "brankas".into(),
                    serde_json::Value::String(bersih.to_string()),
                );
                vault.update_item(&id, &item).map_err(|e| e.to_string())?;
            }
        }
    }

    vault
        .rename_brankas(lama, bersih)
        .map_err(|e| e.to_string())?;
    vault
        .set_gaya(bersih, ikon, warna)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, vault)?;
    Ok(vault.brankas_list())
}

/// Hapus brankas. Ditolak kalau masih berisi item — supaya tidak ada yang hilang diam-diam.
pub fn hapus_brankas_inti(kondisi: &Kondisi, nama: &str) -> Result<Vec<String>, String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;

    let semua = vault.all_items().map_err(|e| e.to_string())?;
    let isi = semua
        .iter()
        .filter(|(_, it)| it.fields.get("brankas").and_then(|v| v.as_str()) == Some(nama))
        .count();
    if isi > 0 {
        return Err(format!(
            "brankas masih berisi {isi} item — pindahkan atau hapus item itu dulu"
        ));
    }

    vault.hapus_brankas(nama).map_err(|e| e.to_string())?;
    simpan(kondisi, vault)?;
    Ok(vault.brankas_list())
}

/// Peta gaya brankas: nama → { ikon, warna }.
pub fn gaya_brankas_inti(
    kondisi: &Kondisi,
) -> Result<std::collections::BTreeMap<String, vault_core::vault::Gaya>, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    Ok(vault.gaya_brankas())
}

/// Ganti rupa brankas yang sudah ada.
pub fn ubah_gaya_inti(
    kondisi: &Kondisi,
    nama: &str,
    ikon: &str,
    warna: &str,
) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault
        .set_gaya(nama, ikon, warna)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, vault)
}

#[tauri::command]
pub fn daftar_brankas(kondisi: tauri::State<Kondisi>) -> Result<Vec<String>, String> {
    brankas_inti(&kondisi)
}

#[tauri::command]
pub fn buat_brankas(
    kondisi: tauri::State<Kondisi>,
    nama: String,
    ikon: Option<String>,
    warna: Option<String>,
) -> Result<Vec<String>, String> {
    buat_brankas_gaya_inti(&kondisi, &nama, ikon, warna)
}

#[tauri::command]
pub fn daftar_gaya_brankas(
    kondisi: tauri::State<Kondisi>,
) -> Result<std::collections::BTreeMap<String, vault_core::vault::Gaya>, String> {
    gaya_brankas_inti(&kondisi)
}

#[tauri::command]
pub fn ubah_brankas(
    kondisi: tauri::State<Kondisi>,
    lama: String,
    baru: String,
    ikon: String,
    warna: String,
) -> Result<Vec<String>, String> {
    ubah_brankas_inti(&kondisi, &lama, &baru, &ikon, &warna)
}

#[tauri::command]
pub fn hapus_brankas(kondisi: tauri::State<Kondisi>, nama: String) -> Result<Vec<String>, String> {
    hapus_brankas_inti(&kondisi, &nama)
}

#[tauri::command]
pub fn hitung_item_brankas(kondisi: tauri::State<Kondisi>, nama: String) -> Result<usize, String> {
    jumlah_item_brankas_inti(&kondisi, &nama)
}

#[tauri::command]
pub fn ubah_gaya_brankas(
    kondisi: tauri::State<Kondisi>,
    nama: String,
    ikon: String,
    warna: String,
) -> Result<(), String> {
    ubah_gaya_inti(&kondisi, &nama, &ikon, &warna)
}

#[tauri::command]
pub fn ubah_item(kondisi: tauri::State<Kondisi>, id: String, item: ItemUi) -> Result<(), String> {
    ubah_inti(&kondisi, &id, item)
}

#[tauri::command]
pub fn hapus_item(kondisi: tauri::State<Kondisi>, id: String) -> Result<(), String> {
    hapus_inti(&kondisi, &id)
}

#[tauri::command]
pub fn daftar_sampah(kondisi: tauri::State<Kondisi>) -> Result<Vec<ItemSampah>, String> {
    sampah_inti(&kondisi)
}

#[tauri::command]
pub fn pulihkan_item(kondisi: tauri::State<Kondisi>, id: String) -> Result<(), String> {
    ambil_dari_sampah_inti(&kondisi, &id)
}

#[tauri::command]
pub fn hapus_permanen(kondisi: tauri::State<Kondisi>, id: String) -> Result<(), String> {
    hapus_permanen_inti(&kondisi, &id)
}

#[tauri::command]
pub fn ganti_sandi(
    kondisi: tauri::State<Kondisi>,
    lama: String,
    baru: String,
) -> Result<(), String> {
    ganti_inti(&kondisi, &lama, &baru)
}

#[tauri::command]
pub fn cadangkan_vault(kondisi: tauri::State<Kondisi>) -> Result<String, String> {
    cadangkan_inti(&kondisi)
}

#[tauri::command]
pub fn siapkan_cadangan(kondisi: tauri::State<Kondisi>) -> Result<CadanganSiap, String> {
    siapkan_cadangan_inti(&kondisi)
}

/// Tulis paket cadangan ke berkas sementara milik aplikasi.
///
/// Dipakai Android: jembatan Kotlin menyalin berkas ini ke Download lewat
/// MediaStore, jadi isi besar (lampiran foto) tidak perlu lewat base64/JS.
pub fn siapkan_cadangan_berkas_inti(
    kondisi: &Kondisi,
    folder: &std::path::Path,
) -> Result<CadanganBerkasSiap, String> {
    if !kondisi.lokasi.exists() {
        return Err("belum ada vault untuk dicadangkan".into());
    }
    let nama = format!("SIMPUL-cadangan-{}.simpul", hari_ini());
    let teks = teks_paket(kondisi)?;
    std::fs::create_dir_all(folder)
        .map_err(|e| format!("gagal membuat folder sementara: {e}"))?;
    let jalur = folder.join(&nama);
    std::fs::write(&jalur, teks.as_bytes()).map_err(|e| format!("gagal menulis: {e}"))?;
    Ok(CadanganBerkasSiap {
        nama,
        path: jalur.display().to_string(),
    })
}

#[derive(Serialize)]
pub struct CadanganBerkasSiap {
    pub nama: String,
    pub path: String,
}

#[tauri::command]
pub fn siapkan_cadangan_berkas(
    app: tauri::AppHandle,
    kondisi: tauri::State<Kondisi>,
) -> Result<CadanganBerkasSiap, String> {
    use tauri::Manager as _;
    let folder = app
        .path()
        .app_cache_dir()
        .map_err(|e| format!("folder sementara tidak tersedia: {e}"))?;
    siapkan_cadangan_berkas_inti(&kondisi, &folder)
}

#[tauri::command]
pub fn hapus_vault(kondisi: tauri::State<Kondisi>) -> Result<(), String> {
    hapus_vault_inti(&kondisi)
}

/* ---------- impor dari peramban ---------- */

#[derive(Serialize, Deserialize, Clone)]
pub struct BarisPratinjau {
    pub indeks: usize,
    pub judul: String,
    pub pengguna: String,
    /// username terpisah saat surel juga ada
    #[serde(default)]
    pub nama_pengguna: String,
    pub domain: Vec<String>,
    pub ada_totp: bool,
    pub duplikat: bool,
    /// judul + akun sama, TETAPI isinya beda (sandi/totp/catatan/domain beda).
    /// Dulu baris seperti ini ikut dibuang (13 baris Proton hilang); sekarang
    /// ditawarkan untuk digabung, bukan di-skip (Kaka, 25 Des 2026).
    #[serde(default)]
    pub duplikat_beda: bool,
    /// kategori tujuan (login, kartu, identitas, catatan)
    pub kategori: String,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct PratinjauImpor {
    pub kolom: Vec<String>,
    pub baris: Vec<BarisPratinjau>,
    pub dilewati: usize,
    pub duplikat: usize,
    /// baris yang judul+akunnya sudah ada tetapi isinya beda (siap digabung)
    #[serde(default)]
    pub duplikat_beda: usize,
}

#[derive(Serialize, Deserialize, Clone)]
pub struct HasilImpor {
    pub masuk: usize,
    /// baris yang menyatu ke item yang sudah ada (judul+akun sama, isi beda)
    #[serde(default)]
    pub digabung: usize,
    pub dilewati: usize,
}

/// Item di brankas yang judul + penggunanya sama, bila ada.
fn cari_sama<'a>(semua: &'a [(String, vault_core::Item)], judul: &str, pengguna: &str) -> Option<&'a Item> {
    semua
        .iter()
        .find(|(_, it)| {
            let j = it.judul.eq_ignore_ascii_case(judul);
            let u = it
                .fields
                .get("email")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .eq_ignore_ascii_case(pengguna);
            j && u
        })
        .map(|(_, it)| it)
}


/// Apakah dua himpunan domain menunjuk situs yang sama (sama persis, atau
/// salah satu induk dari yang lain). Dipakai untuk memutuskan baris kembar
/// boleh DIGABUNG: passkey "🔑 PassKey" milik pixiv dan notion tidak boleh
/// disatukan hanya karena judul+akunnya sama — itu dua situs berbeda.
fn domain_terkait(a: &[String], b: &[String]) -> bool {
    if a.is_empty() || b.is_empty() {
        return true;
    }
    let inti = |d: &str| -> String {
        let mut h = d.trim().to_lowercase();
        h = h.replace("https://", "").replace("http://", "");
        h.split('/').next().unwrap_or("").to_string()
    };
    a.iter().any(|x| {
        let x = inti(x);
        b.iter().any(|y| {
            let y = inti(y);
            !x.is_empty() && !y.is_empty() && (x == y || x.ends_with(&format!(".{y}")) || y.ends_with(&format!(".{x}")))
        })
    })
}

/// Boleh digabung ke item yang ada? Situs harus terkait dan sandi tidak
/// bentrok — dua sandi berbeda untuk judul+akun sama adalah dua kredensial
/// (mis. akun yang sandinya pernah diganti), keduanya harus tersimpan, jadi
/// baris itu dibuat sebagai item baru, bukan digabung.
fn boleh_gabung(sandi_item: &str, b: &vault_core::impor::BarisImpor) -> bool {
    b.sandi.is_empty() || sandi_item.is_empty() || sandi_item == b.sandi
}

/// Apakah isi baris CSV sama dengan item yang sudah ada (sandi, totp, catatan,
/// domain, tambahan). Judul+akun sama tetapi isi beda = bukan duplikat asli —
/// dulu baris seperti ini ikut terbuang dan datanya hilang.
fn isi_sama(it: &Item, b: &vault_core::impor::BarisImpor) -> bool {
    let ambil = |k: &str| -> String {
        it.fields
            .get(k)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    if ambil("sandi") != b.sandi || ambil("totp") != b.totp || ambil("catatan") != b.catatan {
        return false;
    }
    if it.domains != b.domain {
        return false;
    }
    /* tambahan: bandingkan semua kunci yang ada di salah satu sisi */
    let tambahan_item: std::collections::BTreeMap<String, String> = it
        .fields
        .get("tambahan")
        .and_then(|v| v.as_object())
        .map(|o| {
            o.iter()
                .filter_map(|(k, v)| v.as_str().map(|s| (k.clone(), s.to_string())))
                .collect()
        })
        .unwrap_or_default();
    for (k, v) in &b.tambahan {
        if tambahan_item.get(k).map(String::as_str) != Some(v.as_str()) {
            return false;
        }
    }
    for k in tambahan_item.keys() {
        if !b.tambahan.contains_key(k) {
            return false;
        }
    }
    true
}

pub fn pratinjau_impor_inti(kondisi: &Kondisi, teks: &str) -> Result<PratinjauImpor, String> {
    let baca = vault_core::impor::baca(teks).map_err(|e| e.to_string())?;
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let semua = vault.all_items().unwrap_or_default();

    let mut duplikat = 0;
    let mut duplikat_beda = 0;
    /*
     * Baris di dalam BERKAS yang sama juga bisa kembar (judul+akun sama).
     * Dulu baris kedua langsung dianggap duplikat dan isinya hilang; sekarang
     * bandingkan isinya dengan baris pertama: sama persis -> duplikat, beda ->
     * ditandai siap digabung.
     */
    let mut sudah: Vec<(String, String, &vault_core::impor::BarisImpor)> = Vec::new();
    let baris = baca
        .baris
        .iter()
        .enumerate()
        .map(|(i, b)| {
            let kunci = (b.judul.to_lowercase(), b.pengguna.to_lowercase());
            let mut d_dalam_berkas = false;
            let mut beda_dalam_berkas = false;
            let mut awal_domain: Vec<String> = Vec::new();
            let mut awal_sandi = String::new();
            if let Some((_, _, awal)) = sudah
                .iter()
                .find(|(j, u, _)| *j == kunci.0 && *u == kunci.1)
            {
                awal_domain = awal.domain.clone();
                awal_sandi = awal.sandi.clone();
                if vault_core::impor::isi_sama_baris(awal, b) {
                    /* isi sama persis -> duplikat asli */
                    d_dalam_berkas = true;
                } else if domain_terkait(&awal.domain, &b.domain) {
                    /* judul+akun sama, situs sama, isi beda -> gabung */
                    beda_dalam_berkas = true;
                }
                /* selain itu: situs berbeda -> biarkan jadi item baru */
            } else {
                sudah.push((kunci.0.clone(), kunci.1.clone(), b));
            }
            /*
             * Dua jenis "sudah ada":
             *  - isi SAMA persis -> duplikat asli, dilewati (tidak dicentang)
             *  - judul+akun sama tetapi isi BEDA -> ditawarkan untuk DIGABUNG
             *    (dicentang seperti baris baru; saat impor, isinya menyatu ke
             *    item yang ada). Dulu jenis ini ikut dibuang dan datanya
             *    hilang — 13 baris Proton (Kaka, 25 Des 2026).
             */
            let sama = cari_sama(&semua, &b.judul, &b.pengguna);
            let (d, beda) = match sama {
                Some(it) if isi_sama(it, b) => (true, false),
                /* judul+akun sama tapi beda SITUS (passkey pixiv vs notion),
                   atau sandi bentrok: bukan duplikat — biarkan jadi item baru. */
                Some(it)
                    if !domain_terkait(&it.domains, &b.domain)
                        || !boleh_gabung(
                            it.fields.get("sandi").and_then(|v| v.as_str()).unwrap_or_default(),
                            b,
                        ) =>
                {
                    (false, false)
                }
                Some(_) => (false, true),
                None => {
                    if beda_dalam_berkas
                        && (!domain_terkait(&awal_domain, &b.domain) || !boleh_gabung(&awal_sandi, b))
                    {
                        (false, false)
                    } else {
                        (d_dalam_berkas, beda_dalam_berkas)
                    }
                }
            };
            if d {
                duplikat += 1;
            }
            if beda {
                duplikat_beda += 1;
            }
            BarisPratinjau {
                indeks: i,
                judul: b.judul.clone(),
                pengguna: b.pengguna.clone(),
                nama_pengguna: b.nama_pengguna.clone(),
                domain: b.domain.clone(),
                ada_totp: !b.totp.is_empty(),
                duplikat: d,
                duplikat_beda: beda,
                kategori: b.kategori.clone(),
            }
        })
        .collect();

    Ok(PratinjauImpor {
        kolom: baca.kolom,
        baris,
        dilewati: baca.dilewati,
        duplikat,
        duplikat_beda,
    })
}

/// Isi tambahan baris CSV menjadi peta ItemUi: tambahan.csv + username
/// terpisah (kolom username saat email juga ada), masing-masing hanya diisi
/// bila belum ada dari CSV.
fn tambahan_baris(b: &vault_core::impor::BarisImpor) -> std::collections::BTreeMap<String, String> {
    let mut t = b.tambahan.clone();
    if !b.nama_pengguna.is_empty() && !b.surel.is_empty() {
        t.entry("pengguna".to_string())
            .or_insert_with(|| b.nama_pengguna.clone());
    }
    t
}

/// Gabungkan baris CSV ke item yang sudah ada (judul+akun sama, isi beda).
/// Yang diisi hanya bagian yang KOSONG di item; isi lama tidak ditimpa.
/// Catatan yang beda disambung; domain digabung; tanggal diambil yang lebih
/// lama (dibuat) dan lebih baru (diubah). Mengembalikan true bila ada
/// perubahan.
fn gabung_item(it: &mut Item, b: &vault_core::impor::BarisImpor) -> bool {
    let mut berubah = false;
    let ambil = |it: &Item, k: &str| -> String {
        it.fields
            .get(k)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    let tulis = |it: &mut Item, k: &str, v: &str| {
        it.fields
            .insert(k.to_string(), serde_json::Value::String(v.to_string()));
    };

    for (kunci, nilai) in [("sandi", &b.sandi), ("totp", &b.totp)] {
        if !nilai.is_empty() && ambil(it, kunci).is_empty() {
            tulis(it, kunci, nilai);
            berubah = true;
        }
    }
    if !b.catatan.is_empty() {
        let lama = ambil(it, "catatan");
        if lama.is_empty() {
            tulis(it, "catatan", &b.catatan);
            berubah = true;
        } else if lama != b.catatan && !lama.contains(&b.catatan) && !b.catatan.contains(&lama) {
            tulis(it, "catatan", &format!("{lama}\n\n{}", b.catatan));
            berubah = true;
        }
    }
    for d in &b.domain {
        if !it.domains.iter().any(|x| x.eq_ignore_ascii_case(d)) {
            it.domains.push(d.clone());
            berubah = true;
        }
    }
    /* tambahan: kunci yang belum ada atau masih kosong */
    let t = tambahan_baris(b);
    if !t.is_empty() {
        let mut peta = it
            .fields
            .get("tambahan")
            .and_then(|v| v.as_object())
            .cloned()
            .unwrap_or_default();
        let mut ubah = false;
        for (k, v) in t {
            let kosong = peta
                .get(&k)
                .and_then(|x| x.as_str())
                .map(|x| x.trim().is_empty())
                .unwrap_or(true);
            if kosong && !v.trim().is_empty() {
                peta.insert(k, serde_json::Value::String(v));
                ubah = true;
            }
        }
        if ubah {
            it.fields.insert(
                "tambahan".to_string(),
                serde_json::Value::Object(peta),
            );
            berubah = true;
        }
    }
    /* tanggal: dibuat ambil yang paling awal, diubah yang paling akhir */
    for (kunci, arah_awal) in [("dibuat", true), ("diubah", false)] {
        let baru = if kunci == "dibuat" { &b.dibuat } else { &b.diubah };
        if baru.is_empty() {
            continue;
        }
        let lama = ambil(it, kunci);
        if lama.is_empty() || (arah_awal && baru.as_str() < lama.as_str()) || (!arah_awal && baru.as_str() > lama.as_str()) {
            tulis(it, kunci, baru);
            berubah = true;
        }
    }
    /* brankas asal bila item belum punya */
    if !b.brankas.trim().is_empty() && ambil(it, "brankas").is_empty() {
        tulis(it, "brankas", b.brankas.trim());
        berubah = true;
    }
    berubah
}

/// Impor baris CSV peramban.
///
/// Kategori mengikuti kolom `type` berkas: login, kartu, identitas, atau
/// catatan. Bila berkas punya kolom `vault` (Proton), brankas dibuat otomatis
/// dengan nama itu dan item langsung masuk ke dalamnya; berkas tanpa kolom
/// vault tetap masuk tanpa brankas seperti sebelumnya.
///
/// Baris yang judul+akunnya sudah ada TETAPI isinya beda tidak lagi dibuang:
/// isinya digabung ke item yang ada (`digabung` di hasil). Yang benar-benar
/// sama persis dilewati.
pub fn jalankan_impor_inti(
    kondisi: &Kondisi,
    teks: &str,
    pilih: &[usize],
) -> Result<HasilImpor, String> {
    let baca = vault_core::impor::baca(teks).map_err(|e| e.to_string())?;
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;

    let hari = hari_ini();
    let mut masuk = 0;
    let mut digabung = 0;
    let mut dilewati = 0;

    for indeks in pilih {
        let Some(b) = baca.baris.get(*indeks) else {
            dilewati += 1;
            continue;
        };

        /* sudah ada di brankas? (judul + pengguna) */
        let ada = vault
            .all_items()
            .unwrap_or_default()
            .into_iter()
            .find(|(_, it)| {
                it.judul.eq_ignore_ascii_case(&b.judul)
                    && it
                        .fields
                        .get("email")
                        .and_then(|v| v.as_str())
                        .unwrap_or_default()
                        .eq_ignore_ascii_case(&b.pengguna)
                    /* situs beda (passkey pixiv vs notion) atau sandi bentrok
                       = item lain, bukan bahan gabung */
                    && domain_terkait(&it.domains, &b.domain)
                    && boleh_gabung(
                        it.fields.get("sandi").and_then(|v| v.as_str()).unwrap_or_default(),
                        b,
                    )
            });

        if let Some((id, mut it)) = ada {
            if isi_sama(&it, b) {
                dilewati += 1;
                continue;
            }
            if gabung_item(&mut it, b) {
                vault.update_item(&id, &it).map_err(|e| e.to_string())?;
                digabung += 1;
            } else {
                dilewati += 1;
            }
            continue;
        }

        let tambahan = tambahan_baris(b);

        // Brankas asal (kolom vault): buat bila belum ada. Nama kembar tanpa
        // beda huruf besar/kecil diabaikan — item tetap masuk ke brankas yang
        // sudah ada.
        if !b.brankas.trim().is_empty()
            && !vault
                .meta
                .brankas
                .iter()
                .any(|x| x.eq_ignore_ascii_case(b.brankas.trim()))
        {
            let _ = vault.add_brankas(b.brankas.trim());
        }

        let ui = ItemUi {
            id: String::new(),
            kategori: if b.kategori.is_empty() {
                "login".into()
            } else {
                b.kategori.clone()
            },
            judul: b.judul.clone(),
            email: if b.pengguna.is_empty() {
                None
            } else {
                Some(b.pengguna.clone())
            },
            sandi: if b.sandi.is_empty() {
                None
            } else {
                Some(b.sandi.clone())
            },
            domain: b.domain.clone(),
            catatan: if b.catatan.is_empty() {
                None
            } else {
                Some(b.catatan.clone())
            },
            tags: vec!["impor".to_string()],
            nodes: None,
            tautan: None,
            totp: if b.totp.is_empty() {
                None
            } else {
                Some(b.totp.clone())
            },
            diubah: if b.diubah.is_empty() {
                hari.clone()
            } else {
                b.diubah.clone()
            },
            dibuat: if b.dibuat.is_empty() {
                hari.clone()
            } else {
                b.dibuat.clone()
            },
            ubah_kali: 0,
            semat: false,
            kecuali_monitor: false,
            brankas: b.brankas.trim().to_string(),
            tambahan,
            ikon: String::new(),
        };

        vault.add_item(&ke_item(&ui)).map_err(|e| e.to_string())?;
        masuk += 1;
    }

    simpan(kondisi, vault)?;
    Ok(HasilImpor {
        masuk,
        digabung,
        dilewati,
    })
}

/* ---------- rapikan brankas item impor lama ---------- */

/// Ringkasan pemindahan item impor lama ke brankas asalnya.
#[derive(Serialize, Deserialize, Clone, Default)]
pub struct RingkasPindah {
    pub total: usize,
    pub cocok: usize,
    pub tidak_cocok: usize,
    pub per_brankas: Vec<(String, usize)>,
    pub contoh_tidak: Vec<String>,
    pub uji: bool,
}

/// Pindahkan item lama (bertanda tag "impor" dan brankasnya masih kosong) ke
/// brankas asal menurut berkas CSV-nya. Logika pencocokan ada di
/// `vault_core::pindah` supaya bisa diuji tanpa UI.
///
/// `uji = true` hanya menghitung; tidak ada yang ditulis ke disk.
pub fn pindahkan_impor_inti(
    kondisi: &Kondisi,
    teks: &str,
    uji: bool,
) -> Result<RingkasPindah, String> {
    let baca = vault_core::impor::baca(teks).map_err(|e| e.to_string())?;
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;

    let ringkas = if uji {
        vault_core::pindah::rencana(vault, &baca.baris).map_err(|e| e.to_string())?
    } else {
        vault_core::pindah::jalankan(vault, &baca.baris).map_err(|e| e.to_string())?
    };

    if !uji {
        simpan(kondisi, vault)?;
    }

    Ok(RingkasPindah {
        total: ringkas.total,
        cocok: ringkas.cocok,
        tidak_cocok: ringkas.tidak_cocok,
        per_brankas: ringkas.per_brankas,
        contoh_tidak: ringkas.contoh_tidak,
        uji,
    })
}

#[tauri::command]
pub fn pindahkan_impor(
    kondisi: tauri::State<Kondisi>,
    teks: String,
    uji: bool,
) -> Result<RingkasPindah, String> {
    pindahkan_impor_inti(&kondisi, &teks, uji)
}

/* ---------- pulihkan dari cadangan ---------- */

#[derive(Serialize, Deserialize, Clone)]
pub struct InfoCadangan {
    pub format: String,
    pub versi: u32,
    pub jumlah: usize,
    pub ada_pemulihan: bool,
    /// Jumlah berkas lampiran di dalam paket (0 untuk cadangan format lama).
    #[serde(default)]
    pub lampiran: usize,
}

/// Baca amplop cadangan tanpa membuka isinya.
pub fn periksa_cadangan_inti(teks: &str) -> Result<InfoCadangan, String> {
    let (vault_teks, paket) = pisah_paket(teks)?;
    let file = Vault::from_json(&vault_teks).map_err(|e| e.to_string())?;
    if file.format != "simpul-vault" {
        return Err("berkas ini bukan cadangan SIMPUL".into());
    }
    Ok(InfoCadangan {
        format: file.format,
        versi: file.version,
        jumlah: file.items.len(),
        ada_pemulihan: file.pemulihan.is_some(),
        lampiran: paket.map(|p| p.jumlah_lampiran()).unwrap_or(0),
    })
}

/// Ganti brankas sekarang dengan isi cadangan.
///
/// Berkas lama TIDAK dihapus: disalin ke `vault.simpul.sebelum-pulih` supaya
/// keliru pilih berkas masih bisa dibatalkan.
pub fn pulihkan_cadangan_inti(
    kondisi: &Kondisi,
    teks: &str,
    password: &str,
) -> Result<Status, String> {
    let (vault_teks, paket) = pisah_paket(teks)?;
    let file = Vault::from_json(&vault_teks).map_err(|e| e.to_string())?;
    let vault = Vault::unlock(file, password).map_err(|e| e.to_string())?;

    // buktikan isinya bisa dibaca sebelum menimpa berkas yang ada
    vault.all_items().map_err(|e| e.to_string())?;

    let cadangan_lama = kondisi.lokasi.with_extension("simpul.sebelum-pulih");
    if kondisi.lokasi.exists() {
        std::fs::copy(&kondisi.lokasi, &cadangan_lama)
            .map_err(|e| format!("gagal menyimpan berkas lama: {e}"))?;
    }

    simpan(kondisi, &vault)?;

    // lampiran dari paket ikut dipulihkan (Kaka, 21 Des 2026).
    // Folder lama dipindah ke lampiran.sebelum-pulih supaya bisa dibatalkan.
    if let Some(paket) = paket {
        if paket.jumlah_lampiran() > 0 {
            let dasar = dasar_lampiran(kondisi);
            let lama = dasar.join("lampiran");
            if lama.exists() {
                let simpan_lama = dasar.join("lampiran.sebelum-pulih");
                if simpan_lama.exists() {
                    let _ = std::fs::remove_dir_all(&simpan_lama);
                }
                let _ = std::fs::rename(&lama, &simpan_lama);
            }
            vault_core::paket::tulis_lampiran(&paket, &dasar).map_err(|e| e.to_string())?;
        }
    }

    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
}

#[tauri::command]
pub fn periksa_cadangan(teks: String) -> Result<InfoCadangan, String> {
    periksa_cadangan_inti(&teks)
}

#[tauri::command]
pub fn pulihkan_cadangan(
    kondisi: tauri::State<Kondisi>,
    teks: String,
    password: String,
) -> Result<Status, String> {
    pulihkan_cadangan_inti(&kondisi, &teks, &password)
}

#[tauri::command]
pub fn pratinjau_impor(
    kondisi: tauri::State<Kondisi>,
    teks: String,
) -> Result<PratinjauImpor, String> {
    pratinjau_impor_inti(&kondisi, &teks)
}

#[tauri::command]
pub fn jalankan_impor(
    kondisi: tauri::State<Kondisi>,
    teks: String,
    pilih: Vec<usize>,
) -> Result<HasilImpor, String> {
    jalankan_impor_inti(&kondisi, &teks, &pilih)
}

#[tauri::command]
pub fn kode_2fa(seed: String) -> Result<Kode2fa, String> {
    kode_inti(&seed)
}

/// Passkey (WebAuthn): buat kredensial ES256 baru dari permintaan situs.
/// Mengembalikan JSON `vault_core::passkey::Passkey` — pemanggil (JS) menyimpannya
/// di `Item.tambahan["passkey"]` di dalam vault yang sudah terenkripsi.
#[tauri::command]
pub fn passkey_buat(opsi: serde_json::Value) -> Result<String, String> {
    let o = vault_core::passkey::OpsiBuat {
        rp_id: opsi["rp_id"].as_str().unwrap_or("").to_string(),
        rp_nama: opsi["rp_nama"].as_str().unwrap_or("").to_string(),
        user_id: opsi["user_id"].as_str().unwrap_or("").to_string(),
        nama_pengguna: opsi["nama_pengguna"].as_str().unwrap_or("").to_string(),
        nama_tampil: opsi["nama_tampil"].as_str().unwrap_or("").to_string(),
        cadangan: opsi["cadangan"].as_bool().unwrap_or(false),
        hari: opsi["hari"].as_str().unwrap_or("").to_string(),
        perangkat: opsi["perangkat"].as_str().unwrap_or("").to_string(),
        dibuat_pada: opsi["dibuat_pada"].as_str().unwrap_or("").to_string(),
    };
    let pk = vault_core::passkey::buat(&o).map_err(|e| e.to_string())?;
    serde_json::to_string(&pk).map_err(|e| e.to_string())
}

/// Passkey: jawaban pendaftaran (`webauthn.create`) untuk clientDataJSON yang
/// diberikan pemanggil. Tidak mengubah kredensial.
#[tauri::command]
pub fn passkey_registrasi(passkey: String, client_data_json: String) -> Result<String, String> {
    let pk: vault_core::passkey::Passkey =
        serde_json::from_str(&passkey).map_err(|e| e.to_string())?;
    vault_core::passkey::respons_registrasi(&pk, &client_data_json).map_err(|e| e.to_string())
}

/// Passkey: jawaban login (`webauthn.get`). Mengembalikan `{respons, passkey}`
/// — `passkey` adalah JSON kredensial yang sudah naik signCount-nya, wajib
/// disimpan balik oleh pemanggil.
#[tauri::command]
pub fn passkey_asersi(
    passkey: String,
    client_data_json: String,
    client_data_hash: Option<String>,
) -> Result<serde_json::Value, String> {
    use base64::{engine::general_purpose::URL_SAFE_NO_PAD as B64, Engine};
    let mut pk: vault_core::passkey::Passkey =
        serde_json::from_str(&passkey).map_err(|e| e.to_string())?;
    let hash = match client_data_hash.as_deref() {
        Some(h) if !h.is_empty() => {
            Some(B64.decode(h).map_err(|_| "clientDataHash bukan base64url".to_string())?)
        }
        _ => None,
    };
    let respons = vault_core::passkey::respons_asersi_hash(&mut pk, &client_data_json, hash.as_deref())
        .map_err(|e| e.to_string())?;
    Ok(serde_json::json!({
        "respons": respons,
        "passkey": serde_json::to_string(&pk).map_err(|e| e.to_string())?,
    }))
}

/// Buka tautan http/https di peramban bawaan sistem.
///
/// Sengaja hanya menerima http dan https: perintah ini dipanggil dari data
/// yang tersimpan di vault, dan skema lain (file:, javascript:, dsb) bisa
/// dipakai untuk menjalankan hal yang tidak diinginkan.
#[tauri::command]
pub fn buka_tautan(url: String) -> Result<(), String> {
    let bersih = url.trim();
    if !(bersih.starts_with("http://") || bersih.starts_with("https://")) {
        return Err("hanya tautan http dan https yang dibuka".into());
    }
    if bersih.chars().any(|c| c.is_control() || c.is_whitespace()) {
        return Err("tautan mengandung karakter tidak sah".into());
    }
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("rundll32.exe")
            .arg("url.dll,FileProtocolHandler")
            .arg(bersih)
            .spawn()
            .map_err(|e| format!("gagal membuka peramban: {e}"))?;
        return Ok(());
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open")
            .arg(bersih)
            .spawn()
            .map_err(|e| format!("gagal membuka peramban: {e}"))?;
        return Ok(());
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open")
            .arg(bersih)
            .spawn()
            .map_err(|e| format!("gagal membuka peramban: {e}"))?;
        return Ok(());
    }
    #[allow(unreachable_code)]
    Err("sistem tidak didukung".into())
}

// ------------------------------------------------------------------
// Lampiran
// ------------------------------------------------------------------
//
// Isi lampiran tidak lagi ikut di dalam payload item. Tiap berkas disegel
// sendiri di `<folder vault>/lampiran/<id>.enc`; item hanya menyimpan metadata.
// UI tetap bekerja dengan data URL supaya unduhan dan pratinjau tidak perlu
// format baru: data URL dibuat saat dibaca, tidak pernah disimpan.

fn ke_base64(isi: &[u8]) -> String {
    use base64::engine::general_purpose::STANDARD as B64;
    use base64::Engine as _;
    B64.encode(isi)
}

pub fn tambah_lampiran_inti(
    kondisi: &Kondisi,
    item_id: &str,
    nama: &str,
    data_url: &str,
    kecil_url: Option<&str>,
) -> Result<vault_core::LampiranMeta, String> {
    let (tipe, isi) = vault_core::lampiran::urai_data_url(data_url).map_err(|e| e.to_string())?;
    let kecil = match kecil_url {
        Some(u) => Some(
            vault_core::lampiran::urai_data_url(u)
                .map_err(|e| e.to_string())?
                .1,
        ),
        None => None,
    };
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault
        .simpan_lampiran(
            &dasar_lampiran(kondisi),
            item_id,
            nama,
            &tipe,
            &isi,
            kecil.as_deref(),
        )
        .map_err(|e| e.to_string())
}

pub fn baca_lampiran_inti(kondisi: &Kondisi, id: &str) -> Result<String, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let isi = vault
        .baca_lampiran(&dasar_lampiran(kondisi), id)
        .map_err(|e| e.to_string())?;
    // base64 saja, tanpa awalan data:. Tipe berkas diambil dari metadata item —
    // menebak dari isi membuat berkas teks terbaca sebagai octet-stream dan
    // pratinjau menampilkan data URL mentah.
    Ok(ke_base64(&isi))
}

pub fn baca_lampiran_kecil_inti(kondisi: &Kondisi, id: &str) -> Result<String, String> {
    let slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_ref().ok_or("vault terkunci")?;
    let isi = vault
        .baca_kecil(&dasar_lampiran(kondisi), id)
        .map_err(|e| e.to_string())?;
    Ok(ke_base64(&isi))
}

pub fn hapus_lampiran_inti(kondisi: &Kondisi, item_id: &str, id: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault
        .hapus_lampiran(&dasar_lampiran(kondisi), item_id, id)
        .map_err(|e| e.to_string())?;
    simpan(kondisi, vault)
}

#[tauri::command]
pub fn tambah_lampiran(
    kondisi: tauri::State<Kondisi>,
    item_id: String,
    nama: String,
    data_url: String,
    kecil_url: Option<String>,
) -> Result<vault_core::LampiranMeta, String> {
    tambah_lampiran_inti(&kondisi, &item_id, &nama, &data_url, kecil_url.as_deref())
}

#[tauri::command]
pub fn baca_lampiran(kondisi: tauri::State<Kondisi>, id: String) -> Result<String, String> {
    baca_lampiran_inti(&kondisi, &id)
}

#[tauri::command]
pub fn baca_lampiran_kecil(kondisi: tauri::State<Kondisi>, id: String) -> Result<String, String> {
    baca_lampiran_kecil_inti(&kondisi, &id)
}

#[tauri::command]
pub fn hapus_lampiran(
    kondisi: tauri::State<Kondisi>,
    item_id: String,
    id: String,
) -> Result<(), String> {
    hapus_lampiran_inti(&kondisi, &item_id, &id)
}

/// Simpan lampiran ke folder Unduhan, kembalikan jalur lengkapnya.
///
/// Kenapa tidak lewat `<a download>` seperti di peramban: jendela Tauri
/// memakai skema `tauri://` yang tidak punya mesin unduh. Membuat anchor
/// `href="data:..."` lalu `.click()` tidak melakukan apa pun — tombolnya
/// tampak bekerja, tetapi berkas tidak pernah tertulis.
///
/// Tujuan folder Unduhan (bukan dialog simpan) mengikuti perilaku peramban:
/// klik unduh langsung menaruh berkas di sana. Nama bentrok diberi akhiran
/// (1), (2), ... seperti peramban.
#[tauri::command]
pub fn simpan_lampiran(nama: String, isi_b64: String) -> Result<String, String> {
    use base64::Engine as _;

    let isi = base64::engine::general_purpose::STANDARD
        .decode(isi_b64.as_bytes())
        .map_err(|e| format!("isi berkas rusak: {e}"))?;

    // nama dari item bisa berisi pemisah jalur; ambil bagian akhirnya saja
    let nama = nama
        .rsplit(['\\', '/'])
        .next()
        .unwrap_or("lampiran")
        .trim()
        .to_string();
    let nama = if nama.is_empty() || nama == "." || nama == ".." {
        "lampiran".to_string()
    } else {
        nama
    };

    let unduhan = std::env::var("USERPROFILE")
        .map(std::path::PathBuf::from)
        .map_err(|_| "folder pengguna tidak diketahui".to_string())?
        .join("Downloads");
    std::fs::create_dir_all(&unduhan)
        .map_err(|e| format!("folder Unduhan tidak bisa dibuat: {e}"))?;

    // hindari menimpa: "berkas.txt" -> "berkas (1).txt"
    let jalur = {
        let calon = unduhan.join(&nama);
        if !calon.exists() {
            calon
        } else {
            let (dasar, akhiran) = match nama.rsplit_once('.') {
                Some((d, a)) if !d.is_empty() => (d.to_string(), format!(".{a}")),
                _ => (nama.clone(), String::new()),
            };
            let mut n = 1u32;
            loop {
                let calon = unduhan.join(format!("{dasar} ({n}){akhiran}"));
                if !calon.exists() {
                    break calon;
                }
                n += 1;
                if n > 999 {
                    return Err("terlalu banyak berkas dengan nama sama".into());
                }
            }
        }
    };

    tulis_aman(&jalur, &isi).map_err(|e| format!("gagal menulis berkas: {e}"))?;
    Ok(jalur.to_string_lossy().to_string())
}

/// Isi permintaan pratinjau per jendela.
///
/// Disimpan di state Rust, bukan ditanam lewat `initialization_script` atau
/// query string: keduanya terbukti tidak sampai (jendela memuat App biasa,
/// lalu `WebviewUrl::App` membuang query dan berakhir di about:blank).
/// Jendela pratinjau memanggil `info_pratinjau` saat mount — jalur invoke
/// sudah terbukti bekerja untuk seluruh aplikasi.
static PRATINJAU: std::sync::Mutex<Vec<(String, String, String, String)>> =
    std::sync::Mutex::new(Vec::new());

/// Buka lampiran di jendela terpisah yang bisa dipindah ke mana saja.
///
/// Jendela WAJIB dibuat di main thread.
///
/// Membangun jendela langsung dari badan perintah berjalan di thread runtime,
/// dan di Windows hasilnya jendela yang muncul dengan judul benar tetapi
/// **isinya `about:blank`** — WebView2-nya tidak pernah memuat halaman dan
/// tidak ada skrip yang berjalan (terbukti saat diuji: `info_pratinjau` hanya
/// tercatat untuk label `main`, tidak pernah untuk label pratinjau).
/// `run_on_main_thread` memindahkannya ke thread yang memiliki message loop.
#[tauri::command]
pub async fn buka_pratinjau_lampiran(
    app: tauri::AppHandle,
    id: String,
    nama: String,
    tipe: String,
) -> Result<(), String> {
    use tauri::Manager as _;

    let label = format!(
        "pratinjau-{}",
        id.chars()
            .map(|c| if c.is_ascii_alphanumeric() { c } else { '-' })
            .collect::<String>()
    );

    // satu jendela per lampiran: kalau sudah terbuka, fokuskan saja
    if let Some(ada) = app.get_webview_window(&label) {
        let _ = ada.set_focus();
        return Ok(());
    }

    if let Ok(mut daftar) = PRATINJAU.lock() {
        daftar.retain(|(l, _, _, _)| l != &label);
        daftar.push((label.clone(), id, nama.clone(), tipe));
    }

    let (kirim, terima) = std::sync::mpsc::channel::<Result<(), String>>();
    let app_utas = app.clone();
    let label_utas = label.clone();
    let judul = format!("{nama} — SIMPUL");

    app.run_on_main_thread(move || {
        let hasil = tauri::WebviewWindowBuilder::new(
            &app_utas,
            &label_utas,
            tauri::WebviewUrl::App("index.html".into()),
        )
        .title(judul)
        .inner_size(760.0, 600.0)
        .min_inner_size(320.0, 240.0)
        .resizable(true)
        .build()
        .map(|jendela| {
            // Jendela pratinjau punya webview sendiri, dan webview itu tidak
            // ikut mendapat penutup menu klik-kanan yang dipasang di jendela
            // utama. Tanpa baris ini, klik kanan di pratinjau lampiran masih
            // memunculkan "Save as" yang menulis isi layar jadi berkas terbaca.
            #[cfg(windows)]
            crate::matikan_menu_bawaan_jendela(&jendela);
            #[cfg(not(windows))]
            let _ = jendela;
        })
        .map_err(|e| format!("jendela pratinjau gagal dibuka: {e}"));

        let _ = kirim.send(hasil);
    })
    .map_err(|e| format!("gagal menjadwalkan jendela: {e}"))?;

    match terima.recv() {
        Ok(hasil) => hasil,
        Err(_) => Err("jendela pratinjau tidak pernah dibuat".into()),
    }
}

/// Lampiran mana yang harus ditampilkan jendela ini.
///
/// `jendela` diisi otomatis oleh Tauri dengan label jendela pemanggil, jadi
/// satu perintah bisa melayani banyak jendela pratinjau sekaligus.
#[derive(serde::Serialize)]
pub struct InfoPratinjau {
    pub id: String,
    pub nama: String,
    pub tipe: String,
}

#[tauri::command]
pub fn info_pratinjau(jendela: tauri::WebviewWindow) -> Option<InfoPratinjau> {
    let label = jendela.label().to_string();
    let daftar = PRATINJAU.lock().ok()?;
    let (_, id, nama, tipe) = daftar.iter().find(|(l, _, _, _)| l == &label)?;
    Some(InfoPratinjau {
        id: id.clone(),
        nama: nama.clone(),
        tipe: tipe.clone(),
    })
}

#[cfg(test)]
mod tes_tulis_aman {
    use super::tulis_aman;

    fn folder_uji(nama: &str) -> std::path::PathBuf {
        let unik = std::time::SystemTime::now()
            .duration_since(std::time::UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let d = std::env::temp_dir().join(format!("simpul-tulis-{nama}-{unik}"));
        std::fs::create_dir_all(&d).unwrap();
        d
    }

    /// Tidak boleh ada berkas `.tmp` tertinggal setelah penulisan berhasil.
    /// Kalau tertinggal, folder brankas akan penuh sampah dan `to_json` berikutnya
    /// bisa salah membaca.
    #[test]
    fn tidak_meninggalkan_berkas_sementara() {
        let d = folder_uji("bersih");
        let jalur = d.join("vault.simpul");
        tulis_aman(&jalur, b"isi pertama").unwrap();
        tulis_aman(&jalur, b"isi kedua").unwrap();

        assert_eq!(std::fs::read(&jalur).unwrap(), b"isi kedua");
        let tmp: Vec<_> = std::fs::read_dir(&d)
            .unwrap()
            .filter_map(|e| e.ok())
            .map(|e| e.file_name().to_string_lossy().to_string())
            .filter(|n| n.contains(".tmp"))
            .collect();
        assert!(tmp.is_empty(), "berkas sementara tertinggal: {tmp:?}");
    }

    /// Saat penggantian nama gagal, isi lama WAJIB utuh dan berkas sementara
    /// dibersihkan. Inilah inti janji "tidak pernah setengah jadi".
    #[test]
    fn gagal_ganti_nama_tidak_merusak_isi_lama() {
        let d = folder_uji("gagal");
        let jalur = d.join("vault.simpul");
        tulis_aman(&jalur, b"isi lama utuh").unwrap();

        // Halangi `rename`: tujuan dibuat sebagai folder, sehingga rename ke
        // sana selalu gagal di Windows maupun POSIX.
        let penghalang = d.join("tujuan");
        let jalur_salah = penghalang.join("vault.simpul");
        std::fs::create_dir_all(&jalur_salah).unwrap();
        assert!(tulis_aman(&jalur_salah, b"isi baru").is_err());

        assert_eq!(std::fs::read(&jalur).unwrap(), b"isi lama utuh");
        let sisa: Vec<_> = std::fs::read_dir(&penghalang)
            .unwrap()
            .filter_map(|e| e.ok())
            .map(|e| e.file_name().to_string_lossy().to_string())
            .filter(|n| n.contains(".tmp"))
            .collect();
        assert!(sisa.is_empty(), "berkas sementara tertinggal: {sisa:?}");
    }
}
