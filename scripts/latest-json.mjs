#!/usr/bin/env node
/**
 * Menyusun `latest.json` untuk pembaruan Tauri dari hasil bundle.
 *
 * Pemakaian (dari akar repo, setelah `tauri build` dengan
 * TAURI_SIGNING_PRIVATE_KEY + TAURI_SIGNING_PRIVATE_KEY_PASSWORD terpasang):
 *
 *   node scripts/latest-json.mjs
 *
 * Hasilnya `latest.json` di akar repo. Unggah berkas itu bersama
 * `SIMPUL Pass_<versi>_x64-setup.exe` dan `.sig`-nya ke GitHub Releases;
 * alamat endpoint di tauri.conf.json menunjuk ke
 * `/releases/latest/download/latest.json`.
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const akar = process.cwd()
const versi = JSON.parse(readFileSync(join(akar, 'src-tauri/tauri.conf.json'), 'utf8')).version
const folder = join(akar, 'target/release/bundle/nsis')

let berkas = []
try {
  berkas = readdirSync(folder)
} catch {
  console.error(`Folder bundle tidak ada: ${folder}\nJalankan tauri build dulu.`)
  process.exit(1)
}

/* Beberapa versi bisa tertinggal di folder; ambil yang versinya cocok. */
const exe = berkas.find((f) => f.endsWith('-setup.exe') && f.includes(`_${versi}_`))
if (!exe) {
  console.error('Installer NSIS tidak ditemukan di ' + folder)
  process.exit(1)
}
const sigPath = join(folder, exe + '.sig')
let tandaTangan
try {
  tandaTangan = readFileSync(sigPath, 'utf8').trim()
} catch {
  console.error(
    'Tanda tangan tidak ada: ' + sigPath + '\n' +
      'Build ulang dengan TAURI_SIGNING_PRIVATE_KEY dan ' +
      'TAURI_SIGNING_PRIVATE_KEY_PASSWORD terpasang, dan ' +
      'bundle.createUpdaterArtifacts = true.',
  )
  process.exit(1)
}

/* Nama berkas asli dipakai apa adanya (spasi jadi %20): GitHub menyimpan
 * nama unggahan persis, dan URL yang diubah tidak akan ditemukan. */
const nama = exe
const urlBerkas = encodeURIComponent(exe)
const isi = {
  version: versi,
  notes: `SIMPUL Pass ${versi}`,
  pub_date: new Date().toISOString(),
  platforms: {
    'windows-x86_64': {
      signature: tandaTangan,
      url: `https://github.com/unzzz79/Simpul-Pass/releases/download/v${versi}/${urlBerkas}`,
    },
  },
}
writeFileSync(join(akar, 'latest.json'), JSON.stringify(isi, null, 2) + '\n')
console.log(`latest.json ditulis untuk ${versi}: ${nama}`)
