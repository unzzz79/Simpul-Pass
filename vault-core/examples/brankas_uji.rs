//! Membuat brankas uji berisi beberapa item, untuk memeriksa jendela ekstensi.
//!
//! Pakai: `cargo run -q -p vault-core --example brankas_uji -- <jalur> <sandi>`

use serde_json::{Map, Value};
use vault_core::vault::Item;
use vault_core::Vault;

fn item(kategori: &str, judul: &str, pengguna: &str, sandi: &str, domain: &str, totp: &str) -> Item {
    let mut fields: Map<String, Value> = Map::new();
    if !pengguna.is_empty() {
        fields.insert("email".into(), Value::String(pengguna.into()));
    }
    if !sandi.is_empty() {
        fields.insert("sandi".into(), Value::String(sandi.into()));
    }
    if !totp.is_empty() {
        fields.insert("totp".into(), Value::String(totp.into()));
    }
    fields.insert(
        "catatan".into(),
        Value::String("Item uji jendela ekstensi".into()),
    );
    fields.insert("diubah".into(), Value::String("2026-12-26".into()));
    fields.insert("dibuat".into(), Value::String("2025-02-10".into()));
    fields.insert("brankas".into(), Value::String("Kerja".into()));
    Item {
        kategori: kategori.into(),
        judul: judul.into(),
        fields,
        tags: vec!["uji".into()],
        domains: if domain.is_empty() {
            vec![]
        } else {
            vec![domain.into()]
        },
        nodes: vec![],
        tautan: vec![],
    }
}

fn main() {
    let mut args = std::env::args().skip(1);
    let jalur = args.next().expect("jalur vault");
    let sandi = args.next().expect("sandi");

    let mut vault = Vault::create(&sandi, None).expect("buat vault");
    vault.add_brankas("Kerja").ok();
    for it in [
        item(
            "login",
            "Microsoft - UzumakiRizky",
            "uzumakirizky79@gmail.com",
            "Nana#2026kuat",
            "login.microsoft.com",
            "JBSWY3DPEHPK3PXP",
        ),
        item(
            "login",
            "GitHub",
            "unzzz79",
            "gh#Token2026x",
            "github.com",
            "JBSWY3DPEHPK3PXP",
        ),
        item(
            "login",
            "Gmail",
            "uzumakirizky79@gmail.com",
            "sandiGmail#26",
            "mail.google.com",
            "",
        ),
        item("login", "Discord", "contoh@example.com", "discord#2026", "discord.com", ""),
        item("kartu", "BCA Visa", "", "", "bca.co.id", ""),
        /* situs uji lokal: dipakai memeriksa "Isi di situs ini" di 127.0.0.1:8790 */
        item(
            "login",
            "Uji SIMPUL Lokal",
            "uzumakirizky79@gmail.com",
            "SandiUji#2026",
            "127.0.0.1",
            "JBSWY3DPEHPK3PXP",
        ),
    ] {
        vault.add_item(&it).expect("tambah item");
    }
    let teks = vault.to_json().expect("serialisasi");
    std::fs::write(&jalur, teks).expect("tulis");
    println!("tulis item ke {}", jalur);
}
