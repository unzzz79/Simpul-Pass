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

import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
/* WAJIB paling awal: memasang jembatan sebelum `jembatan.ts` dievaluasi. */
import './pasang'
import AppModul from '../App'
import '@fontsource-variable/inter/wght.css'
import '../styles/tokens.css'
import '../styles/app.css'
import '../styles/ekstensi.css'

type Keadaan = 'memeriksa' | 'siap' | 'terkunci' | 'mati'

function BilahEkstensi({ keadaan, jumlah }: { keadaan: Keadaan; jumlah: number }) {
  const [pasKey, setPasKey] = useState<{ didukung: boolean; aktif: boolean }>({
    didukung: false,
    aktif: false,
  })
  const [pesan, setPesan] = useState('')
  const [sibuk, setSibuk] = useState(false)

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
  const [keadaan, setKeadaan] = useState<Keadaan>('memeriksa')
  const [jumlah, setJumlah] = useState(0)
  const [siap, setSiap] = useState(false)
  const [gagal, setGagal] = useState(0)

  /*
   * Status diperiksa HANYA selama brankas belum siap (26 Des 2026).
   *
   * Sebelumnya poll 2 detik jalan terus dan tiap poll memanggil native
   * messaging, yang berarti menyalakan simpul-host.exe baru — popup jadi berat
   * dan berkedip karena `siap` sempat jatuh ke false tiap kali satu jawaban
   * hilang. Sekarang: setelah siap, polling berhenti; kalau jawaban hilang,
   * butuh tiga kegagalan berturut-turut sebelum layar berganti.
   */
  const periksa = () => {
    chrome.runtime.sendMessage({ sumber: 'simpul-keadaan' }, (jawab) => {
      if (!jawab) {
        setGagal((n) => {
          const baru = n + 1
          if (baru >= 3) setSiap(false)
          setKeadaan(baru >= 3 ? 'mati' : 'memeriksa')
          return baru
        })
        return
      }
      setGagal(0)
      setJumlah(jawab.jumlah ?? 0)
      if (jawab.terbuka) {
        setKeadaan('siap')
        setSiap(true)
        return
      }
      setKeadaan('terkunci')
      setSiap(false)
    })
  }

  useEffect(() => {
    periksa()
  }, [])

  /* selama belum terbuka: cek tiap 3 detik + saat jendela kembali fokus */
  useEffect(() => {
    if (siap) return
    const jam = window.setInterval(periksa, 3000)
    window.addEventListener('focus', periksa)
    return () => {
      window.clearInterval(jam)
      window.removeEventListener('focus', periksa)
    }
  }, [siap])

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
        <BilahEkstensi keadaan={keadaan} jumlah={jumlah} />
      </div>
    )
  }

  return (
    <div className="ekst-akar">
      <div className="ekst-aplikasi">
        <AppModul />
      </div>
      <BilahEkstensi keadaan={keadaan} jumlah={jumlah} />
    </div>
  )
}

createRoot(document.getElementById('akar')!).render(
  <StrictMode>
    <Ekstensi />
  </StrictMode>,
)
