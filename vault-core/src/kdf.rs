//! Penurunan kunci dari password memakai Argon2id.
//!
//! Kenapa Argon2id, bukan bcrypt seperti Proton Pass:
//! - bcrypt memotong password di 72 byte dan relatif murah di GPU/ASIC
//! - Argon2id memory-hard: menyerangnya butuh RAM besar, bukan cuma CPU
//!
//! Parameter disimpan di dalam vault, sehingga bisa dinaikkan di masa depan
//! tanpa merusak vault lama.

use argon2::{Algorithm, Argon2, Params, Version};

use crate::crypto::Key;
use crate::error::{Result, VaultError};

/// 128 MiB — dinaikkan 4 Des 2026: dua kali lebih mahal untuk penyerang,
/// masih wajar di desktop dan HP modern (buka brankas ±0,8 detik).
pub const DEFAULT_M_KIB: u32 = 131_072;

/// Parameter lama untuk kunci pemulihan pada brankas yang dibuat sebelum
/// kenaikan ini. Disimpan per berkas (lihat `frasa_m_kib`), jadi frasa lama
/// tetap bisa membuka brankas lama.
pub const FRASA_M_KIB_LAMA: u32 = 65_536;
/// 3 iterasi.
pub const DEFAULT_T: u32 = 3;
/// 4 lane paralel.
pub const DEFAULT_P: u32 = 4;

pub const SALT_LEN: usize = 16;

pub fn random_salt() -> [u8; SALT_LEN] {
    let mut s = [0u8; SALT_LEN];
    rand::rngs::OsRng.fill_bytes(&mut s);
    s
}

use rand::RngCore;

/// Turunkan kunci 32 byte dari password + salt.
pub fn derive(password: &str, salt: &[u8], m_kib: u32, t: u32, p: u32) -> Result<Key> {
    if password.is_empty() {
        return Err(VaultError::Corrupt("password kosong".into()));
    }
    let params = Params::new(m_kib, t, p, Some(32))
        .map_err(|e| VaultError::Corrupt(format!("parameter KDF tidak valid: {e}")))?;
    let argon = Argon2::new(Algorithm::Argon2id, Version::V0x13, params);

    let mut out = [0u8; 32];
    argon
        .hash_password_into(password.as_bytes(), salt, &mut out)
        .map_err(|e| VaultError::Crypto(format!("argon2 gagal: {e}")))?;
    Ok(out)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deterministik() {
        let salt = b"saltsaltsaltsalt";
        let a = derive("kata-sandi-ku", salt, 1024, 1, 1).unwrap();
        let b = derive("kata-sandi-ku", salt, 1024, 1, 1).unwrap();
        assert_eq!(a, b);
    }

    #[test]
    fn salt_berbeda_hasil_beda() {
        let a = derive("sama", b"saltsaltsaltsalt", 1024, 1, 1).unwrap();
        let b = derive("sama", b"saltsaltsaltsala", 1024, 1, 1).unwrap();
        assert_ne!(a, b);
    }

    #[test]
    fn password_berbeda_hasil_beda() {
        let salt = b"saltsaltsaltsalt";
        let a = derive("satu", salt, 1024, 1, 1).unwrap();
        let b = derive("dua", salt, 1024, 1, 1).unwrap();
        assert_ne!(a, b);
    }

    #[test]
    fn password_kosong_ditolak() {
        assert!(derive("", b"saltsaltsaltsalt", 1024, 1, 1).is_err());
    }
}
