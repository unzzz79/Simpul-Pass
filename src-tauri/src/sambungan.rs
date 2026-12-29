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
    /* ---- notifikasi simpan login (26 Des 2026) ---- */
    /// nama pengguna/email yang baru dipakai login di halaman
    #[serde(default)]
    pengguna: String,
    /// sandi yang baru diketik di halaman. Hanya dipakai untuk dibandingkan
    /// dengan yang tersimpan, dan TIDAK PERNAH dikembalikan ke halaman.
    #[serde(default)]
    sandi: String,
    /// judul halaman, dipakai sebagai judul item baru
    #[serde(default)]
    judul: String,
    /* ---- jendela aplikasi di dalam ekstensi ---- */
    /// nama perintah Tauri yang diminta (lihat IZIN_EKSTENSI)
    #[serde(default)]
    perintah: String,
    /// argumen perintah, apa adanya dari `invoke`
    #[serde(default)]
    args: Value,
    /// instance kedua minta formulir item baru dibuka di jendela yang sudah ada
    #[serde(default)]
    baru: bool,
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

/*
 * Keputusan "simpan atau perbarui" untuk notifikasi login.
 *
 * Dipisah dari `layani` supaya bisa diuji tanpa brankas: masukannya daftar
 * item apa adanya, keluarannya tanda. Aturannya:
 *   · utamakan akun dengan domain DAN nama pengguna yang sama
 *   · bila tak ada yang cocok namanya tetapi domain itu hanya punya SATU akun,
 *     akun itu yang dipakai — AWS mengisi kolom nama pengguna dengan ID akun
 *     (573385377795-root-…) padahal brankas menyimpan emailnya, jadi
 *     pencocokan nama tak pernah berhasil dan kartu menawarkan "baru" untuk
 *     akun yang sama (Kaka, 29 Des 2026). Risiko tertukar kecil karena hanya
 *     berlaku saat domain itu punya tepat satu akun; sandi tetap jadi penentu
 *     sama/beda sebelum apa pun ditimpa.
 *   · domain dengan lebih dari satu akun dan tak satupun namanya cocok tetap
 *     dianggap "baru" — dua akun di satu situs itu wajar
 *   · sandi hanya dipakai untuk memutuskan sama/beda, tidak pernah keluar
 */
fn putuskan_simpan(
    daftar: &[(String, vault_core::Item)],
    domain: &str,
    pengguna: &str,
    sandi: &str,
) -> Option<(String, bool, String)> {
    let cari = pengguna.trim().to_lowercase();
    let di_domain: Vec<&(String, vault_core::Item)> = daftar
        .iter()
        .filter(|(_, item)| item.domains.iter().any(|d| domain_cocok(d, domain)))
        .collect();

    let nama = |item: &vault_core::Item| {
        teks_field(item, "email")
            .or_else(|| teks_field(item, "pengguna"))
            .unwrap_or_default()
    };
    let jawab = |(id, item): &(String, vault_core::Item)| {
        let email = nama(item);
        let sama = teks_field(item, "sandi").unwrap_or_default() == sandi;
        (id.clone(), sama, email)
    };

    let cocok_nama = di_domain.iter().find(|(_, item)| {
        /* nama pengguna kosong: halaman tidak menyediakan kolomnya, jadi
         * domain saja yang jadi patokan */
        cari.is_empty() || nama(item).trim().to_lowercase() == cari
    });
    if let Some(hit) = cocok_nama {
        return Some(jawab(hit));
    }
    if di_domain.len() == 1 {
        return Some(jawab(di_domain[0]));
    }
    None
}

/// Jawaban `periksa_simpan`: `{ada, id, sama, perbarui, penggunaLama}`.
/// Dipisah supaya bisa diuji tanpa jendela Tauri.
pub fn periksa_simpan_inti(
    kondisi: &Kondisi,
    domain: &str,
    pengguna: &str,
    sandi: &str,
) -> Result<Value, String> {
    let kunci = kondisi.vault.lock().map_err(|_| "brankas tidak bisa dibaca")?;
    let vault = kunci.as_ref().ok_or("brankas terkunci")?;
    let daftar = vault
        .all_items()
        .map_err(|e| format!("gagal membaca item: {e}"))?;
    Ok(match putuskan_simpan(&daftar, domain, pengguna, sandi) {
        Some((id, sama, email)) => json!({
            "ada": true,
            "id": id,
            "sama": sama,
            "perbarui": !sama,
            "penggunaLama": email,
        }),
        None => json!({ "ada": false, "perbarui": false, "sama": false }),
    })
}

/// Tulis login baru dari halaman. Mengembalikan id item.
pub fn simpan_login_inti(
    kondisi: &Kondisi,
    judul: &str,
    domain: &str,
    pengguna: &str,
    sandi: &str,
) -> Result<String, String> {
    let brankas = crate::perintah::brankas_inti(kondisi)
        .ok()
        .and_then(|b| b.into_iter().next())
        .unwrap_or_else(|| "Pribadi".to_string());
    let judul = if judul.trim().is_empty() {
        domain
    } else {
        judul.trim()
    };
    let item = crate::perintah::ItemUi {
        kategori: "login".into(),
        judul: judul.to_string(),
        email: Some(pengguna.to_string()),
        sandi: Some(sandi.to_string()),
        domain: vec![domain.to_string()],
        brankas,
        ..Default::default()
    };
    crate::perintah::tambah_inti(kondisi, item)
}

/// Ganti sandi satu item, tanpa menyentuh isian lain.
pub fn perbarui_sandi_inti(kondisi: &Kondisi, id: &str, sandi: &str) -> Result<(), String> {
    if id.trim().is_empty() {
        return Err("id kosong".into());
    }
    let mut ui = {
        let kunci = kondisi.vault.lock().map_err(|_| "brankas tidak bisa dibaca")?;
        let vault = kunci.as_ref().ok_or("brankas terkunci")?;
        let item = vault
            .get_item(id)
            .map_err(|e| format!("item tidak ditemukan: {e}"))?;
        crate::perintah::dari_item_publik(id, &item)
    };
    ui.sandi = Some(sandi.to_string());
    crate::perintah::ubah_inti(kondisi, id, ui)
}

/// Pintasan uji untuk aksi jembatan tanpa `AppHandle`.
///
/// `layani` butuh `&tauri::AppHandle` hanya untuk memancarkan peristiwa ke
/// jendela. Uji memakai versi `_inti` yang sama, jadi tidak ada jalur kedua
/// yang bisa menyimpang dari yang dipakai aplikasi.
pub fn layani_uji(kondisi: &Kondisi, permintaan: Value) -> Result<Value, String> {
    let aksi = permintaan
        .get("aksi")
        .and_then(|v| v.as_str())
        .unwrap_or_default();
    let teks = |k: &str| {
        permintaan
            .get(k)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    match aksi {
        "periksa_simpan" => {
            periksa_simpan_inti(kondisi, &teks("domain"), &teks("pengguna"), &teks("sandi"))
        }
        "simpan_login" => simpan_login_inti(
            kondisi,
            &teks("judul"),
            &teks("domain"),
            &teks("pengguna"),
            &teks("sandi"),
        )
        .map(|id| json!({ "id": id })),
        "perbarui_sandi" => perbarui_sandi_inti(kondisi, &teks("id"), &teks("sandi"))
            .map(|_| json!({ "id": teks("id") })),
        lain => Err(format!("aksi uji tidak dikenal: {lain}")),
    }
}

/// Jalankan satu permintaan. Semua akses ke brankas lewat satu tempat ini.
fn layani(app: &tauri::AppHandle, kondisi: &Kondisi, p: &Permintaan) -> Jawaban {
    match p.aksi.as_str() {
        "status" => {
            let terbuka = kondisi.vault.lock().map(|g| g.is_some()).unwrap_or(false);
            Jawaban::sukses(json!({ "terbuka": terbuka, "versi": 1 }))
        }
        /*
         * Dipanggil instance yang baru dijalankan (26 Des 2026).
         *
         * Sebelum ini, setiap klik "Buka aplikasi" di ekstensi menjalankan
         * simpul.exe baru, jadi jendela bertumpuk dan hanya jendela pertama
         * yang memegang jembatan. Sekarang instance baru hanya meminta jendela
         * yang sudah ada tampil ke depan lalu keluar (lihat
         * `alihkan_ke_instance_lama`).
         */
        "fokus" => {
            if let Some(jendela) = app.get_webview_window("main") {
                let _ = jendela.show();
                /* `unminimize` hanya ada di desktop; di Android cukup show + fokus. */
                #[cfg(desktop)]
                let _ = jendela.unminimize();
                let _ = jendela.set_focus();
            }
            if p.baru {
                let _ = app.emit("buka-baru", ());
            }
            Jawaban::sukses(json!(null))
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
        /*
         * Notifikasi simpan login (26 Des 2026, permintaan Kaka).
         *
         * Skrip isi halaman menanyakan ini setiap kali ada login baru. Jawaban
         * menentukan kartu mana yang tampil:
         *   · belum ada akun dengan nama pengguna itu di domain ini  -> simpan
         *   · ada, dan sandinya sama persis                          -> `sama`
         *   · ada, sandinya berbeda                                  -> perbarui
         *
         * Sandi dibandingkan DI SINI, di dalam proses aplikasi, dan tidak
         * pernah dikembalikan ke halaman. Halaman hanya menerima tanda.
         */
        "periksa_simpan" => match periksa_simpan_inti(kondisi, &p.domain, &p.pengguna, &p.sandi) {
            Ok(v) => Jawaban::sukses(v),
            Err(e) => Jawaban::gagal(e),
        },
        /*
         * Simpan login baru dari halaman (26 Des 2026, permintaan Kaka).
         *
         * Yang disimpan: judul halaman, domain, nama pengguna, sandi. Kategori
         * selalu `login` karena inilah bentuknya. Brankas: yang terakhir
         * dipakai, atau brankas pertama — halaman tidak tahu soal brankas, dan
         * menanyakan itu di kartu 340 px terlalu ramai.
         */
        "simpan_login" => {
            match simpan_login_inti(kondisi, &p.judul, &p.domain, &p.pengguna, &p.sandi) {
                Ok(id) => {
                    let _ = app.emit("data-berubah", ());
                    Jawaban::sukses(json!({ "id": id }))
                }
                Err(e) => Jawaban::gagal(e),
            }
        }
        /*
         * Perbarui sandi akun yang sudah ada (26 Des 2026).
         *
         * Hanya sandi yang diganti; email, judul, brankas, dan isian lain
         * dibiarkan apa adanya supaya kartu kecil di halaman tidak bisa
         * merusak data lain.
         */
        "perbarui_sandi" => match perbarui_sandi_inti(kondisi, &p.id, &p.sandi) {
            Ok(()) => {
                let _ = app.emit("data-berubah", ());
                Jawaban::sukses(json!({ "id": p.id }))
            }
            Err(e) => Jawaban::gagal(e),
        },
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
        /*
         * Ekstensi menjalankan antarmuka aplikasi yang sama (26 Des 2026).
         *
         * Popup ekstensi tidak lagi menggambar ulang daftar dan panel rincian
         * dengan CSS tiruan: bundel React aplikasi dimuat apa adanya, dan
         * setiap `invoke` dari dalamnya diteruskan ke sini. Jadi bentuk kartu,
         * tombol, jarak, dan tipografinya persis sama dengan jendela desktop —
         * bukan disamakan secara manual.
         *
         * Yang ditolak hanya perintah yang butuh jendela Tauri atau berkas di
         * disk (cadangan, pratinjau lampiran, passkey). Sisanya memakai fungsi
         * `*_inti` yang sama dengan jendela desktop, jadi tidak ada logika
         * kedua yang bisa menyimpang.
         */
        "perintah" => perintah_izin(app, kondisi, &p.perintah, &p.args),
        lain => Jawaban::gagal(format!("aksi tidak dikenal: {lain}")),
    }
}

/*
 * Perintah aplikasi yang boleh dijalankan dari jendela ekstensi.
 *
 * Jendela ekstensi adalah bundel React aplikasi yang SAMA, jadi ia memakai
 * perintah yang sama pula. Yang TIDAK masuk daftar hanya perintah yang butuh
 * jendela Tauri sungguhan (pratinjau lampiran) atau berkas di disk komputer
 * (cadangan). Semua perintah lain dijalankan lewat fungsi `*_inti` yang sama
 * dengan yang dipakai jendela desktop — tidak ada logika kedua di sini.
 */
fn jalankan_izin(
    kondisi: &Kondisi,
    nama: &str,
    args: &Value,
) -> Result<Value, String> {
    let teks = |kunci: &str| -> String {
        args.get(kunci)
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string()
    };
    match nama {
        /* ---------- baca ---------- */
        /*
         * Satu perintah untuk semua yang dibutuhkan jendela ekstensi saat
         * dibuka (26 Des 2026).
         *
         * Tiap perintah dari ekstensi menyalakan satu proses `simpul-host.exe`
         * karena native messaging memang begitu. Jendela aplikasi memanggil
         * lima perintah saat mount (item, brankas, status, gaya, sampah) —
         * jadi lima proses, dan popup sempat tampil kosong ±1,5 detik. Satu
         * perintah ini mengembalikan kelimanya sekaligus: satu proses.
         */
        "muat_awal" => {
            let item = crate::perintah::daftar_inti(kondisi).map_err(|e| e.to_string())?;
            let brankas = crate::perintah::brankas_inti(kondisi).map_err(|e| e.to_string())?;
            let status = crate::perintah::status_inti(kondisi);
            let gaya = crate::perintah::gaya_brankas_inti(kondisi).map_err(|e| e.to_string())?;
            let sampah = crate::perintah::sampah_inti(kondisi).map_err(|e| e.to_string())?;
            Ok(json!({
                "item": item,
                "brankas": brankas,
                "status": status,
                "gaya": gaya,
                "sampah": sampah,
            }))
        }
        "status_vault" => Ok(serde_json::to_value(crate::perintah::status_inti(kondisi))
            .map_err(|e| e.to_string())?),
        "daftar_item" => Ok(serde_json::to_value(
            crate::perintah::daftar_inti(kondisi).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "daftar_brankas" => Ok(serde_json::to_value(
            crate::perintah::brankas_inti(kondisi).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "daftar_gaya_brankas" => Ok(serde_json::to_value(
            crate::perintah::gaya_brankas_inti(kondisi).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "daftar_sampah" => Ok(serde_json::to_value(
            crate::perintah::sampah_inti(kondisi).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "kode_2fa" => Ok(serde_json::to_value(
            crate::perintah::kode_inti(&teks("seed")).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "info_pratinjau" => Ok(Value::Null),

        /* ---------- buka / kunci ---------- */
        "periksa_kunci" => Ok(Value::Bool(
            crate::perintah::periksa_kunci_inti(kondisi, &teks("password"))
                .map_err(|e| e.to_string())?,
        )),
        "buka_vault" => Ok(serde_json::to_value(
            crate::perintah::buka_inti(kondisi, &teks("password")).map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "kunci_vault" => {
            crate::perintah::kunci_inti(kondisi).map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }

        /* ---------- tulis item ---------- */
        "tambah_item" => {
            let item: crate::perintah::ItemUi = serde_json::from_value(
                args.get("item").cloned().unwrap_or(Value::Null),
            )
            .map_err(|e| format!("item tidak sah: {e}"))?;
            Ok(Value::String(
                crate::perintah::tambah_inti(kondisi, item).map_err(|e| e.to_string())?,
            ))
        }
        "ubah_item" => {
            let item: crate::perintah::ItemUi = serde_json::from_value(
                args.get("item").cloned().unwrap_or(Value::Null),
            )
            .map_err(|e| format!("item tidak sah: {e}"))?;
            crate::perintah::ubah_inti(kondisi, &teks("id"), item).map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }
        "hapus_item" => {
            crate::perintah::buang_inti(kondisi, &teks("id")).map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }
        "pulihkan_item" => {
            crate::perintah::ambil_dari_sampah_inti(kondisi, &teks("id"))
                .map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }
        "hapus_permanen" => {
            crate::perintah::hapus_permanen_inti(kondisi, &teks("id"))
                .map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }
        "ganti_sandi" => {
            crate::perintah::ganti_inti(kondisi, &teks("lama"), &teks("baru"))
                .map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }

        /* ---------- brankas ---------- */
        "buat_brankas" => Ok(serde_json::to_value(
            crate::perintah::buat_brankas_gaya_inti(
                kondisi,
                &teks("nama"),
                args.get("ikon").and_then(|v| v.as_str()).map(str::to_string),
                args.get("warna").and_then(|v| v.as_str()).map(str::to_string),
            )
            .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "ubah_brankas" => Ok(serde_json::to_value(
            crate::perintah::ubah_brankas_inti(
                kondisi,
                &teks("lama"),
                &teks("baru"),
                &teks("ikon"),
                &teks("warna"),
            )
            .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "hapus_brankas" => Ok(serde_json::to_value(
            crate::perintah::hapus_brankas_inti(kondisi, &teks("nama"))
                .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "ubah_gaya_brankas" => {
            crate::perintah::ubah_gaya_inti(
                kondisi,
                &teks("nama"),
                &teks("ikon"),
                &teks("warna"),
            )
            .map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }
        "hitung_item_brankas" => Ok(Value::from(
            crate::perintah::jumlah_item_brankas_inti(kondisi, &teks("nama"))
                .map_err(|e| e.to_string())? as u64,
        )),

        /* ---------- impor ---------- */
        "pratinjau_impor" => Ok(serde_json::to_value(
            crate::perintah::pratinjau_impor_inti(kondisi, &teks("teks"))
                .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),
        "jalankan_impor" => {
            let pilih: Vec<usize> = args
                .get("pilih")
                .and_then(|v| v.as_array())
                .map(|a| a.iter().filter_map(|x| x.as_u64().map(|n| n as usize)).collect())
                .unwrap_or_default();
            Ok(serde_json::to_value(
                crate::perintah::jalankan_impor_inti(kondisi, &teks("teks"), &pilih)
                    .map_err(|e| e.to_string())?,
            )
            .map_err(|e| e.to_string())?)
        }
        "pindahkan_impor" => Ok(serde_json::to_value(
            crate::perintah::pindahkan_impor_inti(
                kondisi,
                &teks("teks"),
                args.get("uji").and_then(|v| v.as_bool()).unwrap_or(false),
            )
            .map_err(|e| e.to_string())?,
        )
        .map_err(|e| e.to_string())?),

        /* ---------- lampiran ---------- */
        "tambah_lampiran" => {
            let nama_berkas = teks("nama");
            let isi = teks("isiB64");
            Ok(serde_json::to_value(
                crate::perintah::tambah_lampiran_inti(
                    kondisi,
                    &teks("itemId"),
                    &nama_berkas,
                    &isi,
                    Some(teks("tipe").as_str()),
                )
                    .map_err(|e| e.to_string())?,
            )
            .map_err(|e| e.to_string())?)
        }
        "baca_lampiran" => Ok(Value::String(
            crate::perintah::baca_lampiran_inti(kondisi, &teks("id")).map_err(|e| e.to_string())?,
        )),
        "baca_lampiran_kecil" => Ok(Value::String(
            crate::perintah::baca_lampiran_kecil_inti(kondisi, &teks("id"))
                .map_err(|e| e.to_string())?,
        )),
        "hapus_lampiran" => {
            crate::perintah::hapus_lampiran_inti(kondisi, &teks("itemId"), &teks("id"))
                .map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }

        /* ---------- tautan ---------- */
        "buka_tautan" => {
            crate::perintah::buka_tautan(teks("url")).map_err(|e| e.to_string())?;
            Ok(Value::Null)
        }

        /*
         * Perintah yang butuh jendela/berkas komputer sengaja ditolak di sini:
         * jendela ekstensi tidak punya jendela Tauri maupun izin menulis ke
         * folder pengguna. Aplikasi desktop tetap satu-satunya jalur cadangan.
         */
        "simpan_lampiran" | "buka_pratinjau_lampiran" | "cadangkan_vault"
        | "siapkan_cadangan" | "siapkan_cadangan_berkas" | "periksa_cadangan"
        | "pulihkan_cadangan" | "hapus_vault" | "minta_buka_baru" | "buat_vault"
        | "buat_vault_frasa" | "pulihkan_vault" | "pulihkan_vault_ganti_kunci"
        | "buat_frasa" | "periksa_frasa" | "cocokkan_frasa" | "ganti_frasa"
        | "passkey_buat" | "passkey_registrasi" | "passkey_asersi" | "passkey_jawab" => {
            Err(format!("perintah ini hanya bisa dijalankan di aplikasi SIMPUL: {nama}"))
        }

        lain => Err(format!("perintah tidak dikenal: {lain}")),
    }
}

/// Teruskan satu perintah aplikasi dari jendela ekstensi.
fn perintah_izin(app: &tauri::AppHandle, kondisi: &Kondisi, nama: &str, args: &Value) -> Jawaban {
    match jalankan_izin(kondisi, nama, args) {
        Ok(v) => {
            /*
             * Perubahan dari jendela ekstensi harus terlihat di jendela desktop
             * (26 Des 2026). Kaka menambah akun di popup, jendela aplikasi tetap
             * menampilkan daftar lama karena daftarnya hanya dimuat sekali saat
             * brankas dibuka. Peristiwa ini meminta jendela itu memuat ulang.
             */
            if mengubah_data(nama) {
                let _ = app.emit("data-berubah", ());
            }
            /*
             * Buka/kunci lewat jendela ekstensi juga mengubah brankas yang
             * sedang ditampilkan aplikasi (26 Des 2026). Tanpa peristiwa ini,
             * jendela desktop tetap di layar kunci walau brankasnya sudah
             * terbuka — dan item yang ditambah dari popup tidak akan muncul.
             */
            if nama == "buka_vault" || nama == "kunci_vault" {
                let terbuka = kondisi.vault.lock().map(|g| g.is_some()).unwrap_or(false);
                let _ = app.emit("brankas-berubah", terbuka);
            }
            Jawaban::sukses(v)
        }
        Err(e) => Jawaban::gagal(e),
    }
}

/// Perintah yang mengubah isi brankas.
fn mengubah_data(nama: &str) -> bool {
    matches!(
        nama,
        "tambah_item"
            | "ubah_item"
            | "hapus_item"
            | "pulihkan_item"
            | "hapus_permanen"
            | "ganti_sandi"
            | "buat_brankas"
            | "ubah_brankas"
            | "hapus_brankas"
            | "ubah_gaya_brankas"
            | "jalankan_impor"
            | "tambah_lampiran"
            | "hapus_lampiran"
            | "pindahkan_impor"
    )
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
/// Minta instance yang sudah berjalan menampilkan jendelanya, lalu keluar.
///
/// Dipanggil di awal `run_dengan` sebelum jendela dibuat. `true` berarti sudah
/// ada aplikasi hidup: proses ini harus berhenti, bukan membuka jendela kedua.
///
/// Yang dipakai bukan kunci berkas, melainkan jembatan yang memang sudah ada —
/// kalau jembatan menjawab, berarti aplikasi hidup dan brankasnya bisa dipakai.
/// Kalau berkas jembatan basi (port mati), jawabannya `false` dan proses ini
/// berjalan normal.
pub fn alihkan_ke_instance_lama(baru: bool) -> bool {
    let Ok(teks) = std::fs::read_to_string(berkas_jembatan()) else {
        return false;
    };
    let Ok(meta) = serde_json::from_str::<Value>(&teks) else {
        return false;
    };
    let port = meta.get("port").and_then(|v| v.as_u64()).unwrap_or(0);
    let token = meta.get("token").and_then(|v| v.as_str()).unwrap_or("");
    if port == 0 || port > u16::MAX as u64 || token.is_empty() {
        return false;
    }
    let alamat = std::net::SocketAddr::from((Ipv4Addr::LOCALHOST, port as u16));
    let Ok(mut aliran) = TcpStream::connect_timeout(&alamat, Duration::from_millis(400)) else {
        return false;
    };
    let _ = aliran.set_read_timeout(Some(Duration::from_secs(3)));
    let permintaan = json!({ "aksi": "fokus", "token": token, "baru": baru });
    if writeln!(aliran, "{permintaan}").is_err() {
        return false;
    }
    let mut jawab = String::new();
    let _ = BufReader::new(aliran).read_line(&mut jawab);
    jawab.contains("\"ok\":true")
}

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
    use vault_core::Item;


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

    /// Dua helper di bawah menyusun item tiruan untuk uji `putuskan_simpan`.
    fn item_uji(judul: &str, domain: &str, email: &str, sandi: &str) -> (String, Item) {
        let mut f = serde_json::Map::new();
        f.insert("email".into(), json!(email));
        f.insert("sandi".into(), json!(sandi));
        (
            judul.to_lowercase(),
            Item {
                kategori: "login".into(),
                judul: judul.into(),
                fields: f,
                domains: vec![domain.into()],
                ..Default::default()
            },
        )
    }

    #[test]
    fn simpan_login_baru_kalau_belum_ada() {
        assert_eq!(putuskan_simpan(&[], "contoh.id", "a@contoh.id", "x"), None);
    }

    #[test]
    fn simpan_login_tawarkan_perbarui_kalau_sandi_beda() {
        let daftar = vec![item_uji("Contoh", "contoh.id", "a@contoh.id", "lama")];
        let (id, sama, email) =
            putuskan_simpan(&daftar, "login.contoh.id", "A@Contoh.id", "baru").unwrap();
        assert_eq!(id, "contoh");
        assert!(!sama, "sandi beda: kartu harus menawarkan perbarui");
        assert_eq!(email, "a@contoh.id");
    }

    #[test]
    fn simpan_login_tidak_menawarkan_apa_apa_kalau_sandi_sama() {
        let daftar = vec![item_uji("Contoh", "contoh.id", "a@contoh.id", "sama")];
        let (_, sama, _) = putuskan_simpan(&daftar, "contoh.id", "a@contoh.id", "sama").unwrap();
        assert!(sama, "sandi sama: kartu tidak perlu tampil");
    }

    #[test]
    fn simpan_login_akun_lain_di_domain_sama_dianggap_baru() {
        let daftar = vec![item_uji("Contoh", "contoh.id", "a@contoh.id", "sandi-a")];
        assert_eq!(
            putuskan_simpan(&daftar, "contoh.id", "b@contoh.id", "sandi-b"),
            None,
            "email beda di situs sama = akun kedua, bukan pembaruan"
        );
    }

    #[test]
    fn simpan_login_domain_lain_tidak_ikut_terbawa() {
        let daftar = vec![item_uji("Lain", "lain.id", "a@contoh.id", "lama")];
        assert_eq!(putuskan_simpan(&daftar, "contoh.id", "a@contoh.id", "baru"), None);
    }

    #[test]
    fn simpan_login_tanpa_nama_pengguna_pakai_domain() {
        /* Situs tanpa kolom email: kartu tetap muncul, patokannya domain. */
        let daftar = vec![item_uji("Contoh", "contoh.id", "a@contoh.id", "lama")];
        let (_, sama, _) = putuskan_simpan(&daftar, "contoh.id", "", "baru").unwrap();
        assert!(!sama);
    }
}
