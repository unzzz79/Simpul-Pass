//! # vault-core — inti kriptografi SIMPUL
//!
//! Crate ini **tidak punya UI dan tidak menyentuh jaringan**. Semua yang
//! berhubungan dengan kunci, enkripsi, dan penyimpanan item ada di sini,
//! supaya bisa diuji tanpa membuka aplikasi.
//!
//! ## Contoh
//!
//! ```no_run
//! use vault_core::{Item, Vault};
//!
//! let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
//! let id = vault.add_item(&Item {
//!     kategori: "Login".into(),
//!     judul: "GitHub".into(),
//!     ..Default::default()
//! }).unwrap();
//!
//! let teks = vault.to_json().unwrap();
//! let file = Vault::from_json(&teks).unwrap();
//! let vault = Vault::unlock(file, "KudaBiru#2026kuat").unwrap();
//! assert_eq!(vault.get_item(&id).unwrap().judul, "GitHub");
//! ```

pub mod crypto;
pub mod error;
pub mod frasa;
pub mod impor;
pub mod kdf;
pub mod lampiran;
pub mod node;
pub mod paket;
pub mod passkey;
pub mod pindah;
pub mod policy;
pub mod totp;
pub mod vault;

pub use error::{Result, VaultError};
pub use lampiran::LampiranMeta;
pub use vault::{Item, ItemRecord, Sealed, Vault, VaultFile};
