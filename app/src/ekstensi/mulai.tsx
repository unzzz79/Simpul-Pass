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

import { StrictMode, useEffect, useRef, useState } from 'react'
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
        /* Dua jawaban hilang berturut-turut baru dianggap mati: satu jawaban
         * bisa hilang saat service worker ekstensi baru bangun. */
        setGagal((n) => {
          const baru = n + 1
          if (baru >= 2) setKeadaan('mati')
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
  /*
   * Kalau tidak ada jawaban sama sekali, JANGAN tinggalkan layar kosong
   * (26 Des 2026 — Kaka: "ga muncul apa apa").
   *
   * `keadaan` mulai dari 'memeriksa' dan hanya berubah setelah
   * `simpul-keadaan` dijawab. Kalau service worker ekstensi belum bangun atau
   * host tidak menjawab, popup tampil kosong selamanya. Jaring ini memaksa
   * layar "Buka aplikasi SIMPUL" muncul setelah 1,2 detik tanpa jawaban.
   */
  useEffect(() => {
    if (keadaan !== 'memeriksa') return
    const jaring = window.setTimeout(() => {
      setKeadaan((k) => (k === 'memeriksa' ? 'mati' : k))
    }, 1200)
    return () => window.clearTimeout(jaring)
  }, [keadaan])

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
   * Jangan tampilkan apa pun sebelum daftar benar-benar terisi (26 Des 2026).
   *
   * `App` menggambar keadaan kosong ("Brankas masih kosong") lalu berganti
   * menjadi daftar setelah `muat_awal` menjawab — di popup itu terbaca sebagai
   * kedipan isi. Selama belum ada satu baris pun, bingkai aplikasi dibuat
   * transparan; begitu baris pertama muncul, dipudarkan masuk 120 ms.
   */
  const wadahApp = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!siap) return
    const el = wadahApp.current
    if (!el) return
    let selesai = false

    /*
     * Tampilkan bingkai aplikasi secepat mungkin, JANGAN menunggu daftar.
     *
     * Percobaan pertama menunggu `.baris` muncul; akibatnya kalau pemuatan
     * gagal (host tidak menjawab) atau brankas kosong, popup tampak tidak
     * terbuka sama sekali — persis keluhan Kaka. Sekarang ada tiga jalan
     * keluar, mana pun yang lebih dulu: baris/keadaan kosong muncul, atau
     * 300 ms habis. Lebih baik tampil sedikit kosong lalu terisi daripada
     * tidak tampil.
     */
    const tampilkan = () => {
      if (selesai) return
      selesai = true
      el.style.opacity = '1'
    }
    el.style.transition = 'opacity 120ms ease-out'

    const cek = () => {
      if (selesai) return
      if (el.querySelector('.baris, .kosong-awal, .kosong, .monitor-baris, .kartu')) {
        tampilkan()
        return
      }
      if (performance.now() - mulai > 300) {
        tampilkan()
        return
      }
      requestAnimationFrame(cek)
    }
    const mulai = performance.now()
    cek()

    /* jaring terakhir: apa pun yang terjadi, jangan biarkan transparan */
    const jaring = window.setTimeout(tampilkan, 700)
    return () => window.clearTimeout(jaring)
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
  /* 'memeriksa' = belum tahu apa-apa; jangan gambar apa pun supaya tidak
     berkedip layar kunci lalu isi. Latar kosong sewarna aplikasi saja. */
  if (keadaan === 'memeriksa') {
    return (
      <div className="ekst-akar">
        <div className="ekst-kunci">
          <img className="ekst-kunci-logo" src="../icon128.png" alt="SIMPUL" />
          <div className="ekst-kunci-nama">SIMPUL Pass</div>
        </div>
        <BilahEkstensi keadaan={keadaan} jumlah={jumlah} />
      </div>
    )
  }

  if (!siap) {
    return (
      <div className="ekst-akar">
        <div className="ekst-kunci">
          <img className="ekst-kunci-logo" src="../icon128.png" alt="SIMPUL" />
          <div className="ekst-kunci-nama">SIMPUL Pass</div>
          <p className="ekst-kunci-ket">
            {keadaan === 'mati'
              ? 'Aplikasi SIMPUL belum berjalan. Buka aplikasinya untuk melihat brankas.'
              : 'Brankas terkunci. Buka aplikasinya, lalu buka kunci di sana — isi brankas muncul di sini sendiri.'}
          </p>
          <button
            type="button"
            className="btn btn-utama ekst-kunci-tombol"
            onClick={() => {
              setGagal(0)
              chrome.runtime.sendMessage({ sumber: 'simpul-buka-app' })
            }}
          >
            Buka aplikasi SIMPUL
          </button>
        </div>
        <BilahEkstensi keadaan={keadaan} jumlah={jumlah} />
      </div>
    )
  }

  return (
    <div className="ekst-akar">
      <div className="ekst-aplikasi" ref={wadahApp} style={{ opacity: 0 }}>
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
