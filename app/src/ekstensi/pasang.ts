/**
 * Dipasang paling awal oleh `mulai.tsx`.
 *
 * Modul ini harus dievaluasi SEBELUM `../App`, karena `jembatan.ts` memutuskan
 * `DI_TAURI` saat modulnya dimuat. Urutan impor di `mulai.tsx` menentukan ini:
 * `import './pasang'` ditaruh lebih dulu.
 */
import { pasangJembatan } from './jembatan'

pasangJembatan()

/*
 * Tema dipasang sebelum React menggambar (26 Des 2026).
 *
 * `useTema` menulis `data-tema` di efek pertama — artinya popup sempat
 * menggambar satu bingkai dengan tema terang sebelum berubah ke gelap. Di
 * jendela desktop itu tidak terlihat (splash 600 ms menutupinya); di popup
 * yang dibuka-tutup cepat, kedipan terang-gelap itulah yang mengganggu.
 * Menulisnya di sini membuat bingkai pertama sudah bertema benar.
 */
try {
  const pilihan = localStorage.getItem('simpul-tema') ?? 'sistem'
  const gelapSistem = window.matchMedia?.('(prefers-color-scheme: dark)').matches
  document.documentElement.dataset.tema =
    pilihan === 'sistem' ? (gelapSistem ? 'gelap' : 'terang') : pilihan
} catch {
  document.documentElement.dataset.tema = 'terang'
}
