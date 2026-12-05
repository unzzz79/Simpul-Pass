//! Jembatan untuk isi otomatis di peramban.
//!
//! Peramban tidak boleh bicara langsung ke aplikasi. Jalurnya:
//!
//! ```text
//! ekstensi  --native messaging (stdio)-->  simpul-host.exe
//! simpul-host.exe  --TCP 127.0.0.1:<port>-->  modul ini
//! ```
//!
//! Kenapa TCP loopback dan bukan named pipe: `std` tidak punya named pipe,
//! sedangkan menambah dependensi Windows khusus untuk satu fitur ini tidak
//! sepadan. Yang mengamankan jalur ini bukan jenis soketnya, melainkan:
//!
//! 1. hanya mendengarkan di `127.0.0.1` (tidak bisa dijangkau dari jaringan),
//! 2. port acak setiap aplikasi dijalankan,
//! 3. token acak 32 heksadesimal (128 bit) yang ditulis ke `%APPDATA%\SIMPUL\jembatan.json`
//!    dan wajib disertakan di setiap permintaan,
//! 4. sandi hanya keluar bila brankas sedang terbuka.
//!
//! Titik 3 sama dengan cara kerja integrasi peramban Bitwarden dan KeePassXC:
//! berkas token ada di profil pengguna, jadi proses milik pengguna lain tidak
//! bisa membacanya. Proses milik pengguna yang sama memang bisa — tetapi ia
//! juga sudah bisa membaca berkas brankas, jadi tidak ada hak baru yang bocor.

use std::collections::hash_map::RandomState;
use std::hash::{BuildHasher, Hasher};
use std::io::{BufRead, BufReader, Write};
use std::net::{Ipv4Addr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::Manager;

use crate::perintah::Kondisi;

const NAMA_BERKAS: &str = "jembatan.json";

/// Permintaan dari host. Semua bidang opsional supaya permintaan cacat
/// dijawab dengan galat, bukan memutus koneksi.
#[derive(Debug, Deserialize)]
struct Permintaan {
    #[serde(default)]
    token: String,
    #[serde(default)]
    aksi: String,
    #[serde(default)]
    domain: String,
    #[serde(default)]
    id: String,
}

#[derive(Debug, Serialize)]
struct Jawaban {
    ok: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    data: Option<Value>,
    #[serde(skip_serializing_if = "Option::is_none")]
    galat: Option<String>,
}

impl Jawaban {
    fn sukses(data: Value) -> Self {
        Jawaban { ok: true, data: Some(data), galat: None }
    }
    fn gagal(pesan: impl Into<String>) -> Self {
        Jawaban { ok: false, data: None, galat: Some(pesan.into()) }
    }
}

/// Token acak dari sumber acak milik OS (`RandomState` disemai OS per proses).
fn token_acak() -> String {
    let mut hasil = String::with_capacity(64);
    for i in 0..2u64 {
        let mut h = RandomState::new().build_hasher();
        h.write_u64(i);
        h.write_u128(
            SystemTime::now()
                .duration_since(UNIX_EPOCH)
                .map(|d| d.as_nanos())
                .unwrap_or(0),
        );
        h.write_u32(std::process::id());
        hasil.push_str(&format!("{:016x}", h.finish()));
    }
    hasil
}

fn berkas_jembatan() -> PathBuf {
    std::env::var("APPDATA")
        .map(PathBuf::from)
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("SIMPUL")
        .join(NAMA_BERKAS)
}

/// Samakan domain: buang skema, `www.`, dan jalur. Cocok bila sama persis
/// atau salah satu merupakan subdomain yang lain.
fn domain_bersih(teks: &str) -> String {
    let mut t = teks.trim().to_lowercase();
    for awalan in ["https://", "http://"] {
        if let Some(sisa) = t.strip_prefix(awalan) {
            t = sisa.to_string();
        }
    }
    if let Some(potong) = t.find(['/', '?', '#']) {
        t.truncate(potong);
    }
    if let Some((_, sisa)) = t.split_once(':') {
        if !sisa.is_empty() && sisa.chars().all(|c| c.is_ascii_digit()) {
            t = t.split_once(':').map(|(a, _)| a.to_string()).unwrap_or(t);
        }
    }
    t.strip_prefix("www.").unwrap_or(&t).to_string()
}

fn domain_cocok(kandidat: &str, dicari: &str) -> bool {
    let a = domain_bersih(kandidat);
    let b = domain_bersih(dicari);
    if a.is_empty() || b.is_empty() {
        return false;
    }
    a == b || a.ends_with(&format!(".{b}")) || b.ends_with(&format!(".{a}"))
}

fn teks_field(item: &vault_core::Item, kunci: &str) -> Option<String> {
    item.fields
        .get(kunci)
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .filter(|s| !s.is_empty())
}

/// Jalankan satu permintaan. Semua akses ke brankas lewat satu tempat ini.
fn layani(kondisi: &Kondisi, p: &Permintaan) -> Jawaban {
    match p.aksi.as_str() {
        "status" => {
            let terbuka = kondisi
                .vault
                .lock()
                .map(|g| g.is_some())
                .unwrap_or(false);
            Jawaban::sukses(json!({ "terbuka": terbuka, "versi": 1 }))
        }
        "cari" => {
            if p.domain.trim().is_empty() {
                return Jawaban::gagal("domain kosong");
            }
            let kunci = match kondisi.vault.lock() {
                Ok(k) => k,
                Err(_) => return Jawaban::gagal("brankas tidak bisa dibaca"),
            };
            let vault = match kunci.as_ref() {
                Some(v) => v,
                None => return Jawaban::gagal("brankas terkunci"),
            };
            let daftar = match vault.all_items() {
                Ok(d) => d,
                Err(e) => return Jawaban::gagal(format!("gagal membaca item: {e}")),
            };
            let mut hasil = Vec::new();
            for (id, item) in daftar {
                let cocok = item.domains.iter().any(|d| domain_cocok(d, &p.domain));
                if !cocok {
                    continue;
                }
                hasil.push(json!({
                    "id": id,
                    "judul": item.judul,
                    "pengguna": teks_field(&item, "email")
                        .or_else(|| teks_field(&item, "pengguna"))
                        .unwrap_or_default(),
                    "domain": item.domains.first().cloned().unwrap_or_default(),
                    "punyaSandi": teks_field(&item, "sandi").is_some(),
                    "punya2fa": teks_field(&item, "totp").is_some(),
                }));
            }
            Jawaban::sukses(json!({ "item": hasil }))
        }
        "isi" => {
            if p.id.trim().is_empty() {
                return Jawaban::gagal("id kosong");
            }
            let kunci = match kondisi.vault.lock() {
                Ok(k) => k,
                Err(_) => return Jawaban::gagal("brankas tidak bisa dibaca"),
            };
            let vault = match kunci.as_ref() {
                Some(v) => v,
                None => return Jawaban::gagal("brankas terkunci"),
            };
            let item = match vault.get_item(&p.id) {
                Ok(i) => i,
                Err(e) => return Jawaban::gagal(format!("item tidak ditemukan: {e}")),
            };
            let sandi = teks_field(&item, "sandi").unwrap_or_default();
            let pengguna = teks_field(&item, "email")
                .or_else(|| teks_field(&item, "pengguna"))
                .unwrap_or_default();
            let kode = teks_field(&item, "totp").and_then(|seed| {
                let detik = SystemTime::now()
                    .duration_since(UNIX_EPOCH)
                    .map(|d| d.as_secs())
                    .unwrap_or(0);
                vault_core::totp::hitung(&seed, detik, 6).ok()
            });
            Jawaban::sukses(json!({
                "pengguna": pengguna,
                "sandi": sandi,
                "kode": kode,
            }))
        }
        lain => Jawaban::gagal(format!("aksi tidak dikenal: {lain}")),
    }
}

fn tangani(kondisi: &Kondisi, token: &str, aliran: TcpStream) {
    let _ = aliran.set_read_timeout(Some(Duration::from_secs(10)));
    let tulis = match aliran.try_clone() {
        Ok(t) => t,
        Err(_) => return,
    };
    let pembaca = BufReader::new(aliran);
    let mut penulis = tulis;
    for baris in pembaca.lines() {
        let baris = match baris {
            Ok(b) => b,
            Err(_) => break,
        };
        if baris.trim().is_empty() {
            continue;
        }
        let permintaan: Permintaan = match serde_json::from_str(&baris) {
            Ok(p) => p,
            Err(_) => {
                let _ = writeln!(penulis, "{}", serde_json::to_string(&Jawaban::gagal("permintaan bukan JSON")).unwrap());
                continue;
            }
        };
        let jawaban = if permintaan.token != token {
            Jawaban::gagal("token tidak sah")
        } else {
            layani(kondisi, &permintaan)
        };
        let _ = writeln!(penulis, "{}", serde_json::to_string(&jawaban).unwrap());
    }
}

/// Tulis port + token, lalu jalankan pendengar di utas latar.
///
/// Berkas ditulis sebelum thread berjalan supaya host tidak pernah membaca
/// port lama. Saat aplikasi ditutup, berkas dihapus kembali.
pub fn mulai(app: tauri::AppHandle) {
    let pendengar = match TcpListener::bind((Ipv4Addr::LOCALHOST, 0)) {
        Ok(l) => l,
        Err(_) => return,
    };
    let port = match pendengar.local_addr() {
        Ok(a) => a.port(),
        Err(_) => return,
    };
    let token = token_acak();

    let berkas = berkas_jembatan();
    if let Some(induk) = berkas.parent() {
        let _ = std::fs::create_dir_all(induk);
    }
    let isi = json!({ "port": port, "token": token, "aplikasi": "simpul" });
    if std::fs::write(&berkas, isi.to_string()).is_err() {
        return;
    }

    let jalur = berkas.clone();
    let token_utas = token.clone();
    std::thread::spawn(move || {
        let _penjaga = PenjagaBerkas(jalur);
        for sambungan in pendengar.incoming() {
            let aliran = match sambungan {
                Ok(a) => a,
                Err(_) => continue,
            };
            let app = app.clone();
            let token = token_utas.clone();
            std::thread::spawn(move || {
                let kondisi = app.state::<Kondisi>();
                tangani(&kondisi, &token, aliran);
            });
        }
    });
}

/// Hapus berkas jembatan saat proses berakhir, supaya host tidak mencoba
/// menyambung ke port yang sudah mati.
struct PenjagaBerkas(PathBuf);

impl Drop for PenjagaBerkas {
    fn drop(&mut self) {
        let _ = std::fs::remove_file(&self.0);
    }
}

#[cfg(test)]
mod uji {
    use super::*;

    #[test]
    fn domain_dibersihkan() {
        assert_eq!(domain_bersih("https://www.Example.com/login?x=1"), "example.com");
        assert_eq!(domain_bersih("http://a.id:8080/x"), "a.id");
        assert_eq!(domain_bersih("  Contoh.ID "), "contoh.id");
    }

    #[test]
    fn domain_cocok_untuk_subdomain() {
        assert!(domain_cocok("login.contoh.id", "contoh.id"));
        assert!(domain_cocok("contoh.id", "login.contoh.id"));
        assert!(!domain_cocok("bukancontoh.id", "contoh.id"));
        assert!(!domain_cocok("contoh.id.evil.com", "contoh.id"));
        assert!(!domain_cocok("", "contoh.id"));
    }
}