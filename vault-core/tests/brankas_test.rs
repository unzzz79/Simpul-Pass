//! Uji ubah dan hapus brankas.
//!
//! Yang dijaga: ganti nama ikut memindahkan gaya, nama kembar ditolak,
//! dan hapus benar-benar melepas brankas beserta gayanya.

use vault_core::vault::{Item, Vault};

const SANDI: &str = "KudaBiru#2026kuat";

fn vault() -> Vault {
    let mut v = Vault::create(SANDI, None).unwrap();
    // brankas baru selalu membawa satu brankas awal; uji di bawah menguji
    // tambah/ubah/hapus, jadi brankas awal dilepas dulu supaya hitungannya jelas
    v.hapus_brankas(vault_core::vault::BRANKAS_AWAL).unwrap();
    v.add_brankas("Kerja").unwrap();
    v.add_brankas("Game").unwrap();
    v
}

#[test]
fn brankas_baru_membawa_satu_brankas_awal() {
    let v = Vault::create(SANDI, None).unwrap();
    assert_eq!(v.brankas_list(), vec!["Pribadi".to_string()]);
    // dan ikon/warnanya sudah terpasang, tidak perlu diatur pemanggil
    let gaya = v.gaya_brankas();
    assert_eq!(gaya.get("Pribadi").unwrap().ikon, "hati");
    assert_eq!(gaya.get("Pribadi").unwrap().warna, "#1F4FD8");
}

#[test]
fn ganti_nama_memindahkan_gaya() {
    let mut v = vault();
    v.set_gaya("Kerja", "dompet", "#16A34A").unwrap();
    v.rename_brankas("Kerja", "Kantor").unwrap();

    assert_eq!(
        v.brankas_list(),
        vec!["Kantor".to_string(), "Game".to_string()]
    );
    let gaya = v.gaya_brankas();
    assert_eq!(gaya.get("Kerja"), None, "gaya lama masih tertinggal");
    assert_eq!(gaya.get("Kantor").unwrap().ikon, "dompet");
    assert_eq!(gaya.get("Kantor").unwrap().warna, "#16A34A");
}

#[test]
fn ganti_nama_ke_nama_lain_yang_ada_ditolak() {
    let mut v = vault();
    let hasil = v.rename_brankas("Kerja", "game");
    assert!(hasil.is_err(), "nama kembar seharusnya ditolak");
    assert_eq!(
        v.brankas_list(),
        vec!["Kerja".to_string(), "Game".to_string()]
    );
}

#[test]
fn ganti_nama_kosong_ditolak() {
    let mut v = vault();
    assert!(v.rename_brankas("Kerja", "   ").is_err());
}

#[test]
fn hapus_brankas_melepas_gaya_juga() {
    let mut v = vault();
    v.set_gaya("Game", "game", "#DC2626").unwrap();
    v.hapus_brankas("Game").unwrap();

    assert_eq!(v.brankas_list(), vec!["Kerja".to_string()]);
    assert!(v.gaya_brankas().get("Game").is_none());
}

#[test]
fn hapus_brankas_yang_tidak_ada_ditolak() {
    let mut v = vault();
    assert!(v.hapus_brankas("Tidak Ada").is_err());
}

#[test]
fn gaya_tersimpan_setelah_disimpan_dan_dibuka() {
    let mut v = vault();
    v.set_gaya("Kerja", "terminal", "#7C3AED").unwrap();
    v.add_item(&Item {
        kategori: "login".into(),
        judul: "Surel".into(),
        ..Default::default()
    })
    .unwrap();

    let teks = v.to_json().unwrap();
    drop(v);

    let dibuka = Vault::unlock(Vault::from_json(&teks).unwrap(), SANDI).unwrap();
    let gaya = dibuka.gaya_brankas();
    assert_eq!(gaya.get("Kerja").unwrap().ikon, "terminal");
    assert_eq!(gaya.get("Kerja").unwrap().warna, "#7C3AED");

    // dan nama brankas tidak boleh muncul sebagai teks di berkas
    assert!(!teks.contains("Kerja"));
    assert!(!teks.contains("#7C3AED"));
}
