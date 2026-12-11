//! Uji perilaku vault dari sudut pandang pemakai.

use vault_core::{Item, Vault, VaultError};

fn item_github() -> Item {
    let mut fields = serde_json::Map::new();
    fields.insert("email".into(), "rizky@contoh.id".into());
    fields.insert("password".into(), "rahasia-123".into());

    Item {
        kategori: "Login".into(),
        judul: "GitHub".into(),
        fields,
        tags: vec!["kerja".into()],
        domains: vec!["github.com".into()],
        nodes: vec![],
        tautan: vec![],
    }
}

#[test]
fn buat_lalu_buka_dengan_password_benar() {
    let vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let teks = vault.to_json().unwrap();

    let file = Vault::from_json(&teks).unwrap();
    let dibuka = Vault::unlock(file, "KudaBiru#2026kuat").unwrap();
    assert_eq!(dibuka.file.items.len(), 0);
}

#[test]
fn password_salah_ditolak() {
    let vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let teks = vault.to_json().unwrap();
    let file = Vault::from_json(&teks).unwrap();

    let hasil = Vault::unlock(file, "kata-sandi-salah");
    assert!(matches!(hasil, Err(VaultError::WrongPassword)));
}

#[test]
fn item_tersimpan_dan_terbaca_lagi() {
    let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let id = vault.add_item(&item_github()).unwrap();

    let teks = vault.to_json().unwrap();
    let file = Vault::from_json(&teks).unwrap();
    let vault = Vault::unlock(file, "KudaBiru#2026kuat").unwrap();

    let item = vault.get_item(&id).unwrap();
    assert_eq!(item.judul, "GitHub");
    assert_eq!(item.kategori, "Login");
    assert_eq!(
        item.fields.get("password").unwrap().as_str().unwrap(),
        "rahasia-123"
    );
}

#[test]
fn file_di_disk_tidak_memuat_teks_terbaca() {
    let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    vault.add_item(&item_github()).unwrap();
    let teks = vault.to_json().unwrap();

    // yang tidak boleh muncul dalam bentuk apa pun
    for terlarang in [
        "GitHub",
        "rahasia-123",
        "rizky@contoh.id",
        "github.com",
        "Login",
        "kerja",
    ] {
        assert!(
            !teks.contains(terlarang),
            "teks {terlarang:?} bocor ke file vault"
        );
    }
}

#[test]
fn ganti_password_tidak_merusak_item() {
    let mut vault = Vault::create("Lama#Sekali2026", None).unwrap();
    let id = vault.add_item(&item_github()).unwrap();

    vault
        .change_password("Lama#Sekali2026", "Baru#Sekali2026x")
        .unwrap();

    let teks = vault.to_json().unwrap();

    // password lama harus mati
    let file = Vault::from_json(&teks).unwrap();
    assert!(matches!(
        Vault::unlock(file, "Lama#Sekali2026"),
        Err(VaultError::WrongPassword)
    ));

    // password baru membuka, item utuh
    let file = Vault::from_json(&teks).unwrap();
    let vault = Vault::unlock(file, "Baru#Sekali2026x").unwrap();
    let item = vault.get_item(&id).unwrap();
    assert_eq!(item.judul, "GitHub");
    assert_eq!(
        item.fields.get("password").unwrap().as_str().unwrap(),
        "rahasia-123"
    );
}

#[test]
fn ganti_password_dengan_password_lama_salah_ditolak() {
    let mut vault = Vault::create("Lama#Sekali2026", None).unwrap();
    let hasil = vault.change_password("Salah#Sekali2026", "Baru#Sekali2026x");
    assert!(matches!(hasil, Err(VaultError::WrongPassword)));
}

#[test]
fn dua_vault_dengan_password_sama_berbeda_isi() {
    let a = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let b = Vault::create("KudaBiru#2026kuat", None).unwrap();

    assert_ne!(a.file.kdf_salt, b.file.kdf_salt, "salt harus acak");
    assert_ne!(
        a.file.wrapped_vault_key, b.file.wrapped_vault_key,
        "vault key harus berbeda"
    );
}

#[test]
fn hapus_item() {
    let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let id = vault.add_item(&item_github()).unwrap();
    vault.delete_item(&id).unwrap();
    assert!(matches!(vault.get_item(&id), Err(VaultError::NotFound)));
}

#[test]
fn item_tidak_bisa_dipindah_antar_id() {
    let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    let id_a = vault.add_item(&item_github()).unwrap();
    let id_b = vault
        .add_item(&Item {
            kategori: "Login".into(),
            judul: "GitLab".into(),
            ..Default::default()
        })
        .unwrap();

    // tukar payload antar dua item — harus gagal karena AAD mengikat id
    let idx_a = vault.file.items.iter().position(|r| r.id == id_a).unwrap();
    let idx_b = vault.file.items.iter().position(|r| r.id == id_b).unwrap();
    let payload_a = vault.file.items[idx_a].payload.clone();
    vault.file.items[idx_b].payload = payload_a;

    assert!(
        vault.get_item(&id_b).is_err(),
        "payload harus terikat ke id-nya"
    );
}

#[test]
fn semua_item_terbaca() {
    let mut vault = Vault::create("KudaBiru#2026kuat", None).unwrap();
    for i in 0..5 {
        vault
            .add_item(&Item {
                kategori: "Login".into(),
                judul: format!("Akun {i}"),
                ..Default::default()
            })
            .unwrap();
    }
    let semua = vault.all_items().unwrap();
    assert_eq!(semua.len(), 5);
}
