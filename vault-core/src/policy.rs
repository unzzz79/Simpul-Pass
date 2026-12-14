//! Aturan kekuatan kunci master.
//!
//! Dipakai di dua tempat: layar buat brankas dan layar ganti kunci master.
//! Aturannya sengaja sederhana dan bisa dijelaskan ke pemakai satu per satu,
//! bukan skor samar seperti "lemah/sedang/kuat".

/// Hasil pemeriksaan satu kunci master.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Periksa {
    pub panjang_cukup: bool,
    pub besar_kecil: bool,
    pub ada_angka: bool,
    pub ada_simbol: bool,
    pub ada_spasi: bool,
}

impl Periksa {
    pub fn lulus(&self) -> bool {
        self.panjang_cukup
            && self.besar_kecil
            && self.ada_angka
            && self.ada_simbol
            && !self.ada_spasi
    }

    /// Kalimat yang menyebut syarat pertama yang belum terpenuhi.
    pub fn alasan(&self) -> String {
        if self.ada_spasi {
            return "kunci master tidak boleh mengandung spasi".into();
        }
        if !self.panjang_cukup {
            return "kunci master minimal 15 karakter".into();
        }
        if !self.besar_kecil {
            return "kunci master harus memuat huruf besar dan huruf kecil".into();
        }
        if !self.ada_angka {
            return "kunci master harus memuat angka".into();
        }
        if !self.ada_simbol {
            return "kunci master harus memuat simbol".into();
        }
        String::new()
    }
}

/// Periksa satu kunci master terhadap semua syarat.
pub fn periksa(sandi: &str) -> Periksa {
    let ada_besar = sandi.chars().any(|c| c.is_uppercase());
    let ada_kecil = sandi.chars().any(|c| c.is_lowercase());
    let ada_angka = sandi.chars().any(|c| c.is_ascii_digit());
    // simbol: apa pun yang bukan huruf, bukan angka, dan bukan spasi
    let ada_simbol = sandi
        .chars()
        .any(|c| !c.is_alphanumeric() && !c.is_whitespace());
    let ada_spasi = sandi.chars().any(|c| c.is_whitespace());

    Periksa {
        panjang_cukup: sandi.chars().count() >= 15,
        besar_kecil: ada_besar && ada_kecil,
        ada_angka,
        ada_simbol,
        ada_spasi,
    }
}

/// Gagal dengan pesan yang menyebut syarat mana yang kurang.
pub fn wajib_lulus(sandi: &str) -> crate::error::Result<()> {
    let p = periksa(sandi);
    if p.lulus() {
        Ok(())
    } else {
        Err(crate::error::VaultError::WeakPassword(p.alasan()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn sandi_kuat_lulus() {
        assert!(periksa("KudaBiru#2026kuat").lulus());
    }

    #[test]
    fn kurang_dari_lima_belas_ditolak() {
        assert!(!periksa("Kuda#Biru2026").panjang_cukup);
    }

    #[test]
    fn tanpa_huruf_besar_ditolak() {
        assert!(!periksa("kudabiru#2026panjang").besar_kecil);
    }

    #[test]
    fn tanpa_angka_ditolak() {
        assert!(!periksa("KudaBiru#panjangsekali").ada_angka);
    }

    #[test]
    fn tanpa_simbol_ditolak() {
        assert!(!periksa("KudaBiru2026panjangsekali").ada_simbol);
    }

    #[test]
    fn spasi_ditolak_walau_panjang() {
        let p = periksa("Kuda Biru # 2026 panjang");
        assert!(p.ada_spasi);
        assert!(!p.lulus());
    }

    #[test]
    fn alasan_menyebut_spasi_dulu() {
        let p = periksa("Kuda Biru");
        assert!(p.alasan().contains("spasi"));
    }
}
