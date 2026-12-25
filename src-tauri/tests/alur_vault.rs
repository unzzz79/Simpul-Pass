//! Uji alur penuh tanpa jendela: buat vault → isi item → kunci → buka lagi.
//!
//! Ini yang membuktikan aplikasi benar-benar menyimpan dan membaca dari disk,
//! bukan cuma menampilkan data contoh.

use simpul_lib::perintah::{self, ItemUi};
use simpul_lib::Kondisi;

fn lokasi_uji(nama: &str) -> std::path::PathBuf {
    let unik = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir()
        .join(format!("simpul-uji-{nama}-{unik}"))
        .join("vault.simpul")
}

fn item_contoh() -> ItemUi {
    ItemUi {
        id: String::new(),
        kategori: "login".into(),
        judul: "GitHub".into(),
        email: Some("contoh@example.com".into()),
        sandi: Some("rahasia-sekali-2026".into()),
        domain: vec!["github.com".into(), "gist.github.com".into()],
        catatan: Some("akun kerja".into()),
        tags: vec!["kerja".into(), "kode".into()],
        totp: Some("JBSWY3DPEHPK3PXP".into()),
        diubah: String::new(),
        dibuat: String::new(),
        ubah_kali: 0,
        semat: false,
        kecuali_monitor: false,
        ikon: String::new(),
        tautan: None,
        tambahan: Default::default(),
        brankas: "Pribadi".into(),
        nodes: None,
    }
}

#[test]
fn alur_lengkap_vault() {
    let lokasi = lokasi_uji("alur");
    let k = Kondisi::di(lokasi.clone());
    let sandi = "KudaBiru#2026kuat";

    // 1. belum ada apa-apa
    let s = perintah::status_inti(&k);
    assert!(!s.ada_file && !s.terbuka, "vault baru tidak boleh ada");

    // 2. buat vault
    let s = perintah::buat_inti(&k, sandi).expect("buat vault");
    assert!(s.ada_file && s.terbuka && s.jumlah == 0);

    // 3. simpan satu item
    let id = perintah::tambah_inti(&k, item_contoh()).expect("tambah item");
    assert_eq!(id.len(), 36, "id harus uuid");

    // 4. baca balik
    let isi = perintah::daftar_inti(&k).expect("daftar");
    assert_eq!(isi.len(), 1);
    assert_eq!(isi[0].judul, "GitHub");
    assert_eq!(isi[0].sandi.as_deref(), Some("rahasia-sekali-2026"));
    assert_eq!(isi[0].domain.len(), 2);
    assert_eq!(isi[0].tags, vec!["kerja".to_string(), "kode".to_string()]);
    assert!(!isi[0].diubah.is_empty(), "tanggal ubah harus terisi");

    // 5. berkas di disk tidak boleh memuat sandi mentah
    let mentah = std::fs::read_to_string(&lokasi).expect("baca berkas");
    assert!(
        !mentah.contains("rahasia-sekali-2026"),
        "sandi tidak boleh tersimpan sebagai teks biasa"
    );
    assert!(!mentah.contains("github.com"), "domain pun terenkripsi");

    // 6. kunci → perintah lain harus menolak
    perintah::kunci_inti(&k).expect("kunci");
    assert!(!perintah::status_inti(&k).terbuka);
    assert!(perintah::daftar_inti(&k).is_err(), "terkunci harus menolak");

    // 7. sandi salah ditolak
    assert!(
        perintah::buka_inti(&k, "sandi keliru sekali").is_err(),
        "sandi salah harus gagal"
    );

    // 8. sandi benar membuka, data utuh
    let s = perintah::buka_inti(&k, sandi).expect("buka lagi");
    assert_eq!(s.jumlah, 1);
    assert_eq!(perintah::daftar_inti(&k).unwrap()[0].judul, "GitHub");

    // 9. ganti kata sandi utama
    let baru = "Sungai#Hijau2026x";
    perintah::ganti_inti(&k, sandi, baru).expect("ganti sandi");
    perintah::kunci_inti(&k).unwrap();
    assert!(
        perintah::buka_inti(&k, sandi).is_err(),
        "sandi lama harus mati"
    );
    perintah::buka_inti(&k, baru).expect("sandi baru harus jalan");

    // 10. hapus item
    perintah::hapus_inti(&k, &id).expect("hapus");
    assert!(perintah::daftar_inti(&k).unwrap().is_empty());

    // 11. buat vault dua kali harus ditolak
    assert!(perintah::buat_inti(&k, "Lain#Sekali2026x").is_err());

    let _ = std::fs::remove_dir_all(lokasi.parent().unwrap());
}

#[test]
fn ubah_item_menyimpan_perubahan() {
    let lokasi = lokasi_uji("ubah");
    let k = Kondisi::di(lokasi.clone());
    let sandi = "KudaBiru#2026kuat";
    perintah::buat_inti(&k, sandi).unwrap();
    let id = perintah::tambah_inti(&k, item_contoh()).unwrap();

    let mut baru = perintah::daftar_inti(&k).unwrap()[0].clone();
    let dibuat_awal = baru.dibuat.clone();
    baru.judul = "GitHub Kerja".into();
    baru.email = Some("kerja@contoh.id".into());
    baru.tags = vec!["kerja".into(), "kode".into(), "utama".into()];
    baru.semat = true;
    perintah::ubah_inti(&k, &id, baru).unwrap();

    let sesudah = perintah::daftar_inti(&k).unwrap();
    assert_eq!(sesudah.len(), 1, "ubah tidak boleh menambah item");
    assert_eq!(sesudah[0].judul, "GitHub Kerja");
    assert_eq!(sesudah[0].email.as_deref(), Some("kerja@contoh.id"));
    assert_eq!(sesudah[0].tags.len(), 3);
    assert!(sesudah[0].semat, "semat harus tersimpan");
    assert_eq!(sesudah[0].ubah_kali, 1, "hitung perubahan naik satu");
    assert_eq!(
        sesudah[0].dibuat, dibuat_awal,
        "tanggal dibuat tidak berubah"
    );
    assert_eq!(sesudah[0].id, id, "id item tidak berubah");

    // perubahan harus ikut tersimpan ke disk
    perintah::kunci_inti(&k).unwrap();
    perintah::buka_inti(&k, sandi).unwrap();
    let lagi = perintah::daftar_inti(&k).unwrap();
    assert_eq!(lagi[0].judul, "GitHub Kerja");
    assert!(lagi[0].semat);

    let _ = std::fs::remove_dir_all(lokasi.parent().unwrap());
}

#[test]
fn brankas_dibuat_dan_dipakai_item() {
    let lokasi = lokasi_uji("brankas");
    let k = Kondisi::di(lokasi.clone());
    let sandi = "KudaBiru#2026kuat";
    perintah::buat_inti(&k, sandi).unwrap();

    // vault baru sudah membawa satu brankas awal "Pribadi"
    assert_eq!(
        perintah::brankas_inti(&k).unwrap(),
        vec!["Pribadi".to_string()]
    );

    // item tanpa brankas ditolak
    let mut tanpa = item_contoh();
    tanpa.brankas = String::new();
    assert!(perintah::tambah_inti(&k, tanpa).is_err());

    let daftar = perintah::buat_brankas_inti(&k, "Game").unwrap();
    assert_eq!(daftar, vec!["Pribadi".to_string(), "Game".to_string()]);
    assert!(
        perintah::buat_brankas_inti(&k, "game").is_err(),
        "nama brankas tidak boleh kembar walau beda huruf"
    );

    let mut item = item_contoh();
    item.brankas = "Game".into();
    perintah::tambah_inti(&k, item).unwrap();

    let isi = perintah::daftar_inti(&k).unwrap();
    assert_eq!(isi[0].brankas, "Game");

    // brankas bertahan setelah dikunci
    perintah::kunci_inti(&k).unwrap();
    perintah::buka_inti(&k, sandi).unwrap();
    assert_eq!(
        perintah::brankas_inti(&k).unwrap(),
        vec!["Pribadi".to_string(), "Game".to_string()]
    );

    // brankas baru dari item yang belum terdaftar ikut dibuat
    let mut lain = item_contoh();
    lain.judul = "Steam".into();
    lain.brankas = "Hiburan".into();
    perintah::tambah_inti(&k, lain).unwrap();
    let semua = perintah::brankas_inti(&k).unwrap();
    assert!(semua.contains(&"Hiburan".to_string()));

    let _ = std::fs::remove_dir_all(lokasi.parent().unwrap());
}

#[test]
fn sandi_utama_terlalu_pendek_ditolak() {
    let k = Kondisi::di(lokasi_uji("pendek"));
    assert!(perintah::buat_inti(&k, "pendek").is_err());
}

#[test]
fn item_tanpa_judul_ditolak() {
    let k = Kondisi::di(lokasi_uji("judul"));
    perintah::buat_inti(&k, "KudaBiru#2026kuat").unwrap();
    let mut item = item_contoh();
    item.judul = "   ".into();
    assert!(perintah::tambah_inti(&k, item).is_err());
}

#[test]
fn kode_2fa_berjalan_di_luar_tauri() {
    // seed dari RFC 6238; yang diuji di sini hanya bahwa jalur perintah utuh
    let r = perintah::kode_inti("JBSWY3DPEHPK3PXP").expect("kode");
    assert_eq!(r.kode.len(), 6);
    assert!(r.kode.chars().all(|c| c.is_ascii_digit()));
    assert!((1..=30).contains(&r.sisa));
    assert!(perintah::kode_inti("bukan base32 !!").is_err());
}

#[test]
fn tanggal_format_benar() {
    // 2026-11-28 00:00:00 UTC = 1795824000 (dihitung, bukan dikira)
    assert_eq!(perintah::tanggal_dari_detik(1_795_824_000), "2026-11-28");
    assert_eq!(perintah::tanggal_dari_detik(0), "1970-01-01");
}
