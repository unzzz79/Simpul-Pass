//! Paket cadangan: satu berkas berisi vault + semua lampiran.
//!
//! Kenapa perlu (Kaka, 21 Des 2026): dulu cadangan hanya menyalin
//! `vault.simpul`, sedangkan lampiran ada di folder `lampiran/` di sebelahnya.
//! Begitu pindah perangkat (HP → PC), lampiran hilang walau metadatanya ada.
//!
//! Format (`simpul-paket` v1), satu berkas JSON:
//!
//! ```text
//! {
//!   "format": "simpul-paket",
//!   "versi": 1,
//!   "vault": { ...isi vault.simpul... },
//!   "lampiran": { "<id>.enc": {...}, "<id>.kecil.enc": {...} }
//! }
//! ```
//!
//! Semua isi lampiran sudah terenkripsi (XChaCha20-Poly1305) sebelum masuk
//! paket, jadi paket tidak perlu dienkripsi ulang. Berkas `.enc` bisa
//! disalin apa adanya: kuncinya `vault_key` yang sama, dan `vault_key`
//! ikut terbungkus di dalam vault dengan password pengguna.
//!
//! Cadangan lama (hanya vault, tanpa pembungkus) tetap bisa dibaca:
//! [`urai`] mengembalikan `None` untuk format itu.

use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::{Result, VaultError};

pub const FORMAT_PAKET: &str = "simpul-paket";
pub const VERSI_PAKET: u32 = 1;

/// Satu paket cadangan: vault + berkas lampiran terenkripsi.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Paket {
    pub format: String,
    pub versi: u32,
    pub vault: Value,
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub lampiran: BTreeMap<String, Value>,
}

impl Paket {
    pub fn jumlah_lampiran(&self) -> usize {
        self.lampiran.len()
    }
}

/// Nama berkas lampiran yang boleh masuk/keluar paket.
///
/// Hanya `<id>.enc` dan `<id>.kecil.enc` (huruf, angka, tanda hubung, titik).
/// Ini menahan paket jahat yang menulis ke luar folder `lampiran/`.
fn nama_aman(nama: &str) -> bool {
    !nama.is_empty()
        && nama.len() <= 80
        && nama.ends_with(".enc")
        && !nama.contains("..")
        && nama
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '.')
}

/// Bungkus isi vault + semua berkas lampiran jadi satu teks JSON.
///
/// `folder` adalah folder dasar (tempat `lampiran/` berada); kalau foldernya
/// tidak ada, paket tetap jadi tanpa lampiran.
pub fn buat(vault_json: &str, folder: &Path) -> Result<String> {
    let vault: Value = serde_json::from_str(vault_json)
        .map_err(|e| VaultError::Format(format!("vault tidak bisa dibaca: {e}")))?;

    let mut lampiran: BTreeMap<String, Value> = BTreeMap::new();
    let dir = folder.join("lampiran");
    if dir.is_dir() {
        let isi = fs::read_dir(&dir)
            .map_err(|e| VaultError::Format(format!("folder lampiran gagal dibaca: {e}")))?;
        for entri in isi {
            let entri =
                entri.map_err(|e| VaultError::Format(format!("berkas lampiran gagal dibaca: {e}")))?;
            let jalur = entri.path();
            if !jalur.is_file() {
                continue;
            }
            let Some(nama) = jalur.file_name().and_then(|n| n.to_str()) else {
                continue;
            };
            if !nama_aman(nama) {
                continue;
            }
            let teks = fs::read_to_string(&jalur)
                .map_err(|e| VaultError::Format(format!("lampiran {nama} gagal dibaca: {e}")))?;
            let nilai: Value = serde_json::from_str(&teks)
                .map_err(|e| VaultError::Corrupt(format!("lampiran {nama} rusak: {e}")))?;
            lampiran.insert(nama.to_string(), nilai);
        }
    }

    let paket = Paket {
        format: FORMAT_PAKET.to_string(),
        versi: VERSI_PAKET,
        vault,
        lampiran,
    };
    serde_json::to_string(&paket)
        .map_err(|e| VaultError::Format(format!("paket tidak bisa diserialisasi: {e}")))
}

/// Kalau `teks` adalah paket `simpul-paket`, kembalikan paketnya.
///
/// `Ok(None)` berarti teks itu cadangan format lama (vault saja) — pemanggil
/// yang memutuskan cara membacanya.
pub fn urai(teks: &str) -> Result<Option<Paket>> {
    let nilai: Value = match serde_json::from_str(teks) {
        Ok(v) => v,
        // bukan JSON sama sekali: biarkan pembaca vault yang melaporkan galat
        Err(_) => return Ok(None),
    };
    let format = nilai.get("format").and_then(|v| v.as_str());
    if format != Some(FORMAT_PAKET) {
        return Ok(None);
    }
    let paket: Paket = serde_json::from_value(nilai)
        .map_err(|e| VaultError::Corrupt(format!("paket cadangan rusak: {e}")))?;
    if paket.versi != VERSI_PAKET {
        return Err(VaultError::Corrupt(format!(
            "versi paket {} belum didukung",
            paket.versi
        )));
    }
    if let Some(nama) = paket.lampiran.keys().find(|n| !nama_aman(n)) {
        return Err(VaultError::Corrupt(format!(
            "nama lampiran di paket tidak sah: {nama}"
        )));
    }
    Ok(Some(paket))
}

/// Tulis lampiran dari paket ke `dasar/lampiran`. Mengembalikan jumlah berkas.
pub fn tulis_lampiran(paket: &Paket, dasar: &Path) -> Result<usize> {
    if paket.lampiran.is_empty() {
        return Ok(0);
    }
    let dir = dasar.join("lampiran");
    fs::create_dir_all(&dir)
        .map_err(|e| VaultError::Format(format!("folder lampiran gagal dibuat: {e}")))?;

    let mut n = 0usize;
    for (nama, isi) in &paket.lampiran {
        if !nama_aman(nama) {
            return Err(VaultError::Corrupt(format!(
                "nama lampiran di paket tidak sah: {nama}"
            )));
        }
        let teks = serde_json::to_vec(isi)
            .map_err(|e| VaultError::Format(format!("lampiran {nama} gagal ditulis: {e}")))?;
        fs::write(dir.join(nama), teks)
            .map_err(|e| VaultError::Format(format!("lampiran {nama} gagal disimpan: {e}")))?;
        n += 1;
    }
    Ok(n)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tulis(dir: &Path, nama: &str, isi: &str) {
        fs::create_dir_all(dir.join("lampiran")).unwrap();
        fs::write(dir.join("lampiran").join(nama), isi).unwrap();
    }

    #[test]
    fn bungkus_dan_urai_lampiran() {
        let tmp = std::env::temp_dir().join(format!("simpul-paket-{}", uuid::Uuid::new_v4()));
        let vault = r#"{"format":"simpul-vault","version":2}"#;
        tulis(&tmp, "abc.enc", r#"{"n":"x","c":"y"}"#);
        tulis(&tmp, "abc.kecil.enc", r#"{"n":"a","c":"b"}"#);
        // berkas asing tidak ikut
        fs::write(tmp.join("lampiran").join("catatan.txt"), "x").unwrap();

        let teks = buat(vault, &tmp).unwrap();
        let paket = urai(&teks).unwrap().unwrap();
        assert_eq!(paket.jumlah_lampiran(), 2);
        assert_eq!(paket.vault["format"], "simpul-vault");

        let lain = tmp.join("lain");
        let n = tulis_lampiran(&paket, &lain).unwrap();
        assert_eq!(n, 2);
        assert!(lain.join("lampiran").join("abc.enc").is_file());
        assert!(lain.join("lampiran").join("abc.kecil.enc").is_file());
        fs::remove_dir_all(&tmp).ok();
    }

    #[test]
    fn vault_biasa_bukan_paket() {
        let teks = r#"{"format":"simpul-vault","version":2,"items":[]}"#;
        assert!(urai(teks).unwrap().is_none());
    }

    #[test]
    fn tolak_nama_berbahaya() {
        assert!(nama_aman("../../evil.enc") == false);
        assert!(nama_aman("../x.enc") == false);
        assert!(nama_aman("abc.enc") == true);
        assert!(nama_aman("abc.kecil.enc") == true);
        assert!(nama_aman("abc.txt") == false);

        let paket = Paket {
            format: FORMAT_PAKET.into(),
            versi: VERSI_PAKET,
            vault: serde_json::json!({}),
            lampiran: BTreeMap::from([(
                "../luar.enc".to_string(),
                serde_json::json!({"n":"","c":""}),
            )]),
        };
        let tmp = std::env::temp_dir().join(format!("simpul-paket-jahat-{}", uuid::Uuid::new_v4()));
        assert!(tulis_lampiran(&paket, &tmp).is_err());
    }

    #[test]
    fn tolak_versi_asing() {
        let teks = r#"{"format":"simpul-paket","versi":9,"vault":{}}"#;
        assert!(urai(teks).is_err());
    }
}
