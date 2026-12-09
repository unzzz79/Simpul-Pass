#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    /*
     * `--baru` dipasang popup ekstensi (tombol +): aplikasi langsung membuka
     * formulir item baru, bukan sekadar jendela utama.
     */
    let baru = std::env::args().any(|a| a == "--baru");
    simpul_lib::run_dengan(baru);
}
