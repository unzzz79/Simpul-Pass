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
  jenis?: 'text' | 'date' | 'email' | 'tel' | 'url'
  placeholder?: string
}

/**
 * Isian khas per kategori, sesuai daftar Kaka 3 Des 2026.
 *
 * Kredensial umum (email, sandi, domain, 2FA) tetap memakai kolom inti supaya
 * tombol salin dan kode 2FA bekerja; daftar ini menambah sisanya.
 */
export const MEDAN: Record<string, Medan[]> = {
  login: [
    { kunci: 'pengguna', label: 'Username', placeholder: 'boleh dikosongkan' },
  ],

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

    { kunci: 'ssn', label: 'Nomor jaminan sosial', bagian: 'Detail kontak', rahasia: true },
    { kunci: 'sim', label: 'Nomor SIM', bagian: 'Detail kontak' },
    { kunci: 'paspor', label: 'Nomor paspor', bagian: 'Detail kontak' },
    { kunci: 'situs', label: 'Situs web', bagian: 'Detail kontak', jenis: 'url' },
    { kunci: 'linkedin', label: 'LinkedIn', bagian: 'Detail kontak', jenis: 'url' },
    { kunci: 'instagram', label: 'Nama pengguna Instagram', bagian: 'Detail kontak' },
    { kunci: 'x', label: 'Nama pengguna X', bagian: 'Detail kontak' },
    { kunci: 'reddit', label: 'Nama pengguna Reddit', bagian: 'Detail kontak' },
  ],

  catatan: [],

  kartu: [
    { kunci: 'nama_kartu', label: 'Nama pada kartu' },
    { kunci: 'nomor', label: 'Nomor kartu', placeholder: '4111 1111 1111 1111' },
    { kunci: 'berlaku', label: 'Masa berlaku', placeholder: '09/28' },
    { kunci: 'cvv', label: 'CVV (kode keamanan)', rahasia: true },
  ],

  apikey: [
    { kunci: 'kunci', label: 'Kunci API', rahasia: true, panjang: true, wajib: true },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
  ],

  bank: [
    { kunci: 'nama_bank', label: 'Nama bank', wajib: true },
    { kunci: 'norek', label: 'No. rekening', wajib: true },
    { kunci: 'tipe', label: 'Tipe rekening', placeholder: 'Tabungan / Giro' },
  ],

  crypto: [
    { kunci: 'nama_dompet', label: 'Nama dompet' },
    { kunci: 'alamat', label: 'Alamat' },
    { kunci: 'jaringan', label: 'Jaringan', placeholder: 'Bitcoin / Ethereum / Solana' },
    { kunci: 'kunci_privat', label: 'Kunci pribadi', rahasia: true, panjang: true },
    { kunci: 'frasa', label: 'Frasa pemulihan (12/24 kata)', rahasia: true, panjang: true, seed: true },
  ],

  produk: [
    { kunci: 'lisensi', label: 'Lisensi key', wajib: true, panjang: true },
    { kunci: 'produk', label: 'Produk' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa', jenis: 'date' },
    { kunci: 'pemilik', label: 'Pemilik' },
  ],

  // --- kategori lama, susunan lama dipertahankan ---
  wifi: [
    { kunci: 'ssid', label: 'Nama jaringan (SSID)', placeholder: 'WiFi-Rumah' },
    { kunci: 'keamanan', label: 'Keamanan', placeholder: 'WPA2 / WPA3' },
    { kunci: 'bssid', label: 'BSSID (opsional)', placeholder: 'aa:bb:cc:dd:ee:ff' },
  ],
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
  ssh: [
    { kunci: 'host', label: 'Host', placeholder: '192.168.1.1' },
    { kunci: 'port', label: 'Port', placeholder: '22' },
    { kunci: 'pengguna', label: 'Pengguna' },
    { kunci: 'kunci_privat', label: 'Kunci privat', rahasia: true, panjang: true },
  ],
  medis: [
    { kunci: 'dokter', label: 'Dokter' },
    { kunci: 'klinik', label: 'Klinik / rumah sakit' },
    { kunci: 'gol_darah', label: 'Golongan darah' },
    { kunci: 'alergi', label: 'Alergi' },
    { kunci: 'nomor_rekam', label: 'Nomor rekam medis' },
  ],
  lisensi: [
    { kunci: 'lisensi', label: 'Lisensi key', panjang: true },
    { kunci: 'produk', label: 'Produk' },
    { kunci: 'kedaluwarsa', label: 'Kadaluarsa' },
    { kunci: 'pemilik', label: 'Pemilik' },
  ],
  passkey: [],
}

export const medanKategori = (kategori: string): Medan[] => MEDAN[kategori] ?? []

/**
 * Kolom inti yang ditampilkan per kategori: email, sandi, domain, 2FA.
 * Kategori yang tidak butuh sandi tidak dipaksa mengisinya.
 */
const UMUM: Record<string, string[]> = {
  login: ['email', 'sandi', 'domain', 'totp'],
  bank: ['email', 'sandi'],
  crypto: ['totp'],
  wifi: ['sandi'],
  kontak: ['pengguna'],
  ssh: ['pengguna', 'sandi'],
  apikey: ['pengguna', 'sandi'],
  lisensi: ['sandi'],
  passkey: ['pengguna', 'domain'],
}

export const medanUmum = (kategori: string) => new Set(UMUM[kategori] ?? [])
