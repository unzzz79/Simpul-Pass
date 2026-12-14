//! Pembaca berkas CSV ekspor sandi dari peramban.
//!
//! Kolom dikenali dari baris pertama, bukan dari urutan — Chrome, Edge, Brave,
//! Firefox, dan Proton Pass memakai urutan yang berbeda. Nama kolom yang diterima:
//!
//! | isi      | nama kolom yang dikenali                                  |
//! |----------|-----------------------------------------------------------|
//! | judul    | name, title, judul                                        |
//! | pengguna | username, login, user, pengguna, email                     |
//! | sandi    | password, pass, sandi                                     |
//! | domain   | url, website, situs, login_uri                            |
//! | catatan  | note, notes, catatan, comment                             |
//! | 2FA      | totp, otp, 2fa, seed                                      |
//! | tipe     | type, tipe, kind                                          |
//! | brankas  | vault, brankas, folder                                    |
//!
//! ## Tipe baris (kolom `type`)
//!
//! Ekspor Proton Pass mencampur beberapa jenis isi dalam satu berkas:
//!
//! | type          | jadi kategori | isi                                                    |
//! |---------------|---------------|--------------------------------------------------------|
//! | login         | login         | pengguna + sandi                                       |
//! | creditCard    | kartu         | JSON di kolom catatan: pemegang, nomor, berlaku, CVV    |
//! | identity      | identitas     | JSON di kolom catatan: nama, telepon, alamat, surel     |
//! | alias         | login         | surel alias sebagai pengguna                           |
//! | note, custom  | catatan       | teks bebas di kolom catatan                            |
//!
//! Versi sebelumnya hanya membaca pengguna + sandi, sehingga baris kartu dan
//! identitas hilang tanpa pemberitahuan: lima kartu bank hilang dari ekspor
//! 237 baris. Sekarang tiap tipe dirutekan ke kategorinya sendiri.
//!
//! Baris yang benar-benar kosong (tidak ada judul, pengguna, sandi, catatan,
//! maupun domain) dilewati. Jumlah yang dilewati dilaporkan ke pemakai.

use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::error::{Result, VaultError};

#[derive(Debug, Clone, Serialize, Deserialize, Default, PartialEq, Eq)]
pub struct BarisImpor {
    pub judul: String,
    pub pengguna: String,
    pub sandi: String,
    pub domain: Vec<String>,
    pub catatan: String,
    pub totp: String,
    /// kategori tujuan: login, kartu, identitas, atau catatan
    pub kategori: String,
    /// nama brankas asal (kolom vault), kosong bila berkas tidak punya
    pub brankas: String,
    /// isian khas kategori (mis. nama_kartu, nomor, berlaku, cvv)
    pub tambahan: BTreeMap<String, String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct HasilBaca {
    pub baris: Vec<BarisImpor>,
    /// baris yang dilewati karena tidak berisi apa pun
    pub dilewati: usize,
    /// nama kolom yang dikenali, untuk ditampilkan di pratinjau
    pub kolom: Vec<String>,
}

/// Pecah CSV mengikuti RFC 4180: tanda kutip ganda, kutip di dalam kutip
/// ditulis dua kali, dan koma/baris baru di dalam kutip tidak memecah sel.
pub fn pecah_csv(teks: &str) -> Vec<Vec<String>> {
    let mut hasil = Vec::new();
    let mut baris: Vec<String> = Vec::new();
    let mut sel = String::new();
    let mut dalam_kutip = false;
    let mut chars = teks.chars().peekable();

    while let Some(c) = chars.next() {
        match c {
            '"' if dalam_kutip => {
                if chars.peek() == Some(&'"') {
                    chars.next();
                    sel.push('"');
                } else {
                    dalam_kutip = false;
                }
            }
            '"' if sel.is_empty() => dalam_kutip = true,
            ',' if !dalam_kutip => {
                baris.push(std::mem::take(&mut sel));
            }
            '\r' if !dalam_kutip => {
                if chars.peek() == Some(&'\n') {
                    chars.next();
                }
                baris.push(std::mem::take(&mut sel));
                hasil.push(std::mem::take(&mut baris));
            }
            '\n' if !dalam_kutip => {
                baris.push(std::mem::take(&mut sel));
                hasil.push(std::mem::take(&mut baris));
            }
            _ => sel.push(c),
        }
    }
    if !sel.is_empty() || !baris.is_empty() {
        baris.push(sel);
        hasil.push(baris);
    }
    hasil
}

fn kenal(nama: &str) -> Option<&'static str> {
    match nama.trim().to_lowercase().replace([' ', '-'], "_").as_str() {
        "name" | "title" | "judul" | "account" | "account_name" => Some("judul"),
        "username" | "login" | "user" | "pengguna" | "email" | "login_username" => Some("pengguna"),
        "password" | "pass" | "sandi" => Some("sandi"),
        "url" | "website" | "situs" | "login_uri" | "web_site" => Some("domain"),
        "note" | "notes" | "catatan" | "comment" | "extra" => Some("catatan"),
        "totp" | "otp" | "2fa" | "seed" => Some("totp"),
        "type" | "tipe" | "kind" => Some("tipe"),
        "vault" | "brankas" | "folder" => Some("brankas"),
        _ => None,
    }
}

/// Rapikan domain: buang skema, buang garis miring di ujung.
fn rapikan_domain(teks: &str) -> Vec<String> {
    teks.split([',', ' ', '\n'])
        .map(|d| d.trim())
        .filter(|d| !d.is_empty())
        .map(|d| {
            d.trim_start_matches("https://")
                .trim_start_matches("http://")
                .trim_end_matches('/')
                .to_string()
        })
        .filter(|d| d.contains('.'))
        .collect()
}

/// Ambil satu nilai dari JSON yang disimpan Proton di kolom catatan.
/// Nilai yang bukan teks/angka diabaikan supaya baris aneh tidak menggagalkan
/// seluruh impor.
fn ambil_json(teks: &str, kunci: &str) -> String {
    let Ok(nilai) = serde_json::from_str::<serde_json::Value>(teks) else {
        return String::new();
    };
    match nilai.get(kunci) {
        Some(serde_json::Value::String(s)) => s.trim().to_string(),
        Some(serde_json::Value::Number(n)) => n.to_string(),
        _ => String::new(),
    }
}

fn tampak_json(teks: &str) -> bool {
    let t = teks.trim();
    t.starts_with('{') && t.ends_with('}')
}

/// Isi baris yang sudah dipetakan kolomnya.
struct Sel<'a> {
    peta: &'a [Option<&'static str>],
    nilai: &'a [String],
}

impl Sel<'_> {
    /// Nilai pertama yang tidak kosong untuk satu peran. Kolom `email` dan
    /// `username` dua-duanya berperan "pengguna"; Proton mengisi salah satu
    /// saja, jadi mengambil yang pertama saja akan kehilangan M-TIX yang hanya
    /// punya username.
    fn ambil(&self, peran: &str) -> String {
        self.peta
            .iter()
            .enumerate()
            .filter(|(_, p)| **p == Some(peran))
            .filter_map(|(i, _)| self.nilai.get(i))
            .map(|v| v.trim().to_string())
            .find(|v| !v.is_empty())
            .unwrap_or_default()
    }
}

/// Baca teks CSV menjadi baris-baris siap masuk.
pub fn baca(teks: &str) -> Result<HasilBaca> {
    let mentah = pecah_csv(teks);
    if mentah.is_empty() {
        return Err(VaultError::Format("berkas kosong".into()));
    }

    let kepala = &mentah[0];
    let peta: Vec<Option<&'static str>> = kepala.iter().map(|k| kenal(k)).collect();

    let punya_sandi = peta.iter().any(|p| *p == Some("sandi"));
    let punya_tipe = peta.iter().any(|p| *p == Some("tipe"));
    if !punya_sandi && !punya_tipe {
        return Err(VaultError::Format(
            "kolom sandi/password tidak ditemukan — ini bukan ekspor sandi".into(),
        ));
    }

    let kolom: Vec<String> = kepala
        .iter()
        .zip(peta.iter())
        .filter_map(|(asli, peran)| peran.map(|p| format!("{asli} → {p}")))
        .collect();

    let mut baris = Vec::new();
    let mut dilewati = 0;

    for nilai in mentah.iter().skip(1) {
        let sel = Sel { peta: &peta, nilai };
        let tipe = sel.ambil("tipe").to_lowercase();
        let catatan_mentah = sel.ambil("catatan");
        let domain = rapikan_domain(&sel.ambil("domain"));

        let judul_mentah = {
            let j = sel.ambil("judul");
            if !j.is_empty() {
                j
            } else if let Some(d) = domain.first() {
                d.clone()
            } else {
                String::new()
            }
        };

        let mut kotak = BarisImpor {
            judul: judul_mentah,
            brankas: sel.ambil("brankas"),
            domain,
            ..BarisImpor::default()
        };

        match tipe.as_str() {
            "creditcard" => {
                kotak.kategori = "kartu".into();
                kotak.pengguna = sel.ambil("pengguna");
                kotak.sandi = sel.ambil("sandi");
                kotak.totp = sel.ambil("totp");
                if tampak_json(&catatan_mentah) {
                    for (kunci, asal) in [
                        ("nama_kartu", "cardholderName"),
                        ("nomor", "number"),
                        ("berlaku", "expirationDate"),
                        ("cvv", "verificationNumber"),
                    ] {
                        let v = ambil_json(&catatan_mentah, asal);
                        if !v.is_empty() {
                            kotak.tambahan.insert(kunci.to_string(), v);
                        }
                    }
                    let jenis = ambil_json(&catatan_mentah, "cardType");
                    let pin = ambil_json(&catatan_mentah, "pin");
                    let sisa = ambil_json(&catatan_mentah, "note");
                    let mut bagian: Vec<String> = Vec::new();
                    if !jenis.is_empty() {
                        bagian.push(format!("Jenis kartu: {jenis}"));
                    }
                    if !pin.is_empty() {
                        bagian.push(format!("PIN: {pin}"));
                    }
                    if !sisa.is_empty() {
                        bagian.push(sisa);
                    }
                    kotak.catatan = bagian.join("\n");
                } else {
                    kotak.catatan = catatan_mentah;
                }
            }
            "identity" => {
                kotak.kategori = "identitas".into();
                kotak.pengguna = sel.ambil("pengguna");
                if tampak_json(&catatan_mentah) {
                    for (kunci, asal) in [
                        ("nama_lengkap", "fullName"),
                        ("tgl_lahir", "birthdate"),
                        ("jenis_kelamin", "gender"),
                        ("email", "email"),
                        ("telepon", "phoneNumber"),
                        ("organisasi", "organization"),
                        ("alamat", "streetAddress"),
                        ("kode_pos", "zipOrPostalCode"),
                        ("kota", "city"),
                        ("provinsi", "stateOrProvince"),
                        ("negara", "countryOrRegion"),
                        ("situs", "website"),
                        ("linkedin", "linkedin"),
                        ("instagram", "instagram"),
                        ("x", "xHandle"),
                        ("reddit", "reddit"),
                    ] {
                        let v = ambil_json(&catatan_mentah, asal);
                        if !v.is_empty() {
                            kotak.tambahan.insert(kunci.to_string(), v);
                        }
                    }
                    kotak.catatan = ambil_json(&catatan_mentah, "note");
                } else {
                    kotak.catatan = catatan_mentah;
                }
            }
            "note" | "custom" => {
                kotak.kategori = "catatan".into();
                kotak.pengguna = sel.ambil("pengguna");
                kotak.catatan = catatan_mentah;
            }
            _ => {
                // login, alias, dan berkas tanpa kolom type
                kotak.kategori = "login".into();
                kotak.pengguna = sel.ambil("pengguna");
                kotak.sandi = sel.ambil("sandi");
                kotak.totp = sel.ambil("totp");
                kotak.catatan = catatan_mentah;
            }
        }

        // Baris tanpa isi apa pun tidak berguna untuk pemakai.
        // Judul saja tidak cukup — baris berjudul "Tanpa Isi" tetap sampah.
        let berisi = !kotak.pengguna.is_empty()
            || !kotak.sandi.is_empty()
            || !kotak.catatan.is_empty()
            || !kotak.domain.is_empty()
            || !kotak.tambahan.is_empty();
        if !berisi {
            dilewati += 1;
            continue;
        }

        if kotak.judul.is_empty() {
            kotak.judul = if !kotak.pengguna.is_empty() {
                kotak.pengguna.clone()
            } else {
                "Tanpa judul".to_string()
            };
        }

        baris.push(kotak);
    }

    Ok(HasilBaca {
        baris,
        dilewati,
        kolom,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    const CHROME: &str = "name,url,username,password,note\nGitHub,https://github.com,aku@contoh.id,rahasia123,catatan\nGmail,https://mail.google.com,aku@contoh.id,rahasia456,";

    /// Bungkus nilai untuk satu sel CSV: tanda kutip ganda di dalam nilai
    /// ditulis dua kali.
    fn sel_csv(v: &str) -> String {
        format!("\"{}\"", v.replace('"', "\"\""))
    }

    #[test]
    fn baca_ekspor_chrome() {
        let h = baca(CHROME).unwrap();
        assert_eq!(h.baris.len(), 2);
        assert_eq!(h.baris[0].judul, "GitHub");
        assert_eq!(h.baris[0].domain, vec!["github.com".to_string()]);
        assert_eq!(h.baris[1].pengguna, "aku@contoh.id");
        assert_eq!(h.baris[1].kategori, "login");
        assert_eq!(h.dilewati, 0);
    }

    #[test]
    fn kolom_kutip_dengan_koma_di_dalamnya() {
        let teks = "name,url,username,password,note\n\"Bank, BCA\",https://bca.co.id,aku,sandi,\"catatan, dengan koma\"\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris[0].judul, "Bank, BCA");
        assert_eq!(h.baris[0].catatan, "catatan, dengan koma");
    }

    #[test]
    fn kutip_ganda_di_dalam_sel() {
        let teks = "name,password\n\"Kutip \"\"dua\"\"\",sandi\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris[0].judul, "Kutip \"dua\"");
    }

    #[test]
    fn baris_tanpa_isi_dilewati() {
        let teks = "name,url,username,password\nTanpa Isi,,,\nAda,https://a.id,aku,sandi\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris.len(), 1);
        assert_eq!(h.dilewati, 1);
    }

    #[test]
    fn berkas_bukan_ekspor_ditolak() {
        let teks = "nama,alamat\nAku,Jalan Mawar\n";
        assert!(baca(teks).is_err());
    }

    #[test]
    fn urutan_kolom_bebas() {
        let teks = "password,username,name\nsandi,aku@contoh.id,Situs\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris[0].judul, "Situs");
        assert_eq!(h.baris[0].sandi, "sandi");
    }

    #[test]
    fn domain_banyak_dipisah_koma() {
        let teks = "name,url,password\nA,\"a.id, b.id\",s\n";
        let h = baca(teks).unwrap();
        assert_eq!(
            h.baris[0].domain,
            vec!["a.id".to_string(), "b.id".to_string()]
        );
    }

    // --- Proton Pass -------------------------------------------------------

    #[test]
    fn kartu_kredit_dipecah_dari_json() {
        let json = r#"{"cardholderName":"RIZKY UNZZZ","cardType":"Visa","number":"4111 1111 1111 1111","verificationNumber":"123","expirationDate":"09/28","pin":"4321","note":"kartu utama"}"#;
        let teks = format!(
            "type,name,url,email,username,password,note,vault\ncreditCard,{},{},,,,{},{}\n",
            sel_csv("Honest Card"),
            "",
            sel_csv(json),
            sel_csv("On Fireee"),
        );
        let h = baca(&teks).unwrap();
        assert_eq!(h.baris.len(), 1);
        let b = &h.baris[0];
        assert_eq!(b.kategori, "kartu");
        assert_eq!(b.judul, "Honest Card");
        assert_eq!(b.brankas, "On Fireee");
        assert_eq!(b.tambahan.get("nama_kartu").unwrap(), "RIZKY UNZZZ");
        assert_eq!(b.tambahan.get("nomor").unwrap(), "4111 1111 1111 1111");
        assert_eq!(b.tambahan.get("berlaku").unwrap(), "09/28");
        assert_eq!(b.tambahan.get("cvv").unwrap(), "123");
        assert!(b.catatan.contains("PIN: 4321"));
        assert!(b.catatan.contains("kartu utama"));
        assert_eq!(h.dilewati, 0);
    }

    #[test]
    fn identitas_dipecah_ke_medannya() {
        let json = r#"{"fullName":"Nama Contoh","phoneNumber":"0896","city":"Jakarta","note":"catatan identitas"}"#;
        let teks = format!(
            "type,name,note,vault\nidentity,{},{},{}\n",
            sel_csv("My Identity"),
            sel_csv(json),
            sel_csv("On Fireee"),
        );
        let h = baca(&teks).unwrap();
        let b = &h.baris[0];
        assert_eq!(b.kategori, "identitas");
        assert_eq!(b.tambahan.get("nama_lengkap").unwrap(), "Nama Contoh");
        assert_eq!(b.tambahan.get("telepon").unwrap(), "0896");
        assert_eq!(b.tambahan.get("kota").unwrap(), "Jakarta");
        assert_eq!(b.catatan, "catatan identitas");
    }

    #[test]
    fn catatan_dan_custom_jadi_kategori_catatan() {
        let teks =
            "type,name,note,vault\nnote,\"Ide\",\"beli susu\",\ncustom,\"Test\",\"isi bebas\",\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris.len(), 2);
        assert_eq!(h.baris[0].kategori, "catatan");
        assert_eq!(h.baris[0].catatan, "beli susu");
        assert_eq!(h.baris[1].kategori, "catatan");
    }

    #[test]
    fn username_dipakai_bila_email_kosong() {
        let teks = "type,name,url,email,username,password,note,vault\nlogin,\"M-TIX Cinema\",https://m.21cineplex.com,,081200000000,,,\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris[0].pengguna, "081200000000");
        assert_eq!(h.baris[0].kategori, "login");
    }

    #[test]
    fn baris_login_kosong_tetapi_punya_url_tetap_masuk() {
        let teks = "type,name,url,email,username,password\nlogin,\"Wallet 1\",https://web3.bitget.com,,,\n";
        let h = baca(teks).unwrap();
        assert_eq!(h.baris.len(), 1);
        assert_eq!(h.baris[0].domain, vec!["web3.bitget.com".to_string()]);
    }
}
