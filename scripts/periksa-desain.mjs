#!/usr/bin/env node
/**
 * Penjaga desain SIMPUL.
 *
 * Dua pemeriksaan:
 *   1. Warna yang ditulis langsung di app.css (harus lewat token).
 *   2. Kontras pasangan teks/latar di tokens.css minimal 4.5:1.
 *
 * Penjelasan lengkap: DESIGN.md
 */

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const akar = join(dirname(fileURLToPath(import.meta.url)), '..')
const baca = (p) => readFileSync(join(akar, p), 'utf8')

const tokensCss = baca('app/src/styles/tokens.css')
const appCss = baca('app/src/styles/app.css')

/* ---------- 1. warna langsung ---------- */

// sengaja dibiarkan: warna khas sistem atau satu kali pakai yang sudah
// dijelaskan di DESIGN.md bagian "Pengecualian"
const DIBOLEHKAN = [
  '#ff5f57', // titik jendela (merah)
  '#febc2e', // titik jendela (kuning)
  '#28c840', // titik jendela (hijau)
  '#f0c9c9', // tepi dalam kartu bahaya, tema terang
  '#5b2b2b', // tepi dalam kartu bahaya, tema gelap
  '#b42318', // syarat sandi belum lulus
  '#cbd5e1', // garis bantu di layar monitor
  '#000', // garis tepi tipis pada beberapa elemen kecil
  '#000000',
  'transparent',
]

const temuan = []
for (const [baris, isi] of appCss.split('\n').entries()) {
  for (const m of isi.matchAll(/#[0-9a-fA-F]{3,8}\b/g)) {
    if (DIBOLEHKAN.includes(m[0].toLowerCase())) continue
    temuan.push(`app.css:${baris + 1}  warna langsung ${m[0]} → pakai token`)
  }
}

/* ---------- 2. kontras ---------- */

const luminansi = (hex) => {
  const h = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
  const f = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
}

const kontras = (a, b) => {
  const [la, lb] = [luminansi(a), luminansi(b)]
  const [hi, lo] = [Math.max(la, lb), Math.min(la, lb)]
  return (hi + 0.05) / (lo + 0.05)
}

const ambilToken = (blok) => {
  const peta = {}
  for (const m of blok.matchAll(/(--[a-z0-9-]+):\s*(#[0-9a-fA-F]{3,8});/g)) peta[m[1]] = m[2]
  return peta
}

const terang = ambilToken(tokensCss.split(":root[data-tema='gelap']")[0])
const gelap = ambilToken(tokensCss.split(":root[data-tema='gelap']")[1] ?? '')

const PASANGAN = [
  ['--teks', '--surface'],
  ['--teks-2', '--surface'],
  ['--teks-3', '--surface'],
  ['--teks', '--latar'],
  ['--teks-2', '--latar'],
]

const laporan = []
for (const [nama, peta] of [['terang', terang], ['gelap', gelap]]) {
  for (const [teks, latar] of PASANGAN) {
    if (!peta[teks] || !peta[latar]) continue
    const nilai = kontras(peta[teks], peta[latar])
    if (nilai < 4.5) {
      temuan.push(`${nama}: ${teks} di atas ${latar} hanya ${nilai.toFixed(2)}:1 (minimal 4.5)`)
    }
    laporan.push(`${nama.padEnd(6)} ${teks.padEnd(9)} ${nilai.toFixed(2)}:1`)
  }
}

/* ---------- 3. urutan hierarki teks ---------- */

for (const [nama, peta] of [['terang', terang], ['gelap', gelap]]) {
  const t2 = peta['--teks-2'] ? kontras(peta['--teks-2'], peta['--surface']) : null
  const t3 = peta['--teks-3'] ? kontras(peta['--teks-3'], peta['--surface']) : null
  if (t2 && t3 && t2 < t3) {
    temuan.push(`${nama}: --teks-2 (${t2.toFixed(2)}:1) lebih redup dari --teks-3 (${t3.toFixed(2)}:1)`)
  }
}

console.log('kontras:')
for (const baris of laporan) console.log('  ' + baris)

if (temuan.length) {
  console.error('\ntemuan:')
  for (const t of temuan) console.error('  ✗ ' + t)
  process.exit(1)
}

console.log('\nDesain lolos pemeriksaan.')