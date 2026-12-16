import { useState } from 'react'
import type { Pengaturan as NilaiPengaturan } from '../hook/usePengaturan'
import type { Tema } from '../hook/useTema'
import * as jb from '../jembatan'
import { KriteriaSandi, periksaSandi, sandiLulus } from './KriteriaSandi'
import { FrasePemulihan } from './FrasePemulihan'
import { ImporBerkas } from './ImporBerkas'
import { PulihkanCadangan } from './PulihkanCadangan'
import { tanggalIndo } from '../lib/format'
import { t } from '../lib/bahasa'
import type { Bahasa } from '../lib/bahasa'
import { BAHASA } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { Pilihan } from './Pilihan'
import { TombolMata } from './TombolMata'
import { Konfirmasi } from './Konfirmasi'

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
  bahasa: Bahasa
  setBahasa: (b: Bahasa) => void
  onImporSelesai: () => Promise<void>
  /** kembali ke daftar brankas */
  onKembali: () => void
  /** tanggal frasa pemulihan terakhir (YYYY-MM-DD); kosong = belum pernah */
  frasaDibuat?: string
  /** sidik jari (Android): sensor ada & sidik terdaftar */
  sidikTersedia?: boolean
  /** sidik jari sedang aktif (sandi tersimpan) */
  sidikAktif?: boolean
  /** nyalakan/matikan buka-dengan-sidik-jari */
  onSidikUbah?: (aktif: boolean) => Promise<void>
}

/** Tanggal hari ini dalam bentuk ISO lokal (YYYY-MM-DD). */
function hariLokal() {
  const d = new Date()
  const bulan = String(d.getMonth() + 1).padStart(2, '0')
  const hari = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${bulan}-${hari}`
}

const MENIT_KUNCI = [0, 1, 3, 5, 15, 30]
const DETIK_KLIP = [0, 15, 30, 60, 120]

/** Label durasi mengikuti bahasa aktif. */
function opsiMenit() {
  return MENIT_KUNCI.map((n) => ({
    nilai: n,
    label: n === 0 ? t('setelan.mati') : t('setelan.menit', { n }),
  }))
}

function opsiKlip() {
  return DETIK_KLIP.map((n) => ({
    nilai: n,
    label: n === 0 ? t('setelan.jangan.bersih') : t('setelan.detik', { n }),
  }))
}

/** Halaman Setelan: keamanan, tampilan, data, dan tentang. */
export function Pengaturan({
  frasaDibuat,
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
  bahasa,
  setBahasa,
  onImporSelesai,
  onKembali,
  sidikTersedia,
  sidikAktif,
  onSidikUbah,
}: Props) {
  const [lama, setLama] = useState('')
  const [baru, setBaru] = useState('')
  const [ulang, setUlang] = useState('')
  const [pesan, setPesan] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  const [konfirmasi, setKonfirmasi] = useState('')
  /** kata yang harus diketik, mengikuti bahasa aktif */
  const kataHapus = t('hapus.kata')
  const [galatUlang, setGalatUlang] = useState(false)
  const [tanyaHapus, setTanyaHapus] = useState(false)
  const [tampilLama, setTampilLama] = useState(false)
  const [tampilBaru, setTampilBaru] = useState(false)
  const [tampilUlang, setTampilUlang] = useState(false)
  const [frasaBaru, setFrasaBaru] = useState('')
  const [frasaCatat, setFrasaCatat] = useState('')
  const [sibukFrasa, setSibukFrasa] = useState(false)
  const [bukaImpor, setBukaImpor] = useState(false)
  const [sibukSidik, setSibukSidik] = useState(false)

  const ubahSidik = async (aktif: boolean) => {
    if (!onSidikUbah) return
    setSibukSidik(true)
    try {
      await onSidikUbah(aktif)
    } finally {
      setSibukSidik(false)
    }
  }
  const [bukaPulih, setBukaPulih] = useState(false)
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
      setFrasaPesan(t('setelan.frasa.aktif'))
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
    setGalatUlang(false)
    const syarat = periksaSandi(baru)
    if (!sandiLulus(syarat)) return setGalat(syarat.spasi ? t('setelan.galat.spasi') : t('setelan.galat.syarat'))
    if (baru !== ulang) return setGalatUlang(true)
    setSibuk(true)
    try {
      await onGantiSandi(lama, baru)
      setPesan(t('setelan.sukses.sandi'))
      setLama('')
      setBaru('')
      setUlang('')
    } catch (err) {
      setGalat(jb.pesanError(err))
    } finally {
      setSibuk(false)
    }
  }

  if (bukaPulih)
    return (
      <PulihkanCadangan onSelesai={onImporSelesai} onTutup={() => setBukaPulih(false)} />
    )

  if (bukaImpor)
    return (
      <ImporBerkas onSelesai={onImporSelesai} onTutup={() => setBukaImpor(false)} />
    )

  if (frasaBaru)
    return (
      <FrasePemulihan
        frasa={frasaBaru}
        judul={t('frasa.judul.baru')}
        teksTombol={sibukFrasa ? t('umum.menyimpan') : t('frasa.simpan')}
        onSelesai={() => void simpanFrasa()}
      />
    )

  return (
    <div className="halaman">
      <div className="halaman-kepala">
        <div className="halaman-judul">
          <button className="btn-ikon" type="button" title={t('umum.kembali')} onClick={onKembali}>
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>{t('setelan.judul')}</h2>
          </div>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.kunci} size={15} /> {t('setelan.keamanan')}
        </h4>

        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.autokunci')}</div>
            <div className="label">{t('setelan.autokunci.ket')}</div>
          </div>
          <Pilihan
            judul={t('setelan.autokunci')}
            nilai={pengaturan.autoKunci}
            opsi={opsiMenit()}
            onPilih={(v) => ubah({ autoKunci: v })}
          />
        </div>

        {/*
          Buka dengan sidik jari - hanya muncul di Android yang sensornya ada.
          Di desktop `sidikTersedia` selalu false, jadi blok ini tidak pernah
          dirender dan tampilan desktop tidak berubah.
        */}
        {sidikTersedia && (
          <div className="set-baris">
            <div>
              <div className="set-label">{t('setelan.sidik')}</div>
              <div className="label">{t('setelan.sidik.ket')}</div>
            </div>
            <button
              type="button"
              className={'btn ' + (sidikAktif ? 'btn-sekunder' : 'btn-utama')}
              disabled={sibukSidik}
              onClick={() => void ubahSidik(!sidikAktif)}
            >
              {sidikAktif ? t('sidik.matikan') : t('sidik.aktifkan')}
            </button>
          </div>
        )}

        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.klip')}</div>
            <div className="label">{t('setelan.klip.ket')}</div>
          </div>
          <Pilihan
            judul={t('setelan.klip')}
            nilai={pengaturan.klipDetik}
            opsi={opsiKlip()}
            onPilih={(v) => ubah({ klipDetik: v })}
          />
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.kunciKecil} size={15} /> {t('setelan.frasa')}
        </h4>
        <p className="label" style={{ marginTop: -8 }}>
          {t('setelan.frasa.ket')}
        </p>
        <p className="set-catatan">{t('setelan.frasa.catatan')}</p>
        <div className="set-baris">
          <div>
            <div className="set-label">
              {frasaCatat ? t('setelan.frasa.aktif') : t('setelan.frasa.baru')}
            </div>
            <div className="label">{t('setelan.frasa.ket2')}</div>
            <div className="label frasa-tanggal">
              {frasaCatat
                ? t('setelan.frasa.tanggal', { tgl: tanggalIndo(hariLokal()) })
                : frasaDibuat
                  ? t('setelan.frasa.tanggal', { tgl: tanggalIndo(frasaDibuat) })
                  : t('setelan.frasa.belum')}
            </div>
          </div>
          <div className="segmen">
            <button type="button" onClick={() => void gantiFrasa(12)}>
              {t('setelan.kata', { n: 12 })}
            </button>
            <button type="button" onClick={() => void gantiFrasa(24)}>
              {t('setelan.kata', { n: 24 })}
            </button>
          </div>
        </div>
        {frasaPesan && <p style={{ color: 'var(--aman)', fontSize: 12 }}>{frasaPesan}</p>}
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.mata} size={15} /> {t('setelan.tampilan')}
        </h4>
        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.tema')}</div>
            <div className="label">{t('setelan.tema.ket')}</div>
          </div>
          <div className="segmen">
            {(['terang', 'gelap', 'sistem'] as Tema[]).map((pilihan) => (
              <button
                key={pilihan}
                className={temaPilihan === pilihan ? 'aktif' : ''}
                onClick={() => setTema(pilihan)}
                type="button"
              >
                {pilihan === 'terang' ? t('setelan.terang') : pilihan === 'gelap' ? t('setelan.gelap') : t('setelan.sistem')}
              </button>
            ))}
          </div>
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.bahasa')}</div>
            <div className="label">{t('setelan.bahasa.ket')}</div>
          </div>
          <div className="segmen">
            {BAHASA.map((b) => (
              <button
                key={b.id}
                className={bahasa === b.id ? 'aktif' : ''}
                onClick={() => setBahasa(b.id)}
                type="button"
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      </div>


      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.dokumen} size={15} /> {t('impor.judul')}
        </h4>
        <div className="set-baris">
          <div>
            <div className="set-label">{t('impor.pilih')}</div>
            <div className="label">{t('impor.ket')}</div>
          </div>
          <button className="btn btn-sekunder" type="button" onClick={() => setBukaImpor(true)}>
            {t('impor.buka')}
          </button>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.dokumen} size={15} /> {t('setelan.data')}
        </h4>

        <div className="set-baris">
          <div style={{ minWidth: 0 }}>
            <div className="set-label">{t('setelan.lokasi')}</div>
            <div className="label">{t('setelan.lokasi.ket')}</div>
            <div className="id-mono" style={{ maxWidth: 420 }}>
              {lokasi || '·'}
            </div>
          </div>
          <span className="label">
            {jumlahItem} {t(jumlahItem === 1 ? 'setelan.item.1' : 'setelan.item.n')} · {jumlahBrankas} {t(jumlahBrankas === 1 ? 'setelan.brankas.1' : 'setelan.brankas.n')}
          </span>
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.cadangkan')}</div>
            <div className="label">
              {t('setelan.cadangkan.ket')}
            </div>
          </div>
          <button className="btn btn-sekunder" onClick={() => void onCadangkan()} type="button">
            <Ikon ikon={IKON.salin} size={14} /> {t('setelan.cadangkan.tombol')}
          </button>
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">{t('pulih.judul')}</div>
            <div className="label">{t('pulih.ket')}</div>
            <div className="set-catatan">{t('pulih.catatan')}</div>
          </div>
          <button className="btn btn-sekunder" type="button" onClick={() => setBukaPulih(true)}>
            {t('pulih.buka')}
          </button>
        </div>

        <form onSubmit={ganti} className="set-baris" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <div className="set-label">{t('setelan.ganti.sandi')}</div>
            <div className="label">
              {t('setelan.ganti.ket')}
            </div>
            <div className="form-grid" style={{ marginTop: 8, maxWidth: 320 }}>
              <div className="input-pil">
                <input
                  className="input"
                  type={tampilLama ? 'text' : 'password'}
                  placeholder={t('setelan.sandi.lama')}
                  value={lama}
                  onChange={(e) => setLama(e.target.value)}
                />
                <TombolMata tampil={tampilLama} onKlik={() => setTampilLama((v) => !v)} />
              </div>
              <div className="input-pil">
                <input
                  className="input"
                  type={tampilBaru ? 'text' : 'password'}
                  placeholder={t('setelan.sandi.baru')}
                  value={baru}
                  onChange={(e) => setBaru(e.target.value)}
                />
                <TombolMata tampil={tampilBaru} onKlik={() => setTampilBaru((v) => !v)} />
              </div>
              <div className="input-pil">
                <input
                  className={'input' + (galatUlang ? ' galat-medan' : '')}
                  type={tampilUlang ? 'text' : 'password'}
                  placeholder={t('setelan.sandi.ulang')}
                  value={ulang}
                  onChange={(e) => {
                    setGalatUlang(false)
                    setUlang(e.target.value)
                  }}
                  aria-invalid={galatUlang || undefined}
                />
                <TombolMata tampil={tampilUlang} onKlik={() => setTampilUlang((v) => !v)} />
              </div>
              {galatUlang && (
                <p className="wajib-kurang" role="alert" style={{ margin: 0 }}>
                  {t('setelan.galat.ulang')}
                </p>
              )}
            </div>
            <KriteriaSandi sandi={baru} />
            {galat && <p style={{ color: 'var(--bahaya)', fontSize: 12 }}>{galat}</p>}
            {pesan && <p style={{ color: 'var(--aman)', fontSize: 12 }}>{pesan}</p>}
          </div>
          <button className="btn btn-utama" type="submit" disabled={sibuk || !lama || !baru}>
            {sibuk ? t('umum.menyimpan') : t('setelan.ganti.tombol')}
          </button>
        </form>
      </div>

      <div className="kartu kartu-bahaya">
        <h4>
          <Ikon ikon={IKON.sampah} size={15} /> {t('setelan.hapus')}
        </h4>
        <p className="label" style={{ marginTop: -8 }}>
          {t('setelan.hapus.ket')}
        </p>
        <p className="set-catatan">{t('setelan.hapus.catatan')}</p>
        <div className="set-baris">
          <input
            className={'input' + (konfirmasi ? ' input-bahaya' : '')}
            placeholder={t('setelan.hapus.ketik', { kata: kataHapus })}
            value={konfirmasi}
            onChange={(e) => setKonfirmasi(e.target.value)}
            style={{ maxWidth: 260 }}
            aria-invalid={konfirmasi ? true : undefined}
          />
          <button
            className={'btn ' + (konfirmasi.trim() === kataHapus ? 'btn-hapus-siap' : 'btn-sekunder btn-hapus-tunggu')}
            disabled={konfirmasi.trim() !== kataHapus}
            onClick={() => setTanyaHapus(true)}
            type="button"
          >
            {t('setelan.hapus.permanen')}
          </button>
        </div>
      </div>

      {tanyaHapus && (
        <Konfirmasi
          judul={t('setelan.hapus.tanya.judul')}
          pesan={t('setelan.hapus.tanya.pesan')}
          teksYa={t('setelan.hapus.tanya.ya')}
          bahaya
          onYa={() => void onHapus()}
          onTutup={() => setTanyaHapus(false)}
        />
      )}

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.info} size={15} /> {t('setelan.tentang')}
        </h4>
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.versi')}</span>
          <span className="nilai-meta ada">
            {__APP_VERSI__} · build {__BUILD_COMMIT__} ·{' '}
            {new Date(__BUILD_WAKTU__).toLocaleString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            })}
          </span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.format')}</span>
          <span className="nilai-meta ada">simpul-vault v2 · Argon2id + XChaCha20-Poly1305</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.jaringan')}</span>
          <span className="nilai-meta ada">{t('setelan.jaringan.ket')}</span>
        </div>
      </div>
    </div>
  )
}