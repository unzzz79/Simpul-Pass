import { useEffect, useRef, useState } from 'react'
import { IKON_BRANKAS, WARNA_BRANKAS, warnaTeks } from '../lib/brankas-ikon'
import { Ikon, IKON } from './Ikon'

type Props = {
  /** 'baru' = buat, 'ubah' = ganti nama/ikon/warna atau hapus */
  mode: 'baru' | 'ubah'
  /** nama brankas lain yang sudah ada, untuk menolak yang kembar */
  ada: string[]
  awal?: { nama: string; ikon: string; warna: string }
  /** jumlah item di brankas ini — dipakai sebelum menghapus */
  jumlahItem?: number
  onSimpan: (nama: string, ikon: string, warna: string) => Promise<boolean>
  onHapus?: () => Promise<boolean>
  onTutup: () => void
}

/**
 * Kartu brankas: dipakai untuk membuat dan mengubah.
 * Isi: nama, 30 ikon, 30 warna (dua baris), dan hapus untuk mode ubah.
 */
export function ModalBrankas({
  mode,
  ada,
  awal,
  jumlahItem = 0,
  onSimpan,
  onHapus,
  onTutup,
}: Props) {
  const [nama, setNama] = useState(awal?.nama ?? '')
  const [ikon, setIkon] = useState(awal?.ikon ?? 'kerja')
  const [warna, setWarna] = useState(awal?.warna ?? '#1F4FD8')
  const [keluar, setKeluar] = useState(false)
  const [sibuk, setSibuk] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)
  const isian = useRef<HTMLInputElement>(null)

  useEffect(() => {
    isian.current?.focus()
    isian.current?.setSelectionRange(nama.length, nama.length)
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

  const berubah =
    mode === 'baru' ||
    bersih !== (awal?.nama ?? '') ||
    ikon !== (awal?.ikon ?? 'kerja') ||
    warna !== (awal?.warna ?? '#1F4FD8')

  const Pilihan = IKON_BRANKAS.find((i) => i.id === ikon)!.ikon

  const kirim = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!siap || sibuk) return
    setSibuk(true)
    const jadi = await onSimpan(bersih, ikon, warna)
    setSibuk(false)
    if (jadi) tutup()
  }

  const hapus = async () => {
    if (!onHapus || sibuk) return
    setSibuk(true)
    const jadi = await onHapus()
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
            <h3>{mode === 'baru' ? 'Brankas baru' : 'Ubah brankas'}</h3>
            <p className="label" style={{ margin: 0 }}>
              {mode === 'baru'
                ? 'Wadah untuk mengelompokkan item.'
                : `${jumlahItem} item di dalamnya ikut pindah kalau namanya diganti.`}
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
            <div className="label">Pratinjau tampilan di sidebar</div>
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
                style={
                  aktif ? { color: warna, borderColor: warna, background: warna + '14' } : undefined
                }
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
                style={{
                  background: w.nilai,
                  color: warnaTeks(w.nilai),
                  boxShadow: aktif ? `0 0 0 3px ${w.nilai}33` : undefined,
                }}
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

        {tanyaHapus ? (
          <div className="kb-hapus-tanya">
            <div className="kb-hapus-kepala">
              <div className="set-label">Hapus brankas “{awal?.nama}”?</div>
              <div className="label">
                {jumlahItem > 0
                  ? `Masih ada ${jumlahItem} item. Pindahkan atau hapus item itu dulu.`
                  : 'Brankas kosong. Tindakan ini tidak bisa dibatalkan.'}
              </div>
            </div>
            <div className="kb-kaki">
              <button className="btn btn-sekunder" type="button" onClick={() => setTanyaHapus(false)}>
                Batal
              </button>
              <button
                className="btn btn-bahaya"
                type="button"
                disabled={jumlahItem > 0 || sibuk}
                onClick={() => void hapus()}
              >
                {sibuk ? 'Menghapus…' : 'Hapus permanen'}
              </button>
            </div>
          </div>
        ) : (
          <div className="kb-kaki">
            {mode === 'ubah' && onHapus && (
              <button
                className="tautan-bahaya"
                type="button"
                onClick={() => setTanyaHapus(true)}
                style={{ marginRight: 'auto' }}
              >
                Hapus brankas
              </button>
            )}
            <button className="btn btn-sekunder" type="button" onClick={tutup}>
              Batal
            </button>
            <button className="btn btn-utama" type="submit" disabled={!siap || sibuk || !berubah}>
              {sibuk ? 'Menyimpan…' : mode === 'baru' ? 'Buat brankas' : 'Simpan'}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}