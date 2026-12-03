export type Medan = {
  kunci: string
  label: string
  /** nilai disamarkan di panel detail */
  rahasia?: boolean
  /** isian panjang (kunci privat, frasa seed) memakai kotak teks multi-baris */
  panjang?: boolean
  /** frasa pemulihan: selalu tersembunyi di panel detail, perlu konfirmasi */
  seed?: boolean
  placeholder?: string
}

/**
 * Isian khusus per jenis item. Kredensial umum (nama pengguna, kata sandi,
 * situs web, 2FA, catatan) dipakai semua jenis; daftar ini menambah yang khas
 * seperti SSID untuk WiFi atau nomor kartu.
 */
export const MEDAN: Record<string, Medan[]> = {
  login: [],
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
  kartu: [
    { kunci: 'nomor', label: 'Nomor kartu', placeholder: '4111 1111 1111 1111' },
    { kunci: 'atas_nama', label: 'Nama pada kartu' },
    { kunci: 'kedaluwarsa', label: 'Masa berlaku', placeholder: '09/28' },
    { kunci: 'cvv', label: 'CVV', rahasia: true },
    { kunci: 'pin', label: 'PIN', rahasia: true },
  ],
  bank: [
    { kunci: 'bank', label: 'Bank' },
    { kunci: 'nomor', label: 'Nomor rekening' },
    { kunci: 'atas_nama', label: 'Atas nama' },
    { kunci: 'cabang', label: 'Cabang' },
    { kunci: 'swift', label: 'Kode SWIFT' },
  ],
  identitas: [
    { kunci: 'jenis', label: 'Jenis', placeholder: 'KTP / SIM / Paspor' },
    { kunci: 'nomor', label: 'Nomor' },
    { kunci: 'berlaku', label: 'Berlaku sampai' },
  ],
  crypto: [
    { kunci: 'jaringan', label: 'Jaringan', placeholder: 'Bitcoin / Ethereum' },
    { kunci: 'alamat', label: 'Alamat wallet' },
    { kunci: 'frasa', label: 'Frasa pemulihan', rahasia: true, panjang: true, seed: true },
  ],
  ssh: [
    { kunci: 'host', label: 'Host', placeholder: '192.168.1.1' },
    { kunci: 'port', label: 'Port', placeholder: '22' },
    { kunci: 'pengguna', label: 'Pengguna' },
    { kunci: 'kunci_privat', label: 'Kunci privat', rahasia: true, panjang: true },
  ],
  apikey: [
    { kunci: 'layanan', label: 'Layanan', placeholder: 'GitHub' },
    { kunci: 'kunci', label: 'Kunci API', rahasia: true },
    { kunci: 'lingkup', label: 'Lingkup izin' },
    { kunci: 'kedaluwarsa', label: 'Kedaluwarsa' },
  ],
  medis: [
    { kunci: 'dokter', label: 'Dokter' },
    { kunci: 'klinik', label: 'Klinik / rumah sakit' },
    { kunci: 'gol_darah', label: 'Golongan darah' },
    { kunci: 'alergi', label: 'Alergi' },
    { kunci: 'nomor_rekam', label: 'Nomor rekam medis' },
  ],
  lisensi: [
    { kunci: 'produk', label: 'Produk' },
    { kunci: 'kunci_lisensi', label: 'Kunci lisensi', rahasia: true },
    { kunci: 'kursi', label: 'Jumlah kursi' },
    { kunci: 'kedaluwarsa', label: 'Kedaluwarsa' },
  ],
  passkey: [
    { kunci: 'akun', label: 'Akun' },
    { kunci: 'perangkat', label: 'Perangkat', placeholder: 'Laptop / ponsel' },
  ],
}

export const medanKategori = (id: string): Medan[] => MEDAN[id] ?? []

/** Isian umum yang relevan per kategori. Di luar daftar ini tidak ditampilkan. */
const UMUM: Record<string, string[]> = {
  login: ['pengguna', 'sandi', 'situs', 'seed'],
  wifi: ['sandi'],
  kontak: ['pengguna'],
  alamat: [],
  kartu: [],
  bank: [],
  identitas: [],
  crypto: ['sandi'],
  ssh: ['pengguna', 'sandi'],
  apikey: ['pengguna', 'sandi'],
  medis: [],
  lisensi: ['sandi'],
  passkey: ['pengguna', 'situs'],
}

export const medanUmum = (kategori: string) =>
  new Set(UMUM[kategori] ?? ['pengguna', 'sandi', 'situs', 'seed'])
