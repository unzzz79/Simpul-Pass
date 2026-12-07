import { useEffect, useState } from 'react'
import { Ikon, IKON } from './Ikon'
import * as jb from '../jembatan'
import { t } from '../lib/bahasa'

/**
 * Isi jendela pratinjau lampiran (jendela OS terpisah).
 *
 * Jendela ini dibuka Rust dengan `window.__SIMPUL_PRATINJAU__` (initialization
 * script). Query string tidak dipakai: `WebviewUrl::App` membuangnya.
 * Isi berkas TIDAK ikut di URL — komponen ini memanggil `bacaLampiran` sendiri,
 * jadi tidak ada sandi yang berpindah antar jendela lewat alamat.
 *
 * Jendela terpisah dipilih supaya pemakai bisa memindahkannya ke monitor lain
 * dan tetap terbuka sambil mengerjakan hal lain di jendela utama.
 */
export function PratinjauLampiran() {
  const [info, setInfo] = useState<{ id: string; nama: string; tipe: string } | null>(null)
  const [isi, setIsi] = useState<{ tipe: string; b64: string } | null>(null)
  const [galat, setGalat] = useState('')

  // lampiran mana yang dimaksud: ditanyakan ke Rust (state per jendela)
  useEffect(() => {
    void (async () => {
      try {
        const i = await jb.infoPratinjau()
        if (i) setInfo(i)
        else setGalat('lampiran tidak dikenal')
      } catch (e) {
        setGalat(String(e))
      }
    })()
  }, [])

  const id = info?.id ?? ''
  const nama = info?.nama ?? ''
  const tipe = info?.tipe ?? ''

  useEffect(() => {
    if (!id) return
    let batal = false
    void (async () => {
      try {
        const b64 = await jb.bacaLampiran(id)
        if (!batal) setIsi({ tipe, b64 })
      } catch (e) {
        if (!batal) setGalat(String(e))
      }
    })()
    return () => {
      batal = true
    }
  }, [id, tipe])

  const simpan = async () => {
    if (!isi) return
    try {
      await jb.simpanLampiran(nama || 'lampiran', isi.b64)
      setGalat(t('lampiran.tersimpan'))
    } catch (e) {
      setGalat(String(e))
    }
  }

  if (galat) {
    return <div className="pratinjau-pesan">{galat}</div>
  }

  if (!isi) {
    return <div className="pratinjau-pesan">{t('lampiran.memuat')}</div>
  }

  const src = `data:${isi.tipe || 'application/octet-stream'};base64,${isi.b64}`
  const gambar = (isi.tipe || '').startsWith('image/') || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(nama)
  const teks = (isi.tipe || '').startsWith('text/') || /\.(txt|md|json|log|csv|ini|ya?ml)$/i.test(nama)

  return (
    <div className="pratinjau-jendela">
      <header className="pratinjau-kepala">
        <span className="pratinjau-nama" title={nama}>
          {nama || 'lampiran'}
        </span>
        <button className="pratinjau-tombol" type="button" onClick={simpan}>
          <Ikon ikon={IKON.unduh} size={14} /> {t('lampiran.unduh')}
        </button>
      </header>
      <div className="pratinjau-isi">
        {gambar ? (
          <img className="pratinjau-gambar" src={src} alt={nama} />
        ) : teks ? (
          <pre className="pratinjau-teks">{keTeks(isi.b64).slice(0, 2_000_000)}</pre>
        ) : (
          <div className="pratinjau-pesan">
            Berkas jenis ini tidak bisa ditampilkan. Gunakan tombol Unduh.
          </div>
        )}
      </div>
    </div>
  )
}

/** base64 → teks UTF-8 */
function keTeks(b64: string): string {
  try {
    const biner = atob(b64)
    const bytes = new Uint8Array(biner.length)
    for (let i = 0; i < biner.length; i++) bytes[i] = biner.charCodeAt(i)
    return new TextDecoder('utf-8').decode(bytes)
  } catch {
    return ''
  }
}
