//! Kredensial passkey (WebAuthn) untuk SIMPUL.
//!
//! SIMPUL bukan sekadar pencatat sandi: modul ini memegang kunci privat ES256
//! (ECDSA P-256) milik passkey, membuat jawaban pendaftaran (`webauthn.create`)
//! dan jawaban login (`webauthn.get`) sesuai spesifikasi WebAuthn Level 2/3.
//!
//! Yang disimpan di vault (sudah terenkripsi vault itu sendiri):
//!   - `kunci_privat` : skalar P-256 32 byte (base64url)
//!   - `kunci_publik` : COSE_Key CBOR (base64url) — dikirim ke situs saat daftar
//!   - `id`           : credential id 32 byte acak (base64url)
//!   - metadata: rp_id, rp_nama, user_id, nama pengguna, hitungan tanda tangan
//!
//! Semua ada di satu tempat dan tanpa jaringan, sama seperti modul TOTP.

use base64::{engine::general_purpose::URL_SAFE_NO_PAD as B64, Engine};
use p256::ecdsa::{
    signature::{Signer, Verifier},
    Signature, SigningKey, VerifyingKey,
};
use rand::rngs::OsRng;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};

use crate::error::{Result, VaultError};

/// Penanda jenis kredensial yang disimpan di `Item.fields["passkey"]`.
pub const KUNCI_FIELD: &str = "passkey";

/// AAGUID SIMPUL (16 byte, bentuk UUID v4).
///
/// AAGUID adalah "nomor model" authenticator. Situs besar (Google, GitHub)
/// memakainya untuk menampilkan ikon dan nama penyedia di daftar passkey.
/// Sebelumnya SIMPUL mengirim 16 byte NOL; itu artinya "authenticator tidak
/// dikenal", dan sebagian UI lalu jatuh ke ikon bawaan platform — di perangkat
/// Apple tampil sebagai logo Apple, sehingga passkey SIMPUL terbaca seolah
/// milik iCloud Keychain (dilaporkan Kaka, 26 Des 2026).
///
/// Nilai ini tetap: sekali dipakai, jangan diganti. Kalau berubah, passkey yang
/// sudah tersimpan di situs akan dianggap berasal dari authenticator lain.
///
/// Catatan jujur: nama "SIMPUL" di daftar passkey Google baru muncul kalau
/// AAGUID ini terdaftar di FIDO Metadata Service. Yang bisa kita pastikan
/// sekarang: situs tidak lagi menyimpulkan "Apple", dan kredensial kita punya
/// identitas sendiri.
pub const AAGUID: [u8; 16] = [
    0x53, 0x4d, 0x50, 0x4c, 0x5f, 0x50, 0x41, 0x53, 0x53, 0x4b, 0x45, 0x59, 0x00, 0x00, 0x00, 0x01,
];
/* "SMPL_PASSKEY" + 0001 — sengaja bisa dibaca manusia saat membongkar
   authenticatorData dengan hex editor. */

/// Satu kredensial passkey.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct Passkey {
    /// credential id (base64url) — pengenal yang dikirim ke situs.
    pub id: String,
    /// relying party id (domain), mis. "github.com".
    pub rp_id: String,
    #[serde(default)]
    pub rp_nama: String,
    /// user handle (base64url) — pengenal akun di situs itu.
    #[serde(default)]
    pub user_id: String,
    /// nama pengguna / email yang ditampilkan.
    #[serde(default)]
    pub nama_pengguna: String,
    #[serde(default)]
    pub nama_tampil: String,
    /// COSE_Key (CBOR) base64url — kunci publik yang dikirim ke situs.
    pub kunci_publik: String,
    /// Skalar privat P-256 32 byte base64url (tetap di dalam vault terenkripsi).
    pub kunci_privat: String,
    /// Penghitung tanda tangan (signCount) — naik tiap login.
    #[serde(default)]
    pub hitungan: u32,
    #[serde(default)]
    pub dibuat: String,
    #[serde(default)]
    pub terakhir: String,
    /// Backed up / backup eligible (flag BE/BS WebAuthn).
    #[serde(default)]
    pub cadangan: bool,
    /// Peramban + sistem yang mendaftarkan passkey, mis. "Brave · Windows".
    #[serde(default)]
    pub perangkat: String,
    /// Waktu dibuat lengkap (ISO 8601). Kosong = hanya tanggal di `dibuat`.
    #[serde(default)]
    pub dibuat_pada: String,
}

/// Masukan saat membuat kredensial baru dari permintaan situs.
#[derive(Debug, Clone, Default)]
pub struct OpsiBuat {
    pub rp_id: String,
    pub rp_nama: String,
    /// base64url; kosong = dibuat acak 16 byte.
    pub user_id: String,
    pub nama_pengguna: String,
    pub nama_tampil: String,
    pub cadangan: bool,
    /// Tanggal hari ini (YYYY-MM-DD).
    pub hari: String,
    /// Peramban + sistem yang mendaftarkan (opsional).
    pub perangkat: String,
    /// Waktu lengkap ISO 8601 (opsional).
    pub dibuat_pada: String,
}

fn sha256(data: &[u8]) -> [u8; 32] {
    let mut h = Sha256::new();
    h.update(data);
    h.finalize().into()
}

/* ---------------------------------------------------------------- CBOR ---- */

fn kepala(out: &mut Vec<u8>, mayor: u8, n: u64) {
    let m = mayor << 5;
    if n < 24 {
        out.push(m | n as u8);
    } else if n < 0x100 {
        out.push(m | 24);
        out.push(n as u8);
    } else if n < 0x1_0000 {
        out.push(m | 25);
        out.extend_from_slice(&(n as u16).to_be_bytes());
    } else {
        out.push(m | 26);
        out.extend_from_slice(&(n as u32).to_be_bytes());
    }
}

fn cbor_uint(out: &mut Vec<u8>, n: u64) {
    kepala(out, 0, n);
}

/// Bilangan bulat negatif CBOR: `-1 - n` (jadi -7 → n = 6).
fn cbor_neg(out: &mut Vec<u8>, n: u64) {
    kepala(out, 1, n);
}

fn cbor_bstr(out: &mut Vec<u8>, b: &[u8]) {
    kepala(out, 2, b.len() as u64);
    out.extend_from_slice(b);
}

fn cbor_tstr(out: &mut Vec<u8>, s: &str) {
    kepala(out, 3, s.len() as u64);
    out.extend_from_slice(s.as_bytes());
}

fn cbor_map(out: &mut Vec<u8>, n: u64) {
    kepala(out, 5, n);
}

/// COSE_Key EC2 / ES256: kty=2, alg=-7, crv=1 (P-256), x, y.
/// Urutan kunci mengikuti CTAP2 canonical CBOR (1, 3, -1, -2, -3).
fn cose_kunci(x: &[u8], y: &[u8]) -> Vec<u8> {
    let mut out = Vec::new();
    cbor_map(&mut out, 5);
    cbor_uint(&mut out, 1);
    cbor_uint(&mut out, 2); // kty: EC2
    cbor_uint(&mut out, 3);
    cbor_neg(&mut out, 6); // alg: -7 ES256
    cbor_neg(&mut out, 0);
    cbor_uint(&mut out, 1); // crv: 1 P-256
    cbor_neg(&mut out, 1);
    cbor_bstr(&mut out, x); // -2: x
    cbor_neg(&mut out, 2);
    cbor_bstr(&mut out, y); // -3: y
    out
}

/// Attestation object dengan format "none":
/// `{fmt: "none", attStmt: {}, authData: bytes}` (kunci urut panjang).
fn attestation_none(auth_data: &[u8]) -> Vec<u8> {
    let mut out = Vec::new();
    cbor_map(&mut out, 3);
    cbor_tstr(&mut out, "fmt");
    cbor_tstr(&mut out, "none");
    cbor_tstr(&mut out, "attStmt");
    cbor_map(&mut out, 0);
    cbor_tstr(&mut out, "authData");
    cbor_bstr(&mut out, auth_data);
    out
}

/* ------------------------------------------------------------ kredensial -- */

fn signing_dari(k: &Passkey) -> Result<SigningKey> {
    let bytes = B64
        .decode(k.kunci_privat.as_bytes())
        .map_err(|_| VaultError::Corrupt("kunci privat passkey tidak terbaca".into()))?;
    SigningKey::from_slice(&bytes)
        .map_err(|_| VaultError::Corrupt("kunci privat passkey tidak sah".into()))
}

fn auth_data(k: &Passkey, flags: u8, hitungan: u32) -> Vec<u8> {
    let mut v = Vec::with_capacity(37);
    v.extend_from_slice(&sha256(k.rp_id.as_bytes()));
    v.push(flags);
    v.extend_from_slice(&hitungan.to_be_bytes());
    v
}

/// Bendera WebAuthn: UP (0x01), UV (0x04), AT (0x40), BE (0x08), BS (0x10).
fn bendera(k: &Passkey, pendaftaran: bool) -> u8 {
    let mut f = 0x01 | 0x04; // UP | UV (SIMPUL selalu minta verifikasi pengguna)
    if pendaftaran {
        f |= 0x40; // AT: ada attested credential data
    }
    if k.cadangan {
        f |= 0x08 | 0x10; // BE | BS
    }
    f
}

/// Buat kredensial passkey baru (kunci ES256 acak, credential id 32 byte).
pub fn buat(opsi: &OpsiBuat) -> Result<Passkey> {
    let rp = opsi.rp_id.trim();
    if rp.is_empty() {
        return Err(VaultError::Corrupt("rp_id passkey kosong".into()));
    }
    let signing = SigningKey::random(&mut OsRng);
    let titik = signing.verifying_key().to_encoded_point(false);
    let b = titik.as_bytes();
    if b.len() != 65 || b[0] != 0x04 {
        return Err(VaultError::Crypto("titik P-256 tidak normal".into()));
    }
    let cose = cose_kunci(&b[1..33], &b[33..65]);
    let id: [u8; 32] = rand::random();
    let user_id = if opsi.user_id.trim().is_empty() {
        B64.encode(rand::random::<[u8; 16]>())
    } else {
        opsi.user_id.trim().to_string()
    };
    Ok(Passkey {
        id: B64.encode(id),
        rp_id: rp.to_string(),
        rp_nama: opsi.rp_nama.trim().to_string(),
        user_id,
        nama_pengguna: opsi.nama_pengguna.trim().to_string(),
        nama_tampil: opsi.nama_tampil.trim().to_string(),
        kunci_publik: B64.encode(&cose),
        kunci_privat: B64.encode(signing.to_bytes()),
        hitungan: 0,
        dibuat: opsi.hari.clone(),
        terakhir: String::new(),
        cadangan: opsi.cadangan,
        perangkat: opsi.perangkat.trim().to_string(),
        dibuat_pada: opsi.dibuat_pada.trim().to_string(),
    })
}

/// Jawaban pendaftaran WebAuthn (`PublicKeyCredential` JSON, siap dikirim ke
/// `navigator.credentials.create()` / Credential Manager).
/// `client_data_json` adalah JSON clientData yang dibuat pemanggil (harus
/// berisi type "webauthn.create", challenge, origin).
pub fn respons_registrasi(k: &Passkey, client_data_json: &str) -> Result<String> {
    let flags = bendera(k, true);
    let mut auth = auth_data(k, flags, k.hitungan);
    // attestedCredentialData: aaguid SIMPUL + panjang id + id + COSE key
    auth.extend_from_slice(&AAGUID);
    let cred = B64
        .decode(k.id.as_bytes())
        .map_err(|_| VaultError::Corrupt("credential id passkey tidak sah".into()))?;
    auth.extend_from_slice(&(cred.len() as u16).to_be_bytes());
    auth.extend_from_slice(&cred);
    let cose = B64
        .decode(k.kunci_publik.as_bytes())
        .map_err(|_| VaultError::Corrupt("kunci publik passkey tidak sah".into()))?;
    auth.extend_from_slice(&cose);

    let att = attestation_none(&auth);
    /*
     * `publicKey` pada PublicKeyCredential.toJSON() adalah SubjectPublicKeyInfo
     * DER (base64url), BUKAN COSE key seperti di dalam attestationObject.
     * Chrome menolak responseJson registrasi bila field ini berisi COSE:
     * "Invalid responseJson: field missing or invalid: publicKey".
     */
    let spki = {
        let signing = signing_dari(k)?;
        let titik = signing.verifying_key().to_encoded_point(false);
        let mut out = vec![
            0x30, 0x59, 0x30, 0x13, 0x06, 0x07, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01, 0x06,
            0x08, 0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07, 0x03, 0x42, 0x00,
        ];
        out.extend_from_slice(titik.as_bytes());
        B64.encode(&out)
    };
    let json = serde_json::json!({
        "id": k.id,
        "rawId": k.id,
        "type": "public-key",
        "authenticatorAttachment": "platform",
        "clientExtensionResults": {},
        "response": {
            "clientDataJSON": B64.encode(client_data_json.as_bytes()),
            "attestationObject": B64.encode(&att),
            "authenticatorData": B64.encode(&auth),
            "publicKeyAlgorithm": -7,
            "publicKey": spki,
            "transports": ["internal"],
        }
    });
    Ok(json.to_string())
}

/// Jawaban login WebAuthn (`webauthn.get`). Menambah `hitungan` (signCount).
///
/// `client_data_hash`: untuk pemanggil istimewa (peramban lewat Android
/// Credential Manager) yang sudah mengirim SHA-256(clientDataJSON) sendiri —
/// tanda tangan memakai hash itu, bukan menghitung ulang dari `client_data_json`.
/// `client_data_json` lalu hanya diisi placeholder oleh pemanggil.
pub fn respons_asersi(k: &mut Passkey, client_data_json: &str) -> Result<String> {
    respons_asersi_hash(k, client_data_json, None)
}

/// Sama seperti `respons_asersi`, tetapi hash clientDataJSON bisa diberikan
/// langsung (32 byte).
pub fn respons_asersi_hash(
    k: &mut Passkey,
    client_data_json: &str,
    client_data_hash: Option<&[u8]>,
) -> Result<String> {
    let baru = k.hitungan.wrapping_add(1);
    k.hitungan = baru;
    let auth = auth_data(k, bendera(k, false), baru);
    let signing = signing_dari(k)?;
    let hash: [u8; 32] = match client_data_hash {
        Some(h) if h.len() == 32 => {
            let mut a = [0u8; 32];
            a.copy_from_slice(h);
            a
        }
        Some(_) => return Err(VaultError::Corrupt("clientDataHash harus 32 byte".into())),
        None => sha256(client_data_json.as_bytes()),
    };
    // tanda tangan = ECDSA-SHA256 atas authenticatorData || hash(clientDataJSON)
    let mut pesan = auth.clone();
    pesan.extend_from_slice(&hash);
    let sig: Signature = signing.sign(&pesan);
    let der = sig.to_der();

    let json = serde_json::json!({
        "id": k.id,
        "rawId": k.id,
        "type": "public-key",
        "authenticatorAttachment": "platform",
        "clientExtensionResults": {},
        "response": {
            "clientDataJSON": B64.encode(client_data_json.as_bytes()),
            "authenticatorData": B64.encode(&auth),
            "signature": B64.encode(der.as_bytes()),
            "userHandle": k.user_id,
        }
    });
    Ok(json.to_string())
}

/// Periksa tanda tangan sebuah jawaban asersi (dipakai uji & pemeriksaan
/// internal). Tidak mengubah `hitungan`.
pub fn periksa_asersi(k: &Passkey, respons_json: &str, client_data_json: &str) -> bool {
    let Ok(v) = serde_json::from_str::<serde_json::Value>(respons_json) else {
        return false;
    };
    let Some(resp) = v.get("response") else {
        return false;
    };
    let (Some(auth_b64), Some(sig_b64)) = (
        resp.get("authenticatorData").and_then(|x| x.as_str()),
        resp.get("signature").and_then(|x| x.as_str()),
    ) else {
        return false;
    };
    let (Ok(auth), Ok(sig_bytes)) = (B64.decode(auth_b64), B64.decode(sig_b64)) else {
        return false;
    };
    let Ok(sig) = Signature::from_der(&sig_bytes) else {
        return false;
    };
    let Ok(secret) = B64.decode(k.kunci_privat.as_bytes()) else {
        return false;
    };
    let Ok(signing) = SigningKey::from_slice(&secret) else {
        return false;
    };
    let verifying: VerifyingKey = *signing.verifying_key();
    let mut pesan = auth.clone();
    pesan.extend_from_slice(&sha256(client_data_json.as_bytes()));
    verifying.verify(&pesan, &sig).is_ok()
}

/// Apakah kredensial ini cocok untuk permintaan situs (rp_id sama).
pub fn cocok(k: &Passkey, rp_id: &str) -> bool {
    k.rp_id.eq_ignore_ascii_case(rp_id.trim())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn opsi() -> OpsiBuat {
        OpsiBuat {
            rp_id: "github.com".into(),
            rp_nama: "GitHub".into(),
            user_id: String::new(),
            nama_pengguna: "contoh@example.com".into(),
            nama_tampil: "Contoh".into(),
            cadangan: true,
            hari: "2026-12-23".into(),
            perangkat: "Brave · Windows".into(),
            dibuat_pada: "2026-12-23T09:38:00Z".into(),
        }
    }

    #[test]
    fn buat_memberi_kunci_dan_id_yang_benar() {
        let k = buat(&opsi()).unwrap();
        assert_eq!(B64.decode(&k.id).unwrap().len(), 32);
        assert_eq!(B64.decode(&k.kunci_privat).unwrap().len(), 32);
        let cose = B64.decode(&k.kunci_publik).unwrap();
        // CBOR map(5) = 0xA5 lalu 1:2, 3:-7, -1:1
        assert_eq!(cose[0], 0xa5);
        assert_eq!(&cose[1..4], &[0x01, 0x02, 0x03]);
        assert_eq!(cose[4], 0x26); // -7
        assert_eq!(&cose[5..8], &[0x20, 0x01, 0x21]);
        assert_eq!(&cose[8..10], &[0x58, 0x20]); // -2: bstr(32)
        assert_eq!(&cose[42..44], &[0x22, 0x58]);
        assert_eq!(k.hitungan, 0);
        assert!(k.cadangan);
        assert_eq!(k.rp_id, "github.com");
    }

    #[test]
    fn buat_menolak_rp_kosong() {
        let mut o = opsi();
        o.rp_id = "  ".into();
        assert!(buat(&o).is_err());
    }

    #[test]
    fn registrasi_menghasilkan_attestation_none_dan_authdata_lengkap() {
        let k = buat(&opsi()).unwrap();
        let cd = r#"{"type":"webauthn.create","challenge":"abc","origin":"https://github.com"}"#;
        let json = respons_registrasi(&k, cd).unwrap();
        let v: serde_json::Value = serde_json::from_str(&json).unwrap();
        assert_eq!(v["type"], "public-key");
        assert_eq!(v["id"], k.id);
        assert_eq!(v["response"]["publicKeyAlgorithm"], -7);
        let att = B64.decode(v["response"]["attestationObject"].as_str().unwrap()).unwrap();
        assert_eq!(att[0], 0xa3); // map(3)
        assert_eq!(&att[1..5], &[0x63, b'f', b'm', b't']); // "fmt"
        let auth = B64.decode(v["response"]["authenticatorData"].as_str().unwrap()).unwrap();
        assert_eq!(&auth[0..32], &sha256(b"github.com"));
        assert_eq!(auth[32], 0x45 | 0x18); // UP|UV|AT|BE|BS
        assert_eq!(&auth[33..37], &[0, 0, 0, 0]); // signCount awal
        assert_eq!(&auth[37..53], &AAGUID); // aaguid SIMPUL, bukan nol
        let id_len = u16::from_be_bytes([auth[53], auth[54]]) as usize;
        assert_eq!(id_len, 32);
        assert_eq!(B64.encode(&auth[55..55 + id_len]), k.id);
        assert_eq!(&auth[55 + id_len..], &B64.decode(&k.kunci_publik).unwrap());

        // publicKey pada JSON = SubjectPublicKeyInfo DER (bukan COSE key):
        // Chrome menolak responseJson registrasi bila isinya COSE.
        let spki = B64.decode(v["response"]["publicKey"].as_str().unwrap()).unwrap();
        assert_eq!(spki.len(), 91);
        assert_eq!(&spki[0..2], &[0x30, 0x59]);
        assert_eq!(&spki[23..26], &[0x03, 0x42, 0x00]);
        let sk = SigningKey::from_slice(&B64.decode(k.kunci_privat.as_bytes()).unwrap()).unwrap();
        let titik = sk.verifying_key().to_encoded_point(false);
        assert_eq!(&spki[26..], titik.as_bytes());
    }

    #[test]
    fn asersi_menaikkan_hitungan_dan_tanda_tangan_terverifikasi() {
        let mut k = buat(&opsi()).unwrap();
        let cd = r#"{"type":"webauthn.get","challenge":"xyz","origin":"https://github.com"}"#;
        let json1 = respons_asersi(&mut k, cd).unwrap();
        assert_eq!(k.hitungan, 1);
        assert!(periksa_asersi(&k, &json1, cd));

        let v: serde_json::Value = serde_json::from_str(&json1).unwrap();
        let auth = B64.decode(v["response"]["authenticatorData"].as_str().unwrap()).unwrap();
        assert_eq!(auth[32], 0x05 | 0x18); // UP|UV (+BE|BS), tanpa AT
        assert_eq!(&auth[33..37], &[0, 0, 0, 1]);

        let json2 = respons_asersi(&mut k, cd).unwrap();
        assert_eq!(k.hitungan, 2);
        assert!(periksa_asersi(&k, &json2, cd));
        // tanda tangan tidak boleh lolos untuk clientData berbeda
        assert!(!periksa_asersi(&k, &json2, "{\"type\":\"webauthn.get\"}"));
    }

    #[test]
    fn kunci_privat_rusak_ditolak() {
        let mut k = buat(&opsi()).unwrap();
        k.kunci_privat = "bukan-base64url-@@".into();
        assert!(respons_asersi(&mut k, "{}").is_err());
    }

    #[test]
    fn cocok_membandingkan_rp_id_tanpa_besar_kecil() {
        let k = buat(&opsi()).unwrap();
        assert!(cocok(&k, "GitHub.com"));
        assert!(!cocok(&k, "gitlab.com"));
    }
}
