import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useBahasa } from './hook/useBahasa'
import { usePengaturan } from './hook/usePengaturan'
import { useGulirLembut } from './hook/useGulirLembut'
import { useKunciPintasan } from './hook/useKunciPintasan'
import { useMunculDaftar } from './hook/useMunculDaftar'
import { useUjungGulir } from './hook/useUjungGulir'
import { useModeNavigasi } from './hook/useModeNavigasi'
import { useRiwayatLapis, usePenjagaKeluar } from './hook/useRiwayatLapis'
import { adaJembatanSidik, sidikBatalkanGanti, sidikKonfirmasi, sidikKonfirmasiGanti, sidikHapus, sidikPerbarui, sidikSiap, sidikTersedia } from './lib/sidik'
import { useTema, type Tema } from './hook/useTema'
import { useVault, type Item } from './hook/useVault'
import * as jb from './jembatan'
import { jumlahItem, t } from './lib/bahasa'
import { kabar } from './lib/kabar'
import { hariSejak } from './lib/format'
import { bacaPasskey, cariLoginPasangan, cariPasskey, kandidatPasskey, punyaPasskey, semuaPasskey } from './lib/passkey'
import { ikonBrankas } from './lib/brankas-ikon'
import { bukaHalamanRilis, diAndroid, disembunyikan, periksaPembaruan } from './lib/perbarui'
import { DaftarItem, type Saring } from './komponen/DaftarItem'
import { KartuItem } from './komponen/KartuItem'
import { bacaLampiran, pindahkanLampiran } from './komponen/Lampiran'
import { ImporBerkas } from './komponen/ImporBerkas'
import { Gerbang } from './komponen/Gerbang'
import { FrasePemulihan } from './komponen/FrasePemulihan'
import { Kabar } from './komponen/Kabar'
import { Ikon, IKON } from './komponen/Ikon'
import { Konfirmasi } from './komponen/Konfirmasi'
import { MasukanTeks } from './komponen/MasukanTeks'
import { PilihAkun } from './komponen/PilihAkun'
import { MenuKecil } from './komponen/MenuKecil'
import { ModalBrankas } from './komponen/ModalBrankas'
import { Dukungan } from './komponen/Dukungan'
import { KartuPembaruan } from './komponen/KartuPembaruan'
import { Sampah } from './komponen/Sampah'
import { Kepala } from './komponen/Kepala'
import { BilahJendela } from './komponen/BilahJendela'
import { KanvasNode } from './komponen/KanvasNode'
import { Monitor, hitungMonitor } from './komponen/Monitor'
import { Auth2FA } from './komponen/Auth2FA'
import { Dikecualikan } from './komponen/Dikecualikan'
import { LingkarHitung } from './komponen/LingkarHitung'
import { RincianRisiko, type JenisRisiko } from './komponen/RincianRisiko'
import { useSempit } from './hook/useSempit'
import { PulihkanCadangan } from './komponen/PulihkanCadangan'
import { PanelDetail } from './komponen/PanelDetail'
import { Pengaturan } from './komponen/Pengaturan'
import { PilihBrankas } from './komponen/PilihBrankas'
import { Semat } from './komponen/Semat'
import { Sidebar } from './komponen/Sidebar'
import { KepalaPonsel } from './komponen/ponsel/KepalaPonsel'
import { NavBawah, type TabPonsel } from './komponen/ponsel/NavBawah'
import { Pembuat } from './komponen/ponsel/Pembuat'
import { LembarBuat } from './komponen/ponsel/LembarBuat'
import { LembarDetail } from './komponen/ponsel/LembarDetail'
import { LembarBrankas } from './komponen/ponsel/LembarBrankas'
import { DukungPonsel } from './komponen/ponsel/DukungPonsel'
import { LembarBrankasBaru } from './komponen/ponsel/LembarBrankasBaru'
import { Splash } from './komponen/Splash'

const LAMA_SPLASH = 600
const LAMA_MEMUDAR = 160

type Layar = 'brankas' | 'monitor' | 'rincian' | 'setelan' | 'sampah' | 'buat' | 'dukungan' | 'auth' | 'hitam'

export default function App() {
  /* animasi gembok di tengah layar sebelum brankas benar-benar terkunci */
  const [mengunci, setMengunci] = useState(false)
  const vault = useVault()
  const { pengaturan, ubah } = usePengaturan()
  const { tema, pilihan, setPilihan, balik: balikTema } = useTema()
  useGulirLembut()
  useKunciPintasan()
  useMunculDaftar()
  useUjungGulir()
  useModeNavigasi()

  /*
   * Di jendela ekstensi splash dilewati (26 Des 2026).
   *
   * Popup dibuka-tutup puluhan kali sehari dan animasi 760 ms itu terbaca
   * sebagai kedipan, bukan pembukaan. Di desktop tetap ada karena menutupi
   * jeda memuat brankas yang memang nyata.
   */
  const [splash, setSplash] = useState<'tampil' | 'keluar' | 'selesai'>(
    jb.DI_EKSTENSI ? 'selesai' : 'tampil',
  )
  const { bahasa, ganti: gantiBahasa } = useBahasa()
  const [layar, setLayar] = useState<Layar>('brankas')
  /* Kartu dukungan dibuka dari menu mengambang, bukan sebagai halaman. */
  const [dukunganBuka, setDukunganBuka] = useState(false)
  /* Pembaruan: versi baru yang tersedia, kosong bila tidak ada.
   * `pembaruan` = data versi (dipakai baris Setelan), `kartuUp` = apakah
   * kartu pojok kanan bawah sedang tampil. Dua state terpisah supaya
   * "Abaikan" hanya menyembunyikan kartu, bukan membuang info versinya. */
  const [pembaruan, setPembaruan] = useState<{ versi: string; catatan: string } | null>(null)
  const [kartuUp, setKartuUp] = useState(false)
  const cekPembaruan = useRef(0)
  /* Sampah dibuka dari menu Monitor: back kembali ke Monitor, bukan Brankas */
  const [sampahDariMonitor, setSampahDariMonitor] = useState(false)
  /* Animasi Monitor jalan tiap tab Monitor dibuka, tetapi TIDAK saat kembali
     dari sub-halaman (rincian/auth/hitam/sampah) - itu yang dulu berkedip. */
  const layarSebelum = useRef<Layar>('brankas')
  const animMonitor = useRef(true)
  if (layarSebelum.current !== layar) {
    if (layar === 'monitor') {
      animMonitor.current = !['rincian', 'auth', 'hitam', 'sampah'].includes(
        layarSebelum.current,
      )
    }
    layarSebelum.current = layar
  }
  /* tata letak ponsel: detail bisa dibuka dari Monitor/Rincian tanpa pindah layar */
  const sempit = useSempit()
  /* kartu risiko yang dibuka di halaman rincian (Monitor > kartu) */
  const [rinciRisiko, setRinciRisiko] = useState<JenisRisiko>('2fa')
  const [sidikNyala, setSidikNyala] = useState(false)

  /* status tombol sidik jari mengikuti penyimpanan native, disegarkan tiap gerbang berubah */
  useEffect(() => {
    setSidikNyala(sidikSiap())
  }, [vault.gerbang])

  /*
   * Periksa pembaruan tiap kali brankas berhasil dibuka (28 Des 2026).
   * Satu pemeriksaan per sesi buka-kunci: `cekPembaruan` dihitung supaya
   * render ulang tidak memicu permintaan jaringan berulang. Kegagalan
   * diabaikan — aplikasi ini tetap harus bisa dipakai tanpa internet.
   */
  useEffect(() => {
    if (vault.gerbang !== null) return
    const nomor = ++cekPembaruan.current
    void (async () => {
      const hasil = await periksaPembaruan()
      if (nomor !== cekPembaruan.current) return
      if (!hasil.versi) return
      setPembaruan(hasil)
      if (!disembunyikan(hasil.versi)) setKartuUp(true)
    })()
  }, [vault.gerbang])
  /*
   * Fade singkat setiap ganti halaman; kelas dilepas setelah animasi selesai.
   *
   * Wajib `useLayoutEffect`, bukan `useEffect`: `useEffect` jalan SETELAH
   * bingkai pertama dilukis, jadi halaman baru sempat tampil penuh lalu
   * melompat ke opacity 0 untuk memulai animasi. Di ponsel lompatan satu-dua
   * bingkai itu terbaca sebagai kedip (Kaka, 28 Des 2026: "malah rusak").
   */
  useLayoutEffect(() => {
    if (jb.DI_EKSTENSI) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const wadah = document.querySelector('.isi')
    if (!wadah) return
    /*
     * Lepas lalu pasang lagi supaya animasinya SELALU diulang.
     *
     * Kalau tab ditekan lagi sebelum 340 ms habis, kelas `.ganti` masih
     * terpasang dan menambahkannya kembali tidak memulai animasi baru -
     * halaman baru langsung muncul tanpa fade, terasa seperti patah. Membaca
     * `offsetWidth` memaksa peramban menghitung ulang gaya sehingga kelas
     * yang dipasang sesudahnya benar-benar memulai animasi dari awal.
     */
    wadah.classList.remove('ganti')
    void (wadah as HTMLElement).offsetWidth
    wadah.classList.add('ganti')
    const t = window.setTimeout(() => wadah.classList.remove('ganti'), 340)
    return () => window.clearTimeout(t)
  }, [layar])
  /*
   * Tab ponsel bukan keadaan terpisah: diturunkan dari `layar` supaya
   * keduanya tidak pernah berbeda (mis. desktop di Monitor, ponsel di Beranda).
   */
  /*
   * Judul halaman untuk kepala ponsel.
   *
   * `null` = halaman daftar item, kepala menampilkan identitas brankas +
   * pencarian. Selain daftar, kepala menampilkan judul halaman ini dan
   * pencarian disembunyikan (permintaan Kaka: "All item dan search hanya
   * muncul di halaman daftar item").
   */
  /* ringkasan Monitor untuk subjudul halaman rincian */
  const mRinci = hitungMonitor(vault.items)

  /* ada akun ber-2FA? kalau tidak, lingkaran hitung mundur disembunyikan (Kaka, 25 Des 2026) */
  const ada2fa = vault.items.some((i) => i.kategori === 'login' && !!i.totp)

  const judulHalaman: string | null =
    layar === 'monitor'
      ? t('monitor.judul')
      : layar === 'setelan'
        ? t('setelan.judul')
        : layar === 'dukungan'
          ? t('dukung.judul')
          : layar === 'sampah'
            ? t('sampah.judul')
            : layar === 'rincian'
              ? t(`monitor.risiko.${rinciRisiko}`)
              : layar === 'auth'
                ? t('auth.judul')
                : layar === 'hitam'
                  ? t('hitam.judul')
                  : null

  /* jumlah akun untuk baris kecil di bawah judul halaman rincian */
  const subHalaman =
    layar === 'rincian'
      ? t('rinci.dari', {
          a: (rinciRisiko === '2fa'
            ? mRinci.tanpa2fa
            : rinciRisiko === 'lemah'
              ? mRinci.lemah
              : rinciRisiko === 'sama'
                ? mRinci.ganda
                : mRinci.tua
          ).length,
          b: mRinci.total,
        })
      : layar === 'auth'
        ? t('auth.sub', {
            n: vault.items.filter((i) => i.kategori === 'login' && !!i.totp).length,
          })
        : layar === 'hitam'
          ? t('hitam.sub', { n: vault.items.filter((i) => i.kecuali_monitor).length })
          : null

  const tabPonsel: TabPonsel =
    layar === 'monitor'
      ? 'monitor'
      : layar === 'setelan'
        ? 'setelan'
        : layar === 'dukungan'
          ? 'dukung'
          : 'brankas'
  const pilihTab = (tab: TabPonsel) => {
    if (tab === 'monitor') setLayar('monitor')
    else if (tab === 'setelan') setLayar('setelan')
    else if (tab === 'dukung') setLayar('dukungan')
    else {
      setLayar('brankas')
      setDipilih(null)
    }
  }
  /** satu-satunya cara meminta konfirmasi — tidak lagi memakai window.confirm */
  const [konfirmasi, setKonfirmasi] = useState<null | {
    judul: string
    pesan: string
    teksYa: string
    bahaya?: boolean
    aksi: () => Promise<void>
    /** dipanggil juga saat kartu ditutup tanpa menekan Ya */
    onTutup?: () => void
  }>(null)

  /** Tanya Ya/Tidak lewat kartu Konfirmasi; hasil true = pemakai setuju. */
  const tanyaKonfirmasi = (judul: string, pesan: string, teksYa: string) =>
    new Promise<boolean>((resolve) => {
      setKonfirmasi({
        judul,
        pesan,
        teksYa,
        aksi: async () => {
          resolve(true)
        },
        onTutup: () => {
          resolve(false)
        },
      })
    })
  const [modalBrankas, setModalBrankas] = useState<
    null | { mode: 'baru'; asal: 'item' | 'samping' } | { mode: 'ubah'; nama: string }
  >(null)
  const [brankasAktif, setBrankasAktif] = useState<string | null>(null)
  const [dipilih, setDipilih] = useState<string | null>(null)
  /* layar asal detail dibuka: menentukan tujuan back setelah detail ditutup */
  const [asalDetail, setAsalDetail] = useState<'brankas' | 'monitor' | 'rincian'>('brankas')
  /*
   * `dipilih` = item yang SEDANG dibuka (boleh null).
   * `terakhirDibuka` = item yang TERAKHIR dibuka (tidak pernah dikosongkan oleh
   * tombol kembali).
   *
   * Dipisah karena penanda di daftar dulu membaca `itemAktif`, dan itemAktif
   * punya cadangan `?? vault.items[0]`: begitu `dipilih` dikosongkan saat detail
   * ditutup, penanda melompat ke item PERTAMA - bukan item yang barusan dibuka.
   * Gejala yang dilaporkan Kaka: buka item A lalu item B, penanda tetap di A.
   */
  const [terakhirDibuka, setTerakhirDibuka] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [urutNaik, setUrutNaik] = useState(true)
  const [kartu, setKartu] = useState<{ awal: Item | null; mulai: 'kategori' | 'form' } | null>(null)
  const [pindah, setPindah] = useState<Item | null>(null)
  const [saring, setSaring] = useState<Saring>(null)
  const [pilihMode, setPilihMode] = useState(false)
  const [terpilih, setTerpilih] = useState<string[]>([])
  const [pindahMassal, setPindahMassal] = useState(false)
  const [bukaImpor, setBukaImpor] = useState(false)
  /* pulihkan brankas dari berkas cadangan .simpul (tombol utama saat kosong) */
  const [bukaPulih, setBukaPulih] = useState(false)
  /* lembar pilihan saat tombol + di ponsel ditekan */
  const [lembarBuat, setLembarBuat] = useState(false)
  /* panel daftar brankas, dibuka dari nama brankas di kepala */
  const [lembarBrankas, setLembarBrankas] = useState(false)

  /*
   * Tombol BACK Android harus menutup HALAMAN BERLAPIS, bukan keluar aplikasi.
   *
   * Dulu menekan back di halaman "buat brankas" langsung menutup aplikasi,
   * karena WebView tidak punya riwayat sama sekali - pergantian halaman di sini
   * hanya state React, bukan alamat baru. Sekarang tiap halaman berlapis
   * mendorong satu entri riwayat, dan back menutupnya.
   *
   * Halaman TAB (Brankas/Monitor/Pengaturan/Dukung) TIDAK didaftarkan: itu
   * tujuan sejajar, bukan tumpukan - back tidak seharusnya mundur antar tab.
   */
  useRiwayatLapis({
    buka: lembarBuat || lembarBrankas,
    onTutup: () => {
      if (lembarBuat) {
        setLembarBuat(false)
        return
      }
      if (lembarBrankas) setLembarBrankas(false)
    },
  })

  /*
   * Halaman TAB (Dukung/Monitor/Pengaturan/Sampah) bukan lapisan bertumpuk,
   * jadi sebelumnya tidak terdaftar - dan back di sana langsung menutup
   * aplikasi. Kaka memintanya kembali ke daftar item.
   *
   * Karena `tabPonsel` diturunkan dari `layar`, penanda tab ikut berpindah
   * sendiri begitu `setLayar('brankas')` dijalankan: tidak ada state tab
   * kedua yang bisa melenceng.
   */
  useRiwayatLapis({
    buka: layar !== 'brankas',
    /* rincian dibuka dari Monitor, jadi back kembali ke Monitor dulu */
    onTutup: () =>
      setLayar(
        layar === 'sampah'
          ? sampahDariMonitor
            ? 'monitor'
            : 'brankas'
          : layar === 'rincian' || layar === 'auth' || layar === 'hitam'
            ? 'monitor'
            : 'brankas',
      ),
  })

  /* Penjaga keluar: di Android back di daftar harus ditekan dua kali. */
  usePenjagaKeluar()


  useEffect(() => {
    if (jb.DI_EKSTENSI) return
    const a = setTimeout(() => setSplash('keluar'), LAMA_SPLASH)
    const b = setTimeout(() => setSplash('selesai'), LAMA_SPLASH + LAMA_MEMUDAR)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])

  /*
   * Dipanggil popup ekstensi dengan `--baru`: langsung buka formulir item baru
   * begitu brankas terbuka. Dijalankan sekali saja; kalau brankas masih
   * terkunci, permintaan ini diabaikan karena belum ada brankas tujuan.
   */
  const baruDiminta = useRef(false)
  useEffect(() => {
    if (baruDiminta.current) return
    if (vault.gerbang !== null || vault.brankas.length === 0) return
    baruDiminta.current = true
    void jb
      .mintaBukaBaru()
      .then((ya) => {
        if (ya) setKartu({ awal: null, mulai: 'kategori' })
      })
      .catch(() => {})
  }, [vault.gerbang, vault.brankas.length])

  /* gerbang dibaca dari ref supaya pendengar peristiwa tidak perlu dipasang
     ulang tiap kali brankas dibuka/dikunci */
  const gerbangRef = useRef(vault.gerbang)
  gerbangRef.current = vault.gerbang

  /*
   * Isi brankas berubah dari jendela lain (26 Des 2026).
   *
   * Jendela ekstensi memakai brankas yang sama; tanpa pendengar ini, akun yang
   * ditambahkan dari popup tidak muncul di jendela desktop sampai aplikasi
   * ditutup. `muat` stabil (useCallback tanpa dependensi), jadi aman dipasang
   * sekali.
   */
  useEffect(() => {
    if (!jb.DI_TAURI) return
    let lepas: (() => void) | undefined
    let batal = false
    void (async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const un = await listen('data-berubah', () => {
          if (gerbangRef.current !== null) return
          void vault.muat()
        })
        if (batal) un()
        else lepas = un
      } catch {
        /* bukan lingkungan Tauri */
      }
    })()
    return () => {
      batal = true
      lepas?.()
    }
  }, [])

  /*
   * Permintaan yang sama datang dari instance KEDUA (26 Des 2026).
   *
   * Sekarang hanya ada satu jendela; simpul.exe yang dijalankan lagi tidak
   * membuka jendela baru, melainkan mengirim `--baru` ke jendela ini lewat
   * peristiwa `buka-baru`. Tanpa pendengar ini, tombol + di ekstensi berhenti
   * bekerja setelah aplikasi hidup.
   */
  useEffect(() => {
    if (!jb.DI_TAURI) return
    let lepas: (() => void) | undefined
    let batal = false
    void (async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const un = await listen('buka-baru', () => {
          if (gerbangRef.current !== null) return
          setKartu({ awal: null, mulai: 'kategori' })
        })
        if (batal) un()
        else lepas = un
      } catch {
        /* bukan lingkungan Tauri */
      }
    })()
    return () => {
      batal = true
      lepas?.()
    }
  }, [])

  const itemAktif = vault.items.find((i) => i.id === dipilih) ?? vault.items[0] ?? null

  /*
   * Satu-satunya jalan membuka detail sebuah item. Dipakai semua pemanggil
   * supaya penanda "terakhir dibuka" tidak pernah tertinggal.
   */
  const bukaItem = useCallback(
    (id: string, asal: 'brankas' | 'monitor' | 'rincian' = 'brankas') => {
      setAsalDetail(asal)
      setDipilih(id)
      setTerakhirDibuka(id)
    },
    [],
  )

  /* penanda daftar: item terakhir yang dibuka, dengan cadangan item pertama */
  const idPenanda =
    vault.items.find((i) => i.id === terakhirDibuka)?.id ?? vault.items[0]?.id ?? null

  /* ---------- kunci otomatis ---------- */

  const jamKunci = useRef<number | undefined>(undefined)

  useEffect(() => {
    if (vault.gerbang !== null || pengaturan.autoKunci <= 0) return

    const pasang = () => {
      window.clearTimeout(jamKunci.current)
      jamKunci.current = window.setTimeout(() => {
        setKartu(null)
        setPindah(null)
        void vault.kunci()
      }, pengaturan.autoKunci * 60_000)
    }

    const kejadian = ['pointerdown', 'keydown', 'wheel', 'focus']
    kejadian.forEach((k) => window.addEventListener(k, pasang, { passive: true }))
    pasang()

    return () => {
      kejadian.forEach((k) => window.removeEventListener(k, pasang))
      window.clearTimeout(jamKunci.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault.gerbang, pengaturan.autoKunci])

  /* ---------- daftar ---------- */

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase()
    const cocok = vault.items.filter((i) => {
      if (brankasAktif && i.brankas !== brankasAktif) return false
      if (saring === '2fa' && !i.totp) return false
      if (saring === 'baru3' && hariSejak(i.diubah) > 3) return false
      if (saring === 'baruBaru' && hariSejak(i.dibuat) > 3) return false
      if (saring === 'passkey' && !punyaPasskey(i)) return false
      if (saring?.startsWith('kat:') && i.kategori !== saring.slice(4)) return false
      if (!q) return true
      return (
        i.judul.toLowerCase().includes(q) ||
        (i.email ?? '').toLowerCase().includes(q) ||
        i.domain.some((d) => d.toLowerCase().includes(q))
      )
    })
    return cocok.sort((a, b) =>
      urutNaik ? a.judul.localeCompare(b.judul) : b.judul.localeCompare(a.judul),
    )
  }, [vault.items, brankasAktif, cari, urutNaik, saring])

  const sematan = vault.items.filter((i) => i.semat)

  /* ---------- aksi ---------- */

  /** Simpan dari kartu brankas: buat baru atau ubah yang sudah ada. */
  const simpanBrankas = async (nama: string, ikon: string, warna: string): Promise<boolean> => {
    if (!modalBrankas) return false

    if (modalBrankas.mode === 'ubah') {
      const jadi = await vault.ubahBrankas(modalBrankas.nama, nama, ikon, warna)
      if (!jadi) return false
      if (brankasAktif === modalBrankas.nama) setBrankasAktif(nama)
      return true
    }

    const jadi = await vault.buatBrankas(nama, ikon, warna)
    if (!jadi) return false
    setLayar('brankas')
    setBrankasAktif(nama)
    if (modalBrankas.asal === 'item') setKartu({ awal: jb.itemKosong('login', nama), mulai: 'form' })
    return true
  }

  /* Impor tidak lagi menuntut brankas tujuan — item masuk tanpa brankas dan
     tampil di "Semua item". Jadi tidak perlu membuat brankas apa pun lebih
     dulu, dan membuka lalu menutup layar impor tidak meninggalkan jejak. */
  const bukaImporCadangan = () => setBukaImpor(true)

  const tombolBuat = () => {
    if (vault.brankas.length === 0) {
      setModalBrankas({ mode: 'baru', asal: 'item' })
      return
    }
    setKartu({ awal: null, mulai: 'kategori' })
  }

  const simpanItem = async (item: Item) => {
    const lama = item.id ? vault.items.find((x) => x.id === item.id) : undefined
    const id = await vault.simpan(item)

    // Lampiran dikumpulkan di formulir sebagai data URL, lalu dipindah menjadi
    // berkas terenkripsi terpisah begitu item punya id.
    const baru = await pindahkanLampiran(id, item.tambahan?.lampiran)
    if (baru) {
      await vault.simpan({ ...item, id, tambahan: { ...item.tambahan, lampiran: baru } })
    }

    // Lampiran yang dihapus di formulir ikut dibuang dari disk.
    if (lama) {
      const sisa = new Set(
        bacaLampiran(baru ?? item.tambahan?.lampiran)
          .map((l) => l.id)
          .filter(Boolean),
      )
      for (const l of bacaLampiran(lama.tambahan?.lampiran)) {
        if (l.id && !sisa.has(l.id)) {
          await jb.hapusLampiran(id, l.id).catch(() => undefined)
        }
      }
    }

    setKartu(null)
  }

  /*
   * Autofill Android (18 Des 2026): selama brankas terbuka, kirim daftar
   * ringkas kredensial ke layanan autofill native lewat jembatan SimpulAutofill.
   * Saat dikunci, kirim daftar kosong supaya layanan tidak memegang apa pun.
   */
  useEffect(() => {
    const j = (window as unknown as {
      SimpulAutofill?: { atur: (s: string) => void; ambilSimpanan: () => string }
    }).SimpulAutofill
    if (!j) return
    /* brankas terbuka = gerbang null; 'buka'/'buat' = layar kunci */
    if (vault.gerbang !== null) {
      j.atur('[]')
      return
    }
    j.atur(
      JSON.stringify(
        vault.items
          .filter((i) => !!i.sandi)
          .map((i) => ({
            judul: i.judul,
            pengguna: i.email ?? i.tambahan?.pengguna ?? '',
            sandi: i.sandi ?? '',
            domain: i.domain[0] ?? '',
          })),
      ),
    )
  }, [vault.gerbang, vault.items])

  /* Jemput permintaan "simpan sandi" dari sistem lalu tanyakan ke pemakai. */
  const sibukAutofill = useRef(false)
  useEffect(() => {
    const j = (window as unknown as { SimpulAutofill?: { ambilSimpanan: () => string } }).SimpulAutofill
    if (!j || vault.gerbang !== null) return
    const periksa = () => {
      if (sibukAutofill.current) return
      try {
        const teks = j.ambilSimpanan()
        if (!teks || teks === '[]') return
        const arr = JSON.parse(teks) as { pengguna?: string; sandi?: string; asal?: string }[]
        const satu = arr.find((x) => x.sandi)
        if (!satu) return
        sibukAutofill.current = true
        window.setTimeout(() => (sibukAutofill.current = false), 4000)
        const asal = satu.asal || t('umum.aplikasi')
        const item: Item = {
          ...jb.itemKosong('login', brankasAktif ?? ''),
          judul: asal,
          email: satu.pengguna ?? '',
          sandi: satu.sandi ?? '',
          domain: satu.asal ? [satu.asal] : [],
        }
        setKonfirmasi({
          judul: t('autofill.simpan.judul'),
          pesan: t('autofill.simpan.pesan', { s: asal }),
          teksYa: t('autofill.simpan.ya'),
          aksi: async () => {
            await simpanItem(item)
          },
        })
      } catch {
        /* jembatan belum siap */
      }
    }
    const jam = window.setInterval(periksa, 2500)
    periksa()
    return () => window.clearInterval(jam)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vault.gerbang, brankasAktif])

  /*
   * Passkey Android (24 Des 2026): SIMPUL sebagai penyedia passkey.
   * Kotlin (CredentialProviderService) meneruskan permintaan sistem ke sini;
   * JS memegang brankas, Rust yang menandatangani (vault-core::passkey).
   */
  type PermintaanPasskey = {
    mode: 'buat' | 'pakai'
    requestJson: string
    clientDataHash: string
    origin: string
    privileged: boolean
    caller: string
    credId: string
    /* --- jalur desktop (ekstensi webAuthenticationProxy) --- */
    id?: number
    desktop?: boolean
    clientDataJSON?: string
    allowIds?: string[]
    excludeIds?: string[]
    perangkat?: string
  }
  const [permintaanPk, setPermintaanPk] = useState<PermintaanPasskey | null>(null)
  const pkProses = useRef(false)

  /* Kirim daftar RINGKAS passkey ke layanan native selama brankas terbuka. */
  useEffect(() => {
    const j = (window as unknown as { SimpulPasskey?: { aturDaftar: (s: string) => void } })
      .SimpulPasskey
    if (!j || vault.gerbang !== null) return
    const daftar = semuaPasskey(vault.items).map(({ item: i, pk }) => ({
      id: pk.id,
      rpId: pk.rp_id,
      rpNama: pk.rp_nama || pk.rp_id,
      pengguna: pk.nama_pengguna || pk.nama_tampil || i.judul,
      tampil: pk.nama_tampil || '',
    }))
    j.aturDaftar(JSON.stringify(daftar))
  }, [vault.gerbang, vault.items])

  /* Dengar permintaan passkey dari native (window.__simpulPasskey). */
  useEffect(() => {
    const jemput = () => {
      const j = (window as unknown as { SimpulPasskey?: { ambilPermintaan: () => string } })
        .SimpulPasskey
      if (!j) return
      try {
        const teks = j.ambilPermintaan()
        if (!teks) return
        setPermintaanPk(JSON.parse(teks) as PermintaanPasskey)
      } catch {
        /* jembatan belum siap */
      }
    }
    ;(window as unknown as { __simpulPasskey?: () => void }).__simpulPasskey = jemput
    /* jemput juga beberapa kali saat awal: WebView bisa memanggil sebelum React siap */
    const jam = [0, 400, 1200].map((ms) => window.setTimeout(jemput, ms))
    return () => {
      for (const id of jam) window.clearTimeout(id)
      delete (window as unknown as { __simpulPasskey?: () => void }).__simpulPasskey
    }
  }, [])

  useEffect(() => {
    if (!permintaanPk || vault.gerbang !== null || pkProses.current) return
    pkProses.current = true
    const j = (window as unknown as {
      SimpulPasskey?: { jawab: (s: string) => void; batal: () => void }
    }).SimpulPasskey
    /* Desktop: jawaban dikirim lewat perintah Tauri `passkey_jawab`. */
    const desktop = permintaanPk.desktop === true
    const idPk = permintaanPk.id ?? 0
    const balas = (respons: string) => {
      if (desktop) void jb.passkeyJawab(idPk, true, respons, '')
      else j?.jawab(respons)
    }
    const tolak = (pesan: string) => {
      if (desktop) void jb.passkeyJawab(idPk, false, '', pesan)
      else j?.batal()
    }
    const selesai = () => {
      pkProses.current = false
      setPermintaanPk(null)
    }
    void (async () => {
      try {
        const p = permintaanPk
        const q = JSON.parse(p.requestJson) as {
          challenge: string
          rp?: { id?: string; name?: string }
          user?: { id?: string; name?: string; displayName?: string }
          rpId?: string
        }
        if (p.mode === 'buat') {
          const rp = q.rp ?? {}
          const user = q.user ?? {}
          if (!rp.id) throw new Error('permintaan passkey tanpa domain')
          const setuju = await tanyaKonfirmasi(
            t('passkey.judul.buat'),
            t('passkey.pesan.buat', { s: rp.id, a: user.name || user.displayName || '' }),
            t('passkey.tombol.simpan'),
          )
          if (!setuju) {
            tolak('Dibatalkan.')
            return selesai()
          }
          const cd =
            p.clientDataJSON ??
            (p.privileged
              ? '{}'
              : JSON.stringify({
                  type: 'webauthn.create',
                  challenge: q.challenge,
                  origin: p.origin,
                  androidPackageName: p.caller,
                }))
          /* Situs mengirim excludeCredentials berisi passkey yang sudah
           * terdaftar; kalau SIMPUL sudah menyimpan salah satunya, tolak
           * seperti authenticator sungguhan (InvalidStateError). */
          if (p.excludeIds && p.excludeIds.length) {
            for (const { pk: x } of semuaPasskey(vault.items)) {
              if (p.excludeIds.includes(x.id)) {
                throw new Error('Passkey untuk akun ini sudah ada di SIMPUL.')
              }
            }
          }
          /*
           * Brankas kosong (vault baru): WebAuthn tidak meminta nama brankas,
           * jadi buat satu brankas bawaan dulu supaya item passkey bisa
           * disimpan. Tanpa ini simpan gagal "pilih brankas dulu".
           */
          let brankasPk = brankasAktif ?? vault.brankas[0] ?? ''
          if (!brankasPk) {
            brankasPk = 'Bawaan'
            try {
              await jb.buatBrankas(brankasPk, 'kerja', '#2563EB')
              await vault.muat()
            } catch {
              /* biarkan: error simpan akan dilaporkan di bawah */
            }
          }
          const sekarang = new Date()
          const pk = await jb.passkeyBuat({
            rp_id: rp.id,
            rp_nama: rp.name ?? '',
            user_id: user.id ?? '',
            nama_pengguna: user.name ?? '',
            nama_tampil: user.displayName ?? '',
            cadangan: false,
            hari: sekarang.toISOString().slice(0, 10),
            perangkat: p.perangkat ?? '',
            dibuat_pada: sekarang.toISOString(),
          })
          const respons = await jb.passkeyRegistrasi(pk, cd)
          /*
           * Passkey menempel ke item Login yang sudah ada (domain + akun
           * sama), persis cara sandi dan TOTP disimpan. Kalau belum ada
           * item Login pasangannya, buat satu item Login baru — bukan item
           * berkategori Passkey, supaya satu akun tetap satu baris.
           */
          const akunPk = user.name ?? ''
          const rpIdPk = rp.id
          const pasangan = cariLoginPasangan(vault.items, rpIdPk, akunPk)
          if (pasangan) {
            await vault.simpan({
              ...pasangan,
              tambahan: {
                ...pasangan.tambahan,
                passkey: JSON.stringify(pk),
                pengguna: pasangan.tambahan?.pengguna || akunPk,
              },
            })
          } else {
            const item: Item = {
              ...jb.itemKosong('login', brankasPk),
              judul: rp.name || rp.id,
              email: akunPk,
              domain: [rp.id],
              tambahan: { passkey: JSON.stringify(pk), pengguna: akunPk },
            }
            await vault.simpan(item)
          }
          balas(respons)
          selesai()
          kabar(t('passkey.kabar.buat', { s: rp.id }), 'aman')
        } else {
          const rpId = q.rpId ?? ''
          const allowIds = p.allowIds ?? []
          let ketemu = cariPasskey(vault.items, rpId, p.credId, allowIds)
          /* Situs tidak menyebut kredensial apa pun (Google kadang mengirim
           * daftar kosong). Baru di kasus itu tebakan domain boleh dipakai,
           * dan hanya kalau kandidatnya tepat satu — lebih dari satu berarti
           * ambigu, dan menebak adalah cara bug akun tertukar terjadi. */
          if (!ketemu && !p.credId && !allowIds.length) {
            const kandidat = kandidatPasskey(vault.items, rpId)
            if (kandidat.length > 1) {
              throw new Error(
                'Ada beberapa passkey untuk domain ini. Pilih akun lewat panel SIMPUL.',
              )
            }
            ketemu = kandidat[0] ?? null
          }
          const item = ketemu?.item
          const pk = ketemu?.pk
          if (!item || !pk) throw new Error('passkey untuk akun ini tidak ada di SIMPUL')
          const setuju = await tanyaKonfirmasi(
            t('passkey.judul.pakai'),
            t('passkey.pesan.pakai', {
              s: pk.rp_nama || pk.rp_id,
              a: pk.nama_pengguna || pk.nama_tampil || item.judul,
            }),
            t('passkey.tombol.masuk'),
          )
          if (!setuju) {
            tolak('Dibatalkan.')
            return selesai()
          }
          const cd =
            p.clientDataJSON ??
            (p.privileged
              ? '{}'
              : JSON.stringify({
                  type: 'webauthn.get',
                  challenge: q.challenge,
                  origin: p.origin,
                  androidPackageName: p.caller,
                }))
          const hasil = await jb.passkeyAsersi(pk, cd, p.privileged ? p.clientDataHash : undefined)
          const baru = JSON.parse(hasil.passkey) as jb.Passkey
          await vault.simpan({
            ...item,
            tambahan: {
              ...item.tambahan,
              passkey: JSON.stringify({ ...baru, terakhir: new Date().toISOString() }),
            },
          })
          balas(hasil.respons)
          selesai()
        }
      } catch (e) {
        kabar(jb.pesanError(e), 'bahaya')
        tolak(jb.pesanError(e))
        selesai()
      }
    })()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [permintaanPk, vault.gerbang])

  /*
   * Desktop (25 Des 2026): ekstensi webAuthenticationProxy menitipkan
   * permintaan passkey lewat peristiwa Tauri `passkey-minta`. Bentuknya
   * disamakan dengan permintaan Android supaya alur konfirmasi di atas
   * dipakai bersama; jawabannya lewat perintah `passkey_jawab`.
   */
  useEffect(() => {
    if (!jb.DI_TAURI) return
    let batal = false
    let lepas: (() => void) | undefined
    void (async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const un = await listen<{
          id: number
          mode: 'buat' | 'pakai'
          rpId: string
          rpNama: string
          userId: string
          userName: string
          userDisplay: string
          challenge: string
          origin: string
          clientDataJSON: string
          credId: string
          allowIds: string[]
          excludeIds: string[]
          perangkat?: string
        }>('passkey-minta', (ev) => {
          const d = ev.payload
          const requestJson =
            d.mode === 'buat'
              ? JSON.stringify({
                  challenge: d.challenge,
                  rp: { id: d.rpId, name: d.rpNama },
                  user: { id: d.userId, name: d.userName, displayName: d.userDisplay },
                })
              : JSON.stringify({ challenge: d.challenge, rpId: d.rpId })
          setPermintaanPk({
            mode: d.mode,
            requestJson,
            clientDataHash: '',
            origin: d.origin,
            privileged: false,
            caller: '',
            credId: d.credId || '',
            id: d.id,
            desktop: true,
            clientDataJSON: d.clientDataJSON,
            allowIds: d.allowIds ?? [],
            excludeIds: d.excludeIds ?? [],
            perangkat: d.perangkat ?? '',
          })
        })
        if (batal) un()
        else lepas = un
      } catch {
        /* bukan Tauri (mode demo) */
      }
    })()
    return () => {
      batal = true
      lepas?.()
    }
  }, [])

  const buang = (item: Item) => {
    setKonfirmasi({
      judul: t('sampah.buang.judul'),
      pesan: t('sampah.buang.pesan', { nama: item.judul }),
      teksYa: t('sampah.buang.tombol'),
      aksi: async () => {
        await vault.hapus(item)
        setDipilih(null)
      },
    })
  }

  const togglePilih = (id: string) =>
    setTerpilih((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]))

  const keluarPilih = () => {
    setPilihMode(false)
    setTerpilih([])
  }

  const hapusTerpilih = () => {
    if (terpilih.length === 0) return
    setKonfirmasi({
      judul: t('sampah.buang.judul'),
      pesan: t('sampah.buang.pesan.banyak', { n: terpilih.length }),
      teksYa: t('sampah.buang.tombol'),
      aksi: async () => {
        for (const id of terpilih) {
          const item = vault.items.find((i) => i.id === id)
          if (item) await vault.hapus(item)
        }
        keluarPilih()
      },
    })
  }

  const pindahkanTerpilih = async (brankas: string) => {
    for (const id of terpilih) {
      const item = vault.items.find((i) => i.id === id)
      if (item) await vault.ubah(item, { brankas })
    }
    setPindahMassal(false)
    keluarPilih()
  }

  const sematkan = (item: Item) => vault.ubah(item, { semat: !item.semat })
  /* 22 Des 2026: akun login yang dikecualikan tidak dihitung Monitor. */
  const kecualikan = (item: Item) =>
    vault.ubah(item, { kecuali_monitor: !item.kecuali_monitor })
  const gandakan = (item: Item) => vault.duplikat(item)

  /* `window.prompt` diganti kartu MasukanTeks: dialog bawaan peramban
     berjudul "tauri.localhost says" dan tidak mengikuti tema aplikasi. */
  const [tagBaru, setTagBaru] = useState<Item | null>(null)

  const tambahTag = (item: Item) => setTagBaru(item)

  /* Tautan manual: judul item lain yang dihubungkan pemakai. Disimpan di
     `tautan`, bukan `nodes` — `nodes` dihitung ulang Rust setiap simpan,
     jadi apa pun yang ditulis ke sana akan hilang. */
  const [pilihAkun, setPilihAkun] = useState<Item | null>(null)

  const hubungkan = async (judul: string) => {
    if (!pilihAkun) return
    const sudah = [...(pilihAkun.tautan ?? []), ...(pilihAkun.nodes ?? [])]
    if (sudah.some((x) => x.toLowerCase() === judul.toLowerCase())) {
      kabar(t('kabar.tautan.ada'), 'biasa')
      return
    }
    await vault.ubah(pilihAkun, { tautan: [...(pilihAkun.tautan ?? []), judul] })
  }

  /*
   * Lepas tautan manual. `nodes` tidak disentuh: isinya hasil hitung Rust dan
   * akan kembali sendiri. Karena pil tautan dan pil node tampil sama, pemakai
   * tidak perlu tahu bedanya — yang penting tautan yang salah bisa dibuang.
   */
  const lepasTautan = async (item: Item, judul: string) => {
    const sisa = (item.tautan ?? []).filter((x) => x !== judul)
    await vault.ubah(item, { tautan: sisa })
    kabar(t('kabar.tautan.lepas', { nama: judul }), 'biasa')
  }

  const simpanTag = async (nama: string) => {
    if (!tagBaru) return
    const ada = tagBaru.tags.some((x) => x.toLowerCase() === nama.toLowerCase())
    if (ada) {
      kabar(t('kabar.tag.ada'), 'biasa')
      return
    }
    await vault.ubah(tagBaru, { tags: [...tagBaru.tags, nama] })
  }

  /* Pil node membawa judul item tujuan. Judul bisa tidak unik, jadi dipilih
     yang pertama cocok — sama seperti pencarian di daftar. */
  const bukaNode = (judul: string) => {
    const tujuan = vault.items.find(
      (i) => i.judul.trim().toLowerCase() === judul.trim().toLowerCase(),
    )
    if (tujuan) bukaItem(tujuan.id)
  }

  const pindahkan = async (item: Item, brankas: string) => {
    await vault.ubah(item, { brankas })
    setPindah(null)
  }

  const bukaDariMonitor = (id: string, asal: 'monitor' | 'rincian') => {
    bukaItem(id, asal)
    /* Desktop: detail tampil di samping daftar, jadi pindah ke Brankas.
       Ponsel: detail adalah halaman penuh (portal) di atas layar sekarang —
       berpindah ke Brankas dulu membuat daftar item berkilas sesaat. */
    if (!sempit) setLayar('brankas')
  }

  const cadangkan = async () => {
    try {
      const tujuan = await vault.cadangkan()
      kabar(t('kabar.cadangan', { path: tujuan }), 'aman', 6000)
    } catch (e) {
      kabar(jb.pesanError(e), 'bahaya')
    }
  }

  const hapusBrankas = async () => {
    try {
      await vault.hapusVault()
      /* semua yang menunjuk ke brankas lama dibuang, supaya setelah brankas
         baru dibuat pemakai mendarat di daftar kosong — bukan di Setelan
         atau di item lama yang sudah tidak ada */
      setLayar('brankas')
      setDipilih(null)
      setBrankasAktif(null)
      setKartu(null)
      setPindah(null)
      setPindahMassal(false)
      setTerpilih([])
      setPilihMode(false)
      setSaring(null)
      setCari('')
      setModalBrankas(null)
    } catch (e) {
      kabar(jb.pesanError(e), 'bahaya')
    }
  }

  const gantiSandiUtama = async (lama: string, baru: string) => {
    /*
     * Kalau sidik jari aktif, ganti sandi WAJIB lewat konfirmasi sidik jari
     * dulu. Tanpa itu sandi tidak diganti sama sekali (Kaka, 20 Des 2026).
     * Satu sentuhan: prompt membawa cipher yang lalu dipakai menyimpan sandi
     * baru, jadi tidak ada prompt kedua.
     */
    const pakaiSidik = sidikSiap()
    if (pakaiSidik) {
      const izin = await sidikKonfirmasiGanti()
      if (izin !== 'ok') {
        sidikBatalkanGanti()
        throw new Error('sidik-batal')
      }
    }
    try {
      if (jb.DI_TAURI) await jb.gantiSandi(lama, baru)
    } catch (e) {
      if (pakaiSidik) sidikBatalkanGanti()
      throw e
    }
    if (pakaiSidik) {
      const hasil = await sidikPerbarui(baru)
      if (hasil !== 'ok') {
        /* sandi tersimpan tak bisa diperbarui - lebih aman matikan sidik jari */
        sidikHapus()
        setSidikNyala(false)
      }
    }
  }

  /* ---------- tampilan ---------- */

  if (splash !== 'selesai') return <Splash keluar={splash === 'keluar'} />

  if (vault.frasaBaru)
    return <FrasePemulihan frasa={vault.frasaBaru} onSelesai={vault.selesaiFrasa} />

  /*
   * Layar kunci juga jendela tanpa dekorasi: tanpa tiang, tidak ada cara
   * menutup atau memindahkan jendela saat brankas masih terkunci. Seluruh
   * layar dipakai sebagai area seret, tombol jendela menempel di kanan atas.
   */
  /*
   * Di jendela ekstensi layar kunci tidak pernah digambar (26 Des 2026).
   *
   * `useVault` mulai dari `gerbang: 'buka'` lalu menanyakannya ke Rust; di
   * antara dua saat itu `Gerbang` sempat tergambar sekejap — itulah "login
   * sesaat lalu menghilang" yang Kaka lihat. Jendela ekstensi hanya dipasang
   * setelah brankas terbuka, jadi cabang ini cukup kosong.
   */
  if (vault.gerbang !== null && jb.DI_EKSTENSI) return null

  if (vault.gerbang !== null)
    return (
      <div className="layar-kunci" data-tauri-drag-region="deep">
        <Gerbang
          mode={vault.gerbang}
          onKirim={vault.bukaDengan}
          onPulih={vault.pulihDengan}
          onPulihBaru={vault.pulihDenganKunciBaru}
          onBersih={vault.bersihkanGalat}
          galat={vault.galat}
          sibuk={vault.sibuk}
          key={vault.gerbang}
        />
        <BilahJendela />
      </div>
    )

  /*
   * Jumlah item di kepala mengikuti brankas yang sedang dipilih (18 Des 2026).
   * Sebelumnya selalu total seluruh brankas - Kaka melihat "270 item" padahal
   * brankas yang dibuka kosong.
   */
  const gayaAktif = brankasAktif ? vault.gayaBrankas[brankasAktif] : undefined
  const jumlahAktif = brankasAktif
    ? vault.items.filter((i) => i.brankas === brankasAktif).length
    : vault.items.length

  const lapisDetail = (
    <LembarDetail
      terbuka={!!dipilih}
      onTutup={() => {
        /* tutup detail: kembali ke layar asalnya (Monitor/Rincian),
           bukan selalu ke daftar brankas */
        const asal = asalDetail
        setDipilih(null)
        setAsalDetail('brankas')
        if (asal !== 'brankas') setLayar(asal)
      }}
    >
    <PanelDetail
      key={itemAktif?.id ?? 'kosong'}
      item={itemAktif}
      items={vault.items}
      gaya={vault.gayaBrankas}
      idBrankas={vault.idBrankas}
      onSunting={() => {
        if (!itemAktif) return
        /*
         * Alur yang diminta Kaka: daftar item > detail item > sunting,
         * dan setelah selesai TETAP di detail item - bukan kembali ke
         * daftar.
         *
         * Karena itu `dipilih` sengaja TIDAK dikosongkan di sini.
         * Halaman detail hanya DISEMBUNYIKAN (`sembunyi={!!kartu}`),
         * jadi setelah formulir ditutup - lewat Simpan, panah, atau
         * BACK - pengguna mendarat kembali di detail item yang sama.
         *
         * Sebelumnya di sini ada `setDipilih(null)` untuk mencegah dua
         * halaman penuh hidup bersamaan. Masalah gestur yang dulu
         * ditakutkan tetap tertangani, tetapi dengan cara yang tidak
         * membuang posisi: halaman detail dilepas dari layar selama
         * formulir terbuka.
         */
        setKartu({ awal: itemAktif, mulai: 'form' })
      }}
      onHapus={() => itemAktif && void buang(itemAktif)}
      onSemat={() => itemAktif && void sematkan(itemAktif)}
      onKecualikan={() => itemAktif && void kecualikan(itemAktif)}
      onGandakan={() => itemAktif && void gandakan(itemAktif)}
      onPindah={() => itemAktif && setPindah(itemAktif)}
      onTag={() => itemAktif && tambahTag(itemAktif)}
      onHubungkan={() => itemAktif && setPilihAkun(itemAktif)}
      onBukaNode={bukaNode}
      onLepasNode={(judul) => itemAktif && void lepasTautan(itemAktif, judul)}
      onHapusPasskey={() => {
        if (!itemAktif) return
        const pk = bacaPasskey(itemAktif)
        if (!pk) return
        setKonfirmasi({
          judul: t('passkey.hapus.judul'),
          pesan: t('passkey.hapus.pesan', { s: pk.rp_nama || pk.rp_id }),
          teksYa: t('umum.hapus'),
          bahaya: true,
          aksi: async () => {
            const sisa = { ...itemAktif.tambahan }
            delete sisa.passkey
            await vault.simpan({ ...itemAktif, tambahan: sisa })
            kabar(t('passkey.kabar.hapus'), 'aman')
          },
        })
      }}
    />
    </LembarDetail>
  )
  /*
   * Properti bersama untuk kartu/lembar brankas.
   *
   * Kenapa dihitung sekali di sini: sampai 25 Des 2026 App selalu merender
   * `LembarBrankasBaru` (lembar penuh ponsel, tanpa bingkai dan tanpa latar
   * meredup) di SEMUA lebar layar. Di desktop itu bukan kartu di tengah
   * melainkan isi halaman yang menempel di atas daftar: judul, medan nama,
   * 60 ikon, 15 warna, dan tombol Simpan berjajar tanpa pembungkus -
   * "tampilannya tidak layak" (Kaka). `ModalBrankas` dipakai lagi di desktop
   * (kartu 520px di dalam .tirai-brankas), `LembarBrankasBaru` hanya saat
   * sempit. Keduanya menerima objek properti yang sama.
   */
  const propsBrankas = modalBrankas
    ? {
        mode: modalBrankas.mode,
        ada:
          modalBrankas.mode === 'ubah'
            ? vault.brankas.filter((b) => b !== modalBrankas.nama)
            : vault.brankas,
        awal:
          modalBrankas.mode === 'ubah'
            ? {
                nama: modalBrankas.nama,
                ikon: vault.gayaBrankas[modalBrankas.nama]?.ikon ?? 'kerja',
                warna: vault.gayaBrankas[modalBrankas.nama]?.warna ?? '#2563EB',
              }
            : undefined,
        jumlahItem:
          modalBrankas.mode === 'ubah'
            ? vault.items.filter((i) => i.brankas === modalBrankas.nama).length
            : 0,
        onSimpan: simpanBrankas,
        onHapus:
          modalBrankas.mode === 'ubah'
            ? async () => {
                const jadi = await vault.hapusBrankas(modalBrankas.nama)
                if (jadi && brankasAktif === modalBrankas.nama) setBrankasAktif(null)
                return jadi
              }
            : undefined,
        onTutup: () => setModalBrankas(null),
      }
    : null

  return (
    <div
      className={
        'jendela' +
        (pengaturan.tampilan === 'node' ? ' jendela-node' : '') +
        (layar === 'rincian' ? ' rinci-aktif' : '')
      }
    >
      {mengunci && (
        <div className="kunci-animasi" role="status" aria-live="polite">
          <Ikon ikon={IKON.kunci} size={46} />
        </div>
      )}
      <KepalaPonsel
        jumlah={jumlahAktif}
        judul={brankasAktif ?? t('nav.semua')}
        judulHalaman={judulHalaman}
        subHalaman={subHalaman}
        onKembali={
          layar === 'sampah'
            ? () => setLayar(sampahDariMonitor ? 'monitor' : 'brankas')
            : layar === 'rincian' || layar === 'auth' || layar === 'hitam'
              ? () => setLayar('monitor')
              : undefined
        }
        tampilMenu={layar === 'sampah'}
        sampah={
          layar === 'sampah'
            ? {
                ada: vault.sampah.length > 0,
                onPulihSemua: () =>
                  setKonfirmasi({
                    judul: t('sampah.pulih.semua.judul'),
                    pesan: t('sampah.pulih.semua.pesan', {
                      n: vault.sampah.length,
                    }),
                    teksYa: t('sampah.pulih.semua'),
                    aksi: async () => {
                      for (const s of vault.sampah) await vault.pulihkan(s.item.id)
                    },
                  }),
                onHapusSemua: () =>
                  setKonfirmasi({
                    judul: t('sampah.hapus.semua.judul'),
                    pesan: t('sampah.hapus.semua.pesan', {
                      n: vault.sampah.length,
                    }),
                    teksYa: t('sampah.hapus.semua'),
                    bahaya: true,
                    aksi: async () => {
                      await vault.kosongkanSampah()
                    },
                  }),
              }
            : undefined
        }
        onBrankas={() => setLembarBrankas(true)}
        onKunci={() => {
          /* gembok di tengah dulu ~700ms, baru benar-benar terkunci */
          setMengunci(true)
          window.setTimeout(() => {
            setMengunci(false)
            void vault.kunci()
          }, 700)
        }}
        cari={cari}
        onCari={setCari}
        tema={tema}
        onTema={balikTema}
        /* titik biru = ada filter atau urutan bukan bawaan yang aktif
           (Kaka, 19 Des 2026). Dulu oranye untuk item tanpa 2FA. */
        adaNotifikasi={saring !== null || !urutNaik}
        ikonVault={brankasAktif ? (gayaAktif?.ikon ?? 'kerja') : null}
        warnaVault={gayaAktif?.warna ?? '#1f4fd8'}
        saring={saring}
        onSaring={setSaring}
        urutNaik={urutNaik}
        onBalikUrut={() => setUrutNaik((v) => !v)}
        kanan={layar === 'auth' && ada2fa ? <LingkarHitung /> : undefined}
        pilihMode={pilihMode}
        onMasukPilih={() => {
          setPilihMode(true)
          setTerpilih([])
        }}
      />
      <Kepala
        cari={cari}
        onCari={setCari}
        onBuat={tombolBuat}
        kecil={
          <>
            <MenuKecil ikon={IKON.kotakEmpat} label={t('nav.brankas')} lebar={272} kelas="brankas">
              {/* kepala kartu memakai kelas yang sama dengan sidebar, supaya
                  huruf, jarak, dan tombol tambah persis sama */}
              <div className="judul-bagian">
                {t('nav.brankas')}
                <button
                  className="btn-ikon"
                  style={{ width: 22, height: 22 }}
                  onClick={() => setModalBrankas({ mode: 'baru', asal: 'samping' })}
                  title={t('nav.brankas.baru')}
                >
                  <Ikon ikon={IKON.tambah} size={13} />
                </button>
              </div>
              <button
                className={'nav-item' + (layar === 'brankas' && brankasAktif === null ? ' aktif' : '')}
                onClick={() => {
                  setLayar('brankas')
                  setBrankasAktif(null)
                }}
              >
                <span className="ikon-kat ikon-semua">
                  <Ikon ikon={IKON.simpul} size={16} />
                </span>
                <span className="nav-teks">
                  <span className="nav-nama">{t('nav.semua')}</span>
                  <span className="nav-jumlah">{jumlahItem(vault.items.length)}</span>
                </span>
              </button>
              {vault.brankas.map((b) => (
                <button
                  key={b}
                  className={'nav-item' + (layar === 'brankas' && brankasAktif === b ? ' aktif' : '')}
                  onClick={() => {
                    setLayar('brankas')
                    setBrankasAktif(b)
                  }}
                >
                  <span
                    className="ikon-kat"
                    style={{ background: (vault.gayaBrankas[b]?.warna ?? '#1f4fd8') + '1A', color: vault.gayaBrankas[b]?.warna ?? '#1f4fd8' }}
                  >
                    <Ikon ikon={ikonBrankas(vault.gayaBrankas[b]?.ikon)} size={15} />
                  </span>
                  <span className="nav-teks">
                    <span className="nav-nama">{b}</span>
                    <span className="nav-jumlah">
                      {jumlahItem(vault.items.filter((x) => x.brankas === b).length)}
                    </span>
                  </span>
                  <span className="nav-aksi">
                    <button
                      className="nav-edit"
                      type="button"
                      title={`Ubah ${b}`}
                      aria-label={`Ubah brankas ${b}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        setModalBrankas({ mode: 'ubah', nama: b })
                      }}
                    >
                      <Ikon ikon={IKON.pensil} size={13} />
                    </button>
                  </span>
                </button>
              ))}
            </MenuKecil>

            <MenuKecil ikon={IKON.daftarCentang} label={t('nav.menu')} lebar={232}>
              <div className="menu-kecil-judul">{t('nav.menu')}</div>
              {!jb.DI_EKSTENSI && (
                <button className={'nav-item' + (layar === 'monitor' ? ' aktif' : '')} onClick={() => setLayar('monitor')}>
                  <span className="ikon-kat"><Ikon ikon={IKON.monitor} size={15} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.monitor')}</span></span>
                </button>
              )}
              <button className={'nav-item' + (layar === 'sampah' ? ' aktif' : '')} onClick={() => { setSampahDariMonitor(false); setLayar('sampah') }}>
                <span className="ikon-kat"><Ikon ikon={IKON.sampah} size={15} /></span>
                <span className="nav-teks"><span className="nav-nama">{t('nav.sampah')}</span></span>
              </button>
              <button className={'nav-item' + (dukunganBuka ? ' aktif' : '')} onClick={() => setDukunganBuka(true)}>
                <span className="ikon-kat"><Ikon ikon={IKON.dukung} size={15} /></span>
                <span className="nav-teks"><span className="nav-nama">{t('nav.dukung')}</span></span>
              </button>
              <button className="nav-item" onClick={() => void vault.kunci()}>
                <span className="ikon-kat"><Ikon ikon={IKON.kunci} size={15} /></span>
                <span className="nav-teks"><span className="nav-nama">{t('nav.kunci')}</span></span>
              </button>
              <button className="nav-item" onClick={balikTema}>
                <span className="ikon-kat">
                  <Ikon ikon={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={15} />
                </span>
                <span className="nav-teks">
                  <span className="nav-nama">{tema === 'gelap' ? t('nav.terang') : t('nav.gelap')}</span>
                </span>
              </button>
              <button className={'nav-item' + (layar === 'setelan' ? ' aktif' : '')} onClick={() => setLayar('setelan')}>
                <span className="ikon-kat"><Ikon ikon={IKON.gerigi} size={15} /></span>
                <span className="nav-teks"><span className="nav-nama">{t('nav.setelan')}</span></span>
              </button>
            </MenuKecil>
          </>
        }
      />

      <div className={'isi' + (dipilih ? ' ada-pilihan' : '')}>
        <Sidebar
          items={vault.items}
          brankas={vault.brankas}
          aktif={layar === 'brankas' ? brankasAktif : null}
          tema={tema}
          layar={
            layar === 'buat' || layar === 'dukungan' || layar === 'rincian'
              ? layar === 'rincian'
                ? 'monitor'
                : 'brankas'
              : layar === 'auth' || layar === 'hitam'
                ? 'monitor'
                : layar
          }
          onPilih={(b) => {
            setLayar('brankas')
            setBrankasAktif(b)
          }}
          gaya={vault.gayaBrankas}
          onBrankasBaru={() => setModalBrankas({ mode: 'baru', asal: 'samping' })}
          onUbahBrankas={(nama) => setModalBrankas({ mode: 'ubah', nama })}
          onKunci={() => void vault.kunci()}
          onTema={balikTema}
          /* Monitor tidak ada di ekstensi (26 Des 2026): tanpa prop ini
             tombolnya tidak dirender sama sekali. */
          onMonitor={jb.DI_EKSTENSI ? undefined : () => setLayar('monitor')}
          onSampah={() => {
            setSampahDariMonitor(false)
            setLayar('sampah')
          }}
          jumlahSampah={vault.sampah.length}
          onSetelan={() => setLayar('setelan')}
        />

        {layar === 'brankas' && (
          <>
            <Semat items={sematan} aktifId={idPenanda} onPilih={bukaItem} />

            <DaftarItem
              daftar={daftar}
              totalItem={jumlahAktif}
              aktifId={idPenanda}
              urutNaik={urutNaik}
              saring={saring}
              pilihMode={pilihMode}
              terpilih={terpilih}
              onSaring={setSaring}
              onBalikUrut={() => setUrutNaik((v) => !v)}
              onMasukPilih={() => {
                setPilihMode(true)
                setTerpilih([])
              }}
              onKeluarPilih={keluarPilih}
              onTogglePilih={togglePilih}
              onHapusTerpilih={() => void hapusTerpilih()}
              onPindahTerpilih={() => setPindahMassal(true)}
              onPilih={(id) => {
                if (pilihMode) return
                bukaItem(id)
              }}
              onBuat={tombolBuat}
              onImpor={bukaImporCadangan}
              onPulih={() => setBukaPulih(true)}
              cari={cari}
            />

            {lapisDetail}
          </>
        )}

        {layar !== 'brankas' && sempit && lapisDetail}

        {/* Ekstensi: Monitor tidak pernah dirender (26 Des 2026). */}
        {layar === 'monitor' && !jb.DI_EKSTENSI && (
          <div className="kolom-penuh">
            <Monitor
              items={vault.items}
              brankas={vault.brankas}
              onBuka={(id) => bukaDariMonitor(id, 'monitor')}
              onKembali={() => setLayar('brankas')}
              onRincian={(jenis) => {
                setRinciRisiko(jenis)
                setLayar('rincian')
              }}
              onAuthenticator={() => setLayar('auth')}
              onDikecualikan={() => setLayar('hitam')}
              onSampah={() => {
                setSampahDariMonitor(true)
                setLayar('sampah')
              }}
              jumlahSampah={vault.sampah.length}
              animasi={animMonitor.current}
            />
          </div>
        )}

        {/* Turunan Monitor: tidak pernah dirender di ekstensi (26 Des 2026). */}
        {layar === 'rincian' && !jb.DI_EKSTENSI && (
          <div className="kolom-penuh">
            <RincianRisiko
              jenis={rinciRisiko}
              items={vault.items}
              onBuka={(id) => bukaDariMonitor(id, 'rincian')}
              onKembali={() => setLayar('monitor')}
            />
          </div>
        )}

        {layar === 'auth' && !jb.DI_EKSTENSI && (
          <div className="kolom-penuh">
            <Auth2FA items={vault.items} onKembali={() => setLayar('monitor')} />
          </div>
        )}

        {layar === 'hitam' && !jb.DI_EKSTENSI && (
          <div className="kolom-penuh">
            <Dikecualikan
              items={vault.items}
              onKembali={() => setLayar('monitor')}
              onPulihkan={(it) => void vault.ubah(it, { kecuali_monitor: false })}
            />
          </div>
        )}

        {layar === 'sampah' && (
          <div className="kolom-penuh">
            <Sampah
            onKembali={() =>
              setLayar(sampahDariMonitor ? 'monitor' : 'brankas')
            }
            isi={vault.sampah}
            onPulihkan={vault.pulihkan}
            onHapusPermanen={vault.hapusPermanen}
            onKosongkan={() => {
              setKonfirmasi({
                judul: t('sampah.kosongkan.judul'),
                pesan: t('sampah.kosongkan.pesan', { n: vault.sampah.length }),
                teksYa: t('sampah.kosongkan'),
                bahaya: true,
                aksi: async () => {
                  await vault.kosongkanSampah()
                },
              })
            }}
            />
          </div>
        )}

        {layar === 'dukungan' && (
          <div className="kolom-penuh">
            {/* Sebelumnya lembar ini position:fixed inset:0, jadi menutupi
                kepala ponsel - judul halaman, tombol kunci, dan tema hilang.
                Sekarang ia halaman biasa di dalam .isi, sama seperti Monitor
                dan Sampah, sehingga kepala tetap terlihat. */}
            <DukungPonsel onTutup={() => setLayar('brankas')} />
          </div>
        )}

        {layar === 'buat' && (
          <div className="kolom-penuh">
            <div className="halaman">
              <p className="pon-buat-ket">{t('pon.buat.ket')}</p>
              <button className="pon-buat-utama" onClick={tombolBuat}>
                <Ikon ikon={IKON.tambah} size={18} />
                {t('pon.buat.item')}
              </button>
              <div className="judul-halaman pon-buat-sub">{t('pon.tab.pembuat')}</div>
              <Pembuat />
            </div>
          </div>
        )}

        {layar === 'setelan' && (
          <div className="kolom-penuh">
            <Pengaturan
              pengaturan={pengaturan}
              ubah={ubah}
              temaPilihan={pilihan as Tema}
              setTema={setPilihan}
              lokasi={vault.lokasi}
              jumlahItem={vault.items.length}
              jumlahBrankas={vault.brankas.length}
              onCadangkan={cadangkan}
              onHapus={hapusBrankas}
              onGantiSandi={gantiSandiUtama}
              versiBaru={pembaruan?.versi}
              onPerbarui={() => {
                /* Android tidak punya plugin updater: APK dipasang manual. */
                if (diAndroid()) {
                  void bukaHalamanRilis()
                  return
                }
                /* Desktop: kartu yang memegang tombol pasang dan progresnya. */
                setKartuUp(true)
              }}
              sidikTersedia={sidikTersedia()}
              sidikAktif={sidikNyala}
              onSidikUbah={async (aktif) => {
                if (aktif) {
                  const hasil = await vault.aktifkanSidik()
                  if (hasil === 'ok') {
                    kabar(t('sidik.aktif'), 'aman')
                    setSidikNyala(true)
                  } else if (hasil !== 'batal') {
                    kabar(t('sidik.gagal'), 'bahaya')
                  }
                } else {
                  /* mematikan sidik jari wajib dikonfirmasi sidik jari dulu */
                  if (adaJembatanSidik()) {
                    const izin = await sidikKonfirmasi()
                    if (izin !== 'ok') return
                  }
                  vault.matikanSidik()
                  setSidikNyala(false)
                  kabar(t('sidik.mati'), 'biasa')
                }
              }}
              bahasa={bahasa}
              setBahasa={gantiBahasa}
              onImporSelesai={vault.muat}
              frasaDibuat={vault.frasaDibuat}
              ringkas={jb.DI_EKSTENSI}
              onKembali={() => setLayar('brankas')}
            />
          </div>
        )}
      </div>

      {!jb.DI_EKSTENSI && pengaturan.tampilan === 'node' && (
        <KanvasNode
          items={vault.items}
          cari={cari}
          onCari={setCari}
          onBuat={tombolBuat}
          onKeluarNode={() => ubah({ tampilan: 'daftar' })}
          menu={
            <>
              <MenuKecil ikon={IKON.kotakEmpat} label={t('nav.brankas')} lebar={272} kelas="brankas">
                <div className="judul-bagian">{t('nav.brankas')}</div>
                <button
                  className={'nav-item' + (brankasAktif === null ? ' aktif' : '')}
                  onClick={() => setBrankasAktif(null)}
                >
                  <span className="ikon-kat ikon-semua"><Ikon ikon={IKON.simpul} size={16} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.semua')}</span></span>
                </button>
                {vault.brankas.map((b) => (
                  <button
                    key={b}
                    className={'nav-item' + (brankasAktif === b ? ' aktif' : '')}
                    onClick={() => setBrankasAktif(b)}
                  >
                    <span
                      className="ikon-kat"
                      style={{
                        background: (vault.gayaBrankas[b]?.warna ?? '#1f4fd8') + '1A',
                        color: vault.gayaBrankas[b]?.warna ?? '#1f4fd8',
                      }}
                    >
                      <Ikon ikon={ikonBrankas(vault.gayaBrankas[b]?.ikon)} size={15} />
                    </span>
                    <span className="nav-teks"><span className="nav-nama">{b}</span></span>
                  </button>
                ))}
              </MenuKecil>

              <MenuKecil ikon={IKON.daftarCentang} label={t('nav.menu')} lebar={232}>
                <div className="menu-kecil-judul">{t('nav.menu')}</div>
                <button className="nav-item" onClick={() => { setLayar('monitor'); ubah({ tampilan: 'daftar' }) }}>
                  <span className="ikon-kat"><Ikon ikon={IKON.monitor} size={15} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.monitor')}</span></span>
                </button>
                <button className="nav-item" onClick={() => { setLayar('sampah'); ubah({ tampilan: 'daftar' }) }}>
                  <span className="ikon-kat"><Ikon ikon={IKON.sampah} size={15} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.sampah')}</span></span>
                </button>
                <button className="nav-item" onClick={() => void vault.kunci()}>
                  <span className="ikon-kat"><Ikon ikon={IKON.kunci} size={15} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.kunci')}</span></span>
                </button>
                <button className="nav-item" onClick={balikTema}>
                  <span className="ikon-kat">
                    <Ikon ikon={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={15} />
                  </span>
                  <span className="nav-teks">
                    <span className="nav-nama">{tema === 'gelap' ? t('nav.terang') : t('nav.gelap')}</span>
                  </span>
                </button>
                <button className="nav-item" onClick={() => { setLayar('setelan'); ubah({ tampilan: 'daftar' }) }}>
                  <span className="ikon-kat"><Ikon ikon={IKON.gerigi} size={15} /></span>
                  <span className="nav-teks"><span className="nav-nama">{t('nav.setelan')}</span></span>
                </button>
              </MenuKecil>
            </>
          }
        />
      )}

      {kartu && (
        <KartuItem
          awal={kartu.awal}
          mulai={kartu.mulai}
          brankasList={vault.brankas}
          brankasAwal={brankasAktif ?? vault.brankas[0]}
          onTutup={() => setKartu(null)}
          onSimpan={simpanItem}
        />
      )}

      {bukaImpor && (
        <ImporBerkas onSelesai={vault.muat} onTutup={() => setBukaImpor(false)} />
      )}

      {bukaPulih && (
        <PulihkanCadangan onSelesai={vault.muat} onTutup={() => setBukaPulih(false)} />
      )}

      {pindahMassal && (
        <PilihBrankas
          judul={`Pindahkan ${terpilih.length} item ke brankas`}
          daftar={vault.brankas}
          onTutup={() => setPindahMassal(false)}
          onPilih={(b) => void pindahkanTerpilih(b)}
        />
      )}

      {dukunganBuka && <Dukungan onTutup={() => setDukunganBuka(false)} />}
      {kartuUp && pembaruan && (
        <KartuPembaruan
          versi={pembaruan.versi}
          catatan={pembaruan.catatan}
          onTutup={() => setKartuUp(false)}
        />
      )}
      <Kabar />

      {pilihAkun && (
        <PilihAkun
          item={pilihAkun}
          semua={vault.items}
          onPilih={hubungkan}
          onTutup={() => setPilihAkun(null)}
        />
      )}

      {tagBaru && (
        <MasukanTeks
          judul={t('detail.tag.baru')}
          onSimpan={simpanTag}
          onTutup={() => setTagBaru(null)}
        />
      )}

      {konfirmasi && (
        <Konfirmasi
          judul={konfirmasi.judul}
          pesan={konfirmasi.pesan}
          teksYa={konfirmasi.teksYa}
          bahaya={konfirmasi.bahaya}
          onYa={konfirmasi.aksi}
          onTutup={() => {
            const f = konfirmasi.onTutup
            setKonfirmasi(null)
            f?.()
          }}
        />
      )}

      {modalBrankas && propsBrankas && sempit && <LembarBrankasBaru {...propsBrankas} />}

      {modalBrankas && propsBrankas && !sempit && <ModalBrankas {...propsBrankas} />}


      {pindah && (
        <PilihBrankas
          judul={`Pindahkan "${pindah.judul}" ke brankas`}
          daftar={vault.brankas}
          onTutup={() => setPindah(null)}
          onPilih={(b) => void pindahkan(pindah, b)}
        />
      )}

      <LembarBrankas
        terbuka={lembarBrankas}
        daftar={vault.brankas}
        gaya={vault.gayaBrankas}
        aktif={brankasAktif}
        jumlah={(nama) => vault.items.filter((i) => i.brankas === nama).length}
        onTutup={() => setLembarBrankas(false)}
        onPilih={(nama) => {
          setLayar('brankas')
          setBrankasAktif(nama)
        }}
        onSemua={() => {
          setLayar('brankas')
          setBrankasAktif(null)
        }}
        onBrankasBaru={() => setModalBrankas({ mode: 'baru', asal: 'samping' })}
        onUbah={(nama) => {
          /* tutup popup dulu, kalau tidak dialognya tertutup lapisan popup */
          setLembarBrankas(false)
          setModalBrankas({ mode: 'ubah', nama })
        }}
      />

      {/* tombol + mengambang: hanya di ponsel, di atas bilah tab */}
      {layar === 'brankas' && !kartu && !modalBrankas && (
        <button
          className="pon-fab"
          onClick={() => setLembarBuat(true)}
          aria-label={t('pon.buat.judul')}
        >
          <Ikon ikon={IKON.tambah} size={24} tebal={2.4} />
        </button>
      )}

      <LembarBuat
        terbuka={lembarBuat}
        onTutup={() => setLembarBuat(false)}
        onItem={() => {
          setLembarBuat(false)
          tombolBuat()
        }}
        onBrankas={() => {
          setLembarBuat(false)
          setModalBrankas({ mode: 'baru', asal: 'samping' })
        }}
      />

      {/*
        Bilah tab DISEMBUNYIKAN di halaman kategori, formulir baru, dan formulir
        sunting - ketiganya keadaan `kartu` terisi.

        Sebelumnya bilah tetap dirender dan z-index-nya (45) LEBIH TINGGI dari
        tirai kartu item (40), sehingga bilah benar-benar menumpuk di atas
        formulir. Dibuktikan dengan `elementFromPoint` di tengah bilah:
        hasilnya `pon-nav`, bukan isi formulir.

        Menyembunyikan (bukan menurunkan z-index) juga menghapus satu jalan
        keluar yang menyesatkan: pengguna bisa menekan tab lain dari tengah
        formulir dan meninggalkan isian yang belum disimpan.
      */}
      {!kartu && layar !== 'rincian' && layar !== 'auth' && layar !== 'hitam' && (
        <NavBawah aktif={tabPonsel} onPilih={pilihTab} />
      )}

    </div>
  )
}