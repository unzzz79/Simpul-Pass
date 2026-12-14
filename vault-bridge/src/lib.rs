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
    /// Semua domain item. Versi web menyimpan daftar, bukan satu nilai.
    pub domain: Vec<String>,
    pub tag: Vec<String>,
    /// Node otomatis: judul item lain dengan surel sama. Dihitung ulang Rust
    /// setiap menyimpan; dari UI hanya dibaca.
    pub node: Vec<String>,
    /// Tanggal ISO (YYYY-MM-DD) perubahan terakhir.
    pub diubah: String,
    /// Tanggal ISO pembuatan.
    pub dibuat: String,
    /// Berapa kali item pernah diubah.
    pub ubah_kali: u32,
    pub semat: bool,
    /// Isian khusus per jenis item (SSID, nomor kartu, host SSH, dan lainnya).
    /// Dipakai daftar pasangan karena UniFFI belum mendukung peta langsung.
    pub tambahan: Vec<MedanTambahan>,
    /// Ikon khusus berupa data URL. Kosong berarti favicon atau huruf pertama.
    pub ikon: String,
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

        let dibuat = teks("dibuat");
        ItemKotak {
            id,
            kategori: item.kategori.clone(),
            judul: item.judul.clone(),
            pengguna: teks("pengguna"),
            sandi: teks("sandi"),
            brankas: teks("brankas"),
            catatan: teks("catatan"),
            totp: teks("totp"),
            domain: item.domains.clone(),
            tag: item.tags.clone(),
            node: item.nodes.clone(),
            diubah: teks("diubah"),
            dibuat: if dibuat.is_empty() {
                teks("diubah")
            } else {
                dibuat
            },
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
            tambahan: item
                .fields
                .get("tambahan")
                .and_then(|v| v.as_object())
                .map(|o| {
                    o.iter()
                        .filter_map(|(k, v)| {
                            v.as_str().map(|s| MedanTambahan {
                                kunci: k.clone(),
                                nilai: s.to_string(),
                            })
                        })
                        .collect()
                })
                .unwrap_or_default(),
            ikon: teks("ikon"),
        }
    }

    fn ke_item(&self) -> Item {
        let mut item = Item {
            kategori: self.kategori.clone(),
            judul: self.judul.clone(),
            tags: self.tag.clone(),
            domains: self.domain.clone(),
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
        isi("diubah", &self.diubah);
        isi("dibuat", &self.dibuat);
        isi("ikon", &self.ikon);

        if self.ubah_kali > 0 {
            item.fields.insert(
                "ubah_kali".into(),
                serde_json::Value::Number(self.ubah_kali.into()),
            );
        }
        if self.semat {
            item.fields
                .insert("semat".into(), serde_json::Value::Bool(true));
        }
        if !self.tambahan.is_empty() {
            let obj: serde_json::Map<String, serde_json::Value> = self
                .tambahan
                .iter()
                .map(|m| (m.kunci.clone(), serde_json::Value::String(m.nilai.clone())))
                .collect();
            item.fields
                .insert("tambahan".into(), serde_json::Value::Object(obj));
        }

        item
    }
}

/// Satu isian khusus: nama kolom dan nilainya.
#[derive(Debug, Clone, uniffi::Record)]
pub struct MedanTambahan {
    pub kunci: String,
    pub nilai: String,
}

/// Satu item di Sampah: isi item + tanggal dipindahkan.
#[derive(Debug, Clone, uniffi::Record)]
pub struct ItemSampah {
    pub item: ItemKotak,
    pub tanggal: String,
}

/// Rupa satu brankas: ikon dan warna.
#[derive(Debug, Clone, uniffi::Record)]
pub struct GayaBrankas {
    pub nama: String,
    pub ikon: String,
    pub warna: String,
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

    pub fn daftar_gaya_brankas(&self) -> Hasil<Vec<GayaBrankas>> {
        let vault = self.kunci()?;
        Ok(vault
            .gaya_brankas()
            .into_iter()
            .map(|(nama, g)| GayaBrankas {
                nama,
                ikon: g.ikon.clone(),
                warna: g.warna.clone(),
            })
            .collect())
    }

    pub fn semua_item(&self) -> Hasil<Vec<ItemKotak>> {
        let vault = self.kunci()?;
        Ok(vault
            .all_items()?
            .into_iter()
            .map(|(id, item)| ItemKotak::dari(id, &item))
            .collect())
    }

    /// Item terkini; kosong bila id tidak ada (mis. sudah dipindah ke Sampah).
    pub fn ambil_item(&self, id: String) -> Hasil<Option<ItemKotak>> {
        let vault = self.kunci()?;
        match vault.get_item(&id) {
            Ok(item) => Ok(Some(ItemKotak::dari(id, &item))),
            Err(_) => Ok(None),
        }
    }

    pub fn tambah_item(&self, item: ItemKotak) -> Hasil<String> {
        let mut vault = self.kunci()?;
        Ok(vault.add_item(&item.ke_item())?)
    }

    pub fn ubah_item(&self, id: String, item: ItemKotak) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.update_item(&id, &item.ke_item())?)
    }

    /// Hapus permanen. Untuk memindahkan ke Sampah, pakai `buang_item`.
    pub fn hapus_item(&self, id: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.delete_item(&id)?)
    }

    /// Pindahkan item ke Sampah.
    pub fn buang_item(&self, id: String, tanggal: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.buang_item(&id, &tanggal)?)
    }

    pub fn daftar_sampah(&self) -> Hasil<Vec<ItemSampah>> {
        let vault = self.kunci()?;
        Ok(vault
            .sampah_items()?
            .into_iter()
            .map(|(id, item, tanggal)| ItemSampah {
                item: ItemKotak::dari(id, &item),
                tanggal,
            })
            .collect())
    }

    pub fn pulihkan_item(&self, id: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.pulihkan_item(&id)?)
    }

    pub fn hapus_permanen(&self, id: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.hapus_permanen(&id)?)
    }

    /// Kosongkan Sampah sekaligus. Mengembalikan jumlah yang dibuang.
    pub fn kosongkan_sampah(&self) -> Hasil<u32> {
        let mut vault = self.kunci()?;
        let isi = vault.sampah_items()?;
        let mut jumlah = 0u32;
        for (id, _, _) in isi {
            if vault.hapus_permanen(&id).is_ok() {
                jumlah += 1;
            }
        }
        Ok(jumlah)
    }

    pub fn tambah_brankas(&self, nama: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.add_brankas(&nama)?)
    }

    pub fn ubah_brankas(&self, lama: String, baru: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.rename_brankas(&lama, &baru)?)
    }

    pub fn hapus_brankas(&self, nama: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.hapus_brankas(&nama)?)
    }

    pub fn set_gaya_brankas(&self, nama: String, ikon: String, warna: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.set_gaya(&nama, &ikon, &warna)?)
    }

    pub fn ganti_sandi(&self, lama: String, baru: String) -> Hasil<()> {
        let mut vault = self.kunci()?;
        Ok(vault.change_password(&lama, &baru)?)
    }

    /// Kode 2FA saat ini untuk sebuah seed base32.
    pub fn kode_totp(&self, seed: String, detik: u64) -> Hasil<String> {
        Ok(vault_core::totp::hitung(&seed, detik, 6)?)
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

/// Sisa detik sampai kode 2FA berganti.
#[uniffi::export]
pub fn sisa_totp(detik: u64) -> u64 {
    vault_core::totp::sisa(detik)
}
