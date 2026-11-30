//! Isi vault: rantai kunci berlapis dan penyimpanan item.
//!
//! ```text
//! password ──Argon2id──> master_key
//! master_key ──dekripsi──> user_key      (kunci acak, dibungkus master)
//! user_key   ──dekripsi──> vault_key     (kunci acak, dibungkus user)
//! vault_key  ──dekripsi──> item_key      (satu per item)
//! item_key   ──dekripsi──> isi item      (JSON)
//! ```
//!
//! Karena `vault_key` dibungkus oleh `user_key`, mengganti password hanya
//! perlu membungkus ulang `user_key` — semua item tidak disentuh.

use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use serde::{Deserialize, Serialize};
use zeroize::{Zeroize, ZeroizeOnDrop};

use crate::crypto::{self, Key, NONCE_LEN};
use crate::error::{Result, VaultError};
use crate::kdf;

const FORMAT: &str = "simpul-vault";
const VERSION: u32 = 1;

const AAD_USER_KEY: &[u8] = b"simpul:user-key:v1";
const AAD_VAULT_KEY: &[u8] = b"simpul:vault-key:v1";

/// Blob terenkripsi: nonce + ciphertext, disimpan sebagai base64.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Sealed {
    pub n: String,
    pub c: String,
}

impl Sealed {
    fn buat(key: &Key, plaintext: &[u8], aad: &[u8]) -> Result<Sealed> {
        let (ct, nonce) = crypto::seal(key, plaintext, aad)?;
        Ok(Sealed {
            n: B64.encode(nonce),
            c: B64.encode(ct),
        })
    }

    fn buka(&self, key: &Key, aad: &[u8]) -> Result<Vec<u8>> {
        let nonce = B64
            .decode(&self.n)
            .map_err(|e| VaultError::Corrupt(format!("nonce bukan base64: {e}")))?;
        if nonce.len() != NONCE_LEN {
            return Err(VaultError::Corrupt("panjang nonce salah".into()));
        }
        let mut n = [0u8; NONCE_LEN];
        n.copy_from_slice(&nonce);
        let ct = B64
            .decode(&self.c)
            .map_err(|e| VaultError::Corrupt(format!("ciphertext bukan base64: {e}")))?;
        crypto::open(key, &n, &ct, aad)
    }
}

/// Satu item di dalam vault (semua isinya terenkripsi di `ItemRecord`).
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Item {
    pub kategori: String,
    pub judul: String,
    #[serde(default)]
    pub fields: serde_json::Map<String, serde_json::Value>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(default)]
    pub domains: Vec<String>,
}

/// Rekaman tersimpan: kunci item dibungkus vault key, isi dibungkus kunci item.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemRecord {
    pub id: String,
    pub wrapped_item_key: Sealed,
    pub payload: Sealed,
}

/// Struktur file vault — inilah yang ditulis ke disk.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultFile {
    pub format: String,
    pub version: u32,
    /// Identitas berkas vault ini. Dipakai di panel info dan nanti untuk sinkronisasi.
    #[serde(default)]
    pub id: String,
    /// Nama brankas buatan pemakai (wadah item), mis. "Game", "Kerja".
    #[serde(default)]
    pub brankas: Vec<String>,
    pub kdf_salt: String,
    pub kdf_m_kib: u32,
    pub kdf_t: u32,
    pub kdf_p: u32,
    pub wrapped_user_key: Sealed,
    pub wrapped_vault_key: Sealed,
    pub items: Vec<ItemRecord>,
}

/// Vault yang sedang terbuka. Kunci hilang dari memori saat di-drop.
#[derive(Zeroize, ZeroizeOnDrop)]
pub struct Vault {
    #[zeroize(skip)]
    pub file: VaultFile,
    vault_key: Key,
}

impl Vault {
    /// Buat vault baru. Salt dan semua kunci diacak.
    pub fn create(password: &str) -> Result<Vault> {
        crate::policy::wajib_lulus(password)?;
        let salt = kdf::random_salt();
        let master = kdf::derive(
            password,
            &salt,
            kdf::DEFAULT_M_KIB,
            kdf::DEFAULT_T,
            kdf::DEFAULT_P,
        )?;

        let user_key = crypto::random_key();
        let vault_key = crypto::random_key();

        let wrapped_user_key = Sealed::buat(&master, &user_key, AAD_USER_KEY)?;
        let wrapped_vault_key = Sealed::buat(&user_key, &vault_key, AAD_VAULT_KEY)?;

        let mut master_bersih = master;
        master_bersih.zeroize();

        Ok(Vault {
            file: VaultFile {
                format: FORMAT.to_string(),
                version: VERSION,
                id: uuid::Uuid::new_v4().to_string(),
                brankas: Vec::new(),
                kdf_salt: B64.encode(salt),
                kdf_m_kib: kdf::DEFAULT_M_KIB,
                kdf_t: kdf::DEFAULT_T,
                kdf_p: kdf::DEFAULT_P,
                wrapped_user_key,
                wrapped_vault_key,
                items: Vec::new(),
            },
            vault_key,
        })
    }

    /// Buka vault yang sudah ada. Password salah → `WrongPassword`.
    pub fn unlock(file: VaultFile, password: &str) -> Result<Vault> {
        if file.format != FORMAT {
            return Err(VaultError::Corrupt("bukan file SIMPUL".into()));
        }
        if file.version != VERSION {
            return Err(VaultError::Corrupt(format!(
                "versi vault {} belum didukung",
                file.version
            )));
        }
        let salt = B64
            .decode(&file.kdf_salt)
            .map_err(|e| VaultError::Corrupt(format!("salt rusak: {e}")))?;

        let mut master = kdf::derive(password, &salt, file.kdf_m_kib, file.kdf_t, file.kdf_p)?;
        let user_key_mentah = file.wrapped_user_key.buka(&master, AAD_USER_KEY);
        master.zeroize();
        let user_key_mentah = user_key_mentah?;

        let mut user_key = [0u8; 32];
        user_key.copy_from_slice(&user_key_mentah[..32]);

        let vault_key_mentah = file.wrapped_vault_key.buka(&user_key, AAD_VAULT_KEY);
        user_key.zeroize();
        let vault_key_mentah = vault_key_mentah?;

        let mut file = file;
        if file.id.is_empty() {
            file.id = uuid::Uuid::new_v4().to_string();
        }

        let mut vault_key = [0u8; 32];
        vault_key.copy_from_slice(&vault_key_mentah[..32]);

        Ok(Vault { file, vault_key })
    }

    /// Ganti password. Item tidak disentuh karena `user_key` tetap sama.
    pub fn change_password(&mut self, password_lama: &str, password_baru: &str) -> Result<()> {
        crate::policy::wajib_lulus(password_baru)?;
        let salt_lama = B64
            .decode(&self.file.kdf_salt)
            .map_err(|e| VaultError::Corrupt(format!("salt rusak: {e}")))?;
        let mut master_lama = kdf::derive(
            password_lama,
            &salt_lama,
            self.file.kdf_m_kib,
            self.file.kdf_t,
            self.file.kdf_p,
        )?;

        // verifikasi password lama sekaligus mengambil user_key
        let user_key_mentah = self.file.wrapped_user_key.buka(&master_lama, AAD_USER_KEY);
        master_lama.zeroize();
        let user_key_mentah = user_key_mentah?;

        let mut user_key = [0u8; 32];
        user_key.copy_from_slice(&user_key_mentah[..32]);

        // salt baru supaya tabel rainbow lama tidak berguna
        let salt_baru = kdf::random_salt();
        let mut master_baru = kdf::derive(
            password_baru,
            &salt_baru,
            kdf::DEFAULT_M_KIB,
            kdf::DEFAULT_T,
            kdf::DEFAULT_P,
        )?;

        self.file.wrapped_user_key = Sealed::buat(&master_baru, &user_key, AAD_USER_KEY)?;
        self.file.kdf_salt = B64.encode(salt_baru);
        self.file.kdf_m_kib = kdf::DEFAULT_M_KIB;
        self.file.kdf_t = kdf::DEFAULT_T;
        self.file.kdf_p = kdf::DEFAULT_P;

        master_baru.zeroize();
        user_key.zeroize();
        Ok(())
    }

    /// Tambah item, mengembalikan id-nya.
    pub fn add_item(&mut self, item: &Item) -> Result<String> {
        let id = uuid::Uuid::new_v4().to_string();
        let item_key = crypto::random_key();

        let isi = serde_json::to_vec(item)
            .map_err(|e| VaultError::Format(format!("item tidak bisa diserialisasi: {e}")))?;

        let payload = Sealed::buat(&item_key, &isi, id.as_bytes())?;
        let wrapped_item_key = Sealed::buat(&self.vault_key, &item_key, id.as_bytes())?;

        self.file.items.push(ItemRecord {
            id: id.clone(),
            wrapped_item_key,
            payload,
        });
        Ok(id)
    }

    /// Tambah brankas baru. Nama kosong atau kembar (tanpa beda huruf besar/kecil) ditolak.
    pub fn add_brankas(&mut self, nama: &str) -> Result<()> {
        let bersih = nama.trim();
        if bersih.is_empty() {
            return Err(VaultError::Format("nama brankas tidak boleh kosong".into()));
        }
        if bersih.chars().count() > 40 {
            return Err(VaultError::Format("nama brankas terlalu panjang".into()));
        }
        if self
            .file
            .brankas
            .iter()
            .any(|b| b.eq_ignore_ascii_case(bersih))
        {
            return Err(VaultError::Format(
                "brankas dengan nama itu sudah ada".into(),
            ));
        }
        self.file.brankas.push(bersih.to_string());
        Ok(())
    }

    pub fn brankas_list(&self) -> Vec<String> {
        self.file.brankas.clone()
    }

    /// Ganti isi item tanpa membuat kunci baru.
    ///
    /// Kunci item tetap, hanya payload yang dienkripsi ulang — jadi id item
    /// dan tautan ke item ini tidak berubah.
    pub fn update_item(&mut self, id: &str, item: &Item) -> Result<()> {
        let vault_key = self.vault_key;
        let rec = self
            .file
            .items
            .iter_mut()
            .find(|r| r.id == id)
            .ok_or(VaultError::NotFound)?;

        let kunci_mentah = rec.wrapped_item_key.buka(&vault_key, id.as_bytes())?;
        let mut item_key = [0u8; 32];
        item_key.copy_from_slice(&kunci_mentah[..32]);

        let isi = serde_json::to_vec(item)
            .map_err(|e| VaultError::Format(format!("item tidak bisa diserialisasi: {e}")));
        let hasil = isi.and_then(|b| Sealed::buat(&item_key, &b, id.as_bytes()));
        item_key.zeroize();
        rec.payload = hasil?;
        Ok(())
    }

    /// Ambil satu item berdasarkan id.
    pub fn get_item(&self, id: &str) -> Result<Item> {
        let rec = self
            .file
            .items
            .iter()
            .find(|r| r.id == id)
            .ok_or(VaultError::NotFound)?;

        let kunci_mentah = rec.wrapped_item_key.buka(&self.vault_key, id.as_bytes())?;
        let mut item_key = [0u8; 32];
        item_key.copy_from_slice(&kunci_mentah[..32]);

        let isi = rec.payload.buka(&item_key, id.as_bytes());
        item_key.zeroize();
        let isi = isi?;

        serde_json::from_slice(&isi).map_err(|e| VaultError::Format(format!("item rusak: {e}")))
    }

    /// Semua item, sudah didekripsi. Dipakai untuk daftar dan graf.
    pub fn all_items(&self) -> Result<Vec<(String, Item)>> {
        let mut hasil = Vec::with_capacity(self.file.items.len());
        for rec in &self.file.items {
            hasil.push((rec.id.clone(), self.get_item(&rec.id)?));
        }
        Ok(hasil)
    }

    pub fn delete_item(&mut self, id: &str) -> Result<()> {
        let sebelum = self.file.items.len();
        self.file.items.retain(|r| r.id != id);
        if self.file.items.len() == sebelum {
            return Err(VaultError::NotFound);
        }
        Ok(())
    }

    pub fn to_json(&self) -> Result<String> {
        serde_json::to_string_pretty(&self.file)
            .map_err(|e| VaultError::Format(format!("vault tidak bisa diserialisasi: {e}")))
    }

    pub fn from_json(teks: &str) -> Result<VaultFile> {
        serde_json::from_str(teks).map_err(|e| VaultError::Format(format!("file rusak: {e}")))
    }
}
