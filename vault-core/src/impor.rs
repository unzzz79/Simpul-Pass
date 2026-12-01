//! Pembaca berkas CSV ekspor sandi dari peramban.
//!
//! Kolom dikenali dari baris pertama, bukan dari urutan — Chrome, Edge, Brave,
//! dan Firefox memakai urutan yang berbeda. Nama kolom yang diterima:
//!
//! | isi      | nama kolom yang dikenali                                  |
//! |----------|-----------------------------------------------------------|
//! | judul    | name, title, judul                                        |
//! | pengguna | username, login, user, pengguna, email                     |
//! | sandi    | password, pass, sandi                                     |
//! | domain   | url, website, situs, login_uri                            |
//! | catatan  | note, notes, catatan, comment                             |
//! | 2FA      | totp, otp, 2fa, seed                                      |
//!
//! Baris tanpa sandi **dan** tanpa pengguna dilewati — biasanya itu baris judul
//! atau baris kosong. Jumlah yang dilewati dilaporkan ke pemakai.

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
}

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
pub struct HasilBaca {
    pub baris: Vec<BarisImpor>,
    /// baris yang dilewati karena tidak punya sandi maupun pengguna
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

/// Baca teks CSV menjadi baris-baris siap masuk.
pub fn baca(teks: &str) -> Result<HasilBaca> {
    let mentah = pecah_csv(teks);
    if mentah.is_empty() {
        return Err(VaultError::Format("berkas kosong".into()));
    }

    let kepala = &mentah[0];
    let peta: Vec<Option<&'static str>> = kepala.iter().map(|k| kenal(k)).collect();

    if !peta.iter().any(|p| *p == Some("sandi")) {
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

    for sel in mentah.iter().skip(1) {
        let ambil = |peran: &str| -> String {
            peta.iter()
                .position(|p| *p == Some(peran))
                .and_then(|i| sel.get(i))
                .map(|v| v.trim().to_string())
                .unwrap_or_default()
        };

        let pengguna = ambil("pengguna");
        let sandi = ambil("sandi");
        if pengguna.is_empty() && sandi.is_empty() {
            dilewati += 1;
            continue;
        }

        let domain = rapikan_domain(&ambil("domain"));
        let judul = {
            let j = ambil("judul");
            if !j.is_empty() {
                j
            } else if let Some(d) = domain.first() {
                d.clone()
            } else if !pengguna.is_empty() {
                pengguna.clone()
            } else {
                "Tanpa judul".to_string()
            }
        };

        baris.push(BarisImpor {
            judul,
            pengguna,
            sandi,
            domain,
            catatan: ambil("catatan"),
            totp: ambil("totp"),
        });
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

    const CHROME: &str = "name,url,username,password,note
GitHub,https://github.com,aku@contoh.id,rahasia123,catatan
Gmail,https://mail.google.com,aku@contoh.id,rahasia456,
";

    #[test]
    fn baca_ekspor_chrome() {
        let h = baca(CHROME).unwrap();
        assert_eq!(h.baris.len(), 2);
        assert_eq!(h.baris[0].judul, "GitHub");
        assert_eq!(h.baris[0].domain, vec!["github.com".to_string()]);
        assert_eq!(h.baris[1].pengguna, "aku@contoh.id");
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
    fn baris_tanpa_sandi_dan_pengguna_dilewati() {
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
        assert_eq!(h.baris[0].domain, vec!["a.id".to_string(), "b.id".to_string()]);
    }
}