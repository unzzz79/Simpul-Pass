export type Medan = {
  kunci: string
  label: string
  /** nilai disamarkan di panel detail */
  rahasia?: boolean
  /** isian panjang (kunci privat, frasa seed) memakai kotak teks multi-baris */
  panjang?: boolean
  /** frasa pemulihan: selalu tersembunyi di panel detail, perlu konfirmasi */
  seed?: boolean
  /** wajib diisi sebelum item bisa disimpan */
  wajib?: boolean
  /** pengelompok isian, mis. "Detail pribadi" */
  bagian?: string
  /** jenis masukan HTML */
  jenis?: 'text' | 'date' | 'email' | 'tel' | 'url' | 'number'
  placeholder?: string
}

/**
 * Isian khas per kategori (Kaka, 4 Des 2026).
 *
 * Kredensial umum (email, sandi, domain, 2FA) memakai kolom inti supaya tombol
 * salin dan kode 2FA bekerja; daftar ini menambah sisanya.
 */
export const MEDAN: Record<string, Medan[]> = {
  // Kolom "Nama pengguna" hanya dipakai bila pemakai menekan tombol pisah di
  // kolom identitas (lihat FormIsi). Selama tidak dipisah, satu kolom email
  // menampung keduanya — jadi formulir tidak pernah punya dua kotak kosong
  // yang membingungkan seperti versi sebelumnya.
  //
  // Medan ini tetap terdaftar di sini supaya panel detail menampilkannya dan
  // nilai wajibnya ikut diperiksa; formulir melewatinya di loop umum.
  login: [
    { kunci: 'pengguna', label: 'Nama pengguna', placeholder: 'nama.contoh' },
  ],

  // generator sandi: kolom sandi inti + catatan; tanpa isian tambahan
  katasandi: [],

  catatan: [],

  identitas: [
    { kunci: 'nama_lengkap', label: 'Nama lengkap', bagian: 'Detail pribadi', wajib: true, placeholder: 'Nama Contoh' },
    { kunci: 'nama_depan', label: 'Nama depan', bagian: 'Detail pribadi', placeholder: 'Rizky' },
    { kunci: 'nama_tengah', label: 'Nama tengah', bagian: 'Detail pribadi', placeholder: '' },
    { kunci: 'nama_belakang', label: 'Nama belakang', bagian: 'Detail pribadi', placeholder: 'Padillah' },
    { kunci: 'tgl_lahir', label: 'Tanggal lahir', bagian: 'Detail pribadi', wajib: true, jenis: 'date', placeholder: '12 Mei 1996' },
    { kunci: 'jenis_kelamin', label: 'Jenis kelamin', bagian: 'Detail pribadi', wajib: true, placeholder: 'Laki-laki / Perempuan' },
    { kunci: 'email', label: 'Email', bagian: 'Detail pribadi', wajib: true, jenis: 'email', placeholder: 'aku@contoh.id' },
    { kunci: 'telepon', label: 'No. telepon', bagian: 'Detail pribadi', wajib: true, jenis: 'tel', placeholder: '0812 3456 7890' },
    { kunci: 'telepon2', label: 'No. telepon kedua', bagian: 'Detail pribadi', jenis: 'tel', placeholder: '' },

    { kunci: 'organisasi', label: 'Organisasi', bagian: 'Detail alamat', wajib: true, placeholder: 'PT Contoh Jaya' },
    { kunci: 'perusahaan', label: 'Perusahaan', bagian: 'Detail alamat', placeholder: 'PT Contoh Jaya' },
    { kunci: 'jabatan', label: 'Jabatan', bagian: 'Detail alamat', placeholder: 'Kasir' },
    { kunci: 'alamat', label: 'Alamat jalan, P.O Box', bagian: 'Detail alamat', wajib: true, placeholder: 'Jl. Melati No. 5' },
    { kunci: 'kode_pos', label: 'Kode pos', bagian: 'Detail alamat', wajib: true, placeholder: '12345' },
    { kunci: 'kota', label: 'Kota', bagian: 'Detail alamat', wajib: true, placeholder: 'Jakarta Selatan' },
    { kunci: 'provinsi', label: 'Negara bagian / provinsi', bagian: 'Detail alamat', wajib: true, placeholder: 'DKI Jakarta' },
    { kunci: 'negara', label: 'Negara / wilayah', bagian: 'Detail alamat', wajib: true, placeholder: 'Indonesia' },

    { kunci: 'situs', label: 'Situs web', bagian: 'Detail kontak', jenis: 'url', placeholder: 'contoh.id' },
    { kunci: 'linkedin', label: 'LinkedIn', bagian: 'Detail kontak', jenis: 'url', placeholder: 'linkedin.com/in/rizky' },
    { kunci: 'instagram', label: 'Nama pengguna Instagram', bagian: 'Detail kontak', placeholder: '@rizkyunzzz' },
    { kunci: 'x', label: 'Nama pengguna X', bagian: 'Detail kontak', placeholder: '@rizkyunzzz' },
    { kunci: 'reddit', label: 'Nama pengguna Reddit', bagian: 'Detail kontak', placeholder: 'u/rizkyunzzz' },
    { kunci: 'facebook', label: 'Nama pengguna Facebook', bagian: 'Detail kontak', placeholder: '' },
  ],

  apikey: [
    { kunci: 'kunci', label: 'Kunci API', rahasia: true, panjang: true, wajib: true, placeholder: 'sk-proj-abc123…' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date', placeholder: '31 Desember 2027' },
  ],

  lisensi: [
    { kunci: 'lisensi', label: 'Lisensi key', wajib: true, panjang: true, placeholder: 'XXXX-XXXX-XXXX-XXXX' },
    { kunci: 'produk', label: 'Software', placeholder: 'Adobe Photoshop 2026' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date', placeholder: '31 Desember 2027' },
    { kunci: 'pemilik', label: 'Pemilik', placeholder: 'Nama Contoh' },
  ],

  basisdata: [
    { kunci: 'mesin', label: 'Mesin', placeholder: 'MySQL / PostgreSQL / MongoDB' },
    { kunci: 'host', label: 'Host', placeholder: 'db.contoh.id:5432' },
    { kunci: 'port', label: 'Port', placeholder: '3306' },
    { kunci: 'nama_db', label: 'Nama basis data', placeholder: 'produksi' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'admin' },
  ],

  server: [
    { kunci: 'host', label: 'Alamat / IP server', wajib: true, placeholder: 'db.contoh.id:5432' },
    { kunci: 'port', label: 'Port SSH', placeholder: '22' },
    { kunci: 'sistem', label: 'Sistem operasi', placeholder: 'Ubuntu 24.04' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'admin' },
    { kunci: 'penyedia', label: 'Penyedia', placeholder: 'VPS / AWS / Hetzner' },
  ],

  ssh: [
    { kunci: 'host', label: 'Host', placeholder: '192.168.1.1' },
    { kunci: 'port', label: 'Port', placeholder: '22' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'admin' },
    { kunci: 'kunci_privat', label: 'Kunci privat', rahasia: true, panjang: true, placeholder: '-----BEGIN OPENSSH PRIVATE KEY-----' },
  ],

  wifi: [
    { kunci: 'ssid', label: 'Nama jaringan (SSID)', placeholder: 'WiFi-Rumah' },
    { kunci: 'keamanan', label: 'Keamanan', placeholder: 'WPA2 / WPA3' },
    { kunci: 'bssid', label: 'BSSID (opsional)', placeholder: 'aa:bb:cc:dd:ee:ff' },
  ],

  bank: [
    { kunci: 'nama_bank', label: 'Nama bank', wajib: true, placeholder: 'Bank Central Asia' },
    { kunci: 'norek', label: 'No. rekening', wajib: true, placeholder: '1234567890' },
    { kunci: 'tipe', label: 'Tipe rekening', placeholder: 'Tabungan / Giro' },
  ],

  kartu: [
    { kunci: 'nama_kartu', label: 'Nama pada kartu', placeholder: 'RIZKY UNZZZ' },
    { kunci: 'nomor', label: 'Nomor kartu', placeholder: '4111 1111 1111 1111' },
    { kunci: 'berlaku', label: 'Masa berlaku', placeholder: '09/28' },
    { kunci: 'cvv', label: 'CVV (kode keamanan)', rahasia: true, placeholder: '123' },
    { kunci: 'jenis_kartu', label: 'Jenis kartu', placeholder: 'Visa' },
    { kunci: 'pin', label: 'PIN', rahasia: true, placeholder: '' },
  ],

  crypto: [
    { kunci: 'nama_dompet', label: 'Nama dompet', placeholder: 'Dompet Utama' },
    /* Wallet memakai alamat jaringan, bukan alamat rumah (Kaka, 30 Des 2026). */
    { kunci: 'alamat', label: 'Alamat', placeholder: '0x7a3f…9c2e atau bnb1qxy…' },
    { kunci: 'jaringan', label: 'Jaringan', placeholder: 'Bitcoin / Ethereum / BNB Chain / Solana' },
    { kunci: 'kunci_privat', label: 'Kunci pribadi', rahasia: true, panjang: true, placeholder: '0xabc123…' },
    { kunci: 'frasa', label: 'Frasa pemulihan (12/24 kata)', rahasia: true, panjang: true, seed: true, placeholder: '12 atau 24 kata, dipisah spasi' },
  ],

  sim: [
    { kunci: 'nomor', label: 'Nomor SIM', wajib: true, placeholder: '1234-5678-901234' },
    { kunci: 'golongan', label: 'Golongan', placeholder: 'B1' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date', placeholder: '12 Mei 2022' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: '12 Mei 2027' },
    { kunci: 'penerbit', label: 'Penerbit', placeholder: 'Polres Jakarta Selatan' },
  ],

  medis: [
    { kunci: 'dokter', label: 'Dokter', placeholder: 'dr. Andi Saputra' },
    { kunci: 'klinik', label: 'Klinik / rumah sakit', placeholder: 'Klinik Sehat Sentosa' },
    { kunci: 'gol_darah', label: 'Golongan darah', placeholder: 'O+' },
    { kunci: 'alergi', label: 'Alergi', placeholder: 'udang, debu' },
    { kunci: 'nomor_rekam', label: 'Nomor rekam medis', placeholder: 'RM-0012345' },
  ],

  keanggotaan: [
    { kunci: 'organisasi', label: 'Organisasi / klub', wajib: true, placeholder: 'Klub Lari Senayan' },
    { kunci: 'nomor', label: 'Nomor anggota', placeholder: '00123456' },
    { kunci: 'tingkat', label: 'Tingkat', placeholder: 'Gold' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: '12 Mei 2027' },
  ],

  paspor: [
    { kunci: 'nomor', label: 'Nomor paspor', wajib: true, placeholder: 'A1234567' },
    { kunci: 'negara', label: 'Negara penerbit', placeholder: 'Indonesia' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date', placeholder: '12 Mei 2022' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: '12 Mei 2027' },
  ],

  hadiah: [
    { kunci: 'program', label: 'Program', placeholder: 'Stamp kopi' },
    { kunci: 'nomor', label: 'Nomor kartu / kode', placeholder: '0012 3456 7890' },
    { kunci: 'poin', label: 'Poin terkumpul', jenis: 'number', placeholder: '1250' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: '12 Mei 2027' },
  ],

  ssn: [
    { kunci: 'nomor', label: 'Nomor jaminan sosial', rahasia: true, wajib: true, placeholder: '123-45-6789' },
    { kunci: 'negara', label: 'Negara penerbit', placeholder: 'Indonesia' },
  ],

  // ---------- kategori lama ----------
  kontak: [
    { kunci: 'nama_lengkap', label: 'Nama lengkap', placeholder: 'Nama Contoh' },
    { kunci: 'telepon', label: 'Telepon', placeholder: '0812 3456 7890' },
    { kunci: 'alamat', label: 'Alamat', placeholder: 'Jl. Melati 5' },
  ],
  alamat: [
    { kunci: 'jalan', label: 'Jalan dan nomor', placeholder: 'Jl. Melati 5' },
    { kunci: 'kota', label: 'Kota', placeholder: 'Jakarta Selatan' },
    { kunci: 'provinsi', label: 'Provinsi', placeholder: 'DKI Jakarta' },
    { kunci: 'kode_pos', label: 'Kode pos', placeholder: '12345' },
    { kunci: 'negara', label: 'Negara', placeholder: 'Indonesia' },
  ],
  passkey: [],
  produk: [
    { kunci: 'lisensi', label: 'Lisensi key', panjang: true, placeholder: 'XXXX-XXXX-XXXX-XXXX' },
    { kunci: 'produk', label: 'Produk', placeholder: 'SIMPUL Pro' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
    { kunci: 'pemilik', label: 'Pemilik', placeholder: 'Nama Contoh' },
  ],
}

export const medanKategori = (kategori: string): Medan[] => MEDAN[kategori] ?? []

/**
 * Kolom inti yang ditampilkan per kategori: email, sandi, domain, 2FA.
 */
const UMUM: Record<string, string[]> = {
  login: ['email', 'sandi', 'domain', 'totp'],
  katasandi: ['sandi'],
  bank: ['email', 'sandi'],
  crypto: ['totp'],
  basisdata: ['sandi'],
  server: ['sandi'],
  ssh: ['sandi'],
  apikey: ['pengguna', 'sandi'],
  lisensi: ['sandi'],
  wifi: ['sandi'],
}

export const medanUmum = (kategori: string) => new Set(UMUM[kategori] ?? [])

/**
 * Kategori yang kolom identitasnya boleh dibelah jadi Email + Nama pengguna.
 *
 * Hanya Login dan API Key. Kategori lain sudah punya medan "Pengguna" sendiri
 * (Server, Kunci SSH, WiFi) sehingga tombol pisah di sana hanya akan membuat
 * dua kolom yang maksudnya sama.
 */
export const BISA_PISAH = ['login', 'apikey']
