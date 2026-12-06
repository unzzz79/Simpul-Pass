# Lampiran

Lampiran tidak lagi disimpan di dalam item. Tiap berkas disegel sendiri di
sebelah vault, dan item hanya menyimpan metadata.

## Bentuk penyimpanan

```
<folder vault>/
  vault.simpul
  lampiran/
    <id>.enc        isi berkas
    <id>.kecil.enc  thumbnail 320 px (hanya gambar)
```

- Isi berkas: XChaCha20-Poly1305 dengan `vault_key`, AAD `simpul:lampiran:v1`.
- Thumbnail memakai kunci yang sama; dibuat di sisi tampilan (canvas 320 px,
  WebP kualitas 0,8) supaya Rust tidak perlu membawa dekoder gambar.
- Metadata per lampiran: `id`, `nama`, `tipe`, `ukuran`, `kecil`. Disimpan di
  `item.fields["lampiran"]` sebagai larik JSON — tetap terenkripsi bersama item.

Tidak ada hash terpisah: tag autentikasi Poly1305 sudah menolak berkas yang
diubah dari luar. Uji `berkas_diubah_luar_gagal_dibuka` menulis satu byte acak
ke berkas dan memastikan pembacaan gagal, bukan menampilkan isi rusak.

## Kenapa dipisah

Sebelumnya lampiran ditulis sebagai data URL di dalam item:

```
foto 2 MB  →  base64 2,7 MB di dalam JSON item
5 berkas   →  ~13,5 MB dalam satu item
```

Akibatnya: seluruh vault harus didekripsi saat buka kunci, setiap simpan
menulis ulang berkas sebesar itu, dan daftar item ikut mendekripsi lampiran
walaupun tidak ditampilkan. Sekarang item tetap kecil (uji: vault 3.076 byte
dengan lampiran 3,5 KB + thumbnail 1,9 KB di berkas terpisah).

## Alur di aplikasi

```
pilih berkas (formulir)   FileReader → data URL di state formulir
simpan item               item dibuat/diubah, lalu tiap data URL:
                            thumbnail dibuat (gambar saja)
                            tambah_lampiran(item_id, nama, data_url, kecil)
                            metadata ditulis ulang ke item
hapus lampiran di form    hapus_lampiran(item_id, id) → berkas ikut dibuang
item dibuang permanen     hapus_lampiran_item() membersihkan semua berkasnya
```

Perintah Tauri: `tambah_lampiran`, `baca_lampiran`, `baca_lampiran_kecil`,
`hapus_lampiran`.

`baca_lampiran` mengembalikan **base64 tanpa awalan** `data:`. Tipe diambil
dari metadata item, bukan ditebak dari isi: berkas teks tidak punya tanda
pengenal sehingga sempat salah tebak sebagai `application/octet-stream`, dan
pratinjau menampilkan data URL mentah alih-alih isi berkas.

## Pratinjau

- Gambar (png/jpeg/webp/gif/bmp): dibuka di dalam aplikasi sebagai `<img>` dari
  data URL di memori. Tidak ada berkas sementara di disk.
- Teks (txt/md/csv/json/log/ini/yml/yaml): base64 diurai ke UTF-8 dan
  ditampilkan sebagai `<pre>` maksimal 200 KB pertama.
- Jenis lain (PDF, DOCX, XLSX): hanya tombol unduh.
- Tutup dengan tombol X, klik latar, atau Escape.

## Kunci master

Pratinjau **tidak** meminta kunci master: selama brankas terbuka, isinya sudah
ada di memori, jadi meminta ulang hanya menambah gesekan tanpa menambah
keamanan.

Unduhan saat ini juga belum meminta kunci master. Itu langkah berikutnya
(tahap 3): sebelum berkas keluar ke disk, minta kunci master dan catat
kejadiannya di riwayat item. Sampai itu terpasang, anggap tombol unduh setara
dengan "buka kunci brankas" — hanya boleh dipakai saat brankas terbuka dan
perangkat tidak dipinjam orang lain.

## Batas

- 5 berkas per item, 2 MB per berkas (batas lama, belum diubah).
- Total lampiran satu item belum dibatasi terpisah; dengan penyimpanan terpisah
  ini tidak lagi memperlambat buka kunci, tetapi masih memakan ruang disk.

## Uji

`vault-core/tests/lampiran_test.rs` — 5 uji:

1. lampiran disimpan terpisah, isi tidak bocor ke disk, item tanpa `data:`
2. thumbnail disimpan dan dibaca
3. hapus lampiran menghapus berkas
4. berkas diubah dari luar gagal dibuka
5. migrasi data URL lama → berkas terpisah, dan migrasi kedua tidak mengulang