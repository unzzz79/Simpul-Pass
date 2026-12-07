//! Isi vault: rantai kunci berlapis dan penyimpanan item.
//!
//! ```text
//! password ──Argon2id──> master_key
//! master_key ──dekripsi──> user_key      (kunci acak, dibungkus master)
//! user_key   ──dekripsi──> vault_key     (kunci acak, dibungkus user)
//! vault_key  ──dekripsi──> item_key      (satu per item)
//! item_key   ──dekripsi──> isi item      (JSON)
//!
//! frasa pemulihan ──Argon2id──> recovery_key
//! recovery_key ──dekripsi──> vault_key   (jalur cadangan)
//! vault_key ──dekripsi──> meta           (id vault + nama brankas)
//! ```
//!
//! Karena `vault_key` dibungkus oleh `user_key`, mengganti password hanya
//! perlu membungkus ulang `user_key` — semua item tidak disentuh.
//!
//! Versi 2 menyembunyikan nama brankas dan id vault di dalam `meta`
//! terenkripsi. Berkas v1 tetap bisa dibaca; saat disimpan berikutnya
//! otomatis ditulis sebagai v2.

use base64::engine::general_purpose::STANDARD as B64;
use base64::Engine as _;
use serde::{Deserialize, Serialize};
use zeroize::{Zeroize, ZeroizeOnDrop};

use crate::crypto::{self, Key, NONCE_LEN};
use crate::error::{Result, VaultError};
use crate::kdf;

/// Brankas yang otomatis ada saat brankas baru dibuat, supaya pemakai bisa
/// langsung menambah item tanpa membuat brankas lebih dulu.
pub const BRANKAS_AWAL: &str = "Pribadi";

const FORMAT: &str = "simpul-vault";
/// Versi yang ditulis saat menyimpan.
const VERSION: u32 = 2;
/// Versi yang masih bisa dibaca.
const VERSI_DIBACA: [u32; 2] = [1, 2];

const AAD_USER_KEY: &[u8] = b"simpul:user-key:v1";
const AAD_VAULT_KEY: &[u8] = b"simpul:vault-key:v1";
const AAD_META: &[u8] = b"simpul:meta:v2";
const AAD_PEMULIHAN: &[u8] = b"simpul:pemulihan:v2";

/// Blob terenkripsi: nonce + ciphertext, disimpan sebagai base64.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
pub struct Sealed {
    pub n: String,
    pub c: String,
}

impl Sealed {
    pub(crate) fn buat(key: &Key, plaintext: &[u8], aad: &[u8]) -> Result<Sealed> {
        let (ct, nonce) = crypto::seal(key, plaintext, aad)?;
        Ok(Sealed {
            n: B64.encode(nonce),
            c: B64.encode(ct),
        })
    }

    pub(crate) fn buka(&self, key: &Key, aad: &[u8]) -> Result<Vec<u8>> {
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
    /// Node otomatis: judul item lain yang memakai surel yang sama.
    /// Terpisah dari `tags` supaya tag buatan pemakai tidak pernah tertimpa.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub nodes: Vec<String>,
}

/// Rekaman tersimpan: kunci item dibungkus vault key, isi dibungkus kunci item.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ItemRecord {
    pub id: String,
    pub wrapped_item_key: Sealed,
    pub payload: Sealed,
    /// Tanggal dipindahkan ke Sampah (YYYY-MM-DD). Kosong = masih aktif.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub dihapus: Option<String>,
}

/// Struktur file vault — inilah yang ditulis ke disk.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VaultFile {
    pub format: String,
    pub version: u32,
    /// Identitas berkas vault ini. Hanya dipakai berkas v1; di v2 kosong
    /// sehingga tidak ikut tertulis.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub id: String,
    /// Nama brankas buatan pemakai (wadah item), mis. "Game", "Kerja".
    /// Hanya dipakai berkas v1; di v2 kosong sehingga tidak ikut tertulis.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub brankas: Vec<String>,
    pub kdf_salt: String,
    pub kdf_m_kib: u32,
    pub kdf_t: u32,
    pub kdf_p: u32,
    pub wrapped_user_key: Sealed,
    pub wrapped_vault_key: Sealed,
    /// Metadata terenkripsi (v2+): id vault dan nama brankas.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub meta: Option<Sealed>,
    /// Kunci vault yang dibungkus kunci pemulihan (v2+).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub pemulihan: Option<Sealed>,
    /// Salt untuk menurunkan kunci dari frasa pemulihan. Salt memang publik.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub pemulihan_salt: String,
    /// Memori Argon2id untuk kunci pemulihan. Berkas lama tidak punya bidang
    /// ini, jadi bawaannya 64 MiB supaya frasa lama tetap bisa dipakai.
    #[serde(default = "frasa_m_bawaan")]
    pub frasa_m_kib: u32,
    /// Tanggal frasa pemulihan terakhir dibuat/diganti (YYYY-MM-DD).
    /// Tanggal saja, bukan rahasia — disimpan terbuka supaya bisa ditampilkan
    /// di Setelan tanpa perlu membuka brankas.
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub frasa_dibuat: String,
    #[serde(default)]
    pub items: Vec<ItemRecord>,
}

fn frasa_m_bawaan() -> u32 {
    kdf::FRASA_M_KIB_LAMA
}

/// Rupa brankas: ikon dan warnanya. Disimpan per nama brankas.
#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
pub struct Gaya {
    #[serde(default)]
    pub ikon: String,
    #[serde(default)]
    pub warna: String,
}

/// Isi `meta` setelah didekripsi.
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct Meta {
    pub id: String,
    #[serde(default)]
    pub brankas: Vec<String>,
    /// Gaya per nama brankas. Berkas lama tidak punya kolom ini.
    #[serde(default)]
    pub gaya: std::collections::BTreeMap<String, Gaya>,
}

/// Vault yang sedang terbuka. Kunci hilang dari memori saat di-drop.
#[derive(Zeroize, ZeroizeOnDrop)]
pub struct Vault {
    #[zeroize(skip)]
    pub file: VaultFile,
    #[zeroize(skip)]
    pub meta: Meta,
    vault_key: Key,
}

impl Vault {
    /// Buat vault baru. Salt dan semua kunci diacak.
    ///
    /// `frasa` diisi bila pemulihan ingin aktif sejak awal. Frasa itu sendiri
    /// tidak disimpan di mana pun — hanya kunci turunannya yang dipakai
    /// membungkus `vault_key`. Kehilangan frasa = kehilangan jalur cadangan.
    pub fn create(password: &str, frasa: Option<&str>) -> Result<Vault> {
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

        /* Brankas baru tidak dibiarkan kosong: satu brankas awal "Pribadi"
           supaya pemakai bisa langsung menambah item tanpa harus membuat
           brankas lebih dulu. Ditaruh di inti, bukan di UI, agar berlaku juga
           untuk jalur pulih-frasa dan brankas yang dibuat ulang setelah
           hapus permanen. */
        let mut gaya = std::collections::BTreeMap::new();
        gaya.insert(
            BRANKAS_AWAL.to_string(),
            Gaya {
                ikon: "hati".to_string(),
                warna: "#1F4FD8".to_string(),
            },
        );
        let meta = Meta {
            id: uuid::Uuid::new_v4().to_string(),
            brankas: vec![BRANKAS_AWAL.to_string()],
            gaya,
        };
        let meta_blob = seal_meta(&vault_key, &meta)?;

        let (pemulihan, pemulihan_salt) = match frasa {
            Some(f) => {
                let s = kdf::random_salt();
                let mut kunci_frasa = crate::frasa::kunci(f, &s, kdf::DEFAULT_M_KIB)?;
                let blob = Sealed::buat(&kunci_frasa, &vault_key, AAD_PEMULIHAN);
                kunci_frasa.zeroize();
                (Some(blob?), B64.encode(s))
            }
            None => (None, String::new()),
        };

        Ok(Vault {
            file: VaultFile {
                format: FORMAT.to_string(),
                version: VERSION,
                id: String::new(),
                brankas: Vec::new(),
                kdf_salt: B64.encode(salt),
                kdf_m_kib: kdf::DEFAULT_M_KIB,
                kdf_t: kdf::DEFAULT_T,
                kdf_p: kdf::DEFAULT_P,
                wrapped_user_key,
                wrapped_vault_key,
                meta: Some(meta_blob),
                pemulihan,
                pemulihan_salt,
                frasa_m_kib: kdf::DEFAULT_M_KIB,
                frasa_dibuat: String::new(),
                items: Vec::new(),
            },
            meta,
            vault_key,
        })
    }

    /// Buka vault yang sudah ada. Password salah → `WrongPassword`.
    pub fn unlock(file: VaultFile, password: &str) -> Result<Vault> {
        if file.format != FORMAT {
            return Err(VaultError::Corrupt("bukan file SIMPUL".into()));
        }
        if !VERSI_DIBACA.contains(&file.version) {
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

        let mut vault_key = [0u8; 32];
        vault_key.copy_from_slice(&vault_key_mentah[..32]);

        let meta = baca_meta(&file, &vault_key)?;

        Ok(Vault {
            file,
            meta,
            vault_key,
        })
    }

    /// Buka vault memakai frasa pemulihan, tanpa password.
    pub fn pulihkan(file: VaultFile, frasa: &str) -> Result<Vault> {
        let blob = file
            .pemulihan
            .as_ref()
            .ok_or_else(|| VaultError::Corrupt("brankas ini tidak punya kunci pemulihan".into()))?;
        let salt = B64
            .decode(&file.pemulihan_salt)
            .map_err(|e| VaultError::Corrupt(format!("salt pemulihan rusak: {e}")))?;

        let mut kunci_frasa = crate::frasa::kunci(frasa, &salt, file.frasa_m_kib)?;
        let hasil = blob.buka(&kunci_frasa, AAD_PEMULIHAN);
        kunci_frasa.zeroize();
        let vault_key_mentah = hasil.map_err(|_| VaultError::WrongPassword)?;

        let mut vault_key = [0u8; 32];
        vault_key.copy_from_slice(&vault_key_mentah[..32]);

        let meta = baca_meta(&file, &vault_key)?;
        Ok(Vault {
            file,
            meta,
            vault_key,
        })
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

    /// Pasang kunci master baru **setelah brankas dibuka lewat frasa pemulihan**.
    ///
    /// Dipakai saat pengguna lupa kunci master tapi masih memegang frasa.
    /// `vault_key` sudah di tangan (dari frasa), jadi cukup membuat `user_key`
    /// baru dan membungkusnya dengan kunci master baru. Item tidak disentuh
    /// sama sekali karena dienkripsi oleh `vault_key`.
    pub fn set_password_setelah_pulihkan(&mut self, password_baru: &str) -> Result<()> {
        crate::policy::wajib_lulus(password_baru)?;

        let salt = kdf::random_salt();
        let mut master = kdf::derive(
            password_baru,
            &salt,
            kdf::DEFAULT_M_KIB,
            kdf::DEFAULT_T,
            kdf::DEFAULT_P,
        )?;

        let mut user_key = crypto::random_key();
        self.file.wrapped_user_key = Sealed::buat(&master, &user_key, AAD_USER_KEY)?;
        self.file.wrapped_vault_key = Sealed::buat(&user_key, &self.vault_key, AAD_VAULT_KEY)?;
        self.file.kdf_salt = B64.encode(salt);
        self.file.kdf_m_kib = kdf::DEFAULT_M_KIB;
        self.file.kdf_t = kdf::DEFAULT_T;
        self.file.kdf_p = kdf::DEFAULT_P;

        master.zeroize();
        user_key.zeroize();
        Ok(())
    }

    /// Pasang (atau ganti) kunci pemulihan dengan frasa baru.
    ///
    /// Frasa lama otomatis tidak berlaku lagi, jadi kunci baru selalu dibuat
    /// dengan parameter terbaru — brankas lama ikut naik ke 128 MiB saat
    /// frasa pemulihannya dibuat ulang.
    pub fn set_pemulihan(&mut self, frasa: &str, tanggal: &str) -> Result<()> {
        let salt = kdf::random_salt();
        let mut kunci_frasa = crate::frasa::kunci(frasa, &salt, kdf::DEFAULT_M_KIB)?;
        let blob = Sealed::buat(&kunci_frasa, &self.vault_key, AAD_PEMULIHAN);
        kunci_frasa.zeroize();
        self.file.pemulihan = Some(blob?);
        self.file.pemulihan_salt = B64.encode(salt);
        self.file.frasa_m_kib = kdf::DEFAULT_M_KIB;
        self.file.frasa_dibuat = tanggal.to_string();
        Ok(())
    }

    /// Catat kapan frasa pemulihan terakhir dibuat (dipakai setelah `create`).
    pub fn set_tanggal_frasa(&mut self, tanggal: &str) {
        self.file.frasa_dibuat = tanggal.to_string();
    }

    /// Tanggal frasa pemulihan terakhir (kosong untuk brankas lama).
    pub fn tanggal_frasa(&self) -> &str {
        &self.file.frasa_dibuat
    }

    pub fn punya_pemulihan(&self) -> bool {
        self.file.pemulihan.is_some()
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
            dihapus: None,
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
            .meta
            .brankas
            .iter()
            .any(|b| b.eq_ignore_ascii_case(bersih))
        {
            return Err(VaultError::Format(
                "brankas dengan nama itu sudah ada".into(),
            ));
        }
        self.meta.brankas.push(bersih.to_string());
        Ok(())
    }

    /// Ganti nama brankas. Gaya ikut pindah; item tidak disentuh di sini —
    /// pemanggil yang memperbarui isi item (lihat `perintah.rs`).
    pub fn rename_brankas(&mut self, lama: &str, baru: &str) -> Result<()> {
        let bersih = baru.trim();
        if bersih.is_empty() {
            return Err(VaultError::Format("nama brankas tidak boleh kosong".into()));
        }
        if bersih.chars().count() > 40 {
            return Err(VaultError::Format("nama brankas terlalu panjang".into()));
        }
        let posisi = self
            .meta
            .brankas
            .iter()
            .position(|b| b == lama)
            .ok_or(VaultError::NotFound)?;

        if bersih == lama {
            return Ok(());
        }
        if self
            .meta
            .brankas
            .iter()
            .any(|b| b.eq_ignore_ascii_case(bersih))
        {
            return Err(VaultError::Format(
                "brankas dengan nama itu sudah ada".into(),
            ));
        }

        self.meta.brankas[posisi] = bersih.to_string();
        if let Some(g) = self.meta.gaya.remove(lama) {
            self.meta.gaya.insert(bersih.to_string(), g);
        }
        Ok(())
    }

    /// Hapus brankas dari daftar. Pemanggil wajib memastikan sudah kosong.
    pub fn hapus_brankas(&mut self, nama: &str) -> Result<()> {
        let posisi = self
            .meta
            .brankas
            .iter()
            .position(|b| b == nama)
            .ok_or(VaultError::NotFound)?;
        self.meta.brankas.remove(posisi);
        self.meta.gaya.remove(nama);
        Ok(())
    }

    /// Atur ikon dan warna brankas. Nama harus sudah ada.
    pub fn set_gaya(&mut self, nama: &str, ikon: &str, warna: &str) -> Result<()> {
        if !self.meta.brankas.iter().any(|b| b == nama) {
            return Err(VaultError::NotFound);
        }
        self.meta.gaya.insert(
            nama.to_string(),
            Gaya {
                ikon: ikon.to_string(),
                warna: warna.to_string(),
            },
        );
        Ok(())
    }

    /// Gaya semua brankas; brankas tanpa gaya tidak muncul di peta.
    pub fn gaya_brankas(&self) -> std::collections::BTreeMap<String, Gaya> {
        self.meta.gaya.clone()
    }

    pub fn brankas_list(&self) -> Vec<String> {
        self.meta.brankas.clone()
    }

    /// Kunci vault, dipakai modul lampiran untuk menyegel berkas terpisah.
    pub(crate) fn kunci_vault(&self) -> Key {
        self.vault_key
    }

    pub fn id_vault(&self) -> String {
        self.meta.id.clone()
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
    /// Hitung ulang node otomatis untuk seluruh item.
    ///
    /// Dipanggil setelah item disimpan atau dihapus, dan sekali saat brankas
    /// dibuka (supaya item lama ikut mendapat node). Aman diulang: hasilnya
    /// selalu dihitung dari nol, tidak menumpuk.
    pub fn perbarui_node(&mut self) -> Result<usize> {
        let semua = self.all_items()?;

        // ringkasan (judul, surel) untuk pencocokan lintas item
        let ringkas: Vec<(String, String)> = semua
            .iter()
            .map(|(_, it)| {
                let surel = it
                    .fields
                    .get("email")
                    .and_then(|v| v.as_str())
                    .unwrap_or("")
                    .to_string();
                (it.judul.clone(), surel)
            })
            .collect();

        let mut berubah = 0usize;
        for (i, (id, it)) in semua.iter().enumerate() {
            let lain: Vec<(String, String)> = ringkas
                .iter()
                .enumerate()
                .filter(|(j, _)| *j != i)
                .map(|(_, r)| r.clone())
                .collect();
            let node = crate::node::hitung_node(it, &lain);
            if node != it.nodes {
                let mut baru = it.clone();
                baru.nodes = node;
                self.update_item(id, &baru)?;
                berubah += 1;
            }
        }
        Ok(berubah)
    }

    /// Pindahkan medan "Username" lama (kategori login) ke kolom email.
    ///
    /// Kategori Login dulu punya medan tambahan `pengguna` di samping kolom
    /// email, sehingga formulir punya dua tempat mengisi hal yang sama. Medan
    /// itu dihapus dari formulir; isinya dipindah ke sini supaya data lama
    /// tidak seperti hilang.
    ///
    /// Idempoten: item yang sudah bersih dilewati, jadi memanggilnya setiap
    /// kali brankas dibuka tidak mengubah apa pun setelah jalan pertama.
    pub fn migrasi_warisan_login(&mut self) -> Result<usize> {
        let semua = self.all_items()?;
        let mut dipindah = 0usize;

        for (id, mut item) in semua {
            let kategori = item.kategori.clone();

            let Some(tambahan) = item.fields.get("tambahan").cloned() else {
                continue;
            };
            if !tambahan.is_object() {
                continue;
            }

            let email = item.fields.get("email").and_then(|v| v.as_str()).map(|s| s.to_string());
            let (email_baru, sisa) =
                crate::warisan::bersihkan_warisan(&kategori, email.as_deref(), &tambahan);

            if sisa == tambahan {
                continue;
            }

            item.fields.remove("email");
            if let Some(e) = email_baru.filter(|e| !e.trim().is_empty()) {
                item.fields
                    .insert("email".into(), serde_json::Value::String(e));
            }
            if let serde_json::Value::Object(o) = sisa {
                if o.is_empty() {
                    item.fields.remove("tambahan");
                } else {
                    item.fields
                        .insert("tambahan".into(), serde_json::Value::Object(o));
                }
            }

            self.update_item(&id, &item)?;
            dipindah += 1;
        }

        Ok(dipindah)
    }

    pub fn all_items(&self) -> Result<Vec<(String, Item)>> {
        let mut hasil = Vec::with_capacity(self.file.items.len());
        for rec in self.file.items.iter().filter(|r| r.dihapus.is_none()) {
            hasil.push((rec.id.clone(), self.get_item(&rec.id)?));
        }
        Ok(hasil)
    }

    /// Isi Sampah: id, item, dan tanggal dibuang.
    pub fn sampah_items(&self) -> Result<Vec<(String, Item, String)>> {
        let mut hasil = Vec::new();
        for rec in self.file.items.iter().filter(|r| r.dihapus.is_some()) {
            let tanggal = rec.dihapus.clone().unwrap_or_default();
            hasil.push((rec.id.clone(), self.get_item(&rec.id)?, tanggal));
        }
        Ok(hasil)
    }

    /// Pindahkan ke Sampah: item tidak dibuang, hanya ditandai.
    pub fn buang_item(&mut self, id: &str, tanggal: &str) -> Result<()> {
        let rec = self
            .file
            .items
            .iter_mut()
            .find(|r| r.id == id)
            .ok_or(VaultError::NotFound)?;
        rec.dihapus = Some(tanggal.to_string());
        Ok(())
    }

    /// Ambil kembali dari Sampah.
    pub fn pulihkan_item(&mut self, id: &str) -> Result<()> {
        let rec = self
            .file
            .items
            .iter_mut()
            .find(|r| r.id == id)
            .ok_or(VaultError::NotFound)?;
        rec.dihapus = None;
        Ok(())
    }

    /// Hapus permanen, hanya boleh dari Sampah.
    pub fn hapus_permanen(&mut self, id: &str) -> Result<()> {
        let sebelum = self.file.items.len();
        self.file.items.retain(|r| r.id != id);
        if self.file.items.len() == sebelum {
            return Err(VaultError::NotFound);
        }
        Ok(())
    }

    pub fn delete_item(&mut self, id: &str) -> Result<()> {
        let sebelum = self.file.items.len();
        self.file.items.retain(|r| r.id != id);
        if self.file.items.len() == sebelum {
            return Err(VaultError::NotFound);
        }
        Ok(())
    }

    /// Serialisasi dengan meta disegel ulang dan tingkat atas dikosongkan.
    pub fn to_json(&self) -> Result<String> {
        let mut salinan = self.file.clone();
        salinan.version = VERSION;
        salinan.id = String::new();
        salinan.brankas = Vec::new();
        salinan.meta = Some(seal_meta(&self.vault_key, &self.meta)?);
        serde_json::to_string_pretty(&salinan)
            .map_err(|e| VaultError::Format(format!("vault tidak bisa diserialisasi: {e}")))
    }

    pub fn from_json(teks: &str) -> Result<VaultFile> {
        serde_json::from_str(teks).map_err(|e| VaultError::Format(format!("file rusak: {e}")))
    }
}

fn seal_meta(vault_key: &Key, meta: &Meta) -> Result<Sealed> {
    let isi = serde_json::to_vec(meta)
        .map_err(|e| VaultError::Format(format!("meta tidak bisa diserialisasi: {e}")))?;
    Sealed::buat(vault_key, &isi, AAD_META)
}

/// Ambil metadata: dari `meta` terenkripsi (v2) atau dari tingkat atas (v1).
fn baca_meta(file: &VaultFile, vault_key: &Key) -> Result<Meta> {
    match &file.meta {
        Some(blob) => {
            let isi = blob.buka(vault_key, AAD_META)?;
            serde_json::from_slice(&isi).map_err(|e| VaultError::Format(format!("meta rusak: {e}")))
        }
        None => Ok(Meta {
            id: if file.id.is_empty() {
                uuid::Uuid::new_v4().to_string()
            } else {
                file.id.clone()
            },
            brankas: file.brankas.clone(),
            gaya: Default::default(),
        }),
    }
}