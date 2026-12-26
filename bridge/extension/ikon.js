/**
 * Ikon kategori & ikon field untuk popup ekstensi.
 *
 * Digenerate dari `lucide-react` milik aplikasi (app/node_modules) supaya
 * bentuknya persis sama dengan jendela desktop. Popup ekstensi tidak punya
 * bundler, jadi jalur SVG-nya disalin mentah ke sini dan dipasang sebagai
 * variabel global (popup.js adalah skrip biasa, bukan modul).
 *
 * Jangan sunting dengan tangan — generate ulang dari `data/kategori.ts` dan
 * `komponen/Ikon.tsx` kalau aplikasi berganti ikon.
 */
;(function () {
  /** kategori: id -> { nama, warna, latar, svg } */
  const KATEGORI = {
    login: { nama: 'Login', warna: '#2563EB', latar: '#EFF6FF', svg: "<circle cx='12' cy='16' r='1'/><rect x='3' y='10' width='18' height='12' rx='2'/><path d='M7 10V7a5 5 0 0 1 10 0v3'/>" },
    catatan: { nama: 'Catatan', warna: '#64748B', latar: '#E2E8F0', svg: "<path d='M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z'/><path d='M15 3v5a1 1 0 0 0 1 1h5'/>" },
    identitas: { nama: 'Identitas', warna: '#4F46E5', latar: '#E0E7FF', svg: "<path d='M13 19a4 4 0 00-8 0'/><path d='M16 10h2'/><path d='M16 14h2'/><circle cx='9' cy='12' r='3'/><rect x='2' y='5' width='20' height='14' rx='2'/>" },
    katasandi: { nama: 'Kata sandi', warna: '#0891B2', latar: '#CFFAFE', svg: "<path d='M12 5v14'/><path d='m18.065 8.496-12.125 7'/><path d='m5.94 8.504 12.125 7'/>" },
    apikey: { nama: 'API Key', warna: '#9333EA', latar: '#F3E8FF', svg: "<path d='M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z'/><circle cx='16.5' cy='7.5' r='.5' fill='currentColor'/>" },
    lisensi: { nama: 'Software lisensi', warna: '#0D9488', latar: '#CCFBF1', svg: "<path d='M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z'/><path d='m16 9-5.5 5.5L8 12'/>" },
    basisdata: { nama: 'Basis data', warna: '#4F46E5', latar: '#E0E7FF', svg: "<ellipse cx='12' cy='5' rx='9' ry='3'/><path d='M3 5V19A9 3 0 0 0 21 19V5'/><path d='M3 12A9 3 0 0 0 21 12'/>" },
    server: { nama: 'Server', warna: '#475569', latar: '#E2E8F0', svg: "<rect width='20' height='8' x='2' y='2' rx='2' ry='2'/><rect width='20' height='8' x='2' y='14' rx='2' ry='2'/><line x1='6' x2='6.01' y1='6' y2='6'/><line x1='6' x2='6.01' y1='18' y2='18'/>" },
    ssh: { nama: 'Kunci SSH', warna: '#B91C1C', latar: '#FEE2E2', svg: "<path d='M12 19h8'/><path d='m4 17 6-6-6-6'/>" },
    wifi: { nama: 'WiFi', warna: '#0D9488', latar: '#CCFBF1', svg: "<path d='M12 20h.01'/><path d='M2 8.82a15 15 0 0 1 20 0'/><path d='M5 12.859a10 10 0 0 1 14 0'/><path d='M8.5 16.429a5 5 0 0 1 7 0'/>" },
    bank: { nama: 'Akun bank', warna: '#059669', latar: '#D1FAE5', svg: "<path d='M10 18v-7'/><path d='M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z'/><path d='M14 18v-7'/><path d='M18 18v-7'/><path d='M3 22h18'/><path d='M6 18v-7'/>" },
    kartu: { nama: 'Kartu kredit', warna: '#7C3AED', latar: '#EDE9FE', svg: "<rect width='20' height='14' x='2' y='5' rx='2'/><line x1='2' x2='22' y1='10' y2='10'/><path d='M6 14h2'/>" },
    crypto: { nama: 'Wallet crypto', warna: '#EA580C', latar: '#FFEDD5', svg: "<path d='M11.767 19.089c4.924.868 6.14-6.025 1.216-6.894m-1.216 6.894L5.86 18.047m5.908 1.042-.347 1.97m1.563-8.864c4.924.869 6.14-6.025 1.215-6.893m-1.215 6.893-3.94-.694m5.155-6.2L8.29 4.26m5.908 1.042.348-1.97M7.48 20.364l3.126-17.727'/>" },
    sim: { nama: 'Surat izin mengemudi', warna: '#0284C7', latar: '#E0F2FE', svg: "<path d='M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2'/><circle cx='7' cy='17' r='2'/><path d='M9 17h6'/><circle cx='17' cy='17' r='2'/>" },
    medis: { nama: 'Rekam medis', warna: '#DC2626', latar: '#FEE2E2', svg: "<path d='M11 2v2'/><path d='M5 2v2'/><path d='M5 3H4a2 2 0 0 0-2 2v4a6 6 0 0 0 12 0V5a2 2 0 0 0-2-2h-1'/><path d='M8 15a6 6 0 0 0 12 0v-3'/><circle cx='20' cy='10' r='2'/>" },
    keanggotaan: { nama: 'Keanggotaan', warna: '#DB2777', latar: '#FCE7F3', svg: "<path d='M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z'/><path d='M13 5v2'/><path d='M13 17v2'/><path d='M13 11v2'/>" },
    paspor: { nama: 'Paspor', warna: '#1D4ED8', latar: '#DBEAFE', svg: "<path d='M12 5v16'/><path d='M20.001 19A2 2 0 0022 17V5a2 2 0 00-1.999-2L16 3.002A5 5 0 0012 5a5 5 0 00-4-2H4a2 2 0 00-2 2v12a2 2 0 001.999 2H8a5 5 0 014 2 5 5 0 014-2z'/>" },
    hadiah: { nama: 'Program hadiah', warna: '#D97706', latar: '#FEF3C7', svg: "<path d='M12 7v14'/><path d='M20 11v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8'/><path d='M7.5 7a1 1 0 0 1 0-5A4.8 8 0 0 1 12 7a4.8 8 0 0 1 4.5-5 1 1 0 0 1 0 5'/><rect x='3' y='7' width='18' height='4' rx='1'/>" },
    ssn: { nama: 'Nomor jaminan sosial', warna: '#7C3AED', latar: '#EDE9FE', svg: "<line x1='4' x2='20' y1='9' y2='9'/><line x1='4' x2='20' y1='15' y2='15'/><line x1='10' x2='8' y1='3' y2='21'/><line x1='16' x2='14' y1='3' y2='21'/>" },
    kontak: { nama: 'Kontak', warna: '#DB2777', latar: '#FCE7F3', svg: "<path d='M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2'/><path d='M16 3.128a4 4 0 0 1 0 7.744'/><path d='M22 21v-2a4 4 0 0 0-3-3.87'/><circle cx='9' cy='7' r='4'/>" },
  }

  /** ikon kecil di baris field panel rincian (sumber: komponen/Ikon.tsx) */
  const IKON = {
    surat: "<path d='m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7'/><rect x='2' y='4' width='20' height='16' rx='2'/>",
    kunciKecil: "<path d='M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z'/><circle cx='16.5' cy='7.5' r='.5' fill='currentColor'/>",
    sandi: "<path d='M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'/><circle cx='12' cy='12' r='3'/>",
    salin: "<rect width='14' height='14' x='8' y='8' rx='2' ry='2'/><path d='M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2'/>",
    mata: "<path d='M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'/><circle cx='12' cy='12' r='3'/>",
    mataTutup: "<path d='M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49'/><path d='M14.084 14.158a3 3 0 0 1-4.242-4.242'/><path d='M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143'/><path d='m2 2 20 20'/>",
    dunia: "<circle cx='12' cy='12' r='10'/><path d='M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20'/><path d='M2 12h20'/>",
    tag: "<path d='M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z'/><circle cx='7.5' cy='7.5' r='.5' fill='currentColor'/>",
    catatan: "<path d='M21 9a2.4 2.4 0 0 0-.706-1.706l-3.588-3.588A2.4 2.4 0 0 0 15 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2z'/><path d='M15 3v5a1 1 0 0 0 1 1h5'/>",
    brankas: "<rect width='20' height='5' x='2' y='3' rx='1'/><path d='M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8'/><path d='M10 12h4'/>",
    jam: "<line x1='10' x2='14' y1='2' y2='2'/><line x1='12' x2='15' y1='14' y2='11'/><circle cx='12' cy='14' r='8'/>",
    perisai: "<path d='M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'/><path d='m9 12 2 2 4-4'/>",
    kalender: "<path d='M16 18h6'/><path d='M16 2v3'/><path d='M19 15v6'/><path d='M21 11.5V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h8.3'/><path d='M3 9h18'/><path d='M8 2v3'/>",
    tautan: "<path d='M9 17H7A5 5 0 0 1 7 7h2'/><path d='M15 7h2a5 5 0 1 1 0 10h-2'/><line x1='8' x2='16' y1='12' y2='12'/>",
  }

  const KEPALA =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" ' +
    'stroke-linecap="round" stroke-linejoin="round" '

  function bungkus(jalur, ukuran) {
    return KEPALA + `width="${ukuran}" height="${ukuran}">${jalur}</svg>`
  }

  /** SVG kategori siap tempel. Kategori tak dikenal jatuh ke Login. */
  function svgKategori(id, ukuran) {
    const k = KATEGORI[id] || KATEGORI.login
    return bungkus(k.svg, ukuran || 18)
  }

  function svgIkon(nama, ukuran) {
    const jalur = IKON[nama]
    return jalur ? bungkus(jalur, ukuran || 17) : ''
  }

  /** nama + warna kategori, untuk pil dan tile */
  function rupaKategori(id) {
    return KATEGORI[id] || KATEGORI.login
  }

  window.SIMPUL_IKON = { KATEGORI, IKON, svgKategori, svgIkon, rupaKategori }
})()
