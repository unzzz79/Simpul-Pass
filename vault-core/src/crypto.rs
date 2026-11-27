//! Enkripsi simetris dengan XChaCha20-Poly1305.
//!
//! Nonce 24 byte dibuat acak untuk setiap enkripsi — dengan XChaCha, nonce
//! sepanjang ini cukup besar sehingga tabrakan acak praktis tidak terjadi
//! (berbeda dari ChaCha20 biasa yang nonce-nya cuma 12 byte).
//!
//! Setiap enkripsi menyertakan AAD (associated data) supaya ciphertext
//! terikat pada konteksnya: item A tidak bisa dipindah ke item B.

use chacha20poly1305::aead::{Aead, Payload};
use chacha20poly1305::{KeyInit, XChaCha20Poly1305, XNonce};
use rand::{rngs::OsRng, RngCore};

use crate::error::{Result, VaultError};

pub const KEY_LEN: usize = 32;
pub const NONCE_LEN: usize = 24;

pub type Key = [u8; KEY_LEN];

/// Kunci acak 32 byte dari CSPRNG sistem.
pub fn random_key() -> Key {
    let mut k = [0u8; KEY_LEN];
    OsRng.fill_bytes(&mut k);
    k
}

pub fn random_nonce() -> [u8; NONCE_LEN] {
    let mut n = [0u8; NONCE_LEN];
    OsRng.fill_bytes(&mut n);
    n
}

/// Enkripsi + autentikasi. Mengembalikan (ciphertext, nonce).
pub fn seal(key: &Key, plaintext: &[u8], aad: &[u8]) -> Result<(Vec<u8>, [u8; NONCE_LEN])> {
    let cipher = XChaCha20Poly1305::new(key.into());
    let nonce = random_nonce();
    let ct = cipher
        .encrypt(
            XNonce::from_slice(&nonce),
            Payload {
                msg: plaintext,
                aad,
            },
        )
        .map_err(|_| VaultError::Crypto("enkripsi gagal".into()))?;
    Ok((ct, nonce))
}

/// Dekripsi + verifikasi. Kegagalan autentikasi dilaporkan sebagai
/// `WrongPassword` supaya tidak membocorkan penyebab sebenarnya.
pub fn open(key: &Key, nonce: &[u8; NONCE_LEN], ciphertext: &[u8], aad: &[u8]) -> Result<Vec<u8>> {
    let cipher = XChaCha20Poly1305::new(key.into());
    cipher
        .decrypt(
            XNonce::from_slice(nonce),
            Payload {
                msg: ciphertext,
                aad,
            },
        )
        .map_err(|_| VaultError::WrongPassword)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn seal_buka_kembali() {
        let k = random_key();
        let (ct, n) = seal(&k, b"rahasia", b"konteks").unwrap();
        assert_eq!(open(&k, &n, &ct, b"konteks").unwrap(), b"rahasia");
    }

    #[test]
    fn kunci_salah_gagal() {
        let k = random_key();
        let lain = random_key();
        let (ct, n) = seal(&k, b"rahasia", b"").unwrap();
        assert!(open(&lain, &n, &ct, b"").is_err());
    }

    #[test]
    fn aad_berbeda_gagal() {
        let k = random_key();
        let (ct, n) = seal(&k, b"rahasia", b"item-a").unwrap();
        assert!(open(&k, &n, &ct, b"item-b").is_err());
    }

    #[test]
    fn ciphertext_diubah_gagal() {
        let k = random_key();
        let (mut ct, n) = seal(&k, b"rahasia", b"").unwrap();
        ct[0] ^= 0xFF;
        assert!(open(&k, &n, &ct, b"").is_err());
    }

    #[test]
    fn nonce_selalu_berbeda() {
        let k = random_key();
        let (_, n1) = seal(&k, b"sama", b"").unwrap();
        let (_, n2) = seal(&k, b"sama", b"").unwrap();
        assert_ne!(n1, n2);
    }
}
