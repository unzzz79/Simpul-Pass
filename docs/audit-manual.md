# Audit manual SIMPUL

Hal yang tidak bisa dipastikan lewat otomasi: butuh akun sungguhan, penilaian rasa,
atau interaksi peramban. Urut dari risiko tertinggi.

## A. Isi otomatis di Brave (paling berisiko)

1. **Ikon hanya muncul saat kolom dipakai.** Klik kolom email → satu ikon muncul; klik di
   luar → ikon hilang. Bukan menempel sejak halaman dibuka.
2. **Tidak ada ikon dobel** di halaman Apple (`idmsa.apple.com`) walau ada dua input email
   bertumpuk.
3. **Akun iCloud ditemukan.** Di halaman Apple, panel harus menampilkan
   `Apple iCloud · www.icloud.com` — bukan "Tidak ada akun".
4. **Pengisian benar.** Email, sandi, dan kode 2FA terisi; tidak ada kolom yang tertukar.
5. **Brankas terkunci.** Kunci SIMPUL, lalu klik ikon → panel harus berbunyi "Brankas SIMPUL
   terkunci", bukan diam.
6. **Aplikasi ditutup.** Tutup SIMPUL, klik ikon → "Aplikasi SIMPUL tidak berjalan".
7. **Halaman dengan iframe** (mis. login perusahaan/SSO): ikon muncul di dalam iframe dan
   pengisian berhasil.
8. **Tombol mata situs tidak tertutup.** Di situs yang punya ikon "lihat sandi" sendiri,
   ikon SIMPUL tidak menumpuk di atasnya.
9. **Gulir halaman.** Ikon ikut bergerak bersama kolom, tidak tertinggal.
10. **Situs dua langkah** (Google): ikon di kolom email mengisi email saja; setelah kolom
    sandi muncul, ikon di situ mengisi sandi.

## B. Brankas & data

11. **Buat brankas dengan frasa**, lalu pulihkan memakai frasa itu di instance kosong —
    item harus utuh.
12. **Ganti kunci master** dari Setelan; setelah itu kunci lama harus ditolak.
13. **Kunci otomatis**: set 1 menit, diamkan, pastikan terkunci sendiri; clipboard terhapus.
14. **Sampah**: buang item → pulihkan → buang lagi → hapus permanen. Dialog konfirmasi harus
    muncul di setiap langkah.
15. **Brankas berisi item**: hapus brankas yang masih ada itemnya — harus menolak dan
    menyebut jumlah item.
16. **Impor CSV Proton Pass** (222 baris): semua masuk "Semua item", tidak ada yang dobel,
    jumlah sesuai.
17. **Cadangkan lalu pulihkan** ke instance bersih; bandingkan jumlah item dan sampah.
18. **Hapus brankas (seluruh data)** lalu buat baru — harus kembali ke layar buat brankas,
    dan brankas awal "Pribadi" muncul lagi.

## C. Bahasa (4 bahasa)

19. Ganti bahasa di Setelan, lalu periksa **setiap layar**: daftar, detail, form item,
    Monitor, Sampah, Setelan, dialog konfirmasi, layar buka kunci, layar frasa.
20. Perhatikan **teks terpotong** di English (paling panjang) dan Mandarin.
21. Tanggal harus ikut bahasa: `6 Des 2026` / `6 Dec 2026` / `2026年12月6日`.
22. Jumlah item: `2 item · 1 brankas` / `2 items · 1 vault` / `2 件 · 1 保管庫`.
23. Kata konfirmasi hapus: `HAPUS` / `DELETE` / `削除` / `删除` — ketik yang salah harus
    ditolak, yang benar harus mengaktifkan tombol.
24. Tata bahasa Jepang/Chinese: apakah terasa wajar atau hasil terjemahan kaku.

## D. Tampilan

25. **Tema gelap & terang** untuk semua layar; cari teks yang terlalu pudar.
26. **Tombol "Hapus permanen" nonaktif** harus terbaca di kedua tema.
27. **Jendela sempit** (perkecil sampai < 900px): sidebar berubah jadi menu, tidak ada yang
    terpotong.
28. **Fokus keyboard**: Tab berurutan wajar, cincin fokus terlihat, Esc menutup modal/menu.
29. **Enter** di kolom catatan membuat baris baru; Enter di kolom satu baris menyimpan.
30. Sudut dan bayangan: kartu 21px, panel 13px, kontrol 8px — tidak ada yang terlihat
    "kotak" di sebelah yang membulat.

## E. Lampiran & 2FA

31. Unggah lampiran 2 MB (batas) dan 2,1 MB (harus ditolak dengan pesan jelas).
32. Unggah 5 berkas, coba berkas ke-6 — harus ditolak.
33. **Foto**: klik nama berkas → pratinjau terbuka di dalam aplikasi, ukuran
    asli utuh; Escape/X menutup. Setelah itu periksa `<folder vault>/lampiran` —
    ada `<id>.enc` **dan** `<id>.kecil.enc`.
34. **Teks** (.txt/.md/.csv): pratinjau menampilkan isi asli, bukan deretan
    `data:...base64`.
35. **PDF/DOCX**: nama berkas tidak bisa diklik (memang), tombol unduh
    menghasilkan berkas yang bisa dibuka di aplikasi lain.
36. Hapus satu lampiran di formulir lalu simpan — berkas `.enc` pasangannya
    harus ikut hilang dari folder `lampiran`.
37. Buang item berlampiran ke Sampah lalu hapus permanen — tidak boleh ada
    berkas yatim di folder `lampiran`.
38. **Vault lama**: kalau vault dibuat sebelum build ini, buka kunci sekali lalu
    periksa folder `lampiran` terisi dan ukuran `vault.simpul` mengecil
    (migrasi berjalan otomatis).
39. TOTP: kode berganti tiap 30 detik, tombol salin bekerja, seed `otpauth://` diterima,
    seed rusak memunculkan pesan galat (bukan diam).

## F. Instalasi

35. Pasang installer di mesin/akun lain (tanpa WebView2) — harus bisa jalan atau menjelaskan.
36. Pasang di atas versi lama — data lama harus tetap ada.
37. Uninstall — berkas brankas di `%APPDATA%\SIMPUL` harus tetap ada (bukan ikut terhapus).

## Catatan

- Nomor 1–6 dan 23 adalah yang paling sering salah; dahulukan itu.
- Kalau ada yang gagal, catat: layar, langkah, teks galat persis. Tangkapan layar lebih
  cepat daripada deskripsi.