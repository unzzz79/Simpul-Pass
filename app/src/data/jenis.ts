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
  login: [
    { kunci: 'pengguna', label: 'Username', placeholder: 'mis. aku@contoh.id' },
  ],

  // generator sandi: kolom sandi inti + catatan; tanpa isian tambahan
  katasandi: [],

  catatan: [],

  identitas: [
    { kunci: 'nama_lengkap', label: 'Nama lengkap', bagian: 'Detail pribadi', wajib: true, placeholder: 'mis. Nama Contoh' },
    { kunci: 'tgl_lahir', label: 'Tanggal lahir', bagian: 'Detail pribadi', wajib: true, jenis: 'date', placeholder: 'mis. 12 Mei 1996' },
    { kunci: 'jenis_kelamin', label: 'Jenis kelamin', bagian: 'Detail pribadi', wajib: true, placeholder: 'Laki-laki / Perempuan' },
    { kunci: 'email', label: 'Email', bagian: 'Detail pribadi', wajib: true, jenis: 'email', placeholder: 'mis. aku@contoh.id' },
    { kunci: 'telepon', label: 'No. telepon', bagian: 'Detail pribadi', wajib: true, jenis: 'tel', placeholder: 'mis. 0812 3456 7890' },

    { kunci: 'organisasi', label: 'Organisasi', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. PT Contoh Jaya' },
    { kunci: 'alamat', label: 'Alamat jalan, P.O Box', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. 0xabc123…' },
    { kunci: 'kode_pos', label: 'Kode pos', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. 12345' },
    { kunci: 'kota', label: 'Kota', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. Jakarta Selatan' },
    { kunci: 'provinsi', label: 'Negara bagian / provinsi', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. DKI Jakarta' },
    { kunci: 'negara', label: 'Negara / wilayah', bagian: 'Detail alamat', wajib: true, placeholder: 'mis. Indonesia' },

    { kunci: 'situs', label: 'Situs web', bagian: 'Detail kontak', jenis: 'url', placeholder: 'mis. contoh.id' },
    { kunci: 'linkedin', label: 'LinkedIn', bagian: 'Detail kontak', jenis: 'url', placeholder: 'mis. linkedin.com/in/rizky' },
    { kunci: 'instagram', label: 'Nama pengguna Instagram', bagian: 'Detail kontak', placeholder: 'mis. @rizkyunzzz' },
    { kunci: 'x', label: 'Nama pengguna X', bagian: 'Detail kontak', placeholder: 'mis. @rizkyunzzz' },
    { kunci: 'reddit', label: 'Nama pengguna Reddit', bagian: 'Detail kontak', placeholder: 'mis. u/rizkyunzzz' },
  ],

  apikey: [
    { kunci: 'kunci', label: 'Kunci API', rahasia: true, panjang: true, wajib: true, placeholder: 'mis. sk-proj-abc123…' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date', placeholder: 'mis. 31 Desember 2027' },
  ],

  lisensi: [
    { kunci: 'lisensi', label: 'Lisensi key', wajib: true, panjang: true, placeholder: 'mis. XXXX-XXXX-XXXX-XXXX' },
    { kunci: 'produk', label: 'Software', placeholder: 'mis. Adobe Photoshop 2026' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date', placeholder: 'mis. 31 Desember 2027' },
    { kunci: 'pemilik', label: 'Pemilik', placeholder: 'mis. Nama Contoh' },
  ],

  basisdata: [
    { kunci: 'mesin', label: 'Mesin', placeholder: 'MySQL / PostgreSQL / MongoDB' },
    { kunci: 'host', label: 'Host', placeholder: 'mis. db.contoh.id:5432' },
    { kunci: 'port', label: 'Port', placeholder: '3306' },
    { kunci: 'nama_db', label: 'Nama basis data', placeholder: 'mis. produksi' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'mis. admin' },
  ],

  server: [
    { kunci: 'host', label: 'Alamat / IP server', wajib: true, placeholder: 'mis. db.contoh.id:5432' },
    { kunci: 'port', label: 'Port SSH', placeholder: '22' },
    { kunci: 'sistem', label: 'Sistem operasi', placeholder: 'Ubuntu 24.04' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'mis. admin' },
    { kunci: 'penyedia', label: 'Penyedia', placeholder: 'VPS / AWS / Hetzner' },
  ],

  ssh: [
    { kunci: 'host', label: 'Host', placeholder: '192.168.1.1' },
    { kunci: 'port', label: 'Port', placeholder: '22' },
    { kunci: 'pengguna', label: 'Pengguna', placeholder: 'mis. admin' },
    { kunci: 'kunci_privat', label: 'Kunci privat', rahasia: true, panjang: true, placeholder: 'mis. -----BEGIN OPENSSH PRIVATE KEY-----' },
  ],

  wifi: [
    { kunci: 'ssid', label: 'Nama jaringan (SSID)', placeholder: 'WiFi-Rumah' },
    { kunci: 'keamanan', label: 'Keamanan', placeholder: 'WPA2 / WPA3' },
    { kunci: 'bssid', label: 'BSSID (opsional)', placeholder: 'aa:bb:cc:dd:ee:ff' },
  ],

  bank: [
    { kunci: 'nama_bank', label: 'Nama bank', wajib: true, placeholder: 'mis. Bank Central Asia' },
    { kunci: 'norek', label: 'No. rekening', wajib: true, placeholder: 'mis. 1234567890' },
    { kunci: 'tipe', label: 'Tipe rekening', placeholder: 'Tabungan / Giro' },
  ],

  kartu: [
    { kunci: 'nama_kartu', label: 'Nama pada kartu', placeholder: 'mis. RIZKY UNZZZ' },
    { kunci: 'nomor', label: 'Nomor kartu', placeholder: '4111 1111 1111 1111' },
    { kunci: 'berlaku', label: 'Masa berlaku', placeholder: '09/28' },
    { kunci: 'cvv', label: 'CVV (kode keamanan)', rahasia: true, placeholder: 'mis. 123' },
  ],

  crypto: [
    { kunci: 'nama_dompet', label: 'Nama dompet', placeholder: 'mis. Dompet Utama' },
    { kunci: 'alamat', label: 'Alamat', placeholder: 'mis. Jl. Melati 5' },
    { kunci: 'jaringan', label: 'Jaringan', placeholder: 'Bitcoin / Ethereum / Solana' },
    { kunci: 'kunci_privat', label: 'Kunci pribadi', rahasia: true, panjang: true, placeholder: 'mis. -----BEGIN OPENSSH PRIVATE KEY-----' },
    { kunci: 'frasa', label: 'Frasa pemulihan (12/24 kata)', rahasia: true, panjang: true, seed: true, placeholder: 'mis. 12 atau 24 kata, dipisah spasi' },
  ],

  sim: [
    { kunci: 'nomor', label: 'Nomor SIM', wajib: true, placeholder: 'mis. 1234-5678-901234' },
    { kunci: 'golongan', label: 'Golongan', placeholder: 'mis. B1' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date', placeholder: 'mis. 12 Mei 2022' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: 'mis. 12 Mei 2027' },
    { kunci: 'penerbit', label: 'Penerbit', placeholder: 'Polres Jakarta Selatan' },
  ],

  medis: [
    { kunci: 'dokter', label: 'Dokter', placeholder: 'mis. dr. Andi Saputra' },
    { kunci: 'klinik', label: 'Klinik / rumah sakit', placeholder: 'mis. Klinik Sehat Sentosa' },
    { kunci: 'gol_darah', label: 'Golongan darah', placeholder: 'mis. O+' },
    { kunci: 'alergi', label: 'Alergi', placeholder: 'mis. udang, debu' },
    { kunci: 'nomor_rekam', label: 'Nomor rekam medis', placeholder: 'mis. RM-0012345' },
  ],

  keanggotaan: [
    { kunci: 'organisasi', label: 'Organisasi / klub', wajib: true, placeholder: 'mis. Klub Lari Senayan' },
    { kunci: 'nomor', label: 'Nomor anggota', placeholder: 'mis. 00123456' },
    { kunci: 'tingkat', label: 'Tingkat', placeholder: 'mis. Gold' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: 'mis. 12 Mei 2027' },
  ],

  paspor: [
    { kunci: 'nomor', label: 'Nomor paspor', wajib: true, placeholder: 'mis. A1234567' },
    { kunci: 'negara', label: 'Negara penerbit', placeholder: 'mis. Indonesia' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date', placeholder: 'mis. 12 Mei 2022' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: 'mis. 12 Mei 2027' },
  ],

  hadiah: [
    { kunci: 'program', label: 'Program', placeholder: 'mis. Stamp kopi' },
    { kunci: 'nomor', label: 'Nomor kartu / kode', placeholder: 'mis. 0012 3456 7890' },
    { kunci: 'poin', label: 'Poin terkumpul', jenis: 'number', placeholder: 'mis. 1250' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date', placeholder: 'mis. 12 Mei 2027' },
  ],

  ssn: [
    { kunci: 'nomor', label: 'Nomor jaminan sosial', rahasia: true, wajib: true, placeholder: 'mis. 123-45-6789' },
    { kunci: 'negara', label: 'Negara penerbit', placeholder: 'mis. Indonesia' },
  ],

  // ---------- kategori lama ----------
  kontak: [
    { kunci: 'nama_lengkap', label: 'Nama lengkap', placeholder: 'mis. Nama Contoh' },
    { kunci: 'telepon', label: 'Telepon', placeholder: 'mis. 0812 3456 7890' },
    { kunci: 'alamat', label: 'Alamat', placeholder: 'mis. Jl. Melati 5' },
  ],
  alamat: [
    { kunci: 'jalan', label: 'Jalan dan nomor', placeholder: 'mis. Jl. Melati 5' },
    { kunci: 'kota', label: 'Kota', placeholder: 'mis. Jakarta Selatan' },
    { kunci: 'provinsi', label: 'Provinsi', placeholder: 'mis. DKI Jakarta' },
    { kunci: 'kode_pos', label: 'Kode pos', placeholder: 'mis. 12345' },
    { kunci: 'negara', label: 'Negara', placeholder: 'mis. Indonesia' },
  ],
  passkey: [],
  produk: [
    { kunci: 'lisensi', label: 'Lisensi key', panjang: true, placeholder: 'mis. XXXX-XXXX-XXXX-XXXX' },
    { kunci: 'produk', label: 'Produk', placeholder: 'mis. SIMPUL Pro' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
    { kunci: 'pemilik', label: 'Pemilik', placeholder: 'mis. Nama Contoh' },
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
