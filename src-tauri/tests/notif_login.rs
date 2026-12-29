//! Uji aksi jembatan untuk notifikasi simpan login (26 Des 2026).
//!
//! Membuktikan tiga hal yang dipakai kartu di halaman:
//!   1. `periksa_simpan` menjawab "belum ada" / "sama" / "perbarui" dengan benar
//!   2. `simpan_login` benar-benar menulis item baru ke vault di disk
//!   3. `perbarui_sandi` hanya mengganti sandi, isian lain tidak tersentuh
//!
//! Vault-nya nyata (dibuat di folder sementara), tapi tanpa jendela.

use simpul_lib::perintah::{self, ItemUi};
use simpul_lib::sambungan;
use simpul_lib::Kondisi;

fn lokasi_uji(nama: &str) -> std::path::PathBuf {
    let unik = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir()
        .join(format!("simpul-notif-{nama}-{unik}"))
        .join("vault.simpul")
}

fn siapkan(nama: &str) -> Kondisi {
    let kondisi = Kondisi::di(lokasi_uji(nama));
    perintah::buat_inti(&kondisi, "SandiUjiKuat2026!").expect("vault dibuat");
    kondisi
}

fn item(judul: &str, domain: &str, email: &str, sandi: &str) -> ItemUi {
    ItemUi {
        kategori: "login".into(),
        judul: judul.into(),
        email: Some(email.into()),
        sandi: Some(sandi.into()),
        domain: vec![domain.into()],
        brankas: "Pribadi".into(),
        ..Default::default()
    }
}

fn periksa(kondisi: &Kondisi, domain: &str, pengguna: &str, sandi: &str) -> serde_json::Value {
    let ans = sambungan::layani_uji(
        kondisi,
        serde_json::json!({
            "aksi": "periksa_simpan",
            "domain": domain,
            "pengguna": pengguna,
            "sandi": sandi,
        }),
    );
    ans.expect("periksa_simpan menjawab")
}

#[test]
fn periksa_simpan_mengenali_tiga_keadaan() {
    let kondisi = siapkan("tiga");

    // 1. belum ada
    let j = periksa(&kondisi, "contoh.id", "a@contoh.id", "satu");
    assert_eq!(j["ada"], serde_json::json!(false), "vault kosong: belum ada");

    // 2. simpan, lalu periksa dengan sandi yang sama
    perintah::tambah_inti(&kondisi, item("Contoh", "contoh.id", "a@contoh.id", "satu")).unwrap();
    let j = periksa(&kondisi, "contoh.id", "a@contoh.id", "satu");
    assert_eq!(j["ada"], serde_json::json!(true));
    assert_eq!(j["sama"], serde_json::json!(true), "sandi sama: tidak perlu ditawarkan");
    assert_eq!(j["perbarui"], serde_json::json!(false));

    // 3. periksa dengan sandi berbeda
    let j = periksa(&kondisi, "contoh.id", "a@contoh.id", "dua");
    assert_eq!(j["sama"], serde_json::json!(false));
    assert_eq!(j["perbarui"], serde_json::json!(true), "sandi beda: tawarkan perbarui");

    // 4. subdomain dan huruf besar-kecil tetap cocok
    let j = periksa(&kondisi, "login.contoh.id", "A@Contoh.id", "dua");
    assert_eq!(j["perbarui"], serde_json::json!(true));
}

/// AWS mengisi kolom nama pengguna dengan ID akun (573385377795-root-…) padahal
/// brankas menyimpan emailnya. Dulu nama yang tak cocok membuat kartu
/// menawarkan "baru" untuk akun yang sama; sekarang domain dengan tepat satu
/// akun dipakai apa adanya.
#[test]
fn nama_pengguna_beda_tetapi_domain_tunggal_tetap_menyatu() {
    let kondisi = siapkan("aws");
    let id = perintah::tambah_inti(
        &kondisi,
        item("AWS Amazon", "aws.amazon.com", "kaka@contoh.id", "sandi-aws"),
    )
    .unwrap();

    let j = periksa(&kondisi, "signup.aws.amazon.com", "573385377795-root-abc", "sandi-aws");
    assert_eq!(j["ada"], serde_json::json!(true), "akun yang sama harus dikenali: {j}");
    assert_eq!(j["sama"], serde_json::json!(true), "sandi sama: tidak perlu memperbarui");
    assert_eq!(j["id"], serde_json::json!(id));
    assert_eq!(j["penggunaLama"], serde_json::json!("kaka@contoh.id"));
}

/// Domain dengan dua akun dan nama yang tak satupun cocok tetap dianggap baru:
/// menebak di sini bisa menimpa akun orang lain.
#[test]
fn domain_dengan_dua_akun_tidak_ditebak() {
    let kondisi = siapkan("dua");
    perintah::tambah_inti(&kondisi, item("A", "contoh.id", "a@contoh.id", "satu")).unwrap();
    perintah::tambah_inti(&kondisi, item("B", "contoh.id", "b@contoh.id", "dua")).unwrap();

    let j = periksa(&kondisi, "contoh.id", "id-tidak-dikenal", "tiga");
    assert_eq!(j["ada"], serde_json::json!(false), "ambigu: jangan menebak: {j}");
}

#[test]
fn periksa_simpan_tidak_membocorkan_sandi() {
    let kondisi = siapkan("bocor");
    perintah::tambah_inti(&kondisi, item("Contoh", "contoh.id", "a@contoh.id", "rahasia")).unwrap();
    let j = periksa(&kondisi, "contoh.id", "a@contoh.id", "rahasia");
    let teks = j.to_string();
    assert!(
        !teks.contains("rahasia"),
        "jawaban ke halaman tidak boleh memuat sandi: {teks}"
    );
}

#[test]
fn simpan_login_menulis_item_baru_dan_terbaca_dari_disk() {
    let kondisi = siapkan("simpan");
    let id = sambungan::simpan_login_inti(&kondisi, "Contoh Situs", "contoh.id", "baru@contoh.id", "SandiBaru!")
        .expect("simpan_login berhasil");
    assert!(!id.is_empty());

    // baca ulang dari disk: bukti benar-benar tersimpan, bukan di memori saja
    let segar = Kondisi::di(kondisi.lokasi.clone());
    perintah::buka_inti(&segar, "SandiUjiKuat2026!").expect("vault dibuka lagi");
    let isi = segar
        .vault
        .lock()
        .unwrap()
        .as_ref()
        .unwrap()
        .get_item(&id)
        .expect("item ada di disk");
    assert_eq!(isi.judul, "Contoh Situs");
    assert_eq!(isi.domains, vec!["contoh.id".to_string()]);
    assert_eq!(
        isi.fields.get("sandi").and_then(|v| v.as_str()),
        Some("SandiBaru!")
    );
    assert_eq!(
        isi.fields.get("email").and_then(|v| v.as_str()),
        Some("baru@contoh.id")
    );
}

#[test]
fn perbarui_sandi_hanya_mengganti_sandi() {
    let kondisi = siapkan("perbarui");
    let id = perintah::tambah_inti(
        &kondisi,
        ItemUi {
            catatan: Some("catatan penting".into()),
            tags: vec!["kerja".into()],
            totp: Some("JBSWY3DPEHPK3PXP".into()),
            ..item("Contoh", "contoh.id", "a@contoh.id", "lama")
        },
    )
    .unwrap();

    sambungan::perbarui_sandi_inti(&kondisi, &id, "sandi-baru").expect("perbarui berhasil");

    let isi = kondisi
        .vault
        .lock()
        .unwrap()
        .as_ref()
        .unwrap()
        .get_item(&id)
        .unwrap();
    assert_eq!(
        isi.fields.get("sandi").and_then(|v| v.as_str()),
        Some("sandi-baru")
    );
    assert_eq!(isi.fields.get("email").and_then(|v| v.as_str()), Some("a@contoh.id"));
    assert_eq!(isi.fields.get("catatan").and_then(|v| v.as_str()), Some("catatan penting"));
    assert_eq!(isi.fields.get("totp").and_then(|v| v.as_str()), Some("JBSWY3DPEHPK3PXP"));
    assert_eq!(isi.tags, vec!["kerja".to_string()]);
    assert_eq!(isi.domains, vec!["contoh.id".to_string()]);
}

#[test]
fn perbarui_sandi_menolak_id_kosong() {
    let kondisi = siapkan("kosong");
    assert!(sambungan::perbarui_sandi_inti(&kondisi, "", "x").is_err());
}
