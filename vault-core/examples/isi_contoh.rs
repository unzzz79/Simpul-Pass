//! Pengisi data contoh untuk tangkapan layar dan uji manual.
//!
//! Bukan bagian aplikasi. Membuka vault yang sudah ada, menambah beberapa
//! item, lalu menyimpannya kembali — semuanya lewat API yang sama dengan
//! yang dipakai aplikasi, jadi tidak ada jalur pintas.
//!
//! Pakai:
//!   cargo run -p vault-core --example isi_contoh -- "kata sandi utama"

use std::path::PathBuf;

use vault_core::{Item, Vault};

fn item(
    kategori: &str,
    judul: &str,
    email: &str,
    sandi: &str,
    domain: &[&str],
    tags: &[&str],
    totp: Option<&str>,
) -> Item {
    let mut fields = serde_json::Map::new();
    fields.insert("email".into(), serde_json::Value::String(email.into()));
    fields.insert("sandi".into(), serde_json::Value::String(sandi.into()));
    fields.insert(
        "diubah".into(),
        serde_json::Value::String("2026-11-28".into()),
    );
    fields.insert(
        "dibuat".into(),
        serde_json::Value::String("2026-10-02".into()),
    );
    if let Some(seed) = totp {
        fields.insert("totp".into(), serde_json::Value::String(seed.into()));
    }
    Item {
        kategori: kategori.into(),
        judul: judul.into(),
        fields,
        tags: tags.iter().map(|s| s.to_string()).collect(),
        domains: domain.iter().map(|s| s.to_string()).collect(),
        nodes: vec![],
        tautan: vec![],
    }
}

fn main() {
    let sandi = std::env::args().nth(1).unwrap_or_else(|| {
        eprintln!("pakai: isi_contoh \"<kata sandi utama>\"");
        std::process::exit(2);
    });

    let dasar = std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_default();
    let lokasi = dasar.join("SIMPUL").join("vault.simpul");

    let teks = std::fs::read_to_string(&lokasi).expect("vault belum ada");
    let file = Vault::from_json(&teks).expect("vault rusak");
    let mut vault = Vault::unlock(file, &sandi).expect("kata sandi salah");

    let daftar = [
        item(
            "login",
            "GitHub",
            "contoh@example.com",
            "r4hasia-GitHub-2026",
            &["github.com", "gist.github.com"],
            &["kerja", "kode"],
            Some("JBSWY3DPEHPK3PXP"),
        ),
        item(
            "bank",
            "SeaBank",
            "081200000000",
            "r4hasia-SeaBank-2026",
            &["seabank.co.id"],
            &["keuangan"],
            None,
        ),
        item(
            "login",
            "Pixiv",
            "contoh@example.com",
            "r4hasia-SeaBank-2026",
            &["accounts.pixiv.net"],
            &["hiburan"],
            None,
        ),
    ];

    for it in daftar {
        vault.add_item(&it).expect("gagal tambah item");
    }

    std::fs::write(&lokasi, vault.to_json().unwrap()).expect("gagal simpan");
    println!(
        "selesai — vault sekarang berisi {} item",
        vault.file.items.len()
    );
}
