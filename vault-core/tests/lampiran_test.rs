//! Uji lampiran terpisah: simpan, baca, hapus, dan migrasi dari data URL.

use std::path::{Path, PathBuf};

use vault_core::{lampiran, Vault};

fn tempat(nama: &str) -> PathBuf {
    let dasar = std::env::temp_dir().join(format!("simpul-lampiran-{nama}-{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dasar);
    std::fs::create_dir_all(&dasar).unwrap();
    dasar
}

fn vault_baru(_dasar: &Path) -> (Vault, String) {
    let mut v = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let item = vault_core::Item {
        kategori: "login".into(),
        judul: "Uji Lampiran".into(),
        fields: Default::default(),
        tags: vec![],
        domains: vec![],
        nodes: vec![],
        tautan: vec![],
    };
    let id = v.add_item(&item).unwrap();
    (v, id)
}

#[test]
fn lampiran_disimpan_terpisah_dan_terbaca() {
    let dasar = tempat("simpan");
    let (mut v, id) = vault_baru(&dasar);

    let isi = b"isi berkas rahasia";
    let meta = v
        .simpan_lampiran(&dasar, &id, "rahasia.txt", "text/plain", isi, None)
        .unwrap();

    assert_eq!(meta.ukuran, isi.len());
    assert_eq!(v.baca_lampiran(&dasar, &meta.id).unwrap(), isi.to_vec());

    // isi berkas di disk tidak boleh berupa teks biasa
    let jalur = dasar.join("lampiran").join(format!("{}.enc", meta.id));
    let mentah = std::fs::read(&jalur).unwrap();
    assert!(
        !mentah.windows(isi.len()).any(|w| w == isi),
        "isi lampiran bocor ke disk"
    );

    // item hanya menyimpan metadata, bukan data URL
    let item = v.get_item(&id).unwrap();
    let daftar = lampiran::daftar_dari(&item);
    assert_eq!(daftar.len(), 1);
    let teks = serde_json::to_string(&item.fields).unwrap();
    assert!(!teks.contains("data:"), "data URL masih tersimpan di item");
}

#[test]
fn thumbnail_disimpan_dan_dibaca() {
    let dasar = tempat("kecil");
    let (mut v, id) = vault_baru(&dasar);
    let meta = v
        .simpan_lampiran(
            &dasar,
            &id,
            "foto.png",
            "image/png",
            b"besar",
            Some(b"kecil"),
        )
        .unwrap();
    assert_eq!(meta.kecil, Some(true));
    assert_eq!(v.baca_kecil(&dasar, &meta.id).unwrap(), b"kecil".to_vec());
}

#[test]
fn hapus_lampiran_menghapus_berkas() {
    let dasar = tempat("hapus");
    let (mut v, id) = vault_baru(&dasar);
    let meta = v
        .simpan_lampiran(&dasar, &id, "a.txt", "text/plain", b"x", None)
        .unwrap();
    let jalur = dasar.join("lampiran").join(format!("{}.enc", meta.id));
    assert!(jalur.exists());

    v.hapus_lampiran(&dasar, &id, &meta.id).unwrap();
    assert!(!jalur.exists(), "berkas lampiran tidak terhapus");
    assert!(lampiran::daftar_dari(&v.get_item(&id).unwrap()).is_empty());
}

#[test]
fn berkas_diubah_luar_gagal_dibuka() {
    let dasar = tempat("diubah");
    let (mut v, id) = vault_baru(&dasar);
    let meta = v
        .simpan_lampiran(&dasar, &id, "a.txt", "text/plain", b"asli", None)
        .unwrap();

    let jalur = dasar.join("lampiran").join(format!("{}.enc", meta.id));
    let mut teks = std::fs::read(&jalur).unwrap();
    let posisi = teks.len() / 2;
    teks[posisi] = teks[posisi].wrapping_add(1);
    std::fs::write(&jalur, teks).unwrap();

    assert!(
        v.baca_lampiran(&dasar, &meta.id).is_err(),
        "perubahan dari luar harus ditolak, bukan ditampilkan"
    );
}

#[test]
fn migrasi_memindahkan_lampiran_lama() {
    let dasar = tempat("migrasi");
    let (mut v, id) = vault_baru(&dasar);

    // bentuk lama: data URL di dalam item
    let mut item = v.get_item(&id).unwrap();
    item.fields.insert(
        "lampiran".into(),
        serde_json::json!([{
            "nama": "lama.txt",
            "ukuran": 5,
            "tipe": "text/plain",
            "data": "data:text/plain;base64,aGFsbG8="
        }]),
    );
    v.update_item(&id, &item).unwrap();

    let dipindah = v.migrasi_lampiran(&dasar).unwrap();
    assert_eq!(dipindah, 1);

    let item = v.get_item(&id).unwrap();
    let daftar = lampiran::daftar_dari(&item);
    assert_eq!(daftar.len(), 1);
    assert_eq!(daftar[0].nama, "lama.txt");
    assert_eq!(
        v.baca_lampiran(&dasar, &daftar[0].id).unwrap(),
        b"hallo".to_vec()
    );

    let teks = serde_json::to_string(&item.fields).unwrap();
    assert!(!teks.contains("data:"));

    // migrasi kedua tidak melakukan apa pun
    assert_eq!(v.migrasi_lampiran(&dasar).unwrap(), 0);
}
