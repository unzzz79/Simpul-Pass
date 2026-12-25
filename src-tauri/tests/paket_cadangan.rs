//! Uji paket cadangan: satu berkas memuat vault + lampiran, dan bisa
//! dipulihkan di folder lain (pindah HP → PC).

use simpul_lib::perintah::{self, ItemUi};
use simpul_lib::Kondisi;

fn lokasi_uji(nama: &str) -> std::path::PathBuf {
    let unik = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir()
        .join(format!("simpul-paket-uji-{nama}-{unik}"))
        .join("vault.simpul")
}

fn item_contoh() -> ItemUi {
    ItemUi {
        id: String::new(),
        kategori: "login".into(),
        judul: "GitHub".into(),
        email: Some("contoh@example.com".into()),
        sandi: Some("rahasia-sekali-2026".into()),
        domain: vec!["github.com".into()],
        catatan: None,
        tags: vec![],
        totp: None,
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

fn urai_base64(teks: &str) -> Vec<u8> {
    use base64::engine::general_purpose::STANDARD as B64;
    use base64::Engine as _;
    B64.decode(teks.trim().as_bytes()).unwrap()
}

#[test]
fn cadangan_membawa_lampiran_dan_bisa_dipulihkan_di_folder_lain() {
    let sandi = "KudaBiru#2026kuat";
    let k = Kondisi::di(lokasi_uji("asal"));
    perintah::buat_inti(&k, sandi).expect("buat vault");
    let id = perintah::tambah_inti(&k, item_contoh()).expect("tambah item");

    // isi lampiran 4 byte + thumbnail 3 byte
    let isi = "data:image/png;base64,iVBORw0K"; // 4 byte setelah base64
    let kecil = "data:image/png;base64,AAAA";
    let meta = perintah::tambah_lampiran_inti(&k, &id, "foto.png", isi, Some(kecil))
        .expect("tambah lampiran");
    assert!(meta.kecil.unwrap_or(false));

    // 1) cadangan jadi satu berkas (teks paket)
    let siap = perintah::siapkan_cadangan_inti(&k).expect("siapkan cadangan");
    let teks = String::from_utf8(urai_base64(&siap.isi)).expect("paket harus utf-8");
    assert!(teks.starts_with('{'), "paket berupa JSON");
    assert!(teks.contains("simpul-paket"), "format paket tertulis");
    assert!(teks.contains("lampiran"), "lampiran ikut ke paket");

    // 2) periksa tanpa membuka
    let info = perintah::periksa_cadangan_inti(&teks).expect("periksa");
    assert_eq!(info.jumlah, 1);
    assert_eq!(info.lampiran, 2, "berkas isi + thumbnail");

    // 3) pulihkan ke folder lain (dianggap perangkat baru)
    let k2 = Kondisi::di(lokasi_uji("tujuan"));
    perintah::buat_inti(&k2, "SandiLain#2026kuat").expect("vault tujuan");
    let status = perintah::pulihkan_cadangan_inti(&k2, &teks, sandi).expect("pulihkan");
    assert_eq!(status.jumlah, 1);

    let daftar = perintah::daftar_inti(&k2).expect("daftar");
    assert_eq!(daftar[0].judul, "GitHub");

    // 4) lampiran bisa dibaca lagi setelah pindah folder
    let baca = perintah::baca_lampiran_inti(&k2, &meta.id).expect("baca lampiran");
    assert_eq!(urai_base64(&baca), urai_base64("iVBORw0K"));
    let baca_kecil = perintah::baca_lampiran_kecil_inti(&k2, &meta.id).expect("baca thumbnail");
    assert!(!baca_kecil.is_empty());
}

#[test]
fn cadangan_format_lama_tanpa_lampiran_tetap_bisa_dipulihkan() {
    let sandi = "KudaBiru#2026kuat";
    let k = Kondisi::di(lokasi_uji("lama"));
    perintah::buat_inti(&k, sandi).expect("buat vault");
    perintah::tambah_inti(&k, item_contoh()).expect("tambah item");

    // simulasi berkas .simpul lama: isi vault apa adanya (bukan paket)
    let teks_lama = std::fs::read_to_string(&k.lokasi).expect("baca vault");
    assert!(!teks_lama.contains("simpul-paket"));
    let info = perintah::periksa_cadangan_inti(&teks_lama).expect("periksa format lama");
    assert_eq!(info.jumlah, 1);
    assert_eq!(info.lampiran, 0);

    let k2 = Kondisi::di(lokasi_uji("lama-tujuan"));
    perintah::pulihkan_cadangan_inti(&k2, &teks_lama, sandi).expect("pulihkan format lama");
    assert_eq!(perintah::daftar_inti(&k2).expect("daftar").len(), 1);
}
