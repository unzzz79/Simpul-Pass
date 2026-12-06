#!/usr/bin/env node
/**
 * Penjaga bahasa: gagal bila ada kunci di lib/bahasa.ts yang tidak dipakai
 * komponen mana pun. Kunci mati pernah menumpuk 41 buah karena fitur dihapus
 * tetapi teksnya tertinggal; skrip ini mencegah hal itu terulang.
 *
 * Pemakaian: npm run cek:bahasa
 */
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const AKAR = new URL('../src/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

function berkas(dir) {
  const hasil = []
  for (const nama of readdirSync(dir)) {
    const jalur = join(dir, nama)
    const st = statSync(jalur)
    if (st.isDirectory()) hasil.push(...berkas(jalur))
    else if (/\.(ts|tsx)$/.test(nama) && nama !== 'bahasa.ts') hasil.push(jalur)
  }
  return hasil
}

const kode = berkas(AKAR).map((f) => readFileSync(f, 'utf8')).join('\n')
const bahasa = readFileSync(join(AKAR, 'lib/bahasa.ts'), 'utf8')

const kunci = [...bahasa.matchAll(/^ {2}'([^']+)': \[/gm)].map((m) => m[1])
const mati = kunci.filter((k) => !kode.includes(`'${k}'`))

// kunci dinamis (t(`...${}`)) tidak bisa dilacak statis; dilaporkan terpisah
const dinamis = [...kode.matchAll(/t\(`([^`]+)`/g)].map((m) => m[1])

console.log(`kunci bahasa : ${kunci.length}`)
console.log(`kunci mati   : ${mati.length}`)
if (dinamis.length) console.log(`kunci dinamis: ${dinamis.length} (tidak diperiksa)`)

if (mati.length) {
  for (const k of mati) console.log('  mati:', k)
  process.exit(1)
}