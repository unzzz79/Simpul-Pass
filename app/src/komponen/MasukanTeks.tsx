import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  judul: string
  nilaiAwal?: string
  onSimpan: (nilai: string) => Promise<void> | void
  onTutup: () => void
}

/**
 * Kartu masukan teks bergaya SIMPUL — pengganti `window.prompt`.
 *
 * `window.prompt` menampilkan dialog bawaan peramban (judulnya bahkan
 * "tauri.localhost says"), yang tidak mengikuti tema, tidak bisa digayakan,
 * dan di jendela Tauri terlihat seperti galat sistem, bukan bagian aplikasi.
 *
 * Bentuknya sama dengan `Konfirmasi` dan memakai portal ke body: `.halaman`
 * memakai animasi yang menyisakan `transform`, dan `position: fixed` di dalam
 * elemen ber-transform akan menempel ke elemen itu, bukan ke layar.
 */
export function MasukanTeks({ judul, nilaiAwal = '', onSimpan, onTutup }: Props) {
  const [nilai, setNilai] = useState(nilaiAwal)
  const [keluar, setKeluar] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const kotak = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // fokus setelah animasi masuk, supaya kursor tidak melompat
    const t = window.setTimeout(() => kotak.current?.focus(), 190)
    return () => window.clearTimeout(t)
  }, [])

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 160)
  }

  const simpan = async () => {
    const bersih = nilai.trim()
    if (!bersih || sibuk) return
    setSibuk(true)
    await onSimpan(bersih)
    setSibuk(false)
    tutup()
  }

  return createPortal(
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <div
        className={'kartu-konfirmasi ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={judul}
      >
        <div className="kk-kepala">
          <span className="kk-lambang">
            <Ikon ikon={IKON.tag} size={18} />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3>{judul}</h3>
            <input
              ref={kotak}
              className="input"
              style={{ marginTop: 10 }}
              value={nilai}
              maxLength={40}
              onChange={(e) => setNilai(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void simpan()
                if (e.key === 'Escape') tutup()
              }}
            />
          </div>
        </div>

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            {t('umum.batal')}
          </button>
          <button
            className="btn btn-utama"
            type="button"
            disabled={sibuk || !nilai.trim()}
            onClick={() => void simpan()}
          >
            {t('umum.simpan')}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}