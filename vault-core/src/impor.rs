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
    /// pengguna utama: alamat surel bila ada, kalau tidak nama pengguna.
    /// Dipakai pencocokan duplikat & pemindahan brankas (jangan diubah arti).
    pub pengguna: String,
    /// alamat surel (kolom email) — kosong bila berkas hanya punya username
    #[serde(default)]
    pub surel: String,
    /// nama pengguna (kolom username) terpisah, supaya tidak hilang saat
    /// surel juga terisi (Kaka, 25 Des 2026) — disimpan ke `tambahan.pengguna`
    #[serde(default)]
    pub nama_pengguna: String,
    pub sandi: String,
    pub domain: Vec<String>,
    pub catatan: String,
    pub totp: String,
    /// kategori tujuan: login, kartu, identitas, atau catatan
    pub kategori: String,
    /// nama brankas asal (kolom vault), kosong bila berkas tidak punya
    pub brankas: String,
    /// tanggal dibuat/diubah (YYYY-MM-DD) dari kolom createTime/modifyTime
    #[serde(default)]
    pub dibuat: String,
    #[serde(default)]
    pub diubah: String,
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
        /*
         * `email` dan `username` dipisah (25 Des 2026): dulu keduanya satu
         * peran "pengguna", jadi bila baris punya DUA-duanya (WeChat: email
         * + username "unzzz") username-nya hilang. Sekarang email mengisi
         * surel dan username disimpan terpisah.
         */
        "email" | "e_mail" => Some("surel"),
        "username" | "login" | "user" | "pengguna" | "login_username"
        | "user_name" | "userid" | "user_id" => Some("pengguna"),
        /* Bitwarden: login_password; LastPass/KeePassXC: password */
        "password" | "pass" | "sandi" | "login_password" => Some("sandi"),
        "url" | "website" | "situs" | "login_uri" | "web_site" | "login_url"
        | "web_address" | "uri" => Some("domain"),
        "note" | "notes" | "catatan" | "comment" | "extra" | "login_notes" => Some("catatan"),
        /* Bitwarden: login_totp; 1Password: OTPAuth; Dashlane: otpSecret */
        "totp" | "otp" | "2fa" | "seed" | "login_totp" | "otpauth" | "otpsecret"
        | "otp_secret" | "otpauth_secret" | "otp_url" | "otp_uri" => Some("totp"),
        "type" | "tipe" | "kind" | "type_name" => Some("tipe"),
        "vault" | "brankas" | "folder" | "grouping" | "group" | "folder_name" => Some("brankas"),
        /* Bitwarden: kolom `fields` berisi "Label: isi" dipisah baris baru */
        "fields" | "extra_fields" | "custom_fields" => Some("bidang"),
        /* waktu (detik UNIX di Proton/Bitwarden) */
        "createtime" | "created" | "created_at" | "createdat" | "dibuat" => Some("dibuat"),
        "modifytime" | "updated" | "modified" | "updated_at" | "last_modified" | "diubah" => {
            Some("diubah")
        }
        /* kolom kartu (NordPass & sejenisnya) */
        "cardholdername" | "cardholder_name" | "nameoncard" | "name_on_card" | "cc_name" => {
            Some("nama_kartu")
        }
        "cardnumber" | "card_number" | "cc_number" => Some("nomor"),
        "cvc" | "cvv" | "securitycode" | "security_code" | "cc_cvc" => Some("cvv"),
        "expirydate" | "expiry_date" | "expirationdate" | "expiration_date" | "expiry"
        | "expiration" => Some("berlaku"),
        "cc_type" | "cardtype" | "card_type" | "cc_type_name" => Some("jenis_kartu"),
        _ => None,
    }
}

/// Tanggal (YYYY-MM-DD) dari cap waktu detik UNIX. String yang sudah berbentuk
/// tanggal (2026-01-31) atau kosong dikembalikan apa adanya.
fn tanggal_dari(teks: &str) -> String {
    let t = teks.trim();
    if t.is_empty() {
        return String::new();
    }
    if t.len() >= 10 && t.as_bytes()[4] == b'-' && t.as_bytes()[7] == b'-' {
        return t[..10].to_string();
    }
    let detik: u64 = match t.parse() {
        Ok(v) => v,
        Err(_) => return String::new(),
    };
    /* Proton/Bitwarden bisa mengirim milidetik; potong ke detik. */
    let detik = if detik > 100_000_000_000 { detik / 1000 } else { detik };
    let hari = (detik / 86_400) as i64;
    let z = hari + 719_468;
    let era = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = if m <= 2 { y + 1 } else { y };
    format!("{y:04}-{m:02}-{d:02}")
}

/// Urai kolom `fields` Bitwarden: baris "Label: isi" (bisa multi-baris untuk
/// catatan). Mengembalikan (label huruf kecil, isi).
fn urai_bidang(teks: &str) -> Vec<(String, String)> {
    let mut hasil = Vec::new();
    let mut label_kini = String::new();
    let mut isi_kini = String::new();
    for baris in teks.lines() {
        if let Some(pisah) = baris.find(": ") {
            let kandidat = baris[..pisah].trim();
            /* label Bitwarden pendek dan tidak mengandung '=' atau koma */
            if !kandidat.is_empty() && kandidat.len() <= 40 && !kandidat.contains('=') {
                if !label_kini.is_empty() {
                    hasil.push((label_kini.clone(), isi_kini.trim().to_string()));
                }
                label_kini = kandidat.to_lowercase();
                isi_kini = baris[pisah + 2..].to_string();
                continue;
            }
        }
        if !label_kini.is_empty() {
            if !isi_kini.is_empty() {
                isi_kini.push('\n');
            }
            isi_kini.push_str(baris);
        }
    }
    if !label_kini.is_empty() {
        hasil.push((label_kini, isi_kini.trim().to_string()));
    }
    hasil
}

/// Petakan label bidang Bitwarden ke kunci tambahan kita.
fn kunci_bidang(label: &str) -> Option<&'static str> {
    match label.trim().to_lowercase().as_str() {
        "cardholder name" | "cardholder" => Some("nama_kartu"),
        "number" | "card number" => Some("nomor"),
        "brand" | "card brand" => Some("jenis_kartu"),
        "exp month" | "expiration month" => Some("bulan_berlaku"),
        "exp year" | "expiration year" => Some("tahun_berlaku"),
        "security code" | "cvc" | "cvv" => Some("cvv"),
        "pin" => Some("pin"),
        "first name" => Some("nama_depan"),
        "middle name" => Some("nama_tengah"),
        "last name" => Some("nama_belakang"),
        "address1" | "address 1" => Some("alamat"),
        "address2" => Some("alamat2"),
        "city" => Some("kota"),
        "state" | "province" => Some("provinsi"),
        "postal code" | "zip" => Some("kode_pos"),
        "country" => Some("negara"),
        "phone" => Some("telepon"),
        "email" => Some("email"),
        "ssn" => Some("nomor_ktp"),
        "passport number" => Some("nomor_paspor"),
        "license number" => Some("nomor_sim"),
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

    let punya_sandi = peta.contains(&Some("sandi"));
    let punya_tipe = peta.contains(&Some("tipe"));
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
        let surel = sel.ambil("surel");
        let nama_pengguna = sel.ambil("pengguna");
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

        /* Satu tempat untuk mengisi pengguna: email dan username tidak lagi
         * saling membuang. Bila surel ada -> jadi surel, username yang juga
         * ada disimpan di `tambahan.pengguna` (ditampilkan panel detail).
         * Berkas yang hanya punya username (M-TIX) tetap seperti dulu. */
        let isi_pengguna = |kotak: &mut BarisImpor| {
            kotak.surel = surel.clone();
            kotak.nama_pengguna = nama_pengguna.clone();
            kotak.pengguna = if !surel.is_empty() {
                surel.clone()
            } else {
                nama_pengguna.clone()
            };
        };

        let mut kotak = BarisImpor {
            judul: judul_mentah,
            brankas: sel.ambil("brankas"),
            domain,
            dibuat: tanggal_dari(&sel.ambil("dibuat")),
            diubah: tanggal_dari(&sel.ambil("diubah")),
            ..BarisImpor::default()
        };

        /* Kolom `fields` (Bitwarden): "Label: isi" per baris. */
        let bidang = urai_bidang(&sel.ambil("bidang"));

        match tipe.as_str() {
            "creditcard" | "card" | "card_type" => {
                kotak.kategori = "kartu".into();
                isi_pengguna(&mut kotak);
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
                /* kolom kartu datar (NordPass, 1Password, dsb.) */
                for (kunci, peran) in [
                    ("nama_kartu", "nama_kartu"),
                    ("nomor", "nomor"),
                    ("berlaku", "berlaku"),
                    ("cvv", "cvv"),
                    ("jenis_kartu", "jenis_kartu"),
                ] {
                    let v = sel.ambil(peran);
                    if !v.is_empty() {
                        kotak.tambahan.insert(kunci.to_string(), v);
                    }
                }
                for (label, isi) in &bidang {
                    if let Some(kunci) = kunci_bidang(label) {
                        if !isi.is_empty() {
                            kotak.tambahan.insert(kunci.to_string(), isi.clone());
                        }
                    }
                }
                /* NordPass: nama pemegang di kolom full_name */
                if !kotak.tambahan.contains_key("nama_kartu") {
                    let full = sel.ambil("nama_lengkap");
                    if !full.is_empty() {
                        kotak.tambahan.insert("nama_kartu".to_string(), full);
                    }
                }
            }
            "identity" => {
                kotak.kategori = "identitas".into();
                isi_pengguna(&mut kotak);
                if tampak_json(&catatan_mentah) {
                    for (kunci, asal) in [
                        ("nama_lengkap", "fullName"),
                        ("nama_depan", "firstName"),
                        ("nama_tengah", "middleName"),
                        ("nama_belakang", "lastName"),
                        ("tgl_lahir", "birthdate"),
                        ("jenis_kelamin", "gender"),
                        ("email", "email"),
                        ("telepon", "phoneNumber"),
                        ("telepon2", "secondPhoneNumber"),
                        ("organisasi", "organization"),
                        ("perusahaan", "company"),
                        ("jabatan", "jobTitle"),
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
                        ("facebook", "facebook"),
                    ] {
                        let v = ambil_json(&catatan_mentah, asal);
                        if !v.is_empty() {
                            kotak.tambahan.insert(kunci.to_string(), v);
                        }
                    }
                    /* Bidang bebas di luar daftar: extraPersonalDetails,
                     * extraAddressDetails, extraContactDetails, extraWorkDetails,
                     * extraSections -> kolom kustom ("kustom:<label>"). */
                    if let Ok(nilai) = serde_json::from_str::<serde_json::Value>(&catatan_mentah) {
                        let mut tambah_bebas = |label: &str, isi: &str| {
                            let l = label.trim();
                            let i = isi.trim();
                            if l.is_empty() || i.is_empty() {
                                return;
                            }
                            kotak.tambahan.insert(format!("kustom:{l}"), i.to_string());
                        };
                        for kunci_arr in [
                            "extraPersonalDetails",
                            "extraAddressDetails",
                            "extraContactDetails",
                            "extraWorkDetails",
                        ] {
                            if let Some(arr) = nilai.get(kunci_arr).and_then(|v| v.as_array()) {
                                for e in arr {
                                    let label = e
                                        .get("fieldName")
                                        .and_then(|v| v.as_str())
                                        .unwrap_or_default();
                                    let isi = e
                                        .get("data")
                                        .and_then(|d| d.get("content"))
                                        .and_then(|v| v.as_str())
                                        .unwrap_or_default();
                                    tambah_bebas(label, isi);
                                }
                            }
                        }
                    }
                    kotak.catatan = ambil_json(&catatan_mentah, "note");
                } else {
                    kotak.catatan = catatan_mentah;
                }
            }
            "note" | "custom" | "securenote" | "secure_note" => {
                kotak.kategori = "catatan".into();
                isi_pengguna(&mut kotak);
                kotak.catatan = catatan_mentah;
            }
            _ => {
                /*
                 * Berkas tanpa kolom `type` (NordPass, dsb.) masih bisa berisi
                 * kartu: dikenali dari adanya kolom nomor kartu / nama pemegang
                 * kartu tanpa sandi. Tanpa ini barisnya masuk sebagai login
                 * kosong atau malah dilewati (Kaka, 25 Des 2026).
                 */
                let ada_kartu = (sel.ambil("nomor") != "" || sel.ambil("nama_kartu") != "")
                    && sel.ambil("sandi").is_empty();
                if ada_kartu {
                    kotak.kategori = "kartu".into();
                    for (kunci, peran) in [
                        ("nama_kartu", "nama_kartu"),
                        ("nomor", "nomor"),
                        ("berlaku", "berlaku"),
                        ("cvv", "cvv"),
                        ("jenis_kartu", "jenis_kartu"),
                    ] {
                        let v = sel.ambil(peran);
                        if !v.is_empty() {
                            kotak.tambahan.insert(kunci.to_string(), v);
                        }
                    }
                    if !kotak.tambahan.contains_key("nama_kartu") {
                        let full = sel.ambil("nama_lengkap");
                        if !full.is_empty() {
                            kotak.tambahan.insert("nama_kartu".to_string(), full);
                        }
                    }
                    kotak.catatan = catatan_mentah;
                    for (label, isi) in &bidang {
                        if let Some(kunci) = kunci_bidang(label) {
                            if !isi.is_empty() {
                                kotak.tambahan.insert(kunci.to_string(), isi.clone());
                            }
                        }
                    }
                } else {
                    // login, alias, dan berkas tanpa kolom type
                    kotak.kategori = "login".into();
                    isi_pengguna(&mut kotak);
                    kotak.sandi = sel.ambil("sandi");
                    kotak.totp = sel.ambil("totp");
                    kotak.catatan = catatan_mentah;
                    for (label, isi) in &bidang {
                        if let Some(kunci) = kunci_bidang(label) {
                            if !isi.is_empty() {
                                kotak.tambahan.insert(kunci.to_string(), isi.clone());
                            }
                        }
                    }
                }
            }
        }

        // Baris tanpa isi apa pun tidak berguna untuk pemakai.
        // Judul saja tidak cukup — baris berjudul "Tanpa Isi" tetap sampah.
        let berisi = !kotak.pengguna.is_empty()
            || !kotak.surel.is_empty()
            || !kotak.sandi.is_empty()
            || !kotak.catatan.is_empty()
            || !kotak.domain.is_empty()
            || !kotak.tambahan.is_empty();
        if !berisi {
            dilewati += 1;
            continue;
        }

        if kotak.judul.is_empty() {
            kotak.judul = if !kotak.surel.is_empty() {
                kotak.surel.clone()
            } else if !kotak.pengguna.is_empty() {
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

/// Apakah dua baris CSV isinya sama (dipakai pratinjau untuk mendeteksi
/// duplikat di dalam berkas yang sama: judul+akun sama, isi beda = gabung).
pub fn isi_sama_baris(a: &BarisImpor, b: &BarisImpor) -> bool {
    a.sandi == b.sandi
        && a.totp == b.totp
        && a.catatan == b.catatan
        && a.domain == b.domain
        && a.kategori == b.kategori
        && a.tambahan == b.tambahan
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
        let json = r#"{"fullName":"Nama Contoh","phoneNumber":"08120000","city":"Jakarta","note":"catatan identitas"}"#;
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
        assert_eq!(b.tambahan.get("telepon").unwrap(), "08120000");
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
