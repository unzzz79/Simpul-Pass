import { useEffect, useRef, useState } from 'react'
import type { Pengaturan as NilaiPengaturan } from '../hook/usePengaturan'
import type { Tema } from '../hook/useTema'
import * as jb from '../jembatan'
import { KriteriaSandi, periksaSandi, sandiLulus } from './KriteriaSandi'
import { FrasePemulihan } from './FrasePemulihan'
import { ImporBerkas } from './ImporBerkas'
import { PulihkanCadangan } from './PulihkanCadangan'
import { tanggalWaktuIndo } from '../lib/format'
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
  /** versi baru yang tersedia; kosong = tidak ada pembaruan */
  versiBaru?: string
  /** unduh + pasang pembaruan (desktop), atau buka halaman rilis (Android) */
  onPerbarui?: () => void
  /**
   * Mode ringkas untuk jendela ekstensi (26 Des 2026).
   *
   * Ekstensi hanya diizinkan MEMBACA brankas (`IZIN_EKSTENSI` di Rust), jadi
   * semua kartu yang menulis — frasa pemulihan, impor, cadangkan, pulihkan,
   * ganti sandi, hapus brankas — disembunyikan. Yang tetap ada: keamanan
   * (autokunci, durasi klip), tampilan (tema, bahasa), dan lokasi berkas.
   */
  ringkas?: boolean
  /** sidik jari (Android): sensor ada & sidik terdaftar */
  sidikTersedia?: boolean
  /** sidik jari sedang aktif (sandi tersimpan) */
  sidikAktif?: boolean
  /** nyalakan/matikan buka-dengan-sidik-jari */
  onSidikUbah?: (aktif: boolean) => Promise<void>
}

const MENIT_KUNCI = [0, 1, 3, 5, 15, 30]
const DETIK_KLIP = [0, 15, 30, 60, 120]

/**
 * Segmen pilih dengan latar biru yang bergeser (bukan pindah mendadak).
 * Latar biru = elemen `.segmen-glid` absolut yang diukur dari tombol aktif.
 */
function SegmenPilih({
  nilai,
  opsi,
  onPilih,
}: {
  nilai: string
  opsi: { nilai: string; label: string }[]
  onPilih: (nilai: string) => void
}) {
  const wadah = useRef<HTMLDivElement>(null)
  const [glid, setGlid] = useState({ kiri: 0, lebar: 0 })

  useEffect(() => {
    const el = wadah.current
    if (!el) return
    const hitung = () => {
      const aktif = el.querySelector<HTMLElement>('button.aktif')
      if (aktif) setGlid({ kiri: aktif.offsetLeft, lebar: aktif.offsetWidth })
    }
    hitung()
    const ro = new ResizeObserver(hitung)
    ro.observe(el)
    return () => ro.disconnect()
  }, [nilai])

  return (
    <div className="segmen segmen-geser" ref={wadah}>
      <span
        className="segmen-glid"
        style={{ transform: `translateX(${glid.kiri}px)`, width: glid.lebar }}
        aria-hidden="true"
      />
      {opsi.map((o) => (
        <button
          key={o.nilai}
          type="button"
          className={nilai === o.nilai ? 'aktif' : ''}
          onClick={() => onPilih(o.nilai)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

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
  versiBaru,
  onPerbarui,
  ringkas = false,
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
  const [galatLama, setGalatLama] = useState(false)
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
      /* tanpa teks hijau konfirmasi (Kaka, 19 Des 2026) */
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
    setGalatLama(false)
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
      const mentah = typeof err === 'string' ? err : err instanceof Error ? err.message : String(err)
      if (mentah === 'sidik-batal') setGalat(t('setelan.galat.sidik'))
      else if (mentah.includes('password salah atau vault rusak')) setGalatLama(true)
      else setGalat(jb.pesanError(err))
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
        polos
        frasa={frasaBaru}
        judul={t('frasa.judul.baru')}
        teksTombol={sibukFrasa ? t('umum.menyimpan') : t('frasa.simpan')}
        onSelesai={() => void simpanFrasa()}
        onBatal={() => setFrasaBaru('')}
      />
    )

  return (
    <div className="halaman halaman-setelan">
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
          <Ikon ikon={IKON.kunci} size={18} /> {t('setelan.keamanan')}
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

        {/*
          Buka dengan sidik jari - hanya muncul di Android yang sensornya ada.
          Di desktop `sidikTersedia` selalu false, jadi blok ini tidak pernah
          dirender dan tampilan desktop tidak berubah.
        */}
        {sidikTersedia && (
          <div className="set-baris saklar-baris">
            <div>
              <div className="set-label">{t('setelan.sidik')}</div>
              <div className="label">{t('setelan.sidik.ket')}</div>
            </div>
            {/* saklar pill di kanan: aktif biru, mati abu (Kaka, 19 Des 2026) */}
            <button
              type="button"
              role="switch"
              aria-checked={!!sidikAktif}
              aria-label={t('setelan.sidik')}
              className={'saklar' + (sidikAktif ? ' aktif' : '')}
              disabled={sibukSidik}
              onClick={() => void ubahSidik(!sidikAktif)}
            />
          </div>
        )}

      </div>

      {!ringkas && (
      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.kunciKecil} size={18} /> {t('setelan.frasa')}
        </h4>
        <div className="set-kepala">
          <div className="set-label">{t('setelan.frasa.ket')}</div>
          <div className="label">{t('setelan.frasa.catatan')}</div>
        </div>
        <div className="set-baris">
          <div>
            <div className="set-label">
              {frasaCatat ? t('setelan.frasa.aktif') : t('setelan.frasa.baru')}
            </div>
            <div className="label">{t('setelan.frasa.ket2')}</div>
            <div className="label frasa-tanggal">
              {frasaCatat
                ? t('setelan.frasa.tanggal', { tgl: tanggalWaktuIndo(new Date().toISOString()) })
                : frasaDibuat
                  ? t('setelan.frasa.tanggal', { tgl: tanggalWaktuIndo(frasaDibuat) })
                  : t('setelan.frasa.belum')}
            </div>
          </div>
          <div className="segmen segmen-frasa">
            {[12, 24].map((n) => {
              const teks = t('setelan.kata', { n })
              const pisah = teks.indexOf(' ')
              const angka = pisah < 0 ? teks : teks.slice(0, pisah)
              const sisa = pisah < 0 ? '' : teks.slice(pisah + 1)
              return (
                <button key={n} type="button" onClick={() => void gantiFrasa(n)}>
                  <span className="frasa-angka">{angka}</span>
                  {sisa && <span className="frasa-satuan">{sisa}</span>}
                </button>
              )
            })}
          </div>
        </div>
        {frasaPesan && <p style={{ color: 'var(--bahaya)', fontSize: 12 }}>{frasaPesan}</p>}
      </div>
      )}

      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.mata} size={18} /> {t('setelan.tampilan')}
        </h4>
        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.tema')}</div>
            <div className="label">{t('setelan.tema.ket')}</div>
          </div>
          <SegmenPilih
            nilai={temaPilihan}
            opsi={(['terang', 'gelap', 'sistem'] as Tema[]).map((pilihan) => ({
              nilai: pilihan,
              label:
                pilihan === 'terang'
                  ? t('setelan.terang')
                  : pilihan === 'gelap'
                    ? t('setelan.gelap')
                    : t('setelan.sistem'),
            }))}
            onPilih={(v) => setTema(v as Tema)}
          />
        </div>

        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.bahasa')}</div>
            <div className="label">{t('setelan.bahasa.ket')}</div>
          </div>
          <SegmenPilih
            nilai={bahasa}
            opsi={BAHASA.map((b) => ({ nilai: b.id, label: b.label }))}
            onPilih={(v) => setBahasa(v as Bahasa)}
          />
        </div>

        {/*
          Thumbnail ikon domain (Kaka, 27 Des 2026). Bawaan nyala, sama seperti
          perilaku sebelumnya; dimatikan berarti semua baris memakai ikon
          kategori dan tidak ada favicon yang diunduh.
        */}
        <div className="set-baris saklar-baris">
          <div>
            <div className="set-label">{t('setelan.thumbnail')}</div>
            <div className="label">{t('setelan.thumbnail.ket')}</div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={pengaturan.thumbnail}
            aria-label={t('setelan.thumbnail')}
            className={'saklar' + (pengaturan.thumbnail ? ' aktif' : '')}
            onClick={() => ubah({ thumbnail: !pengaturan.thumbnail })}
          />
        </div>
      </div>


      {!ringkas && (
      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.dokumen} size={18} /> {t('impor.judul')}
        </h4>
        <div className="set-baris">
          <div>
            <div className="set-label">{t('impor.pilih')}</div>
            <div className="label">{t('impor.ket')}</div>
          </div>
          <button className="btn btn-aksen-muda" type="button" onClick={() => setBukaImpor(true)}>
            {t('impor.buka')}
          </button>
        </div>
      </div>
      )}

      {/*
        Kartu Data hanya untuk aplikasi. Di ekstensi Kaka hanya mau tiga kartu:
        Keamanan, Tampilan, Tentang (27 Des 2026). Lokasi berkas brankas juga
        tidak berguna di popup — berkasnya dipegang aplikasi, bukan browser.
      */}
      {!ringkas && (
      <div className="kartu">
        <h4>
          <Ikon ikon={IKON.dokumen} size={18} /> {t('setelan.data')}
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

        {!ringkas && (
        <div className="set-baris">
          <div>
            <div className="set-label">{t('setelan.cadangkan')}</div>
            <div className="label">
              {t('setelan.cadangkan.ket')}
            </div>
          </div>
          <button className="btn btn-aksen" onClick={() => void onCadangkan()} type="button">
            <Ikon ikon={IKON.salin} size={14} /> {t('setelan.cadangkan.tombol')}
          </button>
        </div>
        )}

        {!ringkas && (
        <div className="set-baris">
          <div>
            <div className="set-label">{t('pulih.judul')}</div>
            <div className="label">{t('pulih.ket')}</div>
            <div className="set-catatan">{t('pulih.catatan')}</div>
          </div>
          <button className="btn btn-aksen" type="button" onClick={() => setBukaPulih(true)}>
            <Ikon ikon={IKON.pulihkan} size={14} /> {t('pulih.buka')}
          </button>
        </div>
        )}

        {!ringkas && (
        <form onSubmit={ganti} className="set-baris" style={{ alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <div className="set-label">{t('setelan.ganti.sandi')}</div>
            <div className="label">
              {t('setelan.ganti.ket')}
            </div>
            {/* Galat menempel di kolomnya masing-masing (Kaka, 19 Des 2026) */}
            <div className="form-grid" style={{ marginTop: 8, maxWidth: 320 }}>
              <div className="medan">
                <div className="input-pil">
                  <input
                    className={'input' + (galatLama ? ' galat-medan' : '')}
                    type={tampilLama ? 'text' : 'password'}
                    placeholder={t('setelan.sandi.lama')}
                    value={lama}
                    onChange={(e) => {
                      setGalatLama(false)
                      setGalat('')
                      setLama(e.target.value)
                    }}
                    aria-invalid={galatLama || undefined}
                  />
                  <TombolMata tampil={tampilLama} onKlik={() => setTampilLama((v) => !v)} />
                </div>
                {galatLama && (
                  <p className="wajib-kurang" role="alert" style={{ marginTop: 4 }}>
                    {t('setelan.galat.sandi.lama')}
                  </p>
                )}
              </div>
              <div className="medan">
                <div className="input-pil">
                  <input
                    className="input"
                    type={tampilBaru ? 'text' : 'password'}
                    placeholder={t('setelan.sandi.baru')}
                    value={baru}
                    onChange={(e) => {
                      setGalatUlang(false)
                      setBaru(e.target.value)
                    }}
                  />
                  <TombolMata tampil={tampilBaru} onKlik={() => setTampilBaru((v) => !v)} />
                </div>
              </div>
              <div className="medan">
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
                  <p className="wajib-kurang" role="alert" style={{ marginTop: 4 }}>
                    {t('setelan.galat.ulang')}
                  </p>
                )}
              </div>
            </div>
            <KriteriaSandi sandi={baru} />
            {galat && <p style={{ color: 'var(--bahaya)', fontSize: 12 }}>{galat}</p>}
            {pesan && <p style={{ color: 'var(--aman)', fontSize: 12 }}>{pesan}</p>}
          </div>
          <button className="btn btn-utama" type="submit" disabled={sibuk || !lama || !baru}>
            {sibuk ? t('umum.menyimpan') : t('setelan.ganti.tombol')}
          </button>
        </form>
        )}
      </div>
      )}

      {!ringkas && (
      <div className="kartu kartu-bahaya">
        <h4>
          <Ikon ikon={IKON.sampah} size={18} className="ikon-bahaya" /> {t('setelan.hapus')}
        </h4>
        <div className="set-kepala">
          <div className="set-label">{t('setelan.hapus.ket')}</div>
          <div className="label">{t('setelan.hapus.catatan')}</div>
        </div>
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
      )}

      {!ringkas && tanyaHapus && (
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
          <Ikon ikon={IKON.info} size={18} /> {t('setelan.tentang')}
        </h4>
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.versi')}</span>
          <span className="nilai-meta ada">
            {__APP_VERSI__}
            {versiBaru && onPerbarui && (
              <button className="btn btn-utama btn-perbarui" onClick={onPerbarui}>
                {t('setelan.perbarui.tombol')}
              </button>
            )}
          </span>
        </div>
        {versiBaru && (
          <div className="baris-meta baris-pembaruan">
            <span className="label-meta" />
            <span className="nilai-meta ada ket-pembaruan">
              {t('setelan.perbarui.tersedia', { v: versiBaru })}
            </span>
          </div>
        )}
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.build')}</span>
          <span className="nilai-meta ada">{__BUILD_COMMIT__}</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">{t('setelan.tanggal')}</span>
          <span className="nilai-meta ada">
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