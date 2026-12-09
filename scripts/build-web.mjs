/**
 * Bangun antarmuka web SIMPUL dari mana pun perintah ini dijalankan.
 *
 * `beforeBuildCommand` di tauri.conf.json dulu ditulis `npm --prefix ../app
 * run build`. Itu benar saat dijalankan dari `src-tauri`, tetapi Gradle
 * Android menjalankan perintah yang sama dari akar repo — `../app` lalu
 * menunjuk ke folder di luar proyek dan npm gagal dengan ENOENT -4058.
 *
 * Skrip ini menentukan lokasinya sendiri, jadi direktori kerja tidak lagi
 * menentukan hasil.
 */
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const akar = dirname(dirname(fileURLToPath(import.meta.url)))
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'

/*
 * Larik argumen + shell hanya di Windows: npm di sana berupa `npm.cmd`, yang
 * tidak bisa dijalankan langsung oleh CreateProcess. Peringatan DEP0190 yang
 * muncul tidak berbahaya karena tidak ada argumen dari luar yang masuk.
 */
const hasil = spawnSync(npm, ['--prefix', join(akar, 'app'), 'run', 'build'], {
  stdio: 'inherit',
  cwd: akar,
  shell: process.platform === 'win32',
})

if (hasil.status !== 0) {
  console.error('Gagal membangun antarmuka web.')
  process.exit(hasil.status ?? 1)
}