//! Frasa pemulihan: 12 atau 24 kata BIP39 sebagai jalan masuk cadangan.
//!
//! Kenapa 2048 kata (BIP39), bukan kamus besar:
//! - 2048 kata, tiap kata 4 huruf pertama unik, tanpa kata yang mirip bunyi.
//!   Frasa lebih mudah dibaca ulang tanpa salah tulis.
//! - Kekuatan tidak datang dari jumlah kata di kamus, tapi dari jumlah kata
//!   yang dipilih. 12 kata × 11 bit = 132 bit, 24 kata = 264 bit.
//! - Kamus 100.000 kata memang menambah entropi per kata, tapi orang
//!   cenderung memilih kata yang familiar — ruang nyatanya jauh lebih kecil.
//!
//! Daftar kata disimpan di `bip39-english.txt` di akar crate ini dan ditanam
//! ke biner saat kompilasi, jadi tidak ada berkas yang perlu dibaca saat
//! aplikasi berjalan.

use rand::RngCore;
use zeroize::Zeroize;

use crate::error::{Result, VaultError};
use crate::kdf;

/// Daftar kata BIP39 bahasa Inggris, 2048 kata.
const DAFTAR: &str = include_str!("../bip39-english.txt");

/// Jumlah kata yang diizinkan.
pub const PANJANG_SAH: [usize; 2] = [12, 24];

fn kata() -> Vec<&'static str> {
    DAFTAR
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty())
        .collect()
}

/// Buat frasa acak dengan jumlah kata tertentu.
///
/// Acakannya dari `OsRng` — sumber acak sistem, bukan PRNG waktu.
pub fn buat(jumlah: usize) -> Result<String> {
    if !PANJANG_SAH.contains(&jumlah) {
        return Err(VaultError::Format(format!(
            "frasa pemulihan harus {PANJANG_SAH:?} kata"
        )));
    }
    let daftar = kata();
    if daftar.len() != 2048 {
        return Err(VaultError::Corrupt(format!(
            "daftar kata rusak: {} kata, seharusnya 2048",
            daftar.len()
        )));
    }
    let mut acak = vec![0u8; jumlah * 2];
    rand::rngs::OsRng.fill_bytes(&mut acak);

    let pilihan: Vec<&str> = acak
        .chunks(2)
        .map(|dua| daftar[u16::from_le_bytes([dua[0], dua[1]]) as usize % 2048])
        .collect();

    let teks = pilihan.join(" ");
    let mut acak_bersih = acak;
    acak_bersih.zeroize();
    Ok(teks)
}

/// Rapikan frasa dari ketikan pemakai: huruf kecil, satu spasi, tanpa tanda baca.
pub fn rapikan(frasa: &str) -> String {
    frasa
        .to_lowercase()
        .chars()
        .map(|c| if c.is_ascii_alphabetic() { c } else { ' ' })
        .collect::<String>()
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
}

/// Periksa bahwa setiap kata ada di daftar dan jumlahnya sah.
///
/// Mengembalikan kata yang tidak dikenal, supaya UI bisa menunjuk kesalahannya.
pub fn periksa(frasa: &str) -> Result<Vec<String>> {
    let bersih = rapikan(frasa);
    let bagian: Vec<&str> = bersih.split(' ').filter(|s| !s.is_empty()).collect();

    if !PANJANG_SAH.contains(&bagian.len()) {
        return Err(VaultError::Format(format!(
            "frasa harus {} kata, sekarang {} kata",
            PANJANG_SAH
                .iter()
                .map(|n| n.to_string())
                .collect::<Vec<_>>()
                .join(" atau "),
            bagian.len()
        )));
    }

    let daftar = kata();
    let asing: Vec<String> = bagian
        .iter()
        .filter(|k| !daftar.contains(k))
        .map(|k| k.to_string())
        .collect();

    if !asing.is_empty() {
        return Err(VaultError::Format(format!(
            "kata tidak dikenal: {}",
            asing.join(", ")
        )));
    }
    Ok(bagian.iter().map(|k| k.to_string()).collect())
}

/// Turunkan kunci pembungkus dari frasa pemulihan.
///
/// Memakai Argon2id dengan salt tersendiri (`SALT_FRASA`), jadi kunci ini
/// tidak bisa dipakai silang dengan kunci master.
pub fn kunci(frasa: &str, salt: &[u8], m_kib: u32) -> Result<crate::crypto::Key> {
    let bersih = rapikan(frasa);
    periksa(&bersih)?;
    kdf::derive(&bersih, salt, m_kib, kdf::DEFAULT_T, kdf::DEFAULT_P)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn daftar_berisi_2048_kata() {
        assert_eq!(kata().len(), 2048);
    }

    #[test]
    fn frasa_dua_belas_kata() {
        let f = buat(12).unwrap();
        assert_eq!(f.split(' ').count(), 12);
        assert!(periksa(&f).is_ok());
    }

    #[test]
    fn frasa_dua_puluh_empat_kata() {
        let f = buat(24).unwrap();
        assert_eq!(f.split(' ').count(), 24);
        assert!(periksa(&f).is_ok());
    }

    #[test]
    fn jumlah_kata_lain_ditolak() {
        assert!(buat(13).is_err());
        assert!(periksa("satu dua tiga").is_err());
    }

    #[test]
    fn kata_asing_ditolak() {
        let hasil = periksa(
            "abandon ability able about above absent absorb abstract absurd abuse access zzzz",
        );
        assert!(hasil.is_err());
        assert!(hasil.unwrap_err().to_string().contains("zzzz"));
    }

    #[test]
    fn rapikan_membuang_tanda_baca() {
        assert_eq!(
            rapikan("  Abandon, ABILITY!  able "),
            "abandon ability able"
        );
    }

    #[test]
    fn dua_frasa_berbeda_menghasilkan_kunci_berbeda() {
        let a = kunci(&buat(12).unwrap(), b"0123456789abcdef", kdf::DEFAULT_M_KIB).unwrap();
        let b = kunci(&buat(12).unwrap(), b"0123456789abcdef", kdf::DEFAULT_M_KIB).unwrap();
        assert_ne!(a, b);
    }
}
