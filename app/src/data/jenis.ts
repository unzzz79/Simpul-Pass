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
    { kunci: 'nama_lengkap', label: 'Nama lengkap', bagian: 'Detail pribadi', wajib: true },
    { kunci: 'tgl_lahir', label: 'Tanggal lahir', bagian: 'Detail pribadi', wajib: true, jenis: 'date' },
    { kunci: 'jenis_kelamin', label: 'Jenis kelamin', bagian: 'Detail pribadi', wajib: true, placeholder: 'Laki-laki / Perempuan' },
    { kunci: 'email', label: 'Email', bagian: 'Detail pribadi', wajib: true, jenis: 'email' },
    { kunci: 'telepon', label: 'No. telepon', bagian: 'Detail pribadi', wajib: true, jenis: 'tel' },

    { kunci: 'organisasi', label: 'Organisasi', bagian: 'Detail alamat', wajib: true },
    { kunci: 'alamat', label: 'Alamat jalan, P.O Box', bagian: 'Detail alamat', wajib: true },
    { kunci: 'kode_pos', label: 'Kode pos', bagian: 'Detail alamat', wajib: true },
    { kunci: 'kota', label: 'Kota', bagian: 'Detail alamat', wajib: true },
    { kunci: 'provinsi', label: 'Negara bagian / provinsi', bagian: 'Detail alamat', wajib: true },
    { kunci: 'negara', label: 'Negara / wilayah', bagian: 'Detail alamat', wajib: true },

    { kunci: 'situs', label: 'Situs web', bagian: 'Detail kontak', jenis: 'url' },
    { kunci: 'linkedin', label: 'LinkedIn', bagian: 'Detail kontak', jenis: 'url' },
    { kunci: 'instagram', label: 'Nama pengguna Instagram', bagian: 'Detail kontak' },
    { kunci: 'x', label: 'Nama pengguna X', bagian: 'Detail kontak' },
    { kunci: 'reddit', label: 'Nama pengguna Reddit', bagian: 'Detail kontak' },
  ],

  apikey: [
    { kunci: 'kunci', label: 'Kunci API', rahasia: true, panjang: true, wajib: true },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
  ],

  lisensi: [
    { kunci: 'lisensi', label: 'Lisensi key', wajib: true, panjang: true },
    { kunci: 'produk', label: 'Software' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
    { kunci: 'pemilik', label: 'Pemilik' },
  ],

  basisdata: [
    { kunci: 'mesin', label: 'Mesin', placeholder: 'MySQL / PostgreSQL / MongoDB' },
    { kunci: 'host', label: 'Host' },
    { kunci: 'port', label: 'Port', placeholder: '3306' },
    { kunci: 'nama_db', label: 'Nama basis data' },
    { kunci: 'pengguna', label: 'Pengguna' },
  ],

  server: [
    { kunci: 'host', label: 'Alamat / IP server', wajib: true },
    { kunci: 'port', label: 'Port SSH', placeholder: '22' },
    { kunci: 'sistem', label: 'Sistem operasi', placeholder: 'Ubuntu 24.04' },
    { kunci: 'pengguna', label: 'Pengguna' },
    { kunci: 'penyedia', label: 'Penyedia', placeholder: 'VPS / AWS / Hetzner' },
  ],

  ssh: [
    { kunci: 'host', label: 'Host', placeholder: '192.168.1.1' },
    { kunci: 'port', label: 'Port', placeholder: '22' },
    { kunci: 'pengguna', label: 'Pengguna' },
    { kunci: 'kunci_privat', label: 'Kunci privat', rahasia: true, panjang: true },
  ],

  wifi: [
    { kunci: 'ssid', label: 'Nama jaringan (SSID)', placeholder: 'WiFi-Rumah' },
    { kunci: 'keamanan', label: 'Keamanan', placeholder: 'WPA2 / WPA3' },
    { kunci: 'bssid', label: 'BSSID (opsional)', placeholder: 'aa:bb:cc:dd:ee:ff' },
  ],

  bank: [
    { kunci: 'nama_bank', label: 'Nama bank', wajib: true },
    { kunci: 'norek', label: 'No. rekening', wajib: true },
    { kunci: 'tipe', label: 'Tipe rekening', placeholder: 'Tabungan / Giro' },
  ],

  kartu: [
    { kunci: 'nama_kartu', label: 'Nama pada kartu' },
    { kunci: 'nomor', label: 'Nomor kartu', placeholder: '4111 1111 1111 1111' },
    { kunci: 'berlaku', label: 'Masa berlaku', placeholder: '09/28' },
    { kunci: 'cvv', label: 'CVV (kode keamanan)', rahasia: true },
  ],

  crypto: [
    { kunci: 'nama_dompet', label: 'Nama dompet' },
    { kunci: 'alamat', label: 'Alamat' },
    { kunci: 'jaringan', label: 'Jaringan', placeholder: 'Bitcoin / Ethereum / Solana' },
    { kunci: 'kunci_privat', label: 'Kunci pribadi', rahasia: true, panjang: true },
    { kunci: 'frasa', label: 'Frasa pemulihan (12/24 kata)', rahasia: true, panjang: true, seed: true },
  ],

  sim: [
    { kunci: 'nomor', label: 'Nomor SIM', wajib: true },
    { kunci: 'golongan', label: 'Golongan', placeholder: 'mis. B1' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date' },
    { kunci: 'penerbit', label: 'Penerbit', placeholder: 'Polres Jakarta Selatan' },
  ],

  medis: [
    { kunci: 'dokter', label: 'Dokter' },
    { kunci: 'klinik', label: 'Klinik / rumah sakit' },
    { kunci: 'gol_darah', label: 'Golongan darah' },
    { kunci: 'alergi', label: 'Alergi' },
    { kunci: 'nomor_rekam', label: 'Nomor rekam medis' },
  ],

  keanggotaan: [
    { kunci: 'organisasi', label: 'Organisasi / klub', wajib: true, placeholder: 'mis. Klub Lari Senayan' },
    { kunci: 'nomor', label: 'Nomor anggota' },
    { kunci: 'tingkat', label: 'Tingkat', placeholder: 'mis. Gold' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date' },
  ],

  paspor: [
    { kunci: 'nomor', label: 'Nomor paspor', wajib: true },
    { kunci: 'negara', label: 'Negara penerbit' },
    { kunci: 'terbit', label: 'Tanggal terbit', jenis: 'date' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date' },
  ],

  hadiah: [
    { kunci: 'program', label: 'Program', placeholder: 'mis. Stamp kopi' },
    { kunci: 'nomor', label: 'Nomor kartu / kode' },
    { kunci: 'poin', label: 'Poin terkumpul', jenis: 'number' },
    { kunci: 'berlaku', label: 'Berlaku sampai', jenis: 'date' },
  ],

  ssn: [
    { kunci: 'nomor', label: 'Nomor jaminan sosial', rahasia: true, wajib: true },
    { kunci: 'negara', label: 'Negara penerbit' },
  ],

  // ---------- kategori lama ----------
  kontak: [
    { kunci: 'nama_lengkap', label: 'Nama lengkap' },
    { kunci: 'telepon', label: 'Telepon', placeholder: '0812…' },
    { kunci: 'alamat', label: 'Alamat' },
  ],
  alamat: [
    { kunci: 'jalan', label: 'Jalan dan nomor' },
    { kunci: 'kota', label: 'Kota' },
    { kunci: 'provinsi', label: 'Provinsi' },
    { kunci: 'kode_pos', label: 'Kode pos' },
    { kunci: 'negara', label: 'Negara' },
  ],
  passkey: [],
  produk: [
    { kunci: 'lisensi', label: 'Lisensi key', panjang: true },
    { kunci: 'produk', label: 'Produk' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa' },
    { kunci: 'pemilik', label: 'Pemilik' },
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
