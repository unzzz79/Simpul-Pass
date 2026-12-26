//! Jembatan native messaging untuk ekstensi SIMPUL.
//!
//! Peramban menjalankan program ini dan berbicara lewat stdin/stdout dengan
//! bingkai `[panjang u32 little-endian][JSON UTF-8]`. Program ini meneruskan
//! permintaan ke aplikasi SIMPUL lewat TCP loopback memakai port dan token
//! yang ditulis aplikasi di `%APPDATA%\SIMPUL\jembatan.json`.
//!
//! Program ini **tidak** memegang kunci brankas dan tidak bisa membuka apa pun
//! sendiri. Kalau aplikasi mati atau brankas terkunci, jawabannya galat.

use std::io::{self, Read, Write};
use std::net::TcpStream;
use std::path::PathBuf;
use std::time::Duration;

fn berkas_jembatan() -> PathBuf {
    let dasar = std::env::var("APPDATA").unwrap_or_else(|_| ".".to_string());
    PathBuf::from(dasar).join("SIMPUL").join("jembatan.json")
}

fn baca_bingkai() -> Option<serde_json::Value> {
    let mut panjang = [0u8; 4];
    io::stdin().read_exact(&mut panjang).ok()?;
    let n = u32::from_le_bytes(panjang) as usize;
    if n == 0 || n > 1024 * 1024 {
        return None;
    }
    let mut isi = vec![0u8; n];
    io::stdin().read_exact(&mut isi).ok()?;
    serde_json::from_slice(&isi).ok()
}

fn tulis_bingkai(nilai: &serde_json::Value) {
    let teks = serde_json::to_vec(nilai).unwrap_or_else(|_| b"{}".to_vec());
    let mut keluar = io::stdout();
    let _ = keluar.write_all(&(teks.len() as u32).to_le_bytes());
    let _ = keluar.write_all(&teks);
    let _ = keluar.flush();
}

/// Kirim satu permintaan ke aplikasi, kembalikan jawabannya apa adanya.
fn teruskan(permintaan: &serde_json::Value) -> serde_json::Value {
    let berkas = berkas_jembatan();
    let isi = match std::fs::read_to_string(&berkas) {
        Ok(t) => t,
        Err(_) => {
            return serde_json::json!({
                "ok": false,
                "galat": "Aplikasi SIMPUL tidak berjalan."
            })
        }
    };
    let meta: serde_json::Value = match serde_json::from_str(&isi) {
        Ok(v) => v,
        Err(_) => return serde_json::json!({ "ok": false, "galat": "Berkas jembatan rusak." }),
    };
    let port = meta.get("port").and_then(|v| v.as_u64()).unwrap_or(0);
    let token = meta.get("token").and_then(|v| v.as_str()).unwrap_or("");
    if port == 0 || token.is_empty() {
        return serde_json::json!({ "ok": false, "galat": "Berkas jembatan tidak lengkap." });
    }

    let mut aliran = match TcpStream::connect(("127.0.0.1", port as u16)) {
        Ok(a) => a,
        Err(_) => {
            return serde_json::json!({ "ok": false, "galat": "Aplikasi SIMPUL tidak menjawab." })
        }
    };
    // Passkey menunggu pemakai menekan konfirmasi di aplikasi, jadi batas
    // bacanya harus lebih panjang dari waktu tunggu di sisi aplikasi (120 dtk).
    let _ = aliran.set_read_timeout(Some(Duration::from_secs(150)));
    let _ = aliran.set_write_timeout(Some(Duration::from_secs(5)));

    // token selalu ditimpa oleh host, bukan dipercaya dari ekstensi
    let mut kirim = permintaan.clone();
    if let Some(obj) = kirim.as_object_mut() {
        obj.insert(
            "token".to_string(),
            serde_json::Value::String(token.to_string()),
        );
    }
    let baris = format!("{kirim}\n");
    if aliran.write_all(baris.as_bytes()).is_err() {
        return serde_json::json!({ "ok": false, "galat": "Gagal mengirim permintaan." });
    }

    let mut pembaca = io::BufReader::new(aliran);
    let mut jawab = String::new();
    if io::BufRead::read_line(&mut pembaca, &mut jawab).is_err() || jawab.trim().is_empty() {
        return serde_json::json!({ "ok": false, "galat": "Jawaban kosong dari aplikasi." });
    }
    serde_json::from_str(jawab.trim())
        .unwrap_or_else(|_| serde_json::json!({ "ok": false, "galat": "Jawaban tidak terbaca." }))
}

/// Lokasi aplikasi SIMPUL yang terpasang.
fn berkas_aplikasi() -> Option<PathBuf> {
    let dasar = std::env::var("LOCALAPPDATA").ok()?;
    /*
     * Nama folder pemasangan mengikuti nama produk, dan produknya berganti
     * nama dari "SIMPUL" menjadi "SIMPUL Pass" pada 1.0.0. Keduanya dicoba,
     * yang baru lebih dulu, supaya popup tetap bisa membuka aplikasi pada
     * pemasangan lama maupun baru.
     */
    for folder in ["SIMPUL Pass", "SIMPUL"] {
        let exe = PathBuf::from(&dasar).join(folder).join("simpul.exe");
        if exe.exists() {
            return Some(exe);
        }
    }
    None
}

/// Jalankan aplikasi SIMPUL kalau belum jalan.
///
/// Dipakai popup saat brankas terkunci atau aplikasi mati. Ini satu-satunya
/// aksi yang tidak diteruskan ke aplikasi — karena aplikasinya yang belum ada.
fn buka_aplikasi(baru: bool) -> serde_json::Value {
    /*
     * Kalau aplikasi sudah hidup, jangan menjalankan proses kedua (26 Des 2026).
     *
     * Dulu setiap klik "Buka aplikasi" menambah jendela baru, dan hanya jendela
     * pertama yang memegang jembatan — sisanya tampil kosong lalu ditutup.
     * Sekarang permintaan `fokus` dikirim ke jendela yang ada; proses baru
     * hanya dijalankan kalau tidak ada yang menjawab.
     */
    let fokus = teruskan(&serde_json::json!({ "aksi": "fokus", "baru": baru }));
    if fokus.get("ok").and_then(|v| v.as_bool()) == Some(true) {
        return fokus;
    }

    let Some(exe) = berkas_aplikasi() else {
        return serde_json::json!({
            "ok": false,
            "galat": "SIMPUL belum terpasang di komputer ini."
        });
    };
    let mut perintah = std::process::Command::new(&exe);
    /* `--baru`: langsung membuka formulir item baru (tombol + di popup) */
    if baru {
        perintah.arg("--baru");
    }
    match perintah
        /*
         * Jangan wariskan stdin/stdout host ke proses anak.
         *
         * Peramban memegang pipa stdout host. Kalau aplikasi mewarisi pipa itu,
         * pipa tidak pernah tertutup selama aplikasi hidup — peramban lalu
         * menunggu jawaban yang sebenarnya sudah dikirim, dan popup macet di
         * "menunggu aplikasi" meski jawabannya ada.
         */
        .stdin(std::process::Stdio::null())
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .spawn()
    {
        Ok(_) => serde_json::json!({ "ok": true }),
        Err(e) => serde_json::json!({ "ok": false, "galat": format!("gagal membuka: {e}") }),
    }
}
fn main() {
    while let Some(permintaan) = baca_bingkai() {
        let aksi = permintaan
            .get("aksi")
            .and_then(|v| v.as_str())
            .unwrap_or("");
        let jawaban = if aksi == "buka" || aksi == "buat" {
            buka_aplikasi(aksi == "buat")
        } else {
            teruskan(&permintaan)
        };
        tulis_bingkai(&jawaban);
    }
}
