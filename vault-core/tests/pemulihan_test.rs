//! Uji jalur pemulihan dan format v2.
//!
//! Yang dijaga di sini: berkas di disk tidak boleh memuat nama brankas, frasa
//! pemulihan harus bisa membuka brankas tanpa kata sandi, dan berkas v1 lama
//! tetap terbaca.

use vault_core::frasa;
use vault_core::vault::{Item, Vault, VaultFile};

const SANDI: &str = "KudaBiru#2026kuat";

fn item(judul: &str) -> Item {
    Item {
        kategori: "login".into(),
        judul: judul.into(),
        ..Default::default()
    }
}

#[test]
fn berkas_v2_tidak_memuat_nama_brankas_atau_id() {
    let f = frasa::buat(12).unwrap();
    let mut v = Vault::create(SANDI, Some(&f)).unwrap();
    v.add_brankas("Kerja Rahasia").unwrap();
    v.add_item(&item("Akun Bank")).unwrap();

    let teks = v.to_json().unwrap();
    assert!(!teks.contains("Kerja Rahasia"), "nama brankas bocor");
    assert!(!teks.contains("Akun Bank"), "judul item bocor");
    assert!(!teks.contains("\"brankas\""), "kolom brankas masih ada");
    assert!(teks.contains("\"meta\""), "meta terenkripsi tidak ditulis");
    assert!(teks.contains("\"version\": 2"), "versi belum naik ke 2");
}

#[test]
fn id_vault_tidak_tertulis_di_tingkat_atas() {
    let v = Vault::create(SANDI, Some(&frasa::buat(12).unwrap())).unwrap();
    let id = v.id_vault();
    let teks = v.to_json().unwrap();
    assert!(!teks.contains(&id), "id vault bocor ke luar");
}

#[test]
fn frasa_membuka_brankas_tanpa_kata_sandi() {
    let f = frasa::buat(12).unwrap();
    let mut v = Vault::create(SANDI, Some(&f)).unwrap();
    v.hapus_brankas(vault_core::vault::BRANKAS_AWAL).unwrap();
    v.add_brankas("Kerja").unwrap();
    v.add_item(&item("Surel")).unwrap();
    let teks = v.to_json().unwrap();
    drop(v);

    let file = Vault::from_json(&teks).unwrap();
    let dibuka = Vault::pulihkan(file, &f).unwrap();
    let semua = dibuka.all_items().unwrap();
    assert_eq!(semua.len(), 1);
    assert_eq!(semua[0].1.judul, "Surel");
    assert_eq!(dibuka.brankas_list(), vec!["Kerja".to_string()]);
}

#[test]
fn frasa_salah_ditolak() {
    let f = frasa::buat(12).unwrap();
    let v = Vault::create(SANDI, Some(&f)).unwrap();
    let teks = v.to_json().unwrap();
    let file = Vault::from_json(&teks).unwrap();

    let salah = frasa::buat(12).unwrap();
    assert!(Vault::pulihkan(file, &salah).is_err());
}

#[test]
fn frasa_bisa_diganti() {
    let lama = frasa::buat(12).unwrap();
    let baru = frasa::buat(24).unwrap();
    let mut v = Vault::create(SANDI, Some(&lama)).unwrap();
    v.set_pemulihan(&baru, "2026-12-05").unwrap();
    let teks = v.to_json().unwrap();
    drop(v);

    let file = Vault::from_json(&teks).unwrap();
    assert!(
        Vault::pulihkan(file.clone(), &lama).is_err(),
        "frasa lama masih jalan"
    );
    assert!(Vault::pulihkan(file, &baru).is_ok());
}

#[test]
fn berkas_v1_lama_tetap_terbaca_lalu_naik_ke_v2() {
    let mut v = Vault::create(SANDI, None).unwrap();
    v.add_brankas("Arsip").unwrap();
    v.add_item(&item("Lama")).unwrap();
    let v2 = Vault::from_json(&v.to_json().unwrap()).unwrap();

    // Bentuk berkas v1: metadata ada di tingkat atas, tanpa `meta`.
    let sebagai_v1 = VaultFile {
        version: 1,
        id: "id-lama-v1".into(),
        brankas: vec!["Arsip".into()],
        meta: None,
        pemulihan: None,
        pemulihan_salt: String::new(),
        ..v2
    };

    let dibuka = Vault::unlock(sebagai_v1, SANDI).unwrap();
    assert_eq!(dibuka.brankas_list(), vec!["Arsip".to_string()]);
    assert_eq!(dibuka.id_vault(), "id-lama-v1");
    assert_eq!(dibuka.all_items().unwrap().len(), 1);

    // Simpan berikutnya harus jadi v2 dan menyembunyikan nama brankas.
    let teks = dibuka.to_json().unwrap();
    assert!(teks.contains("\"version\": 2"));
    assert!(!teks.contains("Arsip"));
}

#[test]
fn tanpa_frasa_tidak_ada_blok_pemulihan() {
    let v = Vault::create(SANDI, None).unwrap();
    assert!(!v.punya_pemulihan());
    let teks = v.to_json().unwrap();
    assert!(!teks.contains("\"pemulihan\""));
}
