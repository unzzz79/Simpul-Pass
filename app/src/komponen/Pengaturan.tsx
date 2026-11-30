import { useState } from 'react'
import type { Pengaturan as NilaiPengaturan } from '../hook/usePengaturan'
import type { Tema } from '../hook/useTema'
import * as jb from '../jembatan'
import { KriteriaSandi, periksaSandi, sandiLulus } from './KriteriaSandi'
import { FrasePemulihan } from './FrasePemulihan'
import { Ikon, IKON } from './Ikon'

type Props = {
  pengaturan: NilaiPengaturan
  ubah: (ubahan: Partial<NilaiPengaturan>) => void
  temaPilihan: Tema
  setTema: (t: Tema) => void
  lokasi: string
  jumlahItem: number
  jumlahBrankas: number
  onCadangkan: () => Promise<void>
  onHapus: () => Promise<void>
  onGantiSandi: (lama: string, baru: string) => Promise<void>
}

const PILIHAN_KUNCI = [
  { nilai: 0, label: 'Mati' },
  { nilai: 1, label: '1 menit' },
  { nilai: 3, label: '3 menit' },
  { nilai: 5, label: '5 menit' },
  { nilai: 15, label: '15 menit' },
  { nilai: 30, label: '30 menit' },
]

const PILIHAN_KLIP = [
  { nilai: 0, label: 'Jangan dibersihkan' },
  { nilai: 15, label: '15 detik' },
  { nilai: 30, label: '30 detik' },
  { nilai: 60, label: '1 menit' },
  { nilai: 120, label: '2 menit' },
]

/** Halaman Setelan: keamanan, tampilan, data, dan tentang. */
export function Pengaturan({
  pengaturan,
  ubah,
  temaPilihan,
  setTema,
  lokasi,
  jumlahItem,
  jumlahBrankas,
  onCadangkan,
  onHapus,
  onGantiSandi,
}: Props) {
  const [lama, setLama] = useState('')
  const [baru, setBaru] = useState('')
  const [ulang, setUlang] = useState('')
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState('')
  const [frasaBaru, setFrasaBaru] = useState('')
  const [frasaCatat, setFrasaCatat] = useState('')
  const [sibukFrasa, setSibukFrasa] = useState(false)
  const [frasaPesan, setFrasaPesan] = useState('')

  /** Buat frasa baru, tunjukkan, lalu simpan ke brankas setelah dicatat. */
  const gantiFrasa = async (jumlah: number) => {
    setFrasaPesan('')
    try {
      const f = jb.DI_TAURI ? await jb.buatFrasa(jumlah) : 'contoh kata satu dua tiga'
      setFrasaBaru(f)
    } catch (err) {
      setFrasaPesan(jb.pesanError(err))
    }
  }

  const simpanFrasa = async () => {
    if (!frasaBaru) return
    setSibukFrasa(true)
    try {
      if (jb.DI_TAURI) await jb.gantiFrasa(frasaBaru)
      setFrasaCatat(frasaBaru)
      setFrasaBaru('')
      setFrasaPesan('Frasa pemulihan baru sudah aktif.')
    } catch (err) {
      setFrasaPesan(jb.pesanError(err))
    } finally {
      setSibukFrasa(false)
    }
  }

  const ganti = async (e: React.FormEvent) => {
    e.preventDefault()
    setGalat('')
    setPesan('')
    const syarat = periksaSandi(baru)
    if (!sandiLulus(syarat)) return setGalat(syarat.spasi ? 'Kunci master tidak boleh ada spasi.' : 'Kunci master belum memenuhi semua syarat.')
    if (baru !== ulang) return setGalat('Ulangi kata sandi tidak sama.')
    setSibuk(true)
    try {
      await onGantiSandi(lama, baru)
      setPesan('Kata sandi utama berhasil diganti.')
      setLama('')
      setBaru('')
      setUlang('')
    } catch (err) {
      setGalat(jb.pesanError(err))
    } finally {
      setSibuk(false)
    }
  }

  if (frasaBaru)
    return (
      <FrasePemulihan
        frasa={frasaBaru}
        judul="Frasa pemulihan baru"
        teksTombol={sibukFrasa ? 'Menyimpan…' : 'Simpan frasa ini'}
        onSelesai={() => void simpanFrasa()}
      />
    )

  return (
    <div className="halaman">
      <div className="halaman-kepala">
        <div>
          <h2>Setelan</h2>
          <p className="label" style={{ margin: 0 }}>
            Tidak ada telemetri. Tidak ada akun. Semua pilihan disimpan di perangkat ini.
          </p>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.kunci} size={15} /> Keamanan
        </h4>

        <div className="set-baris">
          <div>
            <div className="set-label">Kunci otomatis</div>
            <div className="label">Vault terkunci sendiri kalau tidak ada aktivitas.</div>
          </div>
          <select
            className="input"
            style={{ width: 170 }}
            value={pengaturan.autoKunci}
            onChange={(e) => ubah({ autoKunci: Number(e.target.value) })}
          >
            {PILIHAN_KUNCI.map((p) => (
              <option key={p.nilai} value={p.nilai}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">Bersihkan clipboard</div>
            <div className="label">Isi clipboard dihapus otomatis setelah disalin.</div>
          </div>
          <select
            className="input"
            style={{ width: 170 }}
            value={pengaturan.klipDetik}
            onChange={(e) => ubah({ klipDetik: Number(e.target.value) })}
          >
            {PILIHAN_KLIP.map((p) => (
              <option key={p.nilai} value={p.nilai}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.kunciKecil} size={15} /> Frasa pemulihan
        </h4>
        <p className="label" style={{ marginTop: -8 }}>
          Jalur masuk kalau kunci master lupa. Hanya kunci turunannya yang disimpan — frasanya
          sendiri tidak ada di berkas mana pun.
        </p>
        <div className="set-baris">
          <div>
            <div className="set-label">{frasaCatat ? 'Aktif, baru diperbarui' : 'Buat frasa baru'}</div>
            <div className="label">12 kata lebih ringkas, 24 kata lebih kuat.</div>
          </div>
          <div className="segmen">
            <button type="button" onClick={() => void gantiFrasa(12)}>
              12 kata
            </button>
            <button type="button" onClick={() => void gantiFrasa(24)}>
              24 kata
            </button>
          </div>
        </div>
        {frasaPesan && <p style={{ color: 'var(--aman)', fontSize: 12 }}>{frasaPesan}</p>}
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.mata} size={15} /> Tampilan
        </h4>
        <div className="set-baris">
          <div>
            <div className="set-label">Tema</div>
            <div className="label">Ikuti sistem berarti mengikuti setelan Windows.</div>
          </div>
          <div className="segmen">
            {(['terang', 'gelap', 'sistem'] as Tema[]).map((t) => (
              <button
                key={t}
                className={temaPilihan === t ? 'aktif' : ''}
                onClick={() => setTema(t)}
                type="button"
              >
                {t === 'terang' ? 'Terang' : t === 'gelap' ? 'Gelap' : 'Ikuti sistem'}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.dokumen} size={15} /> Data
        </h4>

        <div className="set-baris">
          <div style={{ minWidth: 0 }}>
            <div className="set-label">Lokasi brankas</div>
            <div className="id-mono" style={{ maxWidth: 420 }}>
              {lokasi || '—'}
            </div>
          </div>
          <span className="label">
            {jumlahItem} item · {jumlahBrankas} brankas
          </span>
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">Cadangkan sekarang</div>
            <div className="label">
              Menyalin berkas vault (tetap terenkripsi) ke folder Documents.
            </div>
          </div>
          <button className="btn btn-sekunder" onClick={() => void onCadangkan()} type="button">
            <Ikon ikon={IKON.salin} size={14} /> Cadangkan
          </button>
        </div>

        <form onSubmit={ganti} className="set-baris" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <div className="set-label">Ganti kata sandi utama</div>
            <div className="label">
              Item tidak dienkripsi ulang — hanya kunci pembungkusnya yang berganti.
            </div>
            <div className="form-grid" style={{ marginTop: 8, maxWidth: 320 }}>
              <input
                className="input"
                type="password"
                placeholder="Kata sandi lama"
                value={lama}
                onChange={(e) => setLama(e.target.value)}
              />
              <input
                className="input"
                type="password"
                placeholder="Kata sandi baru"
                value={baru}
                onChange={(e) => setBaru(e.target.value)}
              />
              <input
                className="input"
                type="password"
                placeholder="Ulangi kata sandi baru"
                value={ulang}
                onChange={(e) => setUlang(e.target.value)}
              />
            </div>
            <KriteriaSandi sandi={baru} />
            {galat && <p style={{ color: 'var(--bahaya)', fontSize: 12 }}>{galat}</p>}
            {pesan && <p style={{ color: 'var(--aman)', fontSize: 12 }}>{pesan}</p>}
          </div>
          <button className="btn btn-utama" type="submit" disabled={sibuk || !lama || !baru}>
            {sibuk ? 'Menyimpan…' : 'Ganti'}
          </button>
        </form>
      </div>

      <div className="kartu kartu-bahaya">
        <h4>
          <Ikon ikon={IKON.sampah} size={15} /> Hapus brankas
        </h4>
        <p className="label" style={{ marginTop: -8 }}>
          Menghapus berkas vault dari perangkat ini. Tanpa cadangan, isinya hilang selamanya.
        </p>
        <div className="set-baris">
          <input
            className="input"
            placeholder='Ketik HAPUS untuk mengaktifkan'
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            style={{ maxWidth: 260 }}
          />
          <button
            className="btn btn-sekunder"
            style={{ color: 'var(--bahaya)', borderColor: 'var(--bahaya)' }}
            disabled={konfirmasi !== 'HAPUS'}
            onClick={() => void onHapus()}
            type="button"
          >
            Hapus permanen
          </button>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.info} size={15} /> Tentang
        </h4>
        <div className="baris-meta">
          <span className="label-meta">Versi</span>
          <span className="nilai-meta ada">0.1.0</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">Format vault</span>
          <span className="nilai-meta ada">simpul-vault v2 · Argon2id + XChaCha20-Poly1305</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">Jaringan</span>
          <span className="nilai-meta ada">Tidak ada data yang dikirim</span>
        </div>
      </div>
    </div>
  )
}