//! Pemindah item impor lama ke brankas asalnya.
//!
//! Item yang diimpor sebelum brankas dipetakan tidak punya wadah: judul dan
//! surelnya ada, tapi nama brankas hanya tercatat di berkas CSV asal.
//! Modul ini mencocokkan keduanya dan memindahkan item ke brankas yang benar.
//!
//! Pencocokan memakai **judul + pengguna**, sama seperti penyaring duplikat,
//! supaya dua item berjudul sama (mis. tiga "Wallet") tidak tertukar wadah.
//! Bila pasangan tidak ditemukan, item dibiarkan di tempatnya dan dilaporkan —
//! lebih baik tidak dipindah daripada salah brankas.

use std::collections::{BTreeMap, HashMap};

use crate::error::Result;
use crate::impor::BarisImpor;
use crate::vault::{Item, Vault};

/// Ringkasan hasil (atau rencana) pemindahan.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct RingkasPindah {
    /// item lama bertanda "impor" yang brankasnya masih kosong
    pub total: usize,
    /// item yang nama brankasnya ketemu di berkas
    pub cocok: usize,
    /// item yang tidak ketemu pasangannya
    pub tidak_cocok: usize,
    /// jumlah item per brankas tujuan, urut nama
    pub per_brankas: Vec<(String, usize)>,
    /// contoh judul yang tidak cocok, maksimal 12
    pub contoh_tidak: Vec<String>,
}

/// Hitung item lama yang bisa dipindah, tanpa mengubah apa pun.
pub fn rencana(vault: &Vault, baris: &[BarisImpor]) -> Result<RingkasPindah> {
    let mut peta: HashMap<(String, String), String> = HashMap::new();
    for b in baris {
        if b.brankas.trim().is_empty() {
            continue;
        }
        peta.insert(
            (
                b.judul.trim().to_lowercase(),
                b.pengguna.trim().to_lowercase(),
            ),
            b.brankas.trim().to_string(),
        );
    }

    let mut hasil = RingkasPindah::default();
    let mut per: BTreeMap<String, usize> = BTreeMap::new();

    for (_, item) in vault.all_items()? {
        let bertanda = item.tags.iter().any(|t| t.eq_ignore_ascii_case("impor"));
        let brankas_kini = item
            .fields
            .get("brankas")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .trim()
            .to_string();
        if !bertanda || !brankas_kini.is_empty() {
            continue;
        }

        hasil.total += 1;
        let pengguna = item
            .fields
            .get("email")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .trim()
            .to_lowercase();

        match peta.get(&(item.judul.trim().to_lowercase(), pengguna)) {
            Some(tujuan) => {
                hasil.cocok += 1;
                *per.entry(tujuan.clone()).or_default() += 1;
            }
            None => {
                hasil.tidak_cocok += 1;
                if hasil.contoh_tidak.len() < 12 {
                    hasil.contoh_tidak.push(item.judul.clone());
                }
            }
        }
    }

    hasil.per_brankas = per.into_iter().collect();
    Ok(hasil)
}

/// Pindahkan item lama ke brankas asalnya. Mengembalikan ringkasan yang sama
/// seperti [`rencana`]; pemanggil yang menyimpan vault ke disk.
pub fn jalankan(vault: &mut Vault, baris: &[BarisImpor]) -> Result<RingkasPindah> {
    let mut peta: HashMap<(String, String), String> = HashMap::new();
    for b in baris {
        if b.brankas.trim().is_empty() {
            continue;
        }
        peta.insert(
            (
                b.judul.trim().to_lowercase(),
                b.pengguna.trim().to_lowercase(),
            ),
            b.brankas.trim().to_string(),
        );
    }

    let mut hasil = RingkasPindah::default();
    let mut per: BTreeMap<String, usize> = BTreeMap::new();
    let mut rencana: Vec<(String, Item, String)> = Vec::new();

    for (id, item) in vault.all_items()? {
        let bertanda = item.tags.iter().any(|t| t.eq_ignore_ascii_case("impor"));
        let brankas_kini = item
            .fields
            .get("brankas")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .trim()
            .to_string();
        if !bertanda || !brankas_kini.is_empty() {
            continue;
        }

        hasil.total += 1;
        let pengguna = item
            .fields
            .get("email")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .trim()
            .to_lowercase();

        match peta.get(&(item.judul.trim().to_lowercase(), pengguna)) {
            Some(tujuan) => {
                hasil.cocok += 1;
                *per.entry(tujuan.clone()).or_default() += 1;
                rencana.push((id, item, tujuan.clone()));
            }
            None => {
                hasil.tidak_cocok += 1;
                if hasil.contoh_tidak.len() < 12 {
                    hasil.contoh_tidak.push(item.judul.clone());
                }
            }
        }
    }

    hasil.per_brankas = per.into_iter().collect();

    // Brankas tujuan dibuat dulu supaya item tidak menunjuk brankas hantu.
    for (_, _, tujuan) in &rencana {
        if !vault
            .meta
            .brankas
            .iter()
            .any(|x| x.eq_ignore_ascii_case(tujuan))
        {
            let _ = vault.add_brankas(tujuan);
        }
    }

    for (id, mut item, tujuan) in rencana {
        item.fields
            .insert("brankas".into(), serde_json::Value::String(tujuan));
        vault.update_item(&id, &item)?;
    }

    Ok(hasil)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn item(judul: &str, email: &str, brankas: &str, tag_impor: bool) -> Item {
        let mut fields = serde_json::Map::new();
        if !email.is_empty() {
            fields.insert("email".into(), json!(email));
        }
        fields.insert("brankas".into(), json!(brankas));
        Item {
            kategori: "login".into(),
            judul: judul.into(),
            fields,
            tags: if tag_impor {
                vec!["impor".into()]
            } else {
                vec![]
            },
            domains: vec![],
            nodes: vec![],
            tautan: vec![],
        }
    }

    fn brankas(judul: &str, pengguna: &str, nama: &str) -> BarisImpor {
        BarisImpor {
            judul: judul.into(),
            pengguna: pengguna.into(),
            brankas: nama.into(),
            ..BarisImpor::default()
        }
    }

    #[test]
    fn item_lama_dipindah_ke_brankas_asal() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("GitHub", "aku@contoh.id", "", true))
            .unwrap();
        v.add_item(&item("Netflix", "aku@contoh.id", "", true))
            .unwrap();

        let daftar = vec![
            brankas("GitHub", "aku@contoh.id", "Kerja"),
            brankas("Netflix", "aku@contoh.id", "Hiburan"),
        ];

        let r = jalankan(&mut v, &daftar).unwrap();
        assert_eq!(r.total, 2);
        assert_eq!(r.cocok, 2);
        assert_eq!(r.tidak_cocok, 0);
        assert_eq!(
            r.per_brankas,
            vec![("Hiburan".to_string(), 1), ("Kerja".to_string(), 1)]
        );

        let isi: BTreeMap<String, String> = v
            .all_items()
            .unwrap()
            .into_iter()
            .map(|(_, it)| {
                (
                    it.judul.clone(),
                    it.fields
                        .get("brankas")
                        .unwrap()
                        .as_str()
                        .unwrap()
                        .to_string(),
                )
            })
            .collect();
        assert_eq!(isi["GitHub"], "Kerja");
        assert_eq!(isi["Netflix"], "Hiburan");
        // brankas baru ikut dibuat
        assert!(v.brankas_list().iter().any(|b| b == "Kerja"));
    }

    #[test]
    fn judul_sama_tidak_tertukar_karena_cek_surel() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("Wallet", "satu@contoh.id", "", true))
            .unwrap();

        let daftar = vec![
            brankas("Wallet", "dua@contoh.id", "Salah"),
            brankas("Wallet", "satu@contoh.id", "Benar"),
        ];

        jalankan(&mut v, &daftar).unwrap();
        let (_, it) = v.all_items().unwrap().into_iter().next().unwrap();
        assert_eq!(it.fields.get("brankas").unwrap().as_str().unwrap(), "Benar");
    }

    #[test]
    fn item_tanpa_pasangan_dibiarkan() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("Sudah diubah", "aku@contoh.id", "", true))
            .unwrap();

        let r = jalankan(&mut v, &[brankas("Nama Lama", "aku@contoh.id", "Kerja")]).unwrap();
        assert_eq!(r.total, 1);
        assert_eq!(r.cocok, 0);
        assert_eq!(r.tidak_cocok, 1);
        assert_eq!(r.contoh_tidak, vec!["Sudah diubah".to_string()]);

        let (_, it) = v.all_items().unwrap().into_iter().next().unwrap();
        assert_eq!(it.fields.get("brankas").unwrap().as_str().unwrap(), "");
    }

    #[test]
    fn item_yang_sudah_punya_brankas_tidak_disentuh() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("GitHub", "aku@contoh.id", "Punya Sendiri", true))
            .unwrap();

        let r = jalankan(&mut v, &[brankas("GitHub", "aku@contoh.id", "Kerja")]).unwrap();
        assert_eq!(r.total, 0);
        assert_eq!(r.cocok, 0);
    }

    #[test]
    fn rencana_tidak_mengubah_vault() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("GitHub", "aku@contoh.id", "", true))
            .unwrap();

        let r = rencana(&v, &[brankas("GitHub", "aku@contoh.id", "Kerja")]).unwrap();
        assert_eq!(r.cocok, 1);

        let (_, it) = v.all_items().unwrap().into_iter().next().unwrap();
        assert_eq!(it.fields.get("brankas").unwrap().as_str().unwrap(), "");
        assert!(!v.brankas_list().iter().any(|b| b == "Kerja"));
    }

    #[test]
    fn item_tanpa_tag_impor_tidak_dipindah() {
        let mut v = Vault::create("SandiUji#2026Kuat", None).unwrap();
        v.add_item(&item("GitHub", "aku@contoh.id", "", false))
            .unwrap();

        let r = jalankan(&mut v, &[brankas("GitHub", "aku@contoh.id", "Kerja")]).unwrap();
        assert_eq!(r.total, 0);
    }
}
