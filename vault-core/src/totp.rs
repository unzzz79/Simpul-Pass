//! TOTP (RFC 6238) — kode 2FA yang berubah tiap 30 detik.
//!
//! Dipakai untuk menampilkan kode dari seed yang disimpan di item.
//! Seed disimpan dalam base32 (format yang diberikan situs saat
//! mengaktifkan 2FA), boleh mengandung spasi dan tanda hubung.

use hmac::{Hmac, Mac};
use sha1::Sha1;

use crate::error::{Result, VaultError};

type HmacSha1 = Hmac<Sha1>;

/// Langkah waktu TOTP, dalam detik.
pub const LANGKAH: u64 = 30;

/// Decode base32 tanpa padding (RFC 4648, huruf besar/kecil sama).
pub fn decode_base32(teks: &str) -> Result<Vec<u8>> {
    let bersih: String = teks
        .chars()
        .filter(|c| !c.is_whitespace() && *c != '-')
        .collect::<String>()
        .to_uppercase();

    let mut keluaran = Vec::with_capacity(bersih.len() * 5 / 8);
    let mut buffer: u32 = 0;
    let mut bit: u32 = 0;

    for c in bersih.chars() {
        let nilai = match c {
            'A'..='Z' => c as u32 - 'A' as u32,
            '2'..='7' => c as u32 - '2' as u32 + 26,
            '=' => break,
            _ => {
                return Err(VaultError::Corrupt(format!(
                    "seed 2FA memuat karakter tidak sah: {c:?}"
                )))
            }
        };
        buffer = (buffer << 5) | nilai;
        bit += 5;
        if bit >= 8 {
            bit -= 8;
            keluaran.push((buffer >> bit) as u8);
            buffer &= (1 << bit) - 1;
        }
    }
    if keluaran.is_empty() {
        return Err(VaultError::Corrupt("seed 2FA kosong".into()));
    }
    Ok(keluaran)
}

/// Ambil seed base32 dari apa pun yang biasanya tersimpan di item.
///
/// Ekspor dari Bitwarden, Proton Pass, 1Password, dan Aegis menaruh URI
/// lengkap di kolom 2FA (`otpauth://totp/Issuer:akun?secret=BASE32&issuer=…`),
/// bukan base32 polos. Tanpa ini kode gagal dihitung dan tampil sebagai
/// "••• •••" tanpa penjelasan.
pub fn seed_dari(teks: &str) -> String {
    let t = teks.trim();
    if !t.to_lowercase().starts_with("otpauth://") {
        return t.to_string();
    }
    // ambil parameter `secret=` sampai `&`, `#`, atau akhir
    let Some(pos) = t.to_lowercase().find("secret=") else {
        return t.to_string();
    };
    let sesudah = &t[pos + "secret=".len()..];
    let akhir = sesudah
        .find(['&', '#'])
        .unwrap_or(sesudah.len());
    let seed = sesudah[..akhir].trim();
    if seed.is_empty() {
        t.to_string()
    } else {
        seed.to_string()
    }
}

/// Hitung kode TOTP. `detik` adalah UNIX timestamp (detik).
pub fn hitung(seed_base32: &str, detik: u64, digit: u32) -> Result<String> {
    if !(6..=8).contains(&digit) {
        return Err(VaultError::Corrupt("jumlah digit TOTP harus 6..8".into()));
    }
    let kunci = decode_base32(&seed_dari(seed_base32))?;
    let langkah = detik / LANGKAH;

    let mut mac = HmacSha1::new_from_slice(&kunci)
        .map_err(|e| VaultError::Crypto(format!("hmac gagal: {e}")))?;
    mac.update(&langkah.to_be_bytes());
    let hasil = mac.finalize().into_bytes();

    // dynamic truncation (RFC 4226 §5.4)
    let offset = (hasil[19] & 0x0f) as usize;
    let biner = ((hasil[offset] as u32 & 0x7f) << 24)
        | ((hasil[offset + 1] as u32) << 16)
        | ((hasil[offset + 2] as u32) << 8)
        | (hasil[offset + 3] as u32);

    let modulo = 10u32.pow(digit);
    Ok(format!(
        "{:0width$}",
        biner % modulo,
        width = digit as usize
    ))
}

/// Sisa detik sampai kode berganti.
pub fn sisa(detik: u64) -> u64 {
    LANGKAH - (detik % LANGKAH)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Vektor uji resmi RFC 6238 Lampiran B (SHA-1).
    /// Seed ASCII "12345678901234567890" → base32.
    const SEED: &str = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

    #[test]
    fn vektor_rfc_6238() {
        let kasus = [
            (59u64, "94287082"),
            (1_111_111_109, "07081804"),
            (1_111_111_111, "14050471"),
            (1_234_567_890, "89005924"),
            (2_000_000_000, "69279037"),
            (20_000_000_000, "65353130"),
        ];
        for (detik, harap) in kasus {
            let dapat = hitung(SEED, detik, 8).unwrap();
            assert_eq!(dapat, harap, "gagal pada detik {detik}");
        }
    }

    #[test]
    fn enam_digit_adalah_ekor_delapan_digit() {
        let delapan = hitung(SEED, 59, 8).unwrap();
        let enam = hitung(SEED, 59, 6).unwrap();
        assert_eq!(enam, delapan[2..]);
    }

    #[test]
    fn seed_dari_uri_otpauth() {
        // bentuk yang muncul di ekspor Bitwarden / Proton Pass / Aegis
        assert_eq!(
            seed_dari("otpauth://totp/GitHub:aku?secret=JBSWY3DPEHPK3PXP&issuer=GitHub"),
            "JBSWY3DPEHPK3PXP"
        );
        // tanpa parameter lain
        assert_eq!(
            seed_dari("otpauth://totp/X?secret=JBSWY3DPEHPK3PXP"),
            "JBSWY3DPEHPK3PXP"
        );
        // base32 polos dibiarkan apa adanya
        assert_eq!(seed_dari(" JBSWY3DPEHPK3PXP "), "JBSWY3DPEHPK3PXP");
    }

    #[test]
    fn uri_otpauth_menghasilkan_kode_sama_dengan_seed_polos() {
        let uri = "otpauth://totp/B?secret=JBSWY3DPEHPK3PXP&issuer=B";
        assert_eq!(
            hitung(uri, 1_700_000_000, 6).unwrap(),
            hitung("JBSWY3DPEHPK3PXP", 1_700_000_000, 6).unwrap()
        );
    }

    #[test]
    fn spasi_dan_huruf_kecil_diterima() {
        let acak = "gezd gnbv gy3t qojq gezd gnbv gy3t qojq";
        assert_eq!(hitung(acak, 59, 8).unwrap(), "94287082");
    }

    #[test]
    fn seed_salah_ditolak() {
        assert!(hitung("bukan base32 !!!", 59, 6).is_err());
        assert!(hitung("", 59, 6).is_err());
    }

    #[test]
    fn digit_di_luar_batas_ditolak() {
        assert!(hitung(SEED, 59, 5).is_err());
        assert!(hitung(SEED, 59, 9).is_err());
    }

    #[test]
    fn sisa_dalam_rentang() {
        assert_eq!(sisa(0), 30);
        assert_eq!(sisa(29), 1);
        assert_eq!(sisa(30), 30);
    }
}
