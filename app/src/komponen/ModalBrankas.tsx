import { useEffect, useRef, useState } from 'react'
import { IKON_BRANKAS, WARNA_BRANKAS } from '../lib/brankas-ikon'
import { Ikon, IKON } from './Ikon'

type Props = {
  /** nama brankas yang sudah ada, untuk menolak yang kembar */
  ada: string[]
  onBuat: (nama: string, ikon: string, warna: string) => Promise<boolean>
  onTutup: () => void
}

/**
 * Kartu "brankas baru": nama, 30 ikon siap pakai, 15 warna.
 * Bukan panel notifikasi — dibuka di tengah dengan latar meredup,
 * dan ditutup dengan animasi keluar.
 */
export function ModalBrankas({ ada, onBuat, onTutup }: Props) {
  const [nama, setNama] = useState('')
  const [ikon, setIkon] = useState('kerja')
  const [warna, setWarna] = useState('#1F4FD8')
  const [keluar, setKeluar] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const isian = useRef<HTMLInputElement>(null)

  useEffect(() => {
    isian.current?.focus()
  }, [])

  const tutup = () => {
    setKeluar(true)
    window.setTimeout(onTutup, 180)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') tutup()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const bersih = nama.trim()
  const kembar = ada.some((b) => b.toLowerCase() === bersih.toLowerCase())
  const terlaluPanjang = bersih.length > 40
  const siap = bersih.length > 0 && !kembar && !terlaluPanjang

  const Pilihan = IKON_BRANKAS.find((i) => i.id === ikon)!.ikon

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!siap || sibuk) return
    setSibuk(true)
    const jadi = await onBuat(bersih, ikon, warna)
    setSibuk(false)
    if (jadi) tutup()
  }

  return (
    <div className={'tirai-brankas ' + (keluar ? 'keluar' : 'masuk')} onMouseDown={tutup}>
      <form
        className={'kartu-brankas ' + (keluar ? 'keluar' : 'masuk')}
        onMouseDown={(e) => e.stopPropagation()}
        onSubmit={kirim}
      >
        <div className="kb-kepala">
          <div>
            <h3>Brankas baru</h3>
            <p className="label" style={{ margin: 0 }}>
              Wadah untuk mengelompokkan item. Nama bisa diubah nanti.
            </p>
          </div>
          <button className="btn-ikon" type="button" onClick={tutup} aria-label="Tutup">
            <Ikon ikon={IKON.silang} size={16} />
          </button>
        </div>

        <div className="kb-pratinjau">
          <span className="kb-lambang" style={{ background: warna + '1A', color: warna }}>
            <Pilihan size={20} strokeWidth={2} />
          </span>
          <div style={{ minWidth: 0 }}>
            <div className="kb-nama">{bersih || 'Brankas tanpa nama'}</div>
            <div className="label">{bersih ? 'Pratinjau tampilan di sidebar' : 'Isi nama di bawah'}</div>
          </div>
        </div>

        <label className="kb-label" htmlFor="nama-brankas">
          Nama brankas
        </label>
        <input
          id="nama-brankas"
          ref={isian}
          className="input"
          placeholder="mis. Kerja, Game, Keuangan"
          value={nama}
          maxLength={46}
          onChange={(e) => setNama(e.target.value)}
        />
        <div className="kb-bawah-isian">
          <span className={kembar || terlaluPanjang ? 'kb-galat' : 'label'}>
            {kembar
              ? 'Nama itu sudah dipakai brankas lain.'
              : terlaluPanjang
                ? 'Maksimal 40 karakter.'
                : 'Huruf besar dan kecil dianggap sama.'}
          </span>
          <span className="label">{bersih.length}/40</span>
        </div>

        <div className="kb-judul-bagian">
          <span>Ikon</span>
          <span className="label">{IKON_BRANKAS.length} pilihan</span>
        </div>
        <div className="kb-ikon">
          {IKON_BRANKAS.map((i) => {
            const Simbol = i.ikon
            const aktif = i.id === ikon
            return (
              <button
                key={i.id}
                type="button"
                className={'kb-ikon-item' + (aktif ? ' aktif' : '')}
                style={aktif ? { color: warna, borderColor: warna, background: warna + '14' } : undefined}
                title={i.nama}
                aria-label={i.nama}
                aria-pressed={aktif}
                onClick={() => setIkon(i.id)}
              >
                <Simbol size={17} strokeWidth={2} />
              </button>
            )
          })}
        </div>

        <div className="kb-judul-bagian">
          <span>Warna</span>
          <span className="label">{WARNA_BRANKAS.length} pilihan</span>
        </div>
        <div className="kb-warna">
          {WARNA_BRANKAS.map((w) => {
            const aktif = w.nilai === warna
            return (
              <button
                key={w.id}
                type="button"
                className={'kb-warna-item' + (aktif ? ' aktif' : '')}
                style={{ background: w.nilai, boxShadow: aktif ? `0 0 0 3px ${w.nilai}33` : undefined }}
                title={w.nama}
                aria-label={w.nama}
                aria-pressed={aktif}
                onClick={() => setWarna(w.nilai)}
              >
                {aktif && <Ikon ikon={IKON.centang} size={11} tebal={3} />}
              </button>
            )
          })}
        </div>

        <div className="kb-kaki">
          <button className="btn btn-sekunder" type="button" onClick={tutup}>
            Batal
          </button>
          <button className="btn btn-utama" type="submit" disabled={!siap || sibuk}>
            {sibuk ? 'Membuat…' : 'Buat brankas'}
          </button>
        </div>
      </form>
    </div>
  )
}