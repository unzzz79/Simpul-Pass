# Sinkronisasi SIMPUL — rancangan

Tujuan: item yang ditambah di Android muncul di desktop (dan sebaliknya)
tanpa menunggu, tanpa server sewaan, tanpa data keluar rumah.

Keputusan yang sudah diambil Aca (Kaka tidak menjawab saat ditanya, ini
keputusan sepihak — silakan dibantah):

1. **LAN dulu.** Desktop menjadi penghubung; Android menemukannya lewat Wi-Fi
   yang sama. Gratis, offline-friendly, tidak ada pihak ketiga.
2. **Android setara desktop**, bukan versi ringan.
3. **Biometrik + sandi master** untuk membuka brankas di Android.

## Bentuk data

Brankas tetap satu berkas terenkripsi (`vault.simpul`, Argon2id +
XChaCha20-Poly1305). Kunci tidak pernah dikirim antar perangkat — tiap
perangkat menurunkan kuncinya sendiri dari sandi master.

Satu item sudah punya `id` (UUID). Untuk sync ditambah dua medan:

```
diubah_pada  : milidetik epoch, diisi setiap simpan
terhapus     : penanda hapus (tombstone), supaya penghapusan ikut tersebar
```

Tanpa tombstone, item yang dihapus di desktop akan muncul kembali setiap kali
Android mengirim salinan lamanya.

## Alur

```
1. PAIRING (sekali saja)
   Desktop menampilkan kode 6 angka + sidik kunci.
   Android memasukkan kode -> kedua sisi menurunkan kunci sesi lewat
   X25519 (ECDH) + HKDF. Kode dipakai untuk memastikan sidik kunci cocok,
   jadi penyadap di Wi-Fi yang sama tidak bisa ikut masuk.

2. SAMBUNG
   Android membuka WebSocket ke desktop (port 47821, hanya alamat LAN).
   Semua isi pesan disegel XChaCha20-Poly1305 dengan kunci sesi.

3. TUKAR RINGKASAN
   Kedua sisi mengirim daftar { id, diubah_pada, terhapus }.
   Yang lebih baru diminta isinya, yang lebih lama dikirim.

4. LANGSUNG (real-time)
   Setiap simpan/hapus -> pengirim menyiarkan { id, diubah_pada }.
   Penerima menarik item itu, membuka dengan kuncinya sendiri, menyimpan.

5. BENTROK
   Id sama, diubah hampir bersamaan -> yang `diubah_pada` lebih besar menang.
   Yang kalah TIDAK dibuang: disimpan sebagai item baru berjudul
   "<judul> (bentrok)" supaya tidak ada data hilang diam-diam.
```

## Kenapa bukan berkas utuh

Mengirim seluruh `vault.simpul` tiap perubahan berarti:
- 2 MB ditulis ulang untuk satu item,
- dua perangkat yang menyimpan hampir bersamaan saling menimpa seluruh
  brankas (kehilangan data paling mahal),
- tidak bisa real-time.

Karena itu sync bekerja per item, bukan per berkas.

## Kalau nanti mau jalan di luar rumah

Yang berubah hanya alamat tujuan: Android menyambung ke relay (VPS kecil)
yang meneruskan pesan tersegel ke desktop. Format pesan, kunci sesi, dan
penanganan bentrok tidak ikut berubah. Karena itu LAN dibangun dulu tanpa
menutup jalan ke relay.

## Urutan pengerjaan

1. Android bisa dibuka, brankas sendiri, daftar/detail/salin/buat. **(kini)**
2. Medan `diubah_pada` + `terhapus` di vault-core, migrasi brankas lama.
3. Server sync di desktop + pairing.
4. Klien sync di Android.
5. Uji: tambah item di Android -> muncul di desktop < 2 detik.