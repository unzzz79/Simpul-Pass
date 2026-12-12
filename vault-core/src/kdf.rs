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

/// Batas atas parameter KDF yang mau diterima.
///
/// Berkas vault adalah masukan **tidak tepercaya**: `kdf_m_kib`, `kdf_t`, dan
/// `kdf_p` dibaca langsung dari JSON orang lain. Tanpa batas ini, berkas
/// berisi `kdf_m_kib = 4_000_000_000` membuat argon2 meminta alokasi 4 TB
/// (`vec![Block::default(); block_count]` di argon2 0.5.3 `src/lib.rs:230`).
/// Kegagalan alokasi di Rust bukan galat yang bisa ditangkap — proses langsung
/// dibunuh dengan "memory allocation of 4096000000000 bytes failed", jadi
/// membuka berkas jahat = aplikasi mati.
///
/// Batas dipasang di `derive()` dan bukan di pemanggil supaya jalur mana pun
/// (kunci master, frasa pemulihan, ganti sandi) ikut terlindungi dan tidak ada
/// yang bisa lupa memeriksa.
pub const M_MAKS: u32 = 256 * 1024;
pub const T_MAKS: u32 = 20;
pub const P_MAKS: u32 = 16;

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
    // Periksa SEBELUM argon2 menyentuh memori. Lihat M_MAKS.
    if m_kib > M_MAKS || t == 0 || t > T_MAKS || p == 0 || p > P_MAKS {
        return Err(VaultError::Corrupt(format!(
            "parameter KDF di luar batas: m={m_kib} KiB (maks {M_MAKS}), t={t} (maks {T_MAKS}), p={p} (maks {P_MAKS})"
        )));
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

    #[test]
    fn tolak_parameter_kdf_berlebihan() {
        let salt = b"saltsaltsaltsalt";
        // Berkas jahat: 4 TB. Tanpa batas ini argon2 meminta alokasi 4 TB dan
        // proses dibunuh allocator, bukan mengembalikan galat yang bisa ditangani.
        assert!(derive("sandi", salt, 4_000_000_000, 3, 4).is_err());
        assert!(derive("sandi", salt, M_MAKS + 1, 3, 4).is_err());
        assert!(derive("sandi", salt, 1024, T_MAKS + 1, 1).is_err());
        assert!(derive("sandi", salt, 1024, 1, P_MAKS + 1).is_err());
        assert!(derive("sandi", salt, 1024, 0, 1).is_err());
        assert!(derive("sandi", salt, 1024, 1, 0).is_err());
    }
}
