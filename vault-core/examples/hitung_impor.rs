//! Hitung hasil baca satu berkas CSV: total masuk, dilewati, dan per kategori.
fn main() {
    let jalur = std::env::args().nth(1).expect("beri jalur CSV");
    let teks = std::fs::read_to_string(&jalur).expect("berkas tidak terbaca");
    let h = vault_core::impor::baca(&teks).expect("gagal membaca");
    let mut per: std::collections::BTreeMap<&str, usize> = Default::default();
    for b in &h.baris {
        *per.entry(b.kategori.as_str()).or_default() += 1;
    }
    let brankas: std::collections::BTreeSet<&str> = h
        .baris
        .iter()
        .map(|b| b.brankas.as_str())
        .filter(|s| !s.is_empty())
        .collect();
    println!(
        "masuk: {} | dilewati: {} | brankas: {}",
        h.baris.len(),
        h.dilewati,
        brankas.len()
    );
    for (k, n) in per {
        println!("  {k}: {n}");
    }
    for b in h.baris.iter().filter(|b| b.kategori == "kartu") {
        println!(
            "  kartu -> {} | {} | {} | {} | {}",
            b.judul,
            b.tambahan
                .get("nama_kartu")
                .map(|s| s.as_str())
                .unwrap_or("-"),
            b.tambahan
                .get("nomor")
                .map(|s| format!("…{}", &s[s.len().saturating_sub(4)..]))
                .unwrap_or("-".into()),
            b.tambahan.get("berlaku").map(|s| s.as_str()).unwrap_or("-"),
            if b.tambahan.contains_key("cvv") {
                "cvv ada"
            } else {
                "cvv kosong"
            }
        );
    }
}
