//! Kesalahan yang mungkin muncul di `vault-core`.
//!
//! Penting: pesan untuk pengguna **tidak boleh** membocorkan apakah password
//! salah atau datanya rusak. Keduanya memakai `WrongPassword`.

use thiserror::Error;

#[derive(Debug, Error)]
pub enum VaultError {
    /// Password salah, atau ciphertext sudah diubah orang lain.
    #[error("password salah atau vault rusak")]
    WrongPassword,

    /// Struktur data tidak sesuai harapan.
    #[error("data tidak valid: {0}")]
    Corrupt(String),

    /// Kegagalan internal kriptografi (bukan salah password).
    #[error("kriptografi gagal: {0}")]
    Crypto(String),

    /// Kegagalan serialisasi / parsing.
    #[error("serialisasi gagal: {0}")]
    Format(String),

    /// Item tidak ditemukan.
    #[error("item tidak ditemukan")]
    NotFound,

    /// Kunci master tidak memenuhi syarat kekuatan.
    #[error("{0}")]
    WeakPassword(String),
}

pub type Result<T> = std::result::Result<T, VaultError>;
