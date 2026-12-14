//! Lampiran sebagai berkas terenkripsi terpisah.
//!
//! Sebelumnya lampiran disimpan sebagai data URL di dalam isi item. Satu foto
//! 2 MB menjadi 2,7 MB di dalam JSON, dan seluruh vault harus didekripsi serta
//! ditulis ulang hanya untuk satu perubahan kecil.
//!
//! Sekarang tiap lampiran adalah berkas sendiri:
//!
//! ```text
//! vault/
//!   vault.simpul
//!   lampiran/<id>.enc        isi berkas, disegel dengan vault_key
//!   lampiran/<id>.kecil.enc  thumbnail (opsional), kunci yang sama
//! ```
//!
//! Item hanya menyimpan metadata: id, nama, tipe, ukuran. Isi lampiran
//! didekripsi hanya ketika benar-benar dibuka.
//!
//! Tidak ada hash terpisah: XChaCha20-Poly1305 sudah menyertakan tag autentikasi,
//! jadi berkas yang diubah dari luar akan gagal dibuka, bukan ditampilkan rusak.

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::{Result, VaultError};
use crate::vault::{Sealed, Vault};

const AAD_LAMPIRAN: &[u8] = b"simpul:lampiran:v1";
const KUNCI_META: &str = "lampiran";

/// Metadata satu lampiran. Tidak memuat isi berkas.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LampiranMeta {
    pub id: String,
    pub nama: String,
    pub tipe: String,
    pub ukuran: usize,
    /// Ada thumbnail terpisah untuk berkas ini (hanya gambar).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub kecil: Option<bool>,
}

fn folder(dasar: &Path) -> PathBuf {
    dasar.join("lampiran")
}

fn jalur_isi(dasar: &Path, id: &str) -> PathBuf {
    folder(dasar).join(format!("{id}.enc"))
}

fn jalur_kecil(dasar: &Path, id: &str) -> PathBuf {
    folder(dasar).join(format!("{id}.kecil.enc"))
}

fn tulis_tertutup(jalur: &Path, kunci: &crate::crypto::Key, isi: &[u8]) -> Result<()> {
    let sealed = Sealed::buat(kunci, isi, AAD_LAMPIRAN)?;
    let teks = serde_json::to_vec(&sealed)
        .map_err(|e| VaultError::Format(format!("lampiran tidak bisa diserialisasi: {e}")))?;
    if let Some(induk) = jalur.parent() {
        fs::create_dir_all(induk)
            .map_err(|e| VaultError::Format(format!("folder lampiran gagal dibuat: {e}")))?;
    }
    fs::write(jalur, teks).map_err(|e| VaultError::Format(format!("lampiran gagal ditulis: {e}")))
}

fn baca_tertutup(jalur: &Path, kunci: &crate::crypto::Key) -> Result<Vec<u8>> {
    let teks = fs::read(jalur)
        .map_err(|e| VaultError::Format(format!("lampiran tidak bisa dibaca: {e}")))?;
    let sealed: Sealed = serde_json::from_slice(&teks)
        .map_err(|e| VaultError::Corrupt(format!("berkas lampiran rusak: {e}")))?;
    sealed.buka(kunci, AAD_LAMPIRAN)
}

/// Ambil daftar metadata lampiran dari sebuah item.
pub fn daftar_dari(item: &crate::vault::Item) -> Vec<LampiranMeta> {
    match item.fields.get(KUNCI_META) {
        Some(Value::Array(isi)) => isi
            .iter()
            .filter_map(|v| serde_json::from_value::<LampiranMeta>(v.clone()).ok())
            .collect(),
        Some(Value::String(teks)) => {
            serde_json::from_str::<Vec<LampiranMeta>>(teks).unwrap_or_default()
        }
        _ => Vec::new(),
    }
}

fn simpan_daftar(item: &mut crate::vault::Item, daftar: &[LampiranMeta]) -> Result<()> {
    let nilai = serde_json::to_value(daftar)
        .map_err(|e| VaultError::Format(format!("daftar lampiran gagal diserialisasi: {e}")))?;
    item.fields.insert(KUNCI_META.to_string(), nilai);
    Ok(())
}

impl Vault {
    /// Tambah satu lampiran ke item. `kecil` adalah thumbnail opsional.
    pub fn simpan_lampiran(
        &mut self,
        dasar: &Path,
        item_id: &str,
        nama: &str,
        tipe: &str,
        isi: &[u8],
        kecil: Option<&[u8]>,
    ) -> Result<LampiranMeta> {
        if nama.trim().is_empty() {
            return Err(VaultError::Format("nama lampiran kosong".into()));
        }
        let id = uuid::Uuid::new_v4().to_string();
        let kunci = self.kunci_vault();

        tulis_tertutup(&jalur_isi(dasar, &id), &kunci, isi)?;
        if let Some(k) = kecil {
            tulis_tertutup(&jalur_kecil(dasar, &id), &kunci, k)?;
        }

        let meta = LampiranMeta {
            id: id.clone(),
            nama: nama.trim().to_string(),
            tipe: tipe.to_string(),
            ukuran: isi.len(),
            kecil: kecil.map(|_| true),
        };

        let mut item = self.get_item(item_id)?;
        let mut daftar = daftar_dari(&item);
        daftar.push(meta.clone());
        simpan_daftar(&mut item, &daftar)?;
        self.update_item(item_id, &item)?;
        Ok(meta)
    }

    /// Baca isi satu lampiran.
    pub fn baca_lampiran(&self, dasar: &Path, id: &str) -> Result<Vec<u8>> {
        let kunci = self.kunci_vault();
        baca_tertutup(&jalur_isi(dasar, id), &kunci)
    }

    /// Baca thumbnail satu lampiran, bila ada.
    pub fn baca_kecil(&self, dasar: &Path, id: &str) -> Result<Vec<u8>> {
        let kunci = self.kunci_vault();
        baca_tertutup(&jalur_kecil(dasar, id), &kunci)
    }

    /// Hapus lampiran: metadata di item dan berkasnya di disk.
    pub fn hapus_lampiran(&mut self, dasar: &Path, item_id: &str, id: &str) -> Result<()> {
        let mut item = self.get_item(item_id)?;
        let daftar: Vec<LampiranMeta> = daftar_dari(&item)
            .into_iter()
            .filter(|l| l.id != id)
            .collect();
        simpan_daftar(&mut item, &daftar)?;
        self.update_item(item_id, &item)?;

        let _ = fs::remove_file(jalur_isi(dasar, id));
        let _ = fs::remove_file(jalur_kecil(dasar, id));
        Ok(())
    }

    /// Hapus semua lampiran milik satu item (dipakai saat item dihapus permanen).
    pub fn hapus_lampiran_item(&self, dasar: &Path, item: &crate::vault::Item) {
        for l in daftar_dari(item) {
            let _ = fs::remove_file(jalur_isi(dasar, &l.id));
            let _ = fs::remove_file(jalur_kecil(dasar, &l.id));
        }
    }

    /// Pindahkan lampiran lama (data URL di dalam item) menjadi berkas terpisah.
    /// Mengembalikan jumlah lampiran yang dipindahkan.
    pub fn migrasi_lampiran(&mut self, dasar: &Path) -> Result<usize> {
        let semua = self.all_items()?;
        let mut dipindah = 0usize;
        for (id, mut item) in semua {
            let Some(Value::Array(isi)) = item.fields.get(KUNCI_META).cloned() else {
                continue;
            };
            let mut berubah = false;
            let mut baru: Vec<Value> = Vec::with_capacity(isi.len());
            for entri in isi {
                let Some(obj) = entri.as_object() else {
                    continue;
                };
                let data_url = obj.get("data").and_then(|v| v.as_str());
                let Some(data_url) = data_url else {
                    baru.push(entri);
                    continue;
                };
                let (tipe, isi_bytes) = urai_data_url(data_url)?;
                let nama = obj
                    .get("nama")
                    .and_then(|v| v.as_str())
                    .unwrap_or("lampiran");
                let tipe_akhir = obj
                    .get("tipe")
                    .and_then(|v| v.as_str())
                    .filter(|t| !t.is_empty())
                    .unwrap_or(&tipe);
                let kunci = self.kunci_vault();
                let baru_id = uuid::Uuid::new_v4().to_string();
                tulis_tertutup(&jalur_isi(dasar, &baru_id), &kunci, &isi_bytes)?;
                let meta = LampiranMeta {
                    id: baru_id,
                    nama: nama.to_string(),
                    tipe: tipe_akhir.to_string(),
                    ukuran: isi_bytes.len(),
                    kecil: None,
                };
                baru.push(
                    serde_json::to_value(&meta)
                        .map_err(|e| VaultError::Format(format!("metadata lampiran gagal: {e}")))?,
                );
                berubah = true;
                dipindah += 1;
            }
            if berubah {
                item.fields
                    .insert(KUNCI_META.to_string(), Value::Array(baru));
                self.update_item(&id, &item)?;
            }
        }
        Ok(dipindah)
    }
}

/// Urai `data:image/png;base64,AAAA` menjadi (tipe, byte).
pub fn urai_data_url(teks: &str) -> Result<(String, Vec<u8>)> {
    use base64::engine::general_purpose::STANDARD as B64;
    use base64::Engine as _;

    let (kepala, isi) = teks
        .split_once(',')
        .ok_or_else(|| VaultError::Corrupt("data URL lampiran tidak lengkap".into()))?;
    let tipe = kepala
        .strip_prefix("data:")
        .and_then(|s| s.split(';').next())
        .unwrap_or("application/octet-stream")
        .to_string();
    let bytes = B64
        .decode(isi.trim())
        .map_err(|e| VaultError::Corrupt(format!("isi lampiran bukan base64: {e}")))?;
    Ok((tipe, bytes))
}

#[cfg(test)]
mod uji {
    use super::*;

    #[test]
    fn urai_data_url_memotong_kepala() {
        let (tipe, isi) = urai_data_url("data:text/plain;base64,aGFsbG8=").unwrap();
        assert_eq!(tipe, "text/plain");
        assert_eq!(isi, b"hallo");
    }

    #[test]
    fn data_url_tanpa_koma_ditolak() {
        assert!(urai_data_url("data:text/plain;base64").is_err());
    }
}
