import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Bundel jendela ekstensi.
 *
 * Isinya aplikasi yang SAMA (`src/App.tsx` + `styles/app.css`); bedanya hanya
 * titik masuk (`ekstensi.html`) yang memasang jembatan Tauri tiruan lebih dulu.
 * Hasil build ditaruh di `bridge/extension/aplikasi/` supaya bisa dimuat
 * sebagai halaman popup — ekstensi tidak boleh memuat skrip dari jaringan.
 *
 * `base: './'` wajib: halaman dibuka lewat `chrome-extension://`, bukan server.
 */
function stempel() {
  let commit = 'lokal'
  try {
    commit = execSync('git rev-parse --short HEAD', { cwd: '..' }).toString().trim()
  } catch {
    commit = 'lokal'
  }
  const versi = JSON.parse(readFileSync('package.json', 'utf8')).version as string
  return { commit, waktu: new Date().toISOString(), versi }
}

const info = stempel()

export default defineConfig({
  base: './',
  plugins: [react()],
  define: {
    __BUILD_COMMIT__: JSON.stringify(info.commit),
    __BUILD_WAKTU__: JSON.stringify(info.waktu),
    __APP_VERSI__: JSON.stringify(info.versi),
  },
  build: {
    outDir: '../bridge/extension/aplikasi',
    emptyOutDir: true,
    rollupOptions: {
      input: 'ekstensi.html',
    },
  },
})
