import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** hash commit dan waktu build, ditanam saat kompilasi supaya bisa dilihat di Setelan */
function stempel() {
  let commit = 'lokal'
  try {
    commit = execSync('git rev-parse --short HEAD', { cwd: '..' }).toString().trim()
  } catch {
    commit = 'lokal'
  }
  const waktu = new Date().toISOString()
  const versi = JSON.parse(readFileSync('package.json', 'utf8')).version as string
  return { commit, waktu, versi }
}

const info = stempel()

export default defineConfig({
  server: { port: 5178, strictPort: true },
  plugins: [react()],
  define: {
    __BUILD_COMMIT__: JSON.stringify(info.commit),
    __BUILD_WAKTU__: JSON.stringify(info.waktu),
    __APP_VERSI__: JSON.stringify(info.versi),
  },
})
