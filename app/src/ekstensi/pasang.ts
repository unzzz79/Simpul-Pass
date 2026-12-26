/**
 * Dipasang paling awal oleh `mulai.tsx`.
 *
 * Modul ini harus dievaluasi SEBELUM `../App`, karena `jembatan.ts` memutuskan
 * `DI_TAURI` saat modulnya dimuat. Urutan impor di `mulai.tsx` menentukan ini:
 * `import './pasang'` ditaruh lebih dulu.
 */
import { pasangJembatan } from './jembatan'

pasangJembatan()
