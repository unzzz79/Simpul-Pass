//! Pembersihan medan warisan: `pengguna` pada kategori login.
//!
//! Kategori Login dulu punya medan tambahan "Username" di samping kolom email,
//! sehingga formulir punya dua tempat mengisi hal yang sama. Medan itu dihapus
//! dari formulir. Fungsi di sini memindahkan isinya ke email supaya data lama
//! tidak seperti hilang, dan membuang kuncinya dari peta `tambahan`.
//!
//! Kategori lain (Server, Kunci SSH, WiFi, API Key) tetap memakai `pengguna` —
//! di sana istilahnya memang "Pengguna", bukan email.

use serde_json::Value;

/// Kunci yang dibersihkan khusus untuk kategori login.
const WARISAN_LOGIN: &[&str] = &["pengguna"];

/// Pindahkan medan warisan ke kolom yang sekarang dipakai.
///
/// `email` adalah isi kolom email saat ini; `tambahan` adalah peta isian
/// tambahan. Mengembalikan (email baru, tambahan yang sudah dibersihkan).
///
/// Aturan: isi warisan hanya dipakai bila email masih kosong. Kalau email sudah
/// terisi, isi warisan dibuang tanpa menimpa — pengguna sudah pindah ke kolom
/// yang benar, dan menimpanya berarti menghapus apa yang ia ketik belakangan.
pub fn bersihkan_warisan(
    kategori: &str,
    email: Option<&str>,
    tambahan: &Value,
) -> (Option<String>, Value) {
    let mut peta = match tambahan {
        Value::Object(o) => o.clone(),
        _ => return (email.map(|s| s.to_string()), tambahan.clone()),
    };

    if kategori != "login" {
        return (email.map(|s| s.to_string()), Value::Object(peta));
    }

    let mut email_akhir = email.map(|s| s.to_string());

    for kunci in WARISAN_LOGIN {
        let Some(nilai) = peta.remove(*kunci) else { continue };
        let Some(teks) = nilai.as_str() else { continue };
        let teks = teks.trim();
        if teks.is_empty() {
            continue;
        }
        let kosong = email_akhir
            .as_deref()
            .map(|v| v.trim().is_empty())
            .unwrap_or(true);
        if kosong {
            email_akhir = Some(teks.to_string());
        }
    }

    (email_akhir, Value::Object(peta))
}

#[cfg(test)]
mod uji {
    use super::*;
    use serde_json::json;

    #[test]
    fn email_kosong_diisi_dari_username_lama() {
        let (email, sisa) = bersihkan_warisan("login", Some(""), &json!({"pengguna": "rizky.unzzz"}));
        assert_eq!(email.as_deref(), Some("rizky.unzzz"));
        assert_eq!(sisa, json!({}), "kunci pengguna harus hilang");
    }

    #[test]
    fn email_terisi_tidak_ditimpa() {
        let (email, _) = bersihkan_warisan(
            "login",
            Some("aku@contoh.id"),
            &json!({"pengguna": "rizky"}),
        );
        assert_eq!(email.as_deref(), Some("aku@contoh.id"));
    }

    #[test]
    fn spasi_dipangkas() {
        let (email, _) = bersihkan_warisan("login", None, &json!({"pengguna": "  rizky  "}));
        assert_eq!(email.as_deref(), Some("rizky"));
    }

    #[test]
    fn username_kosong_tidak_mengisi_email() {
        let (email, _) = bersihkan_warisan("login", Some(""), &json!({"pengguna": "   "}));
        assert_eq!(email.as_deref(), Some(""), "email tetap kosong, bukan terisi spasi");
    }

    #[test]
    fn kategori_lain_tidak_disentuh() {
        let asal = json!({"pengguna": "admin", "host": "db.contoh.id"});
        let (email, sisa) = bersihkan_warisan("server", None, &asal);
        assert_eq!(email, None);
        assert_eq!(sisa, asal, "Server tetap memakai medan Pengguna");
    }

    #[test]
    fn medan_lain_ikut_dipertahankan() {
        let (email, sisa) = bersihkan_warisan(
            "login",
            Some(""),
            &json!({"pengguna": "rizky", "lampiran": "[]"}),
        );
        assert_eq!(email.as_deref(), Some("rizky"));
        assert_eq!(sisa, json!({"lampiran": "[]"}));
    }
}