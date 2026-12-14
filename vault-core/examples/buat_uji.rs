//! Pembuat brankas uji untuk pengujian jembatan peramban (sementara).
//!
//! Bukan bagian aplikasi. Membuat brankas berisi tiga item contoh di
//! `<APPDATA>/SIMPUL/vault.simpul` dengan kunci master tetap, supaya host
//! jembatan bisa diuji tanpa menyentuh brankas asli pemilik.
//!
//!   set APPDATA=<dir> && cargo run -p vault-core --example buat_uji

use vault_core::{Item, Vault};

fn item(kategori: &str, judul: &str, email: &str, sandi: &str, domain: &str) -> Item {
    let mut fields = serde_json::Map::new();
    fields.insert("email".into(), serde_json::Value::String(email.into()));
    fields.insert("sandi".into(), serde_json::Value::String(sandi.into()));
    fields.insert(
        "catatan".into(),
        serde_json::Value::String("item uji".into()),
    );
    Item {
        kategori: kategori.into(),
        judul: judul.into(),
        fields,
        tags: vec!["uji".into()],
        domains: vec![domain.into()],
        nodes: vec![],
        tautan: vec![],
    }
}

fn main() {
    let dasar = std::path::PathBuf::from(std::env::var("APPDATA").expect("APPDATA kosong"));
    let folder = dasar.join("SIMPUL");
    std::fs::create_dir_all(&folder).expect("gagal buat folder");
    let lokasi = folder.join("vault.simpul");

    let kunci = "KudaBiru#2026kuat";
    let mut vault = Vault::create(kunci, None).expect("gagal buat vault");
    vault.add_brankas("Kerja").ok();
    for it in [
        item(
            "login",
            "GitHub",
            "contoh@example.com",
            "Uji-Sandi-GitHub-1",
            "github.com",
        ),
        item(
            "login",
            "Gmail",
            "contoh@example.com",
            "Uji-Sandi-Gmail-2",
            "accounts.google.com",
        ),
        item(
            "login",
            "Toko Online",
            "contoh@example.com",
            "Uji-Sandi-Toko-3",
            "toko.contoh.test",
        ),
    ] {
        vault.add_item(&it).expect("gagal tambah item");
    }
    std::fs::write(&lokasi, vault.to_json().unwrap()).expect("gagal simpan");
    println!(
        "vault uji dibuat: {} ({} item)",
        lokasi.display(),
        vault.file.items.len()
    );
}
