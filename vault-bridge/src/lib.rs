//! Jembatan UniFFI antara `vault-core` (Rust) dan aplikasi Compose.
//!
//! Crate ini **tidak menambah logika kripto apa pun**. Tugasnya hanya
//! menerjemahkan tipe Rust menjadi tipe yang bisa dipanggil Kotlin, supaya
//! brankas yang dibuat aplikasi native punya format yang sama persis dengan
//! versi WebView.

uniffi::setup_scaffolding!();

use std::sync::{Arc, Mutex};

use vault_core::{Item, Vault};

/// Galat yang dilempar ke Kotlin.
#[derive(Debug, thiserror::Error, uniffi::Error)]
pub enum GalatBrankas {
    #[error("{pesan}")]
    Gagal { pesan: String },
}

impl From<vault_core::VaultError> for GalatBrankas {
    fn from(e: vault_core::VaultError) -> Self {
        GalatBrankas::Gagal {
            pesan: e.to_string(),
        }
    }
}

type Hasil<T> = Result<T, GalatBrankas>;

/// Satu item seperti yang dipakai antarmuka.
///
/// Nilainya sudah didekripsi: penyembunyian sandi adalah urusan UI, bukan
/// urusan jembatan.
#[derive(Debug, Clone, uniffi::Record)]
pub struct ItemKotak {
    pub id: String,
    pub kategori: String,
    pub judul: String,
    pub pengguna: String,
    pub sandi: String,
    pub brankas: String,
    pub catatan: String,
    pub totp: String,
    pub domain: String,
    pub tag: Vec<String>,
}

impl ItemKotak {
    fn dari(id: String, item: &Item) -> Self {
        let teks = |kunci: &str| -> String {
            item.fields
                .get(kunci)
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string()
        };

        let brankas = item
            .fields
            .get("brankas")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string();

        ItemKotak {
            id,
            kategori: item.kategori.clone(),
            judul: item.judul.clone(),
            pengguna: teks("pengguna"),
            sandi: teks("sandi"),
            brankas,
            catatan: teks("catatan"),
            totp: teks("totp"),
            domain: item.domains.first().cloned().unwrap_or_default(),
            tag: item.tags.clone(),
        }
    }

    fn ke_item(&self) -> Item {
        let mut item = Item {
            kategori: self.kategori.clone(),
            judul: self.judul.clone(),
            tags: self.tag.clone(),
            ..Default::default()
        };

        let mut isi = |kunci: &str, nilai: &str| {
            if !nilai.is_empty() {
                item.fields.insert(
                    kunci.to_string(),
                    serde_json::Value::String(nilai.to_string()),
                );
            }
        };

        isi("pengguna", &self.pengguna);
        isi("sandi", &self.sandi);
        isi("brankas", &self.brankas);
        isi("catatan", &self.catatan);
        isi("totp", &self.totp);

        if !self.domain.is_empty() {
            item.domains.push(self.domain.clone());
        }

        item
    }
}

/// Brankas yang sedang terbuka.
///
/// `Mutex` wajib: Kotlin memanggil dari beberapa thread, dan `Vault` butuh
/// `&mut self` untuk menyimpan.
#[derive(uniffi::Object)]
pub struct Brankas {
    dalam: Mutex<Vault>,
}

#[uniffi::export]
impl Brankas {
    /// Buat brankas baru. `frasa` diisi bila pemulihan ingin dipasang sejak awal.
    #[uniffi::constructor]
    pub fn baru(sandi: String, frasa: Option<String>) -> Hasil<Arc<Self>> {
        let vault = Vault::create(&sandi, frasa.as_deref())?;
        Ok(Arc::new(Brankas {
            dalam: Mutex::new(vault),
        }))
    }

    /// Buka berkas brankas dengan sandi master.
    #[uniffi::constructor]
    pub fn buka(isi_berkas: String, sandi: String) -> Hasil<Arc<Self>> {
        let berkas = Vault::from_json(&isi_berkas)?;
        let vault = Vault::unlock(berkas, &sandi)?;
        Ok(Arc::new(Brankas {
            dalam: Mutex::new(vault),
        }))
    }

    /// Isi berkas yang harus ditulis ke disk (sudah terenkripsi).
    pub fn ke_teks(&self) -> Hasil<String> {
        let vault = self.kunci()?;
        Ok(vault.to_json()?)
    }

    pub fn id_brankas(&self) -> Hasil<String> {
        Ok(self.kunci()?.id_vault())
    }

    pub fn daftar_brankas(&self) -> Hasil<Vec<String>> {
        Ok(self.kunci()?.brankas_list())
    }

    pub fn semua_item(&self) -> Hasil<Vec<ItemKotak>> {
        let vault = self.kunci()?;
        Ok(vault
            .all_items()?
            .into_iter()
            .map(|(id, item)| ItemKotak::dari(id, &item))
            .collect())
    }

    pub fn tambah_item(&self, item: ItemKotak) -> Hasil<String> {
        let mut vault = self.kunci()?;
        Ok(vault.add_item(&item.ke_item())?)
    }

    pub fn ubah_item(&self, id: String, item: ItemKotak) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.update_item(&id, &item.ke_item())?)
    }

    pub fn hapus_item(&self, id: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.delete_item(&id)?)
    }

    pub fn tambah_brankas(&self, nama: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.add_brankas(&nama)?)
    }

    pub fn ganti_sandi(&self, lama: String, baru: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.change_password(&lama, &baru)?)
    }

    /// Buat frasa pemulihan baru untuk brankas ini.
    pub fn buat_frasa(&self, jumlah_kata: u32) -> Hasil<Vec<String>> {
        /* `frasa::buat` mengembalikan satu untai yang dipisah spasi */
        let frasa = vault_core::frasa::buat(jumlah_kata as usize)?;
        Ok(frasa.split_whitespace().map(|k| k.to_string()).collect())
    }
}

impl Brankas {
    fn kunci(&self) -> Hasil<std::sync::MutexGuard<'_, Vault>> {
        self.dalam.lock().map_err(|_| GalatBrankas::Gagal {
            pesan: "Brankas sedang dipakai proses lain.".into(),
        })
    }
}

/// Versi protokol jembatan; dipakai Kotlin untuk memastikan pustaka cocok.
#[uniffi::export]
pub fn versi_jembatan() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

/// Buat frasa pemulihan **sebelum** brankas ada.
///
/// `Brankas.buat_frasa` menuntut brankas sudah terbuka, padahal frasa harus
/// sudah ditentukan saat brankas dibuat pertama kali. Karena itu pembuatan
/// frasa dipisah ke fungsi bebas di sini.
#[uniffi::export]
pub fn buat_frasa_pemulihan(jumlah_kata: u32) -> Hasil<Vec<String>> {
    let frasa = vault_core::frasa::buat(jumlah_kata as usize)?;
    Ok(frasa.split_whitespace().map(|k| k.to_string()).collect())
}