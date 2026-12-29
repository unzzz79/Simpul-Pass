import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { invoke } from '@tauri-apps/api/core'
import App from './App'
import { PratinjauLampiran } from './komponen/PratinjauLampiran'
import '@fontsource-variable/inter/wght.css'
import './styles/tokens.css'
import './styles/app.css'
import './styles/kartu-up.css'
import './styles/pratinjau.css'
import './styles/pindai.css'

/*
 * Satu bundel dipakai dua jenis jendela.
 *
 * Jendela mana yang sedang memuat bundel ini ditentukan dengan bertanya ke
 * Rust (`info_pratinjau`): jendela pratinjau terdaftar di state sana, jendela
 * utama tidak. Cara ini dipilih setelah dua cara lain gagal — query string
 * dibuang `WebviewUrl::App`, dan `initialization_script` tidak terpasang pada
 * jendela yang dibuat saat aplikasi sudah berjalan.
 */
async function mulai() {
  let pratinjau = false
  try {
    const info = await invoke<{ id: string } | null>('info_pratinjau')
    pratinjau = Boolean(info)
  } catch {
    pratinjau = false
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>{pratinjau ? <PratinjauLampiran /> : <App />}</StrictMode>,
  )
}

void mulai()
