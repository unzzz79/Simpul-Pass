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

function Ekstensi() {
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
