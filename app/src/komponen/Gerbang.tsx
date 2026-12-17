import { useEffect, useRef, useState } from 'react'
import { useRiwayatLapis } from '../hook/useRiwayatLapis'
import { useSempit } from '../hook/useSempit'
import * as jb from '../jembatan'
import { sidikBuka, sidikSiap } from '../lib/sidik'
import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'
import { TombolMata } from './TombolMata'
import { KriteriaSandi, periksaSandi, sandiLulus } from './KriteriaSandi'

type Props = {
  mode: 'buat' | 'buka'
  onKirim: (sandi: string, jumlahKata: number) => void
  onPulih: (frasa: string) => void
  onPulihBaru: (frasa: string, kunci: string) => void
  onBersih?: () => void
  galat: string
  sibuk: boolean
}

/** Layar buat / buka brankas. */
export function Gerbang({ mode, onKirim, onPulih, onPulihBaru, onBersih, galat, sibuk }: Props) {
  const [sandi, setSandi] = useState('')
  const [ulang, setUlang] = useState('')
  const [tampil, setTampil] = useState(false)
  const [tampilUlang, setTampilUlang] = useState(false)
  const [jumlahKata, setJumlahKata] = useState(12)
  const [pulih, setPulih] = useState(false)
  const [pulihTutup, setPulihTutup] = useState(false)
  const [frasa, setFrasa] = useState('')
  const [langkahPulih, setLangkahPulih] = useState<'frasa' | 'kunci'>('frasa')
  const [kunciBaru, setKunciBaru] = useState('')
  const [ulangBaru, setUlangBaru] = useState('')
  const [pesanLokal, setPesanLokal] = useState('')
  const [tampilKunciBaru, setTampilKunciBaru] = useState(false)
  const [tampilUlangBaru, setTampilUlangBaru] = useState(false)
  const [memeriksa, setMemeriksa] = useState(false)
  /** kolom kunci master — dipakai supaya fokus tidak lepas saat mata diklik */
  const isian = useRef<HTMLInputElement>(null)
  /** pembungkus kolom, untuk denyut halus tiap ketukan */
  const kotak = useRef<HTMLDivElement>(null)
  const posisiKursor = useRef(0)
  const cocok =
    mode === 'buat'
      ? sandiLulus(periksaSandi(sandi)) && sandi === ulang
      : sandi.length > 0

  /**
   * Klik ikon mata tidak boleh merebut fokus dari kolom isian.
   * Setelah tipe input berganti (password ↔ text), kembalikan fokus dan
   * posisi kursor supaya pemakai bisa lanjut mengetik tanpa klik ulang.
   */
  /**
   * Denyut halus tiap ketukan (pilihan A): seluruh kolom membesar 0.8% lalu
   * kembali, 150 ms. Hanya `transform`, jadi tidak menggeser tata letak dan
   * tidak menyentuh caret. Per-huruf butuh lapisan palsu — itu opsi B.
   */
  const denyut = () => {
    const el = kotak.current
    if (!el) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    el.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.008)' },
        { transform: 'scale(1)' },
      ],
      { duration: 150, easing: 'ease-out' },
    )
  }

  const balikTampil = () => {
    posisiKursor.current = isian.current?.selectionStart ?? sandi.length
    setTampil((v) => !v)
  }

  useEffect(() => {
    const el = isian.current
    if (!el) return
    el.focus()
    const pos = Math.min(posisiKursor.current, el.value.length)
    el.setSelectionRange(pos, pos)
  }, [tampil])

  // panel pulih ditutup dengan animasi dulu, baru dilepas dari layar
  const tutupPulih = () => {
    setPulihTutup(true)
    window.setTimeout(() => {
      setPulih(false)
      setPulihTutup(false)
    }, 180)
  }

  const sempit = useSempit()

  /*
   * Tombol BACK Android di panel pemulihan: mundur satu langkah, bukan
   * membeku. Sebelumnya panel ini tidak terdaftar di tumpukan riwayat, jadi
   * back tidak melakukan apa pun dan pengguna terpaksa menekan tautan
   * "Kembali ke halaman login" dengan jari.
   *
   * Langkah kunci (setelah frasa cocok) dianggap satu lapis tersendiri:
   * back pertama kembali ke isian frasa, back berikutnya menutup panel.
   */
  useRiwayatLapis({
    buka: sempit && pulih,
    onTutup: () => {
      if (langkahPulih === 'kunci') {
        setLangkahPulih('frasa')
        return
      }
      tutupPulih()
    },
  })

  /*
   * Papan ketik Android menutupi tombol "Lanjutkan".
   *
   * WebView tidak selalu mengecilkan tinggi tata letak saat papan muncul.
   * `visualViewport` memberi tinggi yang benar-benar terlihat, jadi selisihnya
   * (tinggi jendela - tinggi terlihat) adalah tinggi papan. Angka itu dipasang
   * sebagai `--papan-tinggi`; CSS memakainya untuk menambah padding bawah
   * layar buka sehingga isinya terdorong naik secukupnya dan tombol bisa
   * langsung ditekan tanpa menggeser layar dulu.
   */
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const atur = () => {
      const buka = window.innerHeight - vv.height - vv.offsetTop
      const tinggi = Math.max(0, Math.round(buka))
      document.documentElement.style.setProperty('--papan-tinggi', tinggi + 'px')
      if (tinggi > 80) document.documentElement.dataset.papan = 'buka'
      else delete document.documentElement.dataset.papan
    }
    vv.addEventListener('resize', atur)
    vv.addEventListener('scroll', atur)
    atur()
    return () => {
      vv.removeEventListener('resize', atur)
      vv.removeEventListener('scroll', atur)
      document.documentElement.style.removeProperty('--papan-tinggi')
      delete document.documentElement.dataset.papan
    }
  }, [])

  return (
    <div className="buka">
      <div className="buka-isi">
        <Logo ukuran={104} />

        <h1>{mode === 'buat' ? t('gerbang.buat') : t('gerbang.buka')}</h1>
        <p className="sub">
          {mode === 'buat'
            ? t('gerbang.sub.buat')
            : t('gerbang.sub.buka')}
        </p>

        {!pulih && (
          <form
            className="masuk"
            onSubmit={(e) => {
              e.preventDefault()
              if (cocok && !sibuk) onKirim(sandi, jumlahKata)
            }}
          >
            <div className="input-pil" ref={kotak}>
              <input
                ref={isian}
                className="input"
                type={tampil ? 'text' : 'password'}
                autoFocus
                placeholder={t('gerbang.kunci')}
                value={sandi}
                onChange={(e) => {
                  setSandi(e.target.value)
                  denyut()
                }}
              />
              <TombolMata tampil={tampil} onKlik={balikTampil} />
            </div>

            {mode === 'buat' && (
              <>
                <div className="input-pil">
                  <input
                    className="input pil-ulang"
                    type={tampilUlang ? 'text' : 'password'}
                    placeholder={t('gerbang.ulangi')}
                    value={ulang}
                    onChange={(e) => setUlang(e.target.value)}
                  />
                  <TombolMata tampil={tampilUlang} onKlik={() => setTampilUlang((v) => !v)} />
                </div>
                <KriteriaSandi sandi={sandi} />

                <div className="pilih-kata">
                  <span className="sub kecil">{t('setelan.frasa')}</span>
                  <div className="segmen" role="group" aria-label="Jumlah kata frasa pemulihan">
                    {[12, 24].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className={'segmen-item' + (jumlahKata === n ? ' aktif' : '')}
                        onClick={() => setJumlahKata(n)}
                      >
                        {t('setelan.kata', { n })}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            <button className="btn btn-utama pil" type="submit" disabled={!cocok || sibuk}>
              {sibuk && <span className="spin" aria-hidden="true" />}
              {sibuk ? t('gerbang.memproses') : mode === 'buat' ? t('gerbang.buat.tombol') : t('gerbang.lanjutkan')}
            </button>
          </form>
        )}

        {/*
          Tombol sidik jari - hanya di layar BUKA, dan hanya bila sandi sudah
          tersimpan lewat Pengaturan. Hasilnya sandi master asli, jadi tetap
          lewat `onKirim` yang sama dengan jalur kata sandi: satu pintu masuk.
        */}
        {mode === 'buka' && !pulih && sidikSiap() && (
          <button
            className="btn btn-sekunder pil tombol-sidik"
            type="button"
            disabled={sibuk}
            onClick={async () => {
              if (sibuk) return
              onBersih?.()
              const hasil = await sidikBuka()
              if (hasil === 'batal' || hasil === 'gagal' || hasil === 'tidak-ada') {
                if (hasil !== 'batal') setPesanLokal(t('sidik.gagal'))
                return
              }
              onKirim(hasil, jumlahKata)
            }}
          >
            <Ikon ikon={IKON.sidik} size={17} />
            {t('gerbang.sidik')}
          </button>
        )}

        {mode === 'buka' && !pulih && (
          <button className="tautan-biru masuk" type="button" onClick={() => {
                    onBersih?.()
                    setLangkahPulih('frasa')
                    setKunciBaru('')
                    setUlangBaru('')
                    setPulih(true)
                  }}>
            {t('gerbang.lupa')}
          </button>
        )}

        {pulih && (
          <div className={'pulih-panel ' + (pulihTutup ? 'keluar' : 'masuk')}>
            <div className="pulih-kepala">
              <Ikon ikon={IKON.perisai} size={16} />
              <span>{t('gerbang.pulih')}</span>
            </div>
            <p className="sub kecil" style={{ textAlign: 'left' }}>
              {t('gerbang.pulih.ket')}
            </p>
            <textarea
              className="input pil-kotak"
              rows={3}
              placeholder={t('gerbang.pulih.contoh')}
              spellCheck={false}
              value={frasa}
              onChange={(e) => setFrasa(e.target.value)}
            />
            {langkahPulih === 'frasa' ? (
              <button
                className="btn btn-utama pil"
                type="button"
                disabled={sibuk || memeriksa || frasa.trim().split(/\s+/).filter(Boolean).length === 0}
                onClick={async () => {
                  onBersih?.()
                  setPesanLokal('')
                  setMemeriksa(true)
                  try {
                    await jb.cocokkanFrasa(frasa)
                    setLangkahPulih('kunci')
                  } catch (e) {
                    setPesanLokal(jb.pesanError(e))
                  } finally {
                    setMemeriksa(false)
                  }
                }}
              >
                {t('gerbang.pulih.tombol')}
              </button>
            ) : (
              <>
                <p className="sub kecil" style={{ textAlign: 'left', margin: '4px 0 0' }}>
                  {t('gerbang.pulih.kunci.ket')}
                </p>
                <div className="input-pil">
                  <input
                    className="input"
                    type={tampilKunciBaru ? 'text' : 'password'}
                    placeholder={t('gerbang.pulih.kunci')}
                    value={kunciBaru}
                    onChange={(e) => {
                      onBersih?.()
                      setKunciBaru(e.target.value)
                    }}
                    autoFocus
                  />
                  <TombolMata tampil={tampilKunciBaru} onKlik={() => setTampilKunciBaru((v) => !v)} />
                </div>
                <div className="input-pil">
                  <input
                    className="input"
                    type={tampilUlangBaru ? 'text' : 'password'}
                    placeholder={t('gerbang.pulih.ulangi')}
                    value={ulangBaru}
                    onChange={(e) => {
                      onBersih?.()
                      setUlangBaru(e.target.value)
                    }}
                  />
                  <TombolMata tampil={tampilUlangBaru} onKlik={() => setTampilUlangBaru((v) => !v)} />
                </div>
                <KriteriaSandi sandi={kunciBaru} />
                <button
                  className="btn btn-utama pil"
                  type="button"
                  disabled={
                    sibuk ||
                    kunciBaru.length === 0 ||
                    kunciBaru !== ulangBaru ||
                    !sandiLulus(periksaSandi(kunciBaru))
                  }
                  onClick={() => onPulihBaru(frasa, kunciBaru)}
                >
                  {sibuk ? t('gerbang.memproses') : t('gerbang.pulih.pasang')}
                </button>
              </>
            )}
            <button className="tautan-biru" type="button" onClick={tutupPulih}>
              {t('gerbang.kembali')}
            </button>
          </div>
        )}

        {(galat || pesanLokal) && (
          <p className="sub" role="alert" style={{ color: 'var(--bahaya)' }}>
            {galat || pesanLokal}
          </p>
        )}

        {!jb.DI_TAURI && (
          <p className="sub kecil">{t('gerbang.contoh')}</p>
        )}
      </div>
    </div>
  )
}
