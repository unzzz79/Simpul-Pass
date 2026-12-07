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
    surel.chars().filter(|c| !c.is_whitespace()).collect::<String>().to_lowercase()
}

/// Apakah item ini sebuah akun surel (domain item = domain surelnya)?
pub fn akun_surel(item: &Item) -> bool {
    let Some(surel) = item.fields.get("email").and_then(|v| v.as_str()) else {
        return false;
    };
    let Some(surel_domain) = domain_surel(surel) else {
        return false;
    };
    item.domains
        .iter()
        .map(|d| domain_item(d))
        .any(|d| d == surel_domain || d.ends_with(&format!(".{surel_domain}")))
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
            domains: if domain.is_empty() { vec![] } else { vec![domain.into()] },
            nodes: vec![],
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
}