//! Jembatan untuk isi otomatis di peramban.
//!
//! Peramban tidak boleh bicara langsung ke aplikasi. Jalurnya:
//!
//! ```text
//! extension  --native messaging (stdio)-->  simpul-host.exe
//! simpul-host.exe  --TCP 127.0.0.1:<port>-->  modul ini
//! ```
//!
//! Kenapa TCP loopback dan bukan named pipe: `std` tidak punya named pipe,
//! sedangkan menambah dependensi Windows khusus untuk satu fitur ini tidak
//! sepadan. Yang mengamankan jalur ini bukan jenis soketnya, melainkan:
//!
//! 1. hanya mendengarkan di `127.0.0.1` (tidak bisa dijangkau dari jaringan),
//! 2. port acak setiap aplikasi dijalankan,
//! 3. a random 32-hex-digit token (128 bit) written to `%APPDATA%\SIMPUL\jembatan.json`
//!    dan wajib disertakan di setiap permintaan,
//! 4. sandi hanya keluar bila brankas sedang terbuka.
//!
//! Titik 3 sama dengan cara kerja integrasi peramban Bitwarden dan KeePassXC:
//! berkas token ada di profil pengguna, jadi proses milik pengguna lain tidak
//! bisa membacanya. Proses milik pengguna yang sama memang bisa — tetapi ia
//! juga sudah bisa membaca berkas brankas, jadi tidak ada hak baru yang bocor.

use std::collections::HashMap;
use std::collections::hash_map::RandomState;
use std::hash::{BuildHasher, Hasher};
use std::io::{BufRead, BufReader, Write};
use std::net::{Ipv4Addr, TcpListener, TcpStream};
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::sync::{mpsc, Mutex, OnceLock};
use std::time::{Duration, SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use tauri::{Emitter, Manager};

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
    /// kata kunci dari kotak cari di popup ekstensi
    #[serde(default)]
    kata: String,
    /* ---- passkey (webAuthenticationProxy) ---- */
    #[serde(default)]
    challenge: String,
    #[serde(default)]
    origin: String,
    #[serde(default, rename = "rpId")]
    rp_id: String,
    #[serde(default, rename = "rpNama")]
    rp_nama: String,
    #[serde(default, rename = "userId")]
    user_id: String,
    #[serde(default, rename = "userName")]
    user_name: String,
    #[serde(default, rename = "userDisplay")]
    user_display: String,
    #[serde(default, rename = "clientDataJSON")]
    client_data_json: String,
    #[serde(default, rename = "credId")]
    cred_id: String,
    #[serde(default, rename = "allowIds")]
    allow_ids: Vec<String>,
    #[serde(default, rename = "excludeIds")]
    exclude_ids: Vec<String>,
    #[serde(default)]
    perangkat: String,
}

/// Jawaban antarmuka atas satu permintaan passkey dari peramban.
#[derive(Debug, Clone)]
struct BalasanPasskey {
    ok: bool,
    respons: String,
    galat: String,
}

static NOMOR_PERMINTAAN: AtomicU64 = AtomicU64::new(1);
static ANTREAN_PASSKEY: OnceLock<Mutex<HashMap<u64, mpsc::Sender<BalasanPasskey>>>> = OnceLock::new();

fn peta_antrean() -> &'static Mutex<HashMap<u64, mpsc::Sender<BalasanPasskey>>> {
    ANTREAN_PASSKEY.get_or_init(|| Mutex::new(HashMap::new()))
}

/// Dipanggil perintah `passkey_jawab` dari antarmuka setelah pemakai
/// menyetujui/menolak permintaan passkey (atau setelah gagal).
///
/// Antarmuka yang memegang brankas dan menandatangani; modul ini hanya
/// menitipkan jawabannya kembali ke utas yang sedang menunggu ekstensi.
pub fn jawab_passkey(id: u64, ok: bool, respons: String, galat: String) -> Result<(), String> {
    let pengirim = {
        let peta = peta_antrean()
            .lock()
            .map_err(|_| "antrean passkey rusak".to_string())?;
        peta.get(&id).cloned()
    };
    match pengirim {
        Some(p) => p
            .send(BalasanPasskey { ok, respons, galat })
            .map_err(|_| "permintaan passkey sudah berakhir".to_string()),
        None => Err("permintaan passkey tidak ditemukan".to_string()),
    }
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
        Jawaban {
            ok: true,
            data: Some(data),
            galat: None,
        }
    }
    fn gagal(pesan: impl Into<String>) -> Self {
        Jawaban {
            ok: false,
            data: None,
            galat: Some(pesan.into()),
        }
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

/// Akar merek dari sebuah host: label sebelum akhiran publik.
/// `www.icloud.com` -> `icloud`, `idmsa.apple.com` -> `apple`,
/// `login.contoh.co.id` -> `contoh`. Ditolak bila akarnya terlalu pendek
/// atau hanya akhiran umum (`co`, `com`, `net`, …) supaya `contoh.co.id`
/// tidak dianggap sekeluarga dengan `apapun.co.th`.
fn akar_merek(host: &str) -> Option<String> {
    let bersih = domain_bersih(host);
    let bagian: Vec<&str> = bersih.split('.').filter(|b| !b.is_empty()).collect();
    if bagian.len() < 2 {
        return None;
    }
    let akhiran = bagian[bagian.len() - 1];
    let akar = if akhiran.len() == 2 {
        // kemungkinan ccTLD: ambil label sebelum akhiran kedua (co.id, ac.uk)
        if bagian.len() >= 3 {
            bagian[bagian.len() - 3]
        } else {
            bagian[0]
        }
    } else {
        bagian[bagian.len() - 2]
    };
    let akar = akar.to_lowercase();
    const UMUM: [&str; 16] = [
        "co", "com", "net", "org", "gov", "go", "ac", "or", "ne", "web", "sch", "mil", "edu",
        "www", "id", "my",
    ];
    if akar.len() < 4 || UMUM.contains(&akar.as_str()) {
        return None;
    }
    Some(akar)
}

/// Merek yang punya beberapa domain berbeda untuk satu akun. Halaman login
/// sering berada di domain yang tidak berhubungan sama sekali dengan halaman
/// yang disimpan pemakai; tanpa daftar ini, akun iCloud tidak akan pernah
/// ditemukan di `idmsa.apple.com`.
fn satu_merek(a: &str, b: &str) -> bool {
    const PASANGAN: [(&str, &str); 14] = [
        ("apple", "icloud"),
        ("icloud", "apple"),
        ("google", "gmail"),
        ("gmail", "google"),
        ("google", "youtube"),
        ("youtube", "google"),
        ("microsoft", "live"),
        ("live", "microsoft"),
        ("microsoft", "outlook"),
        ("outlook", "microsoft"),
        ("microsoft", "office"),
        ("office", "microsoft"),
        ("twitter", "x"),
        ("x", "twitter"),
    ];
    PASANGAN.iter().any(|(p, q)| *p == a && *q == b)
}

/// Cocok bila akar mereknya sama atau keduanya pasangan merek yang dikenal.
fn keluarga_sama(kandidat: &str, dicari: &str) -> bool {
    match (akar_merek(kandidat), akar_merek(dicari)) {
        (Some(a), Some(b)) => a == b || satu_merek(&a, &b),
        _ => false,
    }
}

fn teks_field(item: &vault_core::Item, kunci: &str) -> Option<String> {
    item.fields
        .get(kunci)
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .filter(|s| !s.is_empty())
}

/// Titipkan permintaan passkey ke antarmuka, tunggu pemakai memutuskan.
///
/// Antarmuka (React) yang memegang brankas dan menandatangani lewat perintah
/// Tauri; fungsi ini hanya menjembatani permintaan ekstensi ke jendela,
/// lalu meneruskan jawaban/perintah batal kembali ke ekstensi.
fn minta_passkey(app: &tauri::AppHandle, _kondisi: &Kondisi, muatan: Value) -> Jawaban {
    /*
     * Brankas terkunci TIDAK ditolak di sini (25 Des 2026).
     *
     * Situs seperti Google menampilkan "passkey gagal dibuat" bila permintaan
     * langsung ditolak saat brankas terkunci. Lebih baik jendela SIMPUL
     * dimunculkan, pemakai membuka kunci di layar Gerbang, lalu alur
     * konfirmasi yang sama berjalan (App menunggu `vault.gerbang === null`).
     * Batas tunggu keseluruhan tetap 120 detik.
     */
    let id = NOMOR_PERMINTAAN.fetch_add(1, Ordering::SeqCst);
    let (kirim, terima) = mpsc::channel();
    {
        let mut peta = match peta_antrean().lock() {
            Ok(p) => p,
            Err(_) => return Jawaban::gagal("antrean passkey rusak"),
        };
        peta.insert(id, kirim);
    }

    if let Some(jendela) = app.get_webview_window("main") {
        let _ = jendela.show();
        /* `unminimize` hanya ada di desktop; di Android cukup show + fokus. */
        #[cfg(desktop)]
        let _ = jendela.unminimize();
        let _ = jendela.set_focus();
    }

    let mut isi = muatan;
    isi["id"] = json!(id);
    if app.emit("passkey-minta", isi).is_err() {
        if let Ok(mut peta) = peta_antrean().lock() {
            peta.remove(&id);
        }
        return Jawaban::gagal("permintaan tidak bisa dikirim ke antarmuka");
    }

    let hasil = terima.recv_timeout(Duration::from_secs(120));
    if let Ok(mut peta) = peta_antrean().lock() {
        peta.remove(&id);
    }
    match hasil {
        Ok(b) if b.ok => Jawaban::sukses(json!({ "respons": b.respons })),
        Ok(b) => Jawaban::gagal(if b.galat.is_empty() {
            "dibatalkan".to_string()
        } else {
            b.galat
        }),
        Err(_) => Jawaban::gagal("waktu tunggu konfirmasi habis"),
    }
}

/// Jalankan satu permintaan. Semua akses ke brankas lewat satu tempat ini.
fn layani(app: &tauri::AppHandle, kondisi: &Kondisi, p: &Permintaan) -> Jawaban {
    match p.aksi.as_str() {
        "status" => {
            let terbuka = kondisi.vault.lock().map(|g| g.is_some()).unwrap_or(false);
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
                /*
                 * Domain berbeda tapi masih satu keluarga: halaman login sering
                 * ada di host lain dari situs yang disimpan.
                 *   www.icloud.com  (disimpan)  vs idmsa.apple.com   (login)
                 *   www.tokopedia.com           vs accounts.tokopedia.com
                 * Diambil label kedua-dari-akhir: icloud→? apple→apple,
                 * tokopedia→tokopedia, contoh.co.id→co (terlalu umum, ditolak).
                 */
                let sekeluarga = !cocok
                    && !p.domain.trim().is_empty()
                    && item.domains.iter().any(|d| keluarga_sama(d, &p.domain));
                if !cocok && !sekeluarga {
                    continue;
                }
                hasil.push(json!({
                    "id": id,
                    "judul": item.judul,
                    "pengguna": teks_field(&item, "email")
                        .or_else(|| teks_field(&item, "pengguna"))
                        .unwrap_or_default(),
                    "domain": item.domains.first().cloned().unwrap_or_default(),
                    "cocok": if cocok { "persis" } else { "keluarga" },
                    "punyaSandi": teks_field(&item, "sandi").is_some(),
                    "punya2fa": teks_field(&item, "totp").is_some(),
                }));
            }
            Jawaban::sukses(json!({ "item": hasil }))
        }
        /*
         * Rincian satu item untuk panel detail popup.
         *
         * PERUBAHAN KEAMANAN: sebelumnya popup tidak pernah menerima sandi.
         * Panel detail ala Proton memang perlu menampilkan dan menyalin sandi,
         * jadi sandi ikut dikirim — tetapi hanya untuk SATU item, hanya setelah
         * pemakai menekan barisnya, dan tidak pernah lewat daftar.
         */
        "rinci" => {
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
            let kode = teks_field(&item, "totp").and_then(|seed| {
                let detik = SystemTime::now()
                    .duration_since(UNIX_EPOCH)
                    .map(|d| d.as_secs())
                    .unwrap_or(0);
                vault_core::totp::hitung(&seed, detik, 6).ok()
            });

            Jawaban::sukses(json!({
                "judul": item.judul,
                "kategori": item.kategori,
                "pengguna": teks_field(&item, "email")
                    .or_else(|| teks_field(&item, "pengguna"))
                    .unwrap_or_default(),
                "sandi": teks_field(&item, "sandi").unwrap_or_default(),
                "domain": item.domains.first().cloned().unwrap_or_default(),
                "catatan": teks_field(&item, "catatan").unwrap_or_default(),
                "tag": item.tags,
                "kode": kode,
                "ikon": teks_field(&item, "ikon").unwrap_or_default(),
            }))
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
        /*
         * Daftar item untuk popup ekstensi.
         *
         * `cari` hanya mengembalikan item yang domainnya cocok dengan tab
         * aktif — berguna untuk isi-otomatis, tapi popup butuh seluruh isi
         * brankas supaya pemakai bisa mencari akun untuk situs lain.
         *
         * Yang dikirim hanya yang perlu ditampilkan: judul, nama pengguna,
         * domain, dan penanda. Sandi TIDAK ikut — sandi hanya keluar lewat
         * aksi `isi` setelah pemakai memilih satu item.
         */
        "daftar" => {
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

            let kata = p.kata.trim().to_lowercase();
            let mut hasil = Vec::new();
            for (id, item) in daftar {
                let pengguna = teks_field(&item, "email")
                    .or_else(|| teks_field(&item, "pengguna"))
                    .unwrap_or_default();

                if !kata.is_empty() {
                    let cocok_kata = item.judul.to_lowercase().contains(&kata)
                        || pengguna.to_lowercase().contains(&kata)
                        || item
                            .domains
                            .iter()
                            .any(|d| d.to_lowercase().contains(&kata));
                    if !cocok_kata {
                        continue;
                    }
                }

                // "cocok" dihitung terhadap domain tab, supaya popup bisa
                // menaruh akun yang relevan di atas tanpa mengirim domain
                // tab ke setiap permintaan
                let cocok = !p.domain.trim().is_empty()
                    && item.domains.iter().any(|d| domain_cocok(d, &p.domain));

                hasil.push(json!({
                    "id": id,
                    "judul": item.judul,
                    "pengguna": pengguna,
                    "domain": item.domains.first().cloned().unwrap_or_default(),
                    "cocokDomain": cocok,
                    "punya2fa": teks_field(&item, "totp").is_some(),
                    // kategori + ikon dipakai popup untuk meniru tile aplikasi.
                    // Ikon unggahan disimpan di fields, bukan di kolom Item.
                    "kategori": item.kategori,
                    "ikon": teks_field(&item, "ikon").unwrap_or_default(),
                }));
            }

            // yang cocok domain didahulukan, sisanya urut judul
            hasil.sort_by(|a, b| {
                let ka = a["cocokDomain"].as_bool().unwrap_or(false);
                let kb = b["cocokDomain"].as_bool().unwrap_or(false);
                kb.cmp(&ka).then_with(|| {
                    let ja = a["judul"].as_str().unwrap_or("").to_lowercase();
                    let jb = b["judul"].as_str().unwrap_or("").to_lowercase();
                    ja.cmp(&jb)
                })
            });

            Jawaban::sukses(json!({ "item": hasil }))
        }
        /* ---- passkey dari ekstensi (webAuthenticationProxy) ---- */
        "passkey_buat" | "passkey_pakai" => {
            if p.rp_id.trim().is_empty() {
                return Jawaban::gagal("domain passkey (rpId) kosong");
            }
            if p.challenge.trim().is_empty() {
                return Jawaban::gagal("challenge passkey kosong");
            }
            if p.origin.trim().is_empty() {
                return Jawaban::gagal("origin passkey kosong");
            }
            if p.client_data_json.trim().is_empty() {
                return Jawaban::gagal("clientDataJSON passkey kosong");
            }
            let mode = if p.aksi == "passkey_buat" { "buat" } else { "pakai" };
            let muatan = json!({
                "mode": mode,
                "rpId": p.rp_id,
                "rpNama": p.rp_nama,
                "userId": p.user_id,
                "userName": p.user_name,
                "userDisplay": p.user_display,
                "challenge": p.challenge,
                "origin": p.origin,
                "clientDataJSON": p.client_data_json,
                "credId": p.cred_id,
                "allowIds": p.allow_ids,
                "excludeIds": p.exclude_ids,
                "perangkat": p.perangkat,
            });
            minta_passkey(app, kondisi, muatan)
        }
        lain => Jawaban::gagal(format!("aksi tidak dikenal: {lain}")),
    }
}

fn tangani(app: &tauri::AppHandle, kondisi: &Kondisi, token: &str, aliran: TcpStream) {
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
                let _ = writeln!(
                    penulis,
                    "{}",
                    serde_json::to_string(&Jawaban::gagal("permintaan bukan JSON")).unwrap()
                );
                continue;
            }
        };
        let jawaban = if permintaan.token != token {
            Jawaban::gagal("token tidak sah")
        } else {
            layani(app, kondisi, &permintaan)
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

    // Instance kedua tidak boleh menimpa berkas milik instance pertama.
    // Jembatannya sudah ada dan sudah benar; pendengar kita dibiarkan mati
    // bersama pendengar ini (variabel `pendengar` di-drop di akhir fungsi).
    if sudah_ada_jembatan() {
        return;
    }

    let isi = json!({ "port": port, "token": token, "aplikasi": "simpul" });
    if std::fs::write(&berkas, isi.to_string()).is_err() {
        return;
    }

    let jalur = berkas.clone();
    let token_utas = token.clone();
    let token_penjaga = token.clone();
    std::thread::spawn(move || {
        let _penjaga = PenjagaBerkas {
            jalur,
            token: token_penjaga,
        };
        for sambungan in pendengar.incoming() {
            let aliran = match sambungan {
                Ok(a) => a,
                Err(_) => continue,
            };
            let app = app.clone();
            let token = token_utas.clone();
            std::thread::spawn(move || {
                let kondisi = app.state::<Kondisi>();
                tangani(&app, &kondisi, &token, aliran);
            });
        }
    });
}

/// Hapus berkas jembatan saat proses berakhir, supaya host tidak mencoba
/// menyambung ke port yang sudah mati.
///
/// **Hanya** berkas yang tokennya milik proses ini yang dihapus.
///
/// Tanpa syarat itu, menjalankan `simpul.exe` kedua akan: menimpa berkas
/// dengan port-nya sendiri, gagal membuka brankas karena sudah ada instance
/// lain, lalu keluar — dan pada saat keluar menghapus berkas yang kini
/// menunjuk port instance PERTAMA. Akibatnya jembatan mati total padahal
/// aplikasi utama masih hidup.
struct PenjagaBerkas {
    jalur: PathBuf,
    token: String,
}

impl Drop for PenjagaBerkas {
    fn drop(&mut self) {
        let masih_milik_kita = std::fs::read_to_string(&self.jalur)
            .ok()
            .and_then(|t| serde_json::from_str::<Value>(&t).ok())
            .and_then(|v| {
                v.get("token")
                    .and_then(|x| x.as_str())
                    .map(|x| x.to_string())
            })
            .map(|t| t == self.token)
            .unwrap_or(false);
        if masih_milik_kita {
            let _ = std::fs::remove_file(&self.jalur);
        }
    }
}

/// Apakah sudah ada instance SIMPUL lain yang menjembatani?
///
/// Diperiksa dengan mencoba menyambung ke port di berkas. Kalau tersambung,
/// instance lama masih hidup, dan instance baru tidak boleh menimpa berkas.
fn sudah_ada_jembatan() -> bool {
    let Ok(teks) = std::fs::read_to_string(berkas_jembatan()) else {
        return false;
    };
    let Ok(meta) = serde_json::from_str::<Value>(&teks) else {
        return false;
    };
    let port = meta.get("port").and_then(|v| v.as_u64()).unwrap_or(0);
    if port == 0 || port > u16::MAX as u64 {
        return false;
    }
    std::net::TcpStream::connect_timeout(
        &std::net::SocketAddr::from((Ipv4Addr::LOCALHOST, port as u16)),
        Duration::from_millis(300),
    )
    .is_ok()
}

#[cfg(test)]
mod uji {
    use super::*;

    #[test]
    fn domain_dibersihkan() {
        assert_eq!(
            domain_bersih("https://www.Example.com/login?x=1"),
            "example.com"
        );
        assert_eq!(domain_bersih("http://a.id:8080/x"), "a.id");
        assert_eq!(domain_bersih("  Contoh.ID "), "contoh.id");
    }

    #[test]
    fn akar_merek_mengabaikan_akhiran() {
        assert_eq!(akar_merek("www.icloud.com").as_deref(), Some("icloud"));
        assert_eq!(akar_merek("idmsa.apple.com").as_deref(), Some("apple"));
        assert_eq!(akar_merek("login.contoh.co.id").as_deref(), Some("contoh"));
        assert_eq!(akar_merek("contoh.co.th").as_deref(), Some("contoh"));
        assert_eq!(akar_merek("co.th"), None);
        assert_eq!(akar_merek("co.id"), None);
    }

    #[test]
    fn keluarga_sama_untuk_subdomain_berbeda() {
        assert!(keluarga_sama("www.tokopedia.com", "accounts.tokopedia.com"));
        assert!(keluarga_sama("www.icloud.com", "idmsa.apple.com"));
        assert!(keluarga_sama("mail.google.com", "accounts.youtube.com"));
        assert!(!keluarga_sama("www.tokopedia.com", "www.bukalapak.com"));
        assert!(!keluarga_sama("contoh.co.id", "apapun.co.th"));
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
