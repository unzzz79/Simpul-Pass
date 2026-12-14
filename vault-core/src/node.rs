//! Node otomatis: menandai item akun surel dengan situs tempat akun itu dipakai.
//!
//! Contoh: item Gmail `contoh@example.com` dipakai di Facebook dan TeraBox.
//! Item Gmail mendapat node "Facebook" dan "TeraBox", sehingga dari akun surel
//! bisa dilihat ke mana saja ia tersebar.
//!
//! Aturan pemilihan item "akun surel": domain item harus sama dengan domain
//! surelnya. Item Gmail (domain gmail.com, surel @gmail.com) memenuhi; item
//! Facebook (domain facebook.com, surel @gmail.com) tidak — kalau tidak begini,
//! setiap item yang memakai surel itu akan saling menandai dan kartu tag
//! berubah menjadi daftar panjang yang tidak berguna.
//!
//! Node disimpan terpisah dari `tags` buatan pemakai. Tag manual tidak pernah
//! disentuh oleh perhitungan ini.

use crate::vault::Item;

/// Ambil domain surel: `aku@gmail.com` → `gmail.com`.
fn domain_surel(surel: &str) -> Option<String> {
    let bersih = surel.trim().to_lowercase();
    let (_, domain) = bersih.split_once('@')?;
    if domain.is_empty() || !domain.contains('.') {
        return None;
    }
    Some(domain.to_string())
}

/// Normalkan nama domain untuk perbandingan: buang skema, `www.`, dan garis miring.
fn domain_item(domain: &str) -> String {
    let mut d = domain.trim().to_lowercase();
    for awalan in ["https://", "http://"] {
        if let Some(sisa) = d.strip_prefix(awalan) {
            d = sisa.to_string();
        }
    }
    if let Some(sisa) = d.strip_prefix("www.") {
        d = sisa.to_string();
    }
    if let Some((utama, _)) = d.split_once('/') {
        d = utama.to_string();
    }
    d
}

/// Surel dinormalkan penuh: huruf kecil, tanpa spasi.
fn surel_kunci(surel: &str) -> String {
    surel
        .chars()
        .filter(|c| !c.is_whitespace())
        .collect::<String>()
        .to_lowercase()
}

/// Penyedia surel: domain surel → daftar domain yang menandakan akun surel
/// penyedia itu.
///
/// Aturan "domain item = domain surel" saja terlalu sempit dan **tidak pernah
/// terpenuhi pada data nyata**: item Gmail disimpan dengan domain
/// `accounts.google.com` atau `google.com`, bukan `gmail.com`. Akibatnya tidak
/// ada satu pun item yang dianggap akun surel, dan node tidak pernah terbentuk
/// (terukur: 209 item → 0 node, walaupun `contoh@example.com` dipakai di
/// 68 item).
///
/// Tabel ini menyatakan hal yang sudah jelas bagi pemakai: akun Gmail boleh
/// beralamat domain google, akun Proton boleh beralamat proton.me/pass.proton.me.
/// Domain yang tidak ada di tabel tetap memakai aturan lama (domain item harus
/// sama dengan domain surel), jadi surel kantor `aku@kantor.id` dengan domain
/// kantor.id tetap dikenali.
const PENYEDIA: &[(&str, &[&str])] = &[
    (
        "gmail.com",
        &["google.com", "gmail.com", "youtube.com", "googlemail.com"],
    ),
    (
        "googlemail.com",
        &["google.com", "gmail.com", "googlemail.com"],
    ),
    ("google.com", &["google.com", "gmail.com"]),
    (
        "proton.me",
        &[
            "proton.me",
            "protonmail.com",
            "pass.proton.me",
            "account.proton.me",
        ],
    ),
    (
        "protonmail.com",
        &["proton.me", "protonmail.com", "account.proton.me"],
    ),
    (
        "outlook.com",
        &["outlook.com", "live.com", "microsoft.com", "office.com"],
    ),
    (
        "hotmail.com",
        &["outlook.com", "live.com", "hotmail.com", "microsoft.com"],
    ),
    ("live.com", &["outlook.com", "live.com", "microsoft.com"]),
    (
        "yahoo.com",
        &["yahoo.com", "yahoo.co.id", "login.yahoo.com"],
    ),
    (
        "icloud.com",
        &["icloud.com", "apple.com", "idmsa.apple.com"],
    ),
];

/// Apakah `domain` (dari item) termasuk keluarga penyedia surel `surel_domain`?
fn domain_penyedia(surel_domain: &str, domain: &str) -> bool {
    let domain = domain_item(domain);
    if domain.is_empty() {
        return false;
    }
    let cocok = |dasar: &str| domain == dasar || domain.ends_with(&format!(".{dasar}"));
    if let Some((_, keluarga)) = PENYEDIA.iter().find(|(d, _)| *d == surel_domain) {
        if keluarga.iter().any(|k| cocok(k)) {
            return true;
        }
    }
    cocok(surel_domain)
}

/// Apakah item ini sebuah akun surel (domain item satu keluarga dengan domain
/// surelnya, atau nama judulnya menandakan penyedia surel)?
pub fn akun_surel(item: &Item) -> bool {
    let Some(surel) = item.fields.get("email").and_then(|v| v.as_str()) else {
        return false;
    };
    let Some(surel_domain) = domain_surel(surel) else {
        return false;
    };

    // jalur 1: domain item termasuk keluarga penyedia surel
    if item
        .domains
        .iter()
        .any(|d| domain_penyedia(&surel_domain, d))
    {
        return true;
    }

    /*
     * Jalur 2: judul item menyebut penyedia surelnya ("Gmail", "Proton Mail").
     *
     * Banyak item di brankas nyata tidak punya domain sama sekali, atau
     * domainnya `accounts.google.com` yang tidak selalu tersimpan. Judul
     * adalah petunjuk yang pemakai sendiri tulis, dan hanya dipakai bila
     * surelnya benar-benar milik penyedia itu — jadi judul "Facebook" dengan
     * surel @gmail.com tetap tidak dianggap akun surel.
     */
    let judul = item.judul.to_lowercase();
    let nama_penyedia: &[(&str, &[&str])] = &[
        ("gmail.com", &["gmail"]),
        ("googlemail.com", &["gmail"]),
        ("proton.me", &["proton"]),
        ("protonmail.com", &["proton"]),
        ("outlook.com", &["outlook"]),
        ("hotmail.com", &["hotmail", "outlook"]),
        ("live.com", &["outlook", "live"]),
        ("yahoo.com", &["yahoo"]),
        ("icloud.com", &["icloud", "apple"]),
    ];
    if let Some((_, kata)) = nama_penyedia.iter().find(|(d, _)| *d == surel_domain) {
        if kata.iter().any(|k| judul.contains(k)) {
            return true;
        }
    }

    false
}

/// Hitung node untuk satu item berdasarkan seluruh item lain.
///
/// `lain` berisi (judul, surel) setiap item aktif selain item ini.
pub fn hitung_node(item: &Item, lain: &[(String, String)]) -> Vec<String> {
    if !akun_surel(item) {
        return Vec::new();
    }
    let Some(surel) = item.fields.get("email").and_then(|v| v.as_str()) else {
        return Vec::new();
    };
    let kunci = surel_kunci(surel);

    let mut hasil: Vec<String> = lain
        .iter()
        .filter(|(_, s)| !s.is_empty() && surel_kunci(s) == kunci)
        .map(|(judul, _)| judul.trim().to_string())
        .filter(|j| !j.is_empty() && j != item.judul.trim())
        .collect();

    hasil.sort_by_key(|a| a.to_lowercase());
    hasil.dedup_by(|a, b| a.to_lowercase() == b.to_lowercase());
    hasil
}

#[cfg(test)]
mod uji {
    use super::*;
    use serde_json::json;

    fn item(judul: &str, surel: &str, domain: &str) -> Item {
        let mut fields = serde_json::Map::new();
        fields.insert("email".into(), json!(surel));
        Item {
            kategori: "login".into(),
            judul: judul.into(),
            fields,
            tags: vec![],
            domains: if domain.is_empty() {
                vec![]
            } else {
                vec![domain.into()]
            },
            nodes: vec![],
            tautan: vec![],
        }
    }

    #[test]
    fn gmail_mendapat_node_dari_situs_yang_memakainya() {
        let gmail = item("Gmail", "contoh@example.com", "gmail.com");
        let lain = vec![
            ("Facebook".to_string(), "contoh@example.com".to_string()),
            ("TeraBox".to_string(), "contoh@example.com".to_string()),
            ("Kerja".to_string(), "lain@kantor.id".to_string()),
        ];
        assert_eq!(hitung_node(&gmail, &lain), vec!["Facebook", "TeraBox"]);
    }

    #[test]
    fn item_situs_tidak_mendapat_node() {
        let fb = item("Facebook", "contoh@example.com", "facebook.com");
        let lain = vec![("Gmail".to_string(), "contoh@example.com".to_string())];
        assert!(hitung_node(&fb, &lain).is_empty());
    }

    #[test]
    fn surel_beda_huruf_dan_spasi_dianggap_sama() {
        let gmail = item("Gmail", "contoh@example.com ", "gmail.com");
        let lain = vec![("TeraBox".to_string(), "uzumaki @ gmail.com".to_string())];
        assert_eq!(hitung_node(&gmail, &lain), vec!["TeraBox"]);
    }

    #[test]
    fn www_dan_skema_diabaikan() {
        let gmail = item("Gmail", "aku@gmail.com", "https://www.gmail.com/inbox");
        let lain = vec![("TeraBox".to_string(), "aku@gmail.com".to_string())];
        assert_eq!(hitung_node(&gmail, &lain), vec!["TeraBox"]);
    }

    #[test]
    fn node_ganda_dihapus() {
        let gmail = item("Gmail", "aku@gmail.com", "gmail.com");
        let lain = vec![
            ("Shopee".to_string(), "aku@gmail.com".to_string()),
            ("shopee".to_string(), "aku@gmail.com".to_string()),
        ];
        assert_eq!(hitung_node(&gmail, &lain), vec!["Shopee"]);
    }

    #[test]
    fn tanpa_surel_tidak_ada_node() {
        let kosong = item("Catatan", "", "gmail.com");
        assert!(hitung_node(&kosong, &[]).is_empty());
    }

    #[test]
    fn gmail_dengan_domain_google_dikenali() {
        // data nyata: item Gmail disimpan dengan accounts.google.com
        let gmail = item("Gmail", "aku@gmail.com", "accounts.google.com");
        assert!(akun_surel(&gmail));
        let lain = vec![("Facebook".to_string(), "aku@gmail.com".to_string())];
        assert_eq!(hitung_node(&gmail, &lain), vec!["Facebook"]);
    }

    #[test]
    fn proton_dengan_domain_account_proton_dikenali() {
        let p = item("First Account", "aku@proton.me", "account.proton.me");
        assert!(akun_surel(&p));
    }

    #[test]
    fn judul_penyedia_dikenali_walau_domain_kosong() {
        // data nyata: banyak item Gmail tanpa domain sama sekali
        let gmail = item("Gmail", "aku@gmail.com", "");
        assert!(akun_surel(&gmail));
    }

    #[test]
    fn judul_bukan_penyedia_tidak_dianggap_akun_surel() {
        // Facebook memakai surel gmail, tetapi Facebook bukan akun surel
        let fb = item("Facebook", "aku@gmail.com", "facebook.com");
        assert!(!akun_surel(&fb));
    }

    #[test]
    fn surel_kantor_tetap_butuh_domain_sama() {
        let kerja = item("Email Kantor", "aku@kantor.id", "kantor.id");
        assert!(akun_surel(&kerja));
        let bukan = item("Email Kantor", "aku@kantor.id", "lain.id");
        assert!(!akun_surel(&bukan));
    }
}
