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

import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
/* WAJIB paling awal: memasang jembatan sebelum `jembatan.ts` dievaluasi. */
import './pasang'
import AppModul from '../App'
import { siapkanIkon } from '../lib/ikon-simpan'
import '@fontsource-variable/inter/wght.css'
import '../styles/tokens.css'
import '../styles/app.css'
import '../styles/ekstensi.css'
import '../styles/pindai.css'

type Keadaan = 'memeriksa' | 'siap' | 'terkunci' | 'mati'

/**
 * Apakah brankas pernah terbuka di sesi popup ini.
 *
 * Disimpan di tingkat modul karena `Ekstensi` bisa dipasang ulang; nilainya
 * hanya dipakai untuk memutuskan apakah layar kunci boleh digambar.
 */
let pernahTerbuka = false

function BilahEkstensi({
  keadaan,
  jumlah,
  sebab,
}: {
  keadaan: Keadaan
  jumlah: number
  sebab: string
}) {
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
      ? sebab || 'Aplikasi SIMPUL tidak berjalan'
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
  /* Sebab sebenarnya kalau status gagal dibaca. Dulu popup hanya bisa menulis
     "Aplikasi SIMPUL tidak berjalan" untuk semua kegagalan; sekarang kalimat
     dari host ditampilkan apa adanya supaya ketahuan mana yang putus. */
  const [sebab, setSebab] = useState('')
  /* penanda modul: begitu pernah siap, layar kunci tidak boleh muncul lagi */
  const [pernahSiap] = useState(() => pernahTerbuka)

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
        /*
         * Empat jawaban hilang berturut-turut (8 detik) baru dianggap mati.
         *
         * Dua terlalu cepat: begitu popup dibuka, service worker ekstensi
         * sering masih bangun dan panggilan native pertama tidak dijawab,
         * sehingga popup sempat berkata "Aplikasi SIMPUL tidak berjalan"
         * padahal aplikasinya hidup (Kaka, 29 Des 2026: "layanan ga aktif
         * mulu").
         */
        setGagal((n) => {
          const baru = n + 1
          if (baru >= 4) setKeadaan('mati')
          return baru
        })
        return
      }
      setGagal(0)
      setSebab(jawab.galat ?? '')
      setJumlah(jawab.jumlah ?? 0)
      if (jawab.terbuka) {
        pernahTerbuka = true
        setKeadaan('siap')
        setSiap(true)
        return
      }
      setKeadaan('terkunci')
      setSiap(false)
    })
  }

  /*
   * Diperiksa HANYA selama brankas belum terbuka (26 Des 2026).
   *
   * Dulu poll 5 detik jalan terus. Tiap poll memanggil native messaging, dan
   * satu jawaban yang hilang sempat menjatuhkan `siap` ke false — akibatnya
   * `<App/>` dilepas lalu dipasang ulang tiap beberapa detik. Itulah "masih
   * kedip" yang Kaka lihat: layar berkedip, isi daftar kembali ke atas, dan
   * jendela terasa tidak bisa dipakai. Sekarang begitu terbuka, polling
   * berhenti dan App tidak pernah dilepas lagi.
   */
  useEffect(() => {
    if (siap) return
    periksa()
    const jam = window.setInterval(periksa, 2000)
    window.addEventListener('focus', periksa)
    return () => {
      window.clearInterval(jam)
      window.removeEventListener('focus', periksa)
    }
  }, [siap])

  /*
   * Tidak ada kolom kata sandi master di jendela ini (26 Des 2026).
   *
   * Membuka brankas tetap hanya boleh di aplikasi SIMPUL — mengetik kata sandi
   * master di dalam halaman peramban bukan tempatnya. Tetapi layar kosong
   * melompong juga membingungkan, jadi yang ditampilkan: logo, penjelasan satu
   * baris, dan tombol "Buka aplikasi SIMPUL".
   *
   * Jendela ini tidak lagi membuka aplikasi sendiri; Kaka yang menekan tombol,
   * supaya jendela yang muncul tidak berebut fokus saat popup cuma mau dilihat.
   */
  /*
   * Jangan gambar apa pun sebelum pemeriksaan pertama selesai (26 Des 2026).
   *
   * Popup ini lahir, langsung menggambar layar "Buka Simpul untuk menggunakan
   * ekstensi ini", lalu 1–1,5 detik kemudian menggambar aplikasi. Dua lukisan
   * berturut-turut itulah yang Kaka lihat sebagai "panel detail berkedip saat
   * pertama kali dibuka": mata menangkap layar kunci sekilas, lalu isinya
   * berganti. Sekarang selama `memeriksa` yang pertama, yang digambar hanya
   * latar kosong seukuran popup — satu lukisan, lalu langsung isi yang benar.
   */
  if (keadaan === 'memeriksa' && !pernahSiap) {
    return <div className="ekst-akar ekst-tunggu" />
  }

  if (!siap) {
    return (
      <div className="ekst-akar">
        <div className="ekst-kunci">
          <div className="ekst-kunci-lambang">
            <img src="../logo-warna.svg" alt="SIMPUL" width="40" height="40" />
          </div>
          <div className="ekst-kunci-nama">SIMPUL Pass</div>
          {/*
            Satu kalimat saja (26 Des 2026): "Buka Simpul untuk menggunakan
            ekstensi ini". Tidak ada kolom kata sandi master di sini — membuka
            brankas hanya boleh di aplikasi.
          */}
          <p className="ekst-kunci-ket">
            {keadaan === 'mati'
              ? 'Aplikasi SIMPUL belum berjalan.'
              : 'Buka Simpul untuk menggunakan ekstensi ini.'}
          </p>
          <button
            type="button"
            className="btn btn-utama ekst-kunci-tombol"
            onClick={() => {
              setGagal(0)
              chrome.runtime.sendMessage({ sumber: 'simpul-buka-app' })
            }}
          >
            Buka Simpul
          </button>
        </div>
        <BilahEkstensi keadaan={keadaan} jumlah={jumlah} sebab={sebab} />
      </div>
    )
  }

  return (
    <div className="ekst-akar">
      <div className="ekst-aplikasi">
        <AppModul />
      </div>
      <BilahEkstensi keadaan={keadaan} jumlah={jumlah} sebab={sebab} />
    </div>
  )
}

/*
 * TANPA StrictMode (26 Des 2026, temuan Rea).
 *
 * StrictMode sengaja menjalankan efek dua kali untuk menemukan efek yang tidak
 * bersih. Di jendela desktop itu tidak berbahaya karena Rust dipanggil
 * langsung; di popup setiap efek berarti satu proses `simpul-host.exe`, jadi
 * dobel efek = dobel proses = popup berkedip dan berat saat diuji dengan
 * `vite dev`. Bundel produksi tidak dobel, tetapi ongkos membuangnya nol dan
 * gejalanya membingungkan kalau muncul lagi.
 */
createRoot(document.getElementById('akar')!).render(<Ekstensi />)

/* Muat peta thumbnail ikon lebih awal, sebelum daftar selesai dimuat, supaya
   baris pertama sudah memakai ikon tersimpan dan tidak menunggu unduhan. */
siapkanIkon()
