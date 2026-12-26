import { useCallback, useEffect, useRef, useState } from 'react'
import { ITEM_DEMO } from '../data/contoh'
import * as jb from '../jembatan'
import { kabar } from '../lib/kabar'
import { sidikHapus, sidikPasang } from '../lib/sidik'

export type Gerbang = 'buat' | 'buka' | null
export type Item = jb.Item

const ID_BRANKAS_DEMO = 'demo-brankas-0000'

/** Warna & ikon brankas contoh — biar tiap brankas tidak biru semua. */
const GAYA_DEMO: Record<string, jb.Gaya> = {
  Kerja: { ikon: 'kerja', warna: '#2563EB' },
  Keuangan: { ikon: 'uang', warna: '#059669' },
  Hiburan: { ikon: 'film', warna: '#DB2777' },
  Rumah: { ikon: 'rumah', warna: '#EA580C' },
  Sosial: { ikon: 'hati', warna: '#8B5CF6' },
  Belanja: { ikon: 'belanja', warna: '#A16207' },
}

/**
 * Sumber data brankas.
 *
 * Satu tempat untuk semua aksi: buka/kunci, daftar item, brankas, dan
 * simpan/ubah/hapus. Di dalam Tauri semuanya lewat `jembatan` (Rust); di
 * browser dipakai data contoh di memori supaya tampilan bisa dipelajari.
 */
export function useVault() {
  /*
   * Di jendela ekstensi layar kunci tidak pernah digambar (26 Des 2026).
   *
   * `App` di sana hanya dipasang setelah `status_vault` bilang terbuka, jadi
   * nilai awal `'buka'` cuma menghasilkan satu bingkai berisi `Gerbang` —
   * itulah "login sesaat lalu menghilang" yang Kaka lihat. Mulai dari `null`
   * membuat bingkai pertama sudah berisi daftar.
   */
  const [gerbang, setGerbang] = useState<Gerbang>(jb.DI_EKSTENSI ? null : 'buka')

  /*
   * Kata sandi master yang baru saja dipakai membuka.
   *
   * Disimpan HANYA di memori (bukan state React, bukan penyimpanan) dan
   * dikosongkan saat brankas dikunci. Gunanya satu: mengaktifkan buka-dengan-
   * sidik jari dari Pengaturan tanpa meminta pengguna mengetik ulang sandi.
   */
  const sandiIngat = useRef('')
  const [items, setItems] = useState<Item[]>([])
  const [sampah, setSampah] = useState<jb.ItemSampah[]>([])
  const [daftarBrankas, setDaftarBrankas] = useState<string[]>([])
  const [gayaBrankas, setGayaBrankas] = useState<Record<string, jb.Gaya>>({})
  const [idBrankas, setIdBrankas] = useState('')
  const [frasaDibuat, setFrasaDibuat] = useState('')
  const [lokasi, setLokasi] = useState('')
  const [galat, setGalat] = useState('')
  const [sibuk, setSibuk] = useState(false)
  /** frasa pemulihan yang baru dibuat — ditampilkan sekali, lalu dilepas */
  const [frasaBaru, setFrasaBaru] = useState('')

  const muat = useCallback(async () => {
    if (jb.DI_TAURI) {
      const [isi, brankas, status, gaya, tong] = await Promise.all([
        jb.daftarItem(),
        jb.daftarBrankas(),
        jb.statusVault(),
        jb.daftarGayaBrankas(),
        jb.daftarSampah(),
      ])
      setItems(isi)
      setSampah(tong)
      setDaftarBrankas(brankas)
      setGayaBrankas(gaya ?? {})
      setIdBrankas(status.id_brankas)
      setFrasaDibuat(status.frasa_dibuat ?? '')
      setLokasi(status.lokasi)
    } else {
      setItems(ITEM_DEMO)
      setDaftarBrankas([...new Set(ITEM_DEMO.map((i) => i.brankas))])
      setGayaBrankas(GAYA_DEMO)
      setIdBrankas(ID_BRANKAS_DEMO)
    }
  }, [])

  /**
   * Muat seluruh isi brankas lewat satu perintah (`muat_awal`).
   *
   * Hanya dipakai jendela ekstensi. `muat()` di atas memanggil lima perintah
   * terpisah; di dalam Tauri itu murah, tetapi dari popup tiap perintah
   * menyalakan satu `simpul-host.exe`, sehingga popup tampil kosong ±1,5 detik.
   */
  const muatAwal = async () => {
    const d = await jb.muatAwal()
    setItems(d.item)
    setDaftarBrankas(d.brankas)
    setGayaBrankas(d.gaya ?? {})
    setSampah(d.sampah)
    setIdBrankas(d.status.id_brankas)
    setFrasaDibuat(d.status.frasa_dibuat ?? '')
    setLokasi(d.status.lokasi)
  }

  // tentukan layar awal: buat brankas, buka, atau langsung masuk
  useEffect(() => {
    if (!jb.DI_TAURI) return
    /* jendela ekstensi: semua isi brankas diambil dalam SATU perintah
     (`muat_awal`), bukan lima — tiap perintah menyalakan satu proses host */
    if (jb.DI_EKSTENSI) void muatAwal()
    jb.statusVault()
      .then((s) => {
        setIdBrankas(s.id_brankas)
        setFrasaDibuat(s.frasa_dibuat ?? '')
        setGerbang(s.terbuka ? null : s.ada_file ? 'buka' : 'buat')
      })
      .catch(() => setGerbang('buat'))
  }, [])

  useEffect(() => {
    if (gerbang === null) void muat()
  }, [gerbang, muat])

  /*
   * Brankas dibuka/dikunci dari jendela lain (26 Des 2026).
   *
   * Jendela ekstensi memakai brankas yang sama. Tanpa pendengar ini, membuka
   * brankas dari popup tidak melepas layar kunci di jendela desktop — dan
   * sebaliknya. Yang dibaca ulang hanya status, bukan isinya: isi tetap lewat
   * peristiwa `data-berubah`.
   */
  useEffect(() => {
    if (!jb.DI_TAURI) return
    let lepas: (() => void) | undefined
    let batal = false
    void (async () => {
      try {
        const { listen } = await import('@tauri-apps/api/event')
        const un = await listen<boolean>('brankas-berubah', (ev) => {
          setGerbang(ev.payload ? null : 'buka')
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

  const bukaDengan = async (sandi: string, jumlahKata = 12) => {
    setSibuk(true)
    setGalat('')
    try {
      if (jb.DI_TAURI) {
        if (gerbang === 'buat') {
          const hasil = await jb.buatVaultFrasa(sandi, jumlahKata)
          // frasa ditahan dulu; brankas baru dibuka setelah pemakai mencatat
          setFrasaBaru(hasil.frasa)
          return
        }
        await jb.bukaVault(sandi)
      }
      sandiIngat.current = sandi
      setGerbang(null)
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  /** Pemakai sudah mencatat frasa → masuk ke brankas. */
  const selesaiFrasa = () => {
    setFrasaBaru('')
    setGerbang(null)
  }

  /** Buka brankas dengan frasa pemulihan, bukan kata sandi. */
  /** buang pesan galat lama — dipakai saat pindah langkah di gerbang */
  const bersihkanGalat = () => setGalat('')

  /** pulihkan dengan frasa, sekaligus memasang kunci master baru */
  const pulihDenganKunciBaru = async (frasa: string, kunciBaru: string) => {
    setSibuk(true)
    setGalat('')
    try {
      if (jb.DI_TAURI) await jb.pulihkanGantiKunci(frasa, kunciBaru)
      sandiIngat.current = kunciBaru
      setGerbang(null)
      await muat()
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  const pulihDengan = async (frasa: string) => {
    setSibuk(true)
    setGalat('')
    try {
      if (jb.DI_TAURI) await jb.pulihkanVault(frasa)
      setGerbang(null)
    } catch (e) {
      setGalat(jb.pesanError(e))
    } finally {
      setSibuk(false)
    }
  }

  const hapusVault = async () => {
    if (jb.DI_TAURI) await jb.hapusVault()
    /* bersihkan semua jejak brankas lama, bukan hanya daftar item:
       kalau tidak, sampah/gaya/ID brankas lama masih terbawa ke brankas baru */
    setItems([])
    setSampah([])
    setDaftarBrankas([])
    setGayaBrankas({})
    setIdBrankas('')
    setFrasaDibuat('')
    setFrasaBaru('')
    setLokasi('')
    setGalat('')
    setGerbang('buat')
  }

  const cadangkan = async (): Promise<string> => {
    if (!jb.DI_TAURI) return 'Mode contoh: tidak ada berkas untuk dicadangkan.'
    /*
     * Android: Rust tidak bisa menulis ke folder publik (Read-only
     * file system), jadi isi brankas dikirim ke jembatan Kotlin yang menulis
     * lewat MediaStore. Desktop tetap memakai perintah Rust biasa.
     */
    const jembatan = typeof window !== 'undefined' ? window.SimpulCadangan : undefined
    if (jembatan) {
      /* Berkas paket (vault + lampiran) bisa besar. Kalau jembatan mendukung,
         Rust menulis paket ke cache lalu Kotlin menyalinnya tanpa base64. */
      if (jembatan.simpanBerkas) {
        const { nama, path } = await jb.siapkanCadanganBerkas()
        const hasil = jembatan.simpanBerkas(nama, path)
        if (hasil.startsWith('!')) throw new Error(hasil.slice(1))
        return hasil
      }
      const { nama, isi } = await jb.siapkanCadangan()
      const hasil = jembatan.simpan(nama, isi)
      if (hasil.startsWith('!')) throw new Error(hasil.slice(1))
      return hasil
    }
    return jb.cadangkanVault()
  }

  const kunci = async () => {
    if (jb.DI_TAURI) await jb.kunciVault()
    sandiIngat.current = ''
    setItems([])
    setDaftarBrankas([])
    setGerbang('buka')
  }

  /** Simpan sandi master untuk buka-biometrik (Android). */
  const aktifkanSidik = async (): Promise<string> => {
    if (!sandiIngat.current) return 'gagal'
    return sidikPasang(sandiIngat.current)
  }

  /** Matikan buka-biometrik dan hapus sandi tersimpan. */
  const matikanSidik = () => {
    sidikHapus()
  }

  const buatBrankas = async (
    nama: string,
    ikon = 'kerja',
    warna = '#2563EB',
  ): Promise<boolean> => {
    const bersih = nama.trim()
    if (!bersih) return false
    try {
      if (jb.DI_TAURI) {
        setDaftarBrankas(await jb.buatBrankas(bersih, ikon, warna))
        setGayaBrankas((p) => ({ ...p, [bersih]: { ikon, warna } }))
      } else if (!daftarBrankas.some((b) => b.toLowerCase() === bersih.toLowerCase())) {
        setDaftarBrankas((p) => [...p, bersih])
        setGayaBrankas((p) => ({ ...p, [bersih]: { ikon, warna } }))
      }
      return true
    } catch (e) {
      kabar(jb.pesanError(e), 'bahaya')
      return false
    }
  }

  /** Ubah nama/ikon/warna brankas yang sudah ada. */
  const ubahBrankas = async (
    lama: string,
    baru: string,
    ikon: string,
    warna: string,
  ): Promise<boolean> => {
    try {
      if (jb.DI_TAURI) {
        setDaftarBrankas(await jb.ubahBrankas(lama, baru, ikon, warna))
        await muat()
      } else {
        setDaftarBrankas((p) => p.map((b) => (b === lama ? baru : b)))
      }
      setGayaBrankas((p) => {
        const salinan = { ...p }
        delete salinan[lama]
        salinan[baru] = { ikon, warna }
        return salinan
      })
      return true
    } catch (e) {
      kabar(jb.pesanError(e), 'bahaya')
      return false
    }
  }

  /** Hapus brankas kosong. Yang masih berisi ditolak di sisi Rust. */
  const hapusBrankas = async (nama: string): Promise<boolean> => {
    try {
      if (jb.DI_TAURI) {
        setDaftarBrankas(await jb.hapusBrankas(nama))
        await muat()
      } else {
        setDaftarBrankas((p) => p.filter((b) => b !== nama))
      }
      setGayaBrankas((p) => {
        const salinan = { ...p }
        delete salinan[nama]
        return salinan
      })
      return true
    } catch (e) {
      kabar(jb.pesanError(e), 'bahaya')
      return false
    }
  }

  /** Simpan item, kembalikan id-nya (dipakai untuk menyimpan lampiran). */
  const simpan = async (item: Item): Promise<string> => {
    if (jb.DI_TAURI) {
      let id = item.id
      if (id) await jb.ubahItem(id, item)
      else id = await jb.tambahItem(item)
      await muat()
      return id
    }
    const id = item.id || String(Date.now())
    setItems((p) =>
      item.id
        ? p.map((x) => (x.id === item.id ? item : x))
        : [...p, { ...item, id, dibuat: hariDemo(), diubah: hariDemo() }],
    )
    return id
  }

  const ubah = async (item: Item, ubahan: Partial<Item>) => {
    const baru = { ...item, ...ubahan }
    if (jb.DI_TAURI) {
      await jb.ubahItem(baru.id, baru)
      await muat()
    } else {
      setItems((p) => p.map((x) => (x.id === baru.id ? baru : x)))
    }
  }

  /** Pindahkan ke Sampah — bukan hapus permanen. */
  const hapus = async (item: Item) => {
    if (jb.DI_TAURI) {
      await jb.hapusItem(item.id)
      await muat()
    } else {
      setItems((p) => p.filter((x) => x.id !== item.id))
      setSampah((p) => [...p, { item, dibuang: hariDemo() }])
    }
  }

  const pulihkan = async (id: string) => {
    if (jb.DI_TAURI) {
      await jb.pulihkanItem(id)
      await muat()
    } else {
      const balik = sampah.find((s) => s.item.id === id)
      if (balik) {
        setSampah((p) => p.filter((s) => s.item.id !== id))
        setItems((p) => [...p, balik.item])
      }
    }
  }

  const hapusPermanen = async (id: string) => {
    if (jb.DI_TAURI) {
      await jb.hapusPermanen(id)
      await muat()
    } else {
      setSampah((p) => p.filter((s) => s.item.id !== id))
    }
  }

  const kosongkanSampah = async () => {
    for (const s of sampah) await hapusPermanen(s.item.id)
  }

  const duplikat = async (item: Item) => {
    const salinan: Item = {
      ...item,
      id: '',
      judul: `${item.judul} (salinan)`,
      ubah_kali: 0,
      semat: false,
    }
    if (jb.DI_TAURI) {
      await jb.tambahItem(salinan)
      await muat()
    } else {
      setItems((p) => [...p, { ...salinan, id: String(Date.now()) }])
    }
  }

  return {
    gerbang,
    items,
    brankas: daftarBrankas,
    gayaBrankas,
    idBrankas,
    frasaDibuat,
    lokasi,
    galat,
    sibuk,
    frasaBaru,
    muat,
    bukaDengan,
    selesaiFrasa,
    pulihDengan,
    bersihkanGalat,
    pulihDenganKunciBaru,
    kunci,
    aktifkanSidik,
    matikanSidik,
    buatBrankas,
    ubahBrankas,
    hapusBrankas,
    simpan,
    ubah,
    hapus,
    sampah,
    pulihkan,
    hapusPermanen,
    kosongkanSampah,
    duplikat,
    hapusVault,
    cadangkan,
  }
}

/** Tanggal ISO hari ini (dipakai mode contoh di browser). */
function hariDemo(): string {
  const d = new Date()
  const bulan = String(d.getMonth() + 1).padStart(2, '0')
  const hari = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${bulan}-${hari}`
}