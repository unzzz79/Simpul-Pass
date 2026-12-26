/**
 * Jendela ekstensi = aplikasi SIMPUL sendiri.
 *
 * Yang dirender di sini adalah `<App />` yang sama dengan jendela desktop:
 * daftar item, panel rincian, kartu, tombol — semuanya dari komponen dan
 * stylesheet aplikasi. Tidak ada tata letak kedua yang perlu disamakan.
 *
 * Tambahan hanya satu: bilah bawah khas ekstensi (status sambungan, tombol
 * Passkey, dan "Isi di situs ini"), karena tiga hal itu tidak ada di aplikasi
 * desktop.
 */

import { StrictMode, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
/* WAJIB paling awal: memasang jembatan sebelum `jembatan.ts` dievaluasi. */
import './pasang'
import AppModul from '../App'
import '@fontsource-variable/inter/wght.css'
import '../styles/tokens.css'
import '../styles/app.css'
import '../styles/ekstensi.css'

type Keadaan = 'memeriksa' | 'siap' | 'terkunci' | 'mati'

function BilahEkstensi() {
  const [keadaan, setKeadaan] = useState<Keadaan>('memeriksa')
  const [jumlah, setJumlah] = useState(0)
  const [pasKey, setPasKey] = useState<{ didukung: boolean; aktif: boolean }>({
    didukung: false,
    aktif: false,
  })
  const [pesan, setPesan] = useState('')
  const [sibuk, setSibuk] = useState(false)

  const periksa = useCallback(() => {
    chrome.runtime.sendMessage({ sumber: 'simpul-keadaan' }, (jawab) => {
      if (chrome.runtime.lastError || !jawab) {
        setKeadaan('mati')
        return
      }
      setKeadaan(jawab.terbuka ? 'siap' : 'terkunci')
      setJumlah(jawab.jumlah ?? 0)
    })
  }, [])

  useEffect(() => {
    periksa()
    const jam = window.setInterval(periksa, 5000)
    return () => window.clearInterval(jam)
  }, [periksa])

  useEffect(() => {
    chrome.runtime.sendMessage({ sumber: 'simpul-passkey-status' }, (jawab) => {
      if (!chrome.runtime.lastError && jawab) {
        setPasKey({ didukung: !!jawab.didukung, aktif: !!jawab.aktif })
      }
    })
  }, [])

  const balikPasskey = () => {
    setSibuk(true)
    chrome.runtime.sendMessage(
      { sumber: 'simpul-passkey', nyala: !pasKey.aktif },
      (jawab) => {
        setSibuk(false)
        if (jawab?.ok) setPasKey((p) => ({ ...p, aktif: !p.aktif }))
        else setPesan(jawab?.galat ?? 'Gagal mengatur passkey.')
      },
    )
  }

  const isiDiSitus = () => {
    setSibuk(true)
    setPesan('')
    chrome.runtime.sendMessage({ sumber: 'simpul-isi-tab' }, (jawab) => {
      setSibuk(false)
      if (jawab?.ok) {
        setPesan('Terisi.')
        window.setTimeout(() => window.close(), 600)
        return
      }
      setPesan(jawab?.galat ?? 'Tidak ada akun untuk situs ini.')
    })
  }

  const teks =
    keadaan === 'mati'
      ? 'Aplikasi SIMPUL tidak berjalan'
      : keadaan === 'terkunci'
        ? 'Brankas terkunci'
        : keadaan === 'memeriksa'
          ? 'Memeriksa…'
          : `${jumlah} item`

  return (
    <div className="ekst-bilah">
      <span className={'ekst-titik ' + keadaan} />
      <span className="ekst-status">{pesan || teks}</span>
      {pasKey.didukung && (
        <button
          type="button"
          className={'ekst-passkey' + (pasKey.aktif ? ' aktif' : '')}
          onClick={balikPasskey}
          disabled={sibuk}
          title={
            pasKey.aktif
              ? 'SIMPUL Pass sedang menjadi penyedia passkey. Klik untuk mematikan.'
              : 'Klik supaya SIMPUL Pass menjadi penyedia passkey di peramban ini.'
          }
        >
          Passkey: {pasKey.aktif ? 'SIMPUL' : 'mati'}
        </button>
      )}
      <button
        type="button"
        className="btn btn-utama ekst-isi"
        onClick={isiDiSitus}
        disabled={sibuk || keadaan !== 'siap'}
      >
        Isi di situs ini
      </button>
    </div>
  )
}

/*
 * Jendela ekstensi TIDAK punya layar buka-kunci sendiri.
 *
 * `App` py terbuka menampilkan `Gerbang` (kolom kata sandi master) begitu
 * `status_vault` bilang terkunci. Dulu itu tidak sampai terjadi karena popup
 * hanya menampilkan daftar; sekarang popup memuat aplikasi utuh, jadi tanpa
 * penjaga ini Kaka akan diminta mengetik kata sandi master di dalam halaman
 * peramban — bukan hanya merepotkan, tapi juga menaruh sandi master di tempat
 * yang tidak semestinya.
 *
 * Aturannya: jendela ini hanya mengikuti aplikasi desktop. Kalau brankas
 * terkunci, tampilkan ajakan membuka aplikasi dan periksa ulang tiap dua detik
 * sampai terbuka. Begitu terbuka, `App` baru dipasang dan memuat itemnya.
 */
function Ekstensi() {
  const [siap, setSiap] = useState(false)
  const [gagal, setGagal] = useState(0)

  useEffect(() => {
    let hidup = true
    const periksa = () => {
      chrome.runtime.sendMessage({ sumber: 'simpul-keadaan' }, (jawab) => {
        if (!hidup) return
        if (!jawab) {
          /* Tidak ada jawaban sama sekali. Bisa berarti aplikasi mati, bisa
           * juga ekstensi baru dimuat ulang sebagian (service worker lama
           * belum mengenal pesan ini). Dihitung, bukan langsung diputus. */
          setGagal((n) => n + 1)
          setSiap(false)
          return
        }
        setGagal(0)
        setSiap(!!jawab.terbuka)
      })
    }
    periksa()
    const jam = window.setInterval(periksa, 2000)
    window.addEventListener('focus', periksa)
    return () => {
      hidup = false
      window.clearInterval(jam)
      window.removeEventListener('focus', periksa)
    }
  }, [])

  if (!siap) {
    return (
      <div className="ekst-akar">
        <div className="ekst-tunggu">
          <img className="ekst-tunggu-logo" src="../icon128.png" alt="" />
          <div className="ekst-tunggu-judul">
            {gagal > 2 ? 'Aplikasi SIMPUL tidak menjawab' : 'Brankas terkunci'}
          </div>
          <p className="ekst-tunggu-ket">
            {gagal > 2
              ? 'Pastikan aplikasi SIMPUL berjalan. Kalau sudah, muat ulang ekstensi ini di halaman pengaturan ekstensi peramban.'
              : 'Buka kunci di aplikasi SIMPUL. Setelah brankas terbuka, isinya muncul di sini sendiri.'}
          </p>
          <button
            type="button"
            className="btn btn-utama"
            onClick={() => {
              setGagal(0)
              chrome.runtime.sendMessage({ sumber: 'simpul-buka-app' })
            }}
          >
            Buka aplikasi
          </button>
        </div>
        <BilahEkstensi />
      </div>
    )
  }

  return (
    <div className="ekst-akar">
      <div className="ekst-aplikasi">
        <AppModul />
      </div>
      <BilahEkstensi />
    </div>
  )
}

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <Ekstensi />
  </StrictMode>,
)
