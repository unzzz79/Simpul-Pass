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
    #[serde(default)]
    pub totp: Option<String>,
    #[serde(default)]
    pub diubah: String,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Status {
    pub ada_file: bool,
    pub terbuka: bool,
    pub lokasi: String,
    pub jumlah: usize,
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
    fields.insert(
        "diubah".into(),
        serde_json::Value::String(if ui.diubah.is_empty() {
            hari_ini()
        } else {
            ui.diubah.clone()
        }),
    );

    Item {
        kategori: ui.kategori.clone(),
        judul: ui.judul.clone(),
        fields,
        tags: ui.tags.clone(),
        domains: ui.domain.clone(),
    }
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
        diubah: ambil("diubah").unwrap_or_default(),
    }
}

fn simpan(kondisi: &Kondisi, vault: &Vault) -> Result<(), String> {
    let teks = vault.to_json().map_err(|e| e.to_string())?;
    if let Some(induk) = kondisi.lokasi.parent() {
        std::fs::create_dir_all(induk).map_err(|e| format!("gagal buat folder: {e}"))?;
    }
    std::fs::write(&kondisi.lokasi, teks).map_err(|e| format!("gagal menulis vault: {e}"))
}

fn status_dari(kondisi: &Kondisi) -> Status {
    let isi = kondisi
        .vault
        .lock()
        .ok()
        .and_then(|v| v.as_ref().map(|x| x.file.items.len()));
    Status {
        ada_file: kondisi.lokasi.exists(),
        terbuka: isi.is_some(),
        lokasi: kondisi.lokasi.display().to_string(),
        jumlah: isi.unwrap_or(0),
    }
}

/* ---------- inti (tanpa Tauri, bisa diuji) ---------- */

pub fn status_inti(kondisi: &Kondisi) -> Status {
    status_dari(kondisi)
}

pub fn buat_inti(kondisi: &Kondisi, password: &str) -> Result<Status, String> {
    if password.trim().len() < 10 {
        return Err("kata sandi utama minimal 10 karakter".into());
    }
    if kondisi.lokasi.exists() {
        return Err("vault sudah ada di perangkat ini".into());
    }
    let vault = Vault::create(password).map_err(|e| e.to_string())?;
    simpan(kondisi, &vault)?;
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
}

pub fn buka_inti(kondisi: &Kondisi, password: &str) -> Result<Status, String> {
    let teks = std::fs::read_to_string(&kondisi.lokasi)
        .map_err(|_| "vault belum ada di perangkat ini".to_string())?;
    let file = Vault::from_json(&teks).map_err(|e| e.to_string())?;
    let vault = Vault::unlock(file, password).map_err(|e| e.to_string())?;
    *kondisi.vault.lock().map_err(|_| "kunci state rusak")? = Some(vault);
    Ok(status_dari(kondisi))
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
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    let id = vault.add_item(&ke_item(&item)).map_err(|e| e.to_string())?;
    simpan(kondisi, vault)?;
    Ok(id)
}

pub fn hapus_inti(kondisi: &Kondisi, id: &str) -> Result<(), String> {
    let mut slot = kondisi.vault.lock().map_err(|_| "kunci state rusak")?;
    let vault = slot.as_mut().ok_or("vault terkunci")?;
    vault.delete_item(id).map_err(|e| e.to_string())?;
    simpan(kondisi, vault)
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

#[tauri::command]
pub fn hapus_item(kondisi: tauri::State<Kondisi>, id: String) -> Result<(), String> {
    hapus_inti(&kondisi, &id)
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
pub fn kode_2fa(seed: String) -> Result<Kode2fa, String> {
    kode_inti(&seed)
}
