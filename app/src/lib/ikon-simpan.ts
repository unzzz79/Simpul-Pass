/**
 * Simpan thumbnail ikon domain supaya popup tidak menarik 173 favicon
 * setiap kali dibuka (permintaan Kaka, 26 Des 2026).
 *
 * Cara kerjanya:
 *   · popularan pertama: baca satu peta `domain -> data URL` dari
 *     `chrome.storage.local` (satu permintaan, bukan 173);
 *   · ikon yang belum ada tetap memakai URL domain langsung (perilaku lama),
 *     lalu diunduh di waktu senggang dan disimpan;
 *   · ikon yang gagal diingat sebagai `''` supaya tidak dicoba lagi.
 *
 * Yang tidak dilakukan: memaksa unduh 271 ikon sekaligus di awal. Itu justru
 * membalik masalahnya — popup dibuka = 271 permintaan. Unduhan hanya jalan
 * untuk domain yang benar-benar tampil, maksimal beberapa per putaran.
 *
 * Batas 32 KB per ikon: favicon besar (beberapa situs menyajikan PNG 512px)
 * tidak sepadan disimpan; lebih baik tetap pakai URL-nya.
 */
import { DI_EKSTENSI } from '../jembatan'

const KUNCI = 'ikon-domain'
const BATAS_BYTE = 32 * 1024
const BATAS_ENTRI = 400
const MAKS_SEKALI = 6

let peta: Record<string, string> | null = null
let memuat: Promise<void> | null = null
let antre: string[] = []
let jalan = false

function adaStore(): boolean {
  return (
    DI_EKSTENSI &&
    typeof chrome !== 'undefined' &&
    !!chrome.storage?.local
  )
}

function baca(): Promise<void> {
  if (!adaStore()) return Promise.resolve()
  if (memuat) return memuat
  memuat = chrome.storage.local.get(KUNCI).then((h) => {
    peta = (h[KUNCI] as Record<string, string>) ?? {}
  })
  return memuat
}

/** dipanggil sekali saat popup lahir; tidak menahan render */
export function siapkanIkon(): void {
  void baca()
}

export function ikonTersimpan(domain: string): string | null {
  return peta?.[domain] ?? null
}

/** catat domain yang perlu diunduh; dijalankan santai di latar */
export function simpanIkon(domain: string): void {
  if (!adaStore()) return
  /* Jangan menunggu `peta` siap: saat popup baru lahir, 271 baris dirender
     sebelum peta selesai dimuat. Versi pertama menolak di sini, jadi hanya
     satu domain yang terunduh (terukur: 1 entri setelah 15 detik). Sekarang
     domain tetap masuk antre; `putaran()` yang menunggu pembacaan peta. */
  if (peta && domain in peta) return
  if (antre.includes(domain)) return
  antre.push(domain)
  void putaran()
}

async function putaran(): Promise<void> {
  if (jalan) return
  jalan = true
  try {
    if (!peta) await baca()
    while (antre.length) {
      const bets = antre.splice(0, MAKS_SEKALI)
      await Promise.all(bets.map(unduh))
      if (peta) {
        /* batasi ukuran peta: buang entri tertua kalau kebanyakan */
        const kunci = Object.keys(peta)
        if (kunci.length > BATAS_ENTRI) {
          for (const k of kunci.slice(0, kunci.length - BATAS_ENTRI)) delete peta[k]
        }
        await chrome.storage.local.set({ [KUNCI]: peta })
      }
    }
  } finally {
    jalan = false
  }
}

async function unduh(domain: string): Promise<void> {
  if (!peta || domain in peta) return
  try {
    const r = await fetch(`https://${domain}/favicon.ico`, { cache: 'force-cache' })
    if (!r.ok) throw new Error(String(r.status))
    const blob = await r.blob()
    if (blob.size > BATAS_BYTE) throw new Error('terlalu besar')
    const data = await new Promise<string>((selesai, gagal) => {
      const fr = new FileReader()
      fr.onload = () => selesai(String(fr.result))
      fr.onerror = () => gagal(fr.error)
      fr.readAsDataURL(blob)
    })
    peta[domain] = data
  } catch {
    /* gagal: simpan penanda kosong supaya tidak dicoba lagi tiap buka */
    peta[domain] = ''
  }
}
