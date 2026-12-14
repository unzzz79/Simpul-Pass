//! Uji pemindahan medan "Username" lama (kategori login) ke kolom email.
//!
//! Kategori Login dulu punya medan tambahan `pengguna` di samping kolom email,
//! sehingga formulir punya dua tempat mengisi hal yang sama. Medan itu dihapus;
//! isi lama dipindah ke email bila email masih kosong.

use std::collections::BTreeMap;

fn migrasi(
    kategori: &str,
    email: Option<&str>,
    tambahan: &[(&str, &str)],
) -> (Option<String>, bool) {
    let mut sisa: BTreeMap<String, String> = tambahan
        .iter()
        .map(|(k, v)| (k.to_string(), v.to_string()))
        .collect();
    let mut email_akhir = email.map(|s| s.to_string());

    if kategori == "login" {
        if let Some(pengguna) = sisa.remove("pengguna") {
            let pengguna = pengguna.trim().to_string();
            let kosong = email_akhir
                .as_deref()
                .map(|v| v.trim().is_empty())
                .unwrap_or(true);
            if kosong && !pengguna.is_empty() {
                email_akhir = Some(pengguna);
            }
        }
    }

    (email_akhir, sisa.contains_key("pengguna"))
}

#[test]
fn email_kosong_diisi_dari_username_lama() {
    let (email, sisa) = migrasi("login", Some(""), &[("pengguna", "rizky.unzzz")]);
    assert_eq!(email.as_deref(), Some("rizky.unzzz"));
    assert!(!sisa, "medan pengguna harus dibuang dari tambahan");
}

#[test]
fn email_terisi_tidak_ditimpa() {
    let (email, _) = migrasi("login", Some("aku@contoh.id"), &[("pengguna", "rizky")]);
    assert_eq!(email.as_deref(), Some("aku@contoh.id"));
}

#[test]
fn username_dengan_spasi_dipangkas() {
    let (email, _) = migrasi("login", None, &[("pengguna", "  rizky.unzzz  ")]);
    assert_eq!(email.as_deref(), Some("rizky.unzzz"));
}

#[test]
fn username_kosong_tidak_menghapus_email() {
    let (email, _) = migrasi("login", Some(""), &[("pengguna", "   ")]);
    assert_eq!(email.as_deref(), Some(""));
}

#[test]
fn kategori_lain_tidak_disentuh() {
    let (email, sisa) = migrasi("server", None, &[("pengguna", "admin")]);
    assert_eq!(email, None, "Server tetap memakai medan Pengguna");
    assert!(sisa, "medan pengguna di kategori lain harus tetap ada");
}
