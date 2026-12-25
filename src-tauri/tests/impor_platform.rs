//! Uji impor CSV: duplikat beda isi digabung, username terpisah tidak hilang,
//! tanggal dari CSV dipakai, kolom Bitwarden/1Password/Dashlane/NordPass dikenali.

use simpul_lib::perintah::{self};

use simpul_lib::Kondisi;

fn lokasi_uji(nama: &str) -> std::path::PathBuf {
    let unik = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap()
        .as_nanos();
    std::env::temp_dir()
        .join(format!("simpul-impor-{nama}-{unik}"))
        .join("vault.simpul")
}

fn siapkan(nama: &str) -> Kondisi {
    let k = Kondisi::di(lokasi_uji(nama));
    perintah::buat_inti(&k, "KudaBiru#2026kuat").expect("buat vault");
    k
}

fn item(k: &Kondisi, judul: &str) -> vault_core::Item {
    k.vault
        .lock()
        .unwrap()
        .as_ref()
        .unwrap()
        .all_items()
        .unwrap()
        .into_iter()
        .map(|(_, it)| it)
        .find(|it| it.judul == judul)
        .expect("item ada")
}

#[test]
fn duplikat_isi_beda_digabung_bukan_dibuang() {
    let k = siapkan("gabung");
    // Proton: judul+akun sama, catatan/totp beda
    let csv = "type,name,url,email,username,password,note,totp,vault\n\
login,Gmail,https://mail.google.com,a@contoh.id,,sandi1,catatan pertama,JBSWY3DPEHPK3PXP,Google\n\
login,Gmail,https://mail.google.com,a@contoh.id,,sandi1,catatan kedua,,\n";

    let p = perintah::pratinjau_impor_inti(&k, csv).unwrap();
    assert_eq!(p.baris.len(), 2);
    assert_eq!(p.duplikat, 0, "isi beda bukan duplikat asli");
    assert_eq!(p.duplikat_beda, 1, "baris kedua ditandai siap gabung");

    let h = perintah::jalankan_impor_inti(&k, csv, &[0, 1]).unwrap();
    assert_eq!(h.masuk, 1, "hanya satu item dibuat");
    assert_eq!(h.digabung, 1, "baris kedua digabung");
    assert_eq!(h.dilewati, 0);

    let it = item(&k, "Gmail");
    let catatan = it.fields.get("catatan").and_then(|v| v.as_str()).unwrap();
    assert!(catatan.contains("catatan pertama"), "catatan lama tetap: {catatan}");
    assert!(catatan.contains("catatan kedua"), "catatan baru disambung: {catatan}");
    let totp = it.fields.get("totp").and_then(|v| v.as_str()).unwrap_or_default();
    assert_eq!(totp, "JBSWY3DPEHPK3PXP");

    // impor ulang berkas yang sama: tidak ada yang dobel
    let p2 = perintah::pratinjau_impor_inti(&k, csv).unwrap();
    let semua: Vec<usize> = p2.baris.iter().map(|b| b.indeks).collect();
    let h2 = perintah::jalankan_impor_inti(&k, csv, &semua).unwrap();
    assert_eq!(h2.masuk, 0);
    assert_eq!(h2.digabung, 0, "sudah sama persis, tidak digabung lagi");
    assert_eq!(h2.dilewati, 2);
}

#[test]
fn username_tidak_hilang_saat_email_ada() {
    let k = siapkan("username");
    let csv = "type,name,url,email,username,password,note,totp,vault\n\
login,WeChat,,a@contoh.id,unzzz,sandi1,,,\n\
login,M-TIX,https://m.21cineplex.com,,081200000000,,,,\n";
    let h = perintah::jalankan_impor_inti(&k, csv, &[0, 1]).unwrap();
    assert_eq!(h.masuk, 2);

    let wechat = item(&k, "WeChat");
    assert_eq!(
        wechat.fields.get("email").and_then(|v| v.as_str()),
        Some("a@contoh.id")
    );
    let tambahan = wechat.fields.get("tambahan").and_then(|v| v.as_object()).unwrap();
    assert_eq!(
        tambahan.get("pengguna").and_then(|v| v.as_str()),
        Some("unzzz"),
        "username disimpan terpisah walau email juga ada"
    );

    let mtix = item(&k, "M-TIX");
    assert_eq!(
        mtix.fields.get("email").and_then(|v| v.as_str()),
        Some("081200000000")
    );
    let t2 = mtix.fields.get("tambahan").and_then(|v| v.as_object());
    assert!(
        t2.map(|o| !o.contains_key("pengguna")).unwrap_or(true),
        "tanpa surel, username tetap di email"
    );
}

#[test]
fn tanggal_csv_dipakai_bukan_hari_impor() {
    let k = siapkan("tanggal");
    // 1739201515 = 2025-02-10 (UTC), 1770437793 = 2026-02-07 (UTC)
    let csv = "type,name,url,email,username,password,note,totp,createTime,modifyTime,vault\n\
login,Gmail,https://mail.google.com,a@contoh.id,,sandi1,,,1739201515,1770437793,Google\n";
    perintah::jalankan_impor_inti(&k, csv, &[0]).unwrap();
    let it = item(&k, "Gmail");
    assert_eq!(
        it.fields.get("dibuat").and_then(|v| v.as_str()),
        Some("2025-02-10"),
        "tanggal dibuat dari createTime"
    );
    assert_eq!(
        it.fields.get("diubah").and_then(|v| v.as_str()),
        Some("2026-02-07"),
        "tanggal diubah dari modifyTime"
    );
}

#[test]
fn kolom_bitwarden_terbaca() {
    let k = siapkan("bitwarden");
    let csv = "folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n\
Pribadi,0,login,GitHub,catatan,\"Cardholder Name: RIZKY\nNumber: 4111\nBrand: Visa\",0,https://github.com,aku@contoh.id,rahasia123,JBSWY3DPEHPK3PXP\n\
Pribadi,0,card,BCA Visa,,\"Cardholder Name: RIZKY\nNumber: 4111111111111111\nExp Month: 09\nExp Year: 2028\",0,,,,\n";
    let p = perintah::pratinjau_impor_inti(&k, csv).unwrap();
    assert_eq!(p.baris.len(), 2, "baris card Bitwarden tidak lagi dilewati");
    assert_eq!(p.baris[1].kategori, "kartu");
    assert_eq!(
        p.baris.len(),
        2,
        "baris kartu Bitwarden berisi field tidak lagi dilewati"
    );

    perintah::jalankan_impor_inti(&k, csv, &[0, 1]).unwrap();
    let gh = item(&k, "GitHub");
    assert_eq!(
        gh.fields.get("sandi").and_then(|v| v.as_str()),
        Some("rahasia123"),
        "login_password terbaca"
    );
    assert_eq!(
        gh.fields.get("totp").and_then(|v| v.as_str()),
        Some("JBSWY3DPEHPK3PXP"),
        "login_totp terbaca"
    );
    // fields Bitwarden dengan koma dipisah "Label: isi" -> masuk tambahan
    let t = gh.fields.get("tambahan").and_then(|v| v.as_object()).unwrap();
    assert_eq!(t.get("nama_kartu").and_then(|v| v.as_str()), Some("RIZKY"));
    assert_eq!(t.get("nomor").and_then(|v| v.as_str()), Some("4111"));
    assert_eq!(t.get("jenis_kartu").and_then(|v| v.as_str()), Some("Visa"));
}

#[test]
fn otp_1password_dashlane_dan_kartu_nordpass() {
    let k = siapkan("lain");
    let csv = "Title,Url,Username,Password,OtpAuth,Notes,Type\n\
GitHub,https://github.com,aku@contoh.id,rahasia123,otpauth://totp/GitHub:aku?secret=JBSWY3DPEHPK3PXP,catatan,Login\n";
    perintah::jalankan_impor_inti(&k, csv, &[0]).unwrap();
    let gh = item(&k, "GitHub");
    assert_eq!(
        gh.fields.get("totp").and_then(|v| v.as_str()),
        Some("otpauth://totp/GitHub:aku?secret=JBSWY3DPEHPK3PXP"),
        "OtpAuth 1Password terbaca"
    );

    let k2 = siapkan("nord");
    let csv2 = "name,url,username,password,note,cardholdername,cardnumber,cvc,expirydate,zipcode,folder,full_name,phone_number,email,address1,address2,city,country,state,zip,cc_type\n\
BCA Visa,,,,,RIZKY PADILLAH,4111111111111111,123,09/28,,Pribadi,,,,,,,Indonesia,,,Visa\n";
    let p = perintah::pratinjau_impor_inti(&k2, csv2).unwrap();
    assert_eq!(p.baris.len(), 1, "baris kartu NordPass tidak dilewati");
    assert_eq!(p.baris[0].kategori, "kartu");
    perintah::jalankan_impor_inti(&k2, csv2, &[0]).unwrap();
    let kartu = item(&k2, "BCA Visa");
    let t = kartu.fields.get("tambahan").and_then(|v| v.as_object()).unwrap();
    assert_eq!(t.get("nomor").and_then(|v| v.as_str()), Some("4111111111111111"));
    assert_eq!(t.get("cvv").and_then(|v| v.as_str()), Some("123"));
    assert_eq!(t.get("nama_kartu").and_then(|v| v.as_str()), Some("RIZKY PADILLAH"));
    assert_eq!(t.get("berlaku").and_then(|v| v.as_str()), Some("09/28"));
}

#[test]
fn identitas_bidang_bebas_jadi_kolom_kustom() {
    let k = siapkan("identitas");
    let json = r#"{"fullName":"Rizky Padillah","phoneNumber":"089639356670","birthdate":"11 Juli 2003","company":"Roti Maryam","jobTitle":"Kasir","extraPersonalDetails":[{"fieldName":"No KTP","type":"text","data":{"content":"3271061107030008"}}],"note":""}"#;
    let csv = format!(
        "type,name,note,vault\nidentity,My Identity,\"{}\",Pribadi\n",
        json.replace('"', "\"\"")
    );
    perintah::jalankan_impor_inti(&k, &csv, &[0]).unwrap();
    let it = item(&k, "My Identity");
    let t = it.fields.get("tambahan").and_then(|v| v.as_object()).unwrap();
    assert_eq!(t.get("kustom:No KTP").and_then(|v| v.as_str()), Some("3271061107030008"));
    assert_eq!(t.get("perusahaan").and_then(|v| v.as_str()), Some("Roti Maryam"));
    assert_eq!(t.get("jabatan").and_then(|v| v.as_str()), Some("Kasir"));
}
