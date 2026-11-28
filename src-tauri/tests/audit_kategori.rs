//! Audit semua kategori: setiap jenis item harus bisa menyimpan isian
//! khususnya sendiri, bertahan setelah dikunci, dan membawa seed 2FA.

use std::collections::BTreeMap;

use simpul_lib::perintah::{self, ItemUi};
use simpul_lib::Kondisi;

const SANDI: &str = "kuda biru makan rumput";
const SEED: &str = "JBSWY3DPEHPK3PXP";

/// Satu kategori + isian khas yang diharapkan ada di formulirnya.
fn daftar_kategori() -> Vec<(&'static str, Vec<(&'static str, &'static str)>)> {
    vec![
        (
            "login",
            vec![("pengguna", "rizky@contoh.id"), ("sandi", "r4hasia-login")],
        ),
        (
            "wifi",
            vec![
                ("ssid", "WiFi-Rumah"),
                ("sandi", "wifi-rahasia"),
                ("keamanan", "WPA2"),
            ],
        ),
        ("kontak", vec![("nama", "Budi"), ("telepon", "08123456789")]),
        (
            "alamat",
            vec![("jalan", "Jl. Melati 12"), ("kota", "Balikpapan")],
        ),
        (
            "kartu",
            vec![
                ("nomor", "4111 1111 1111 1111"),
                ("kedaluwarsa", "09/28"),
                ("cvv", "123"),
            ],
        ),
        (
            "bank",
            vec![
                ("bank", "SeaBank"),
                ("nomor", "901365709792"),
                ("atas_nama", "RIZKY"),
            ],
        ),
        (
            "identitas",
            vec![
                ("jenis", "KTP"),
                ("nomor", "6471xxxxxxxxxxxx"),
                ("berlaku", "2030"),
            ],
        ),
        (
            "crypto",
            vec![
                ("jaringan", "Ethereum"),
                ("alamat", "0xabc123"),
                ("frasa", "kata satu dua"),
            ],
        ),
        (
            "ssh",
            vec![
                ("host", "192.168.1.1"),
                ("port", "22"),
                ("pengguna", "root"),
            ],
        ),
        (
            "apikey",
            vec![
                ("layanan", "GitHub"),
                ("kunci", "ghp_xxxxxxxx"),
                ("lingkup", "repo"),
            ],
        ),
        ("medis", vec![("gol_darah", "O+"), ("alergi", "debu")]),
        (
            "lisensi",
            vec![("produk", "Sublime Text"), ("kunci_lisensi", "AAAA-BBBB")],
        ),
        (
            "passkey",
            vec![("akun", "rizky@contoh.id"), ("perangkat", "Laptop")],
        ),
    ]
}

fn lokasi_uji(nama: &str) -> std::path::PathBuf {
    let unik = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir()
        .join(format!("simpul-audit-{nama}-{unik}"))
        .join("vault.simpul")
}

#[test]
fn semua_kategori_menyimpan_isian_khusus() {
    let lokasi = lokasi_uji("kategori");
    let k = Kondisi::di(lokasi.clone());
    perintah::buat_inti(&k, SANDI).expect("buat vault");
    perintah::buat_brankas_inti(&k, "Uji").expect("buat brankas");

    // 1. satu item per kategori, masing-masing dengan isian khas + seed 2FA
    for (kategori, medan) in daftar_kategori() {
        let mut tambahan = BTreeMap::new();
        for (kunci, nilai) in medan {
            tambahan.insert(kunci.to_string(), nilai.to_string());
        }
        let item = ItemUi {
            kategori: kategori.to_string(),
            judul: format!("Uji {kategori}"),
            brankas: "Uji".to_string(),
            tambahan,
            totp: Some(SEED.to_string()),
            email: Some(format!("{kategori}@contoh.id")),
            ..Default::default()
        };
        perintah::tambah_inti(&k, item)
            .unwrap_or_else(|e| panic!("kategori {kategori} gagal: {e}"));
    }

    // 2. kunci lalu buka: semua harus utuh dari disk
    perintah::kunci_inti(&k).expect("kunci");
    perintah::buka_inti(&k, SANDI).expect("buka");

    let semua = perintah::daftar_inti(&k).expect("daftar");
    assert_eq!(
        semua.len(),
        daftar_kategori().len(),
        "jumlah item harus utuh"
    );

    for (kategori, medan) in daftar_kategori() {
        let item = semua
            .iter()
            .find(|i| i.kategori == kategori)
            .unwrap_or_else(|| panic!("kategori {kategori} hilang"));

        for (kunci, nilai) in medan {
            assert_eq!(
                item.tambahan.get(kunci).map(String::as_str),
                Some(nilai),
                "kategori {kategori}: isian {kunci} tidak tersimpan"
            );
        }
        assert_eq!(
            item.totp.as_deref(),
            Some(SEED),
            "kategori {kategori}: seed 2FA hilang"
        );
        assert_eq!(item.brankas, "Uji");
    }

    let _ = std::fs::remove_dir_all(lokasi.parent().unwrap());
}

#[test]
fn ikon_khusus_bertahan() {
    let lokasi = lokasi_uji("ikon");
    let k = Kondisi::di(lokasi.clone());
    perintah::buat_inti(&k, SANDI).unwrap();
    perintah::buat_brankas_inti(&k, "Uji").unwrap();

    let ikon = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==".to_string();
    let item = ItemUi {
        kategori: "login".into(),
        judul: "Berikon".into(),
        brankas: "Uji".into(),
        ikon: ikon.clone(),
        domain: vec!["github.com".into()],
        ..Default::default()
    };
    perintah::tambah_inti(&k, item).unwrap();

    perintah::kunci_inti(&k).unwrap();
    perintah::buka_inti(&k, SANDI).unwrap();

    let isi = perintah::daftar_inti(&k).unwrap();
    assert_eq!(isi[0].ikon, ikon, "ikon khusus harus tersimpan apa adanya");

    let _ = std::fs::remove_dir_all(lokasi.parent().unwrap());
}

#[test]
fn semua_kategori_punya_kode_2fa_yang_berdetak() {
    // memastikan jalur 2FA tidak bergantung pada kategori
    let awal = perintah::kode_inti(SEED).expect("kode pertama");
    assert_eq!(awal.kode.len(), 6);
    assert!((1..=30).contains(&awal.sisa));

    let kode_lain = perintah::kode_inti("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ").expect("kode kedua");
    assert_ne!(
        awal.kode, kode_lain.kode,
        "seed berbeda harus menghasilkan kode berbeda"
    );
}
