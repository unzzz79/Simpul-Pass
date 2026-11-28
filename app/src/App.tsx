import { useEffect, useMemo, useState } from 'react'
import { useTema } from './hook/useTema'
import { useTotp } from './hook/useTotp'
import { useVault, type Item } from './hook/useVault'
import * as jb from './jembatan'
import { DaftarItem } from './komponen/DaftarItem'
import { FormItem } from './komponen/FormItem'
import { Gerbang } from './komponen/Gerbang'
import { Kepala } from './komponen/Kepala'
import { PanelDetail } from './komponen/PanelDetail'
import { PilihBrankas } from './komponen/PilihBrankas'
import { Sidebar } from './komponen/Sidebar'
import { Splash } from './komponen/Splash'

const LAMA_SPLASH = 600
const LAMA_MEMUDAR = 160

export default function App() {
  const vault = useVault()
  const { tema, balik: balikTema } = useTema()

  const [splash, setSplash] = useState<'tampil' | 'keluar' | 'selesai'>('tampil')
  const [brankasAktif, setBrankasAktif] = useState<string | null>(null)
  const [dipilih, setDipilih] = useState<string | null>(null)
  const [cari, setCari] = useState('')
  const [urutNaik, setUrutNaik] = useState(true)
  const [form, setForm] = useState<Item | null>(null)
  const [pindah, setPindah] = useState<Item | null>(null)

  useEffect(() => {
    const a = setTimeout(() => setSplash('keluar'), LAMA_SPLASH)
    const b = setTimeout(() => setSplash('selesai'), LAMA_SPLASH + LAMA_MEMUDAR)
    return () => {
      clearTimeout(a)
      clearTimeout(b)
    }
  }, [])

  const itemAktif = vault.items.find((i) => i.id === dipilih) ?? vault.items[0] ?? null
  const { kode, sisa } = useTotp(itemAktif?.totp)

  const daftar = useMemo(() => {
    const q = cari.trim().toLowerCase()
    const cocok = vault.items.filter((i) => {
      if (brankasAktif && i.brankas !== brankasAktif) return false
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
  }, [vault.items, brankasAktif, cari, urutNaik])

  const sematan = vault.items.filter((i) => i.semat)

  /* ---------- aksi ---------- */

  const mintaBrankasBaru = async (): Promise<string | null> => {
    const nama = window.prompt('Nama brankas baru (mis. Game, Kerja)')
    if (!nama?.trim()) return null
    const jadi = await vault.buatBrankas(nama.trim())
    return jadi ? nama.trim() : null
  }

  const tombolBuat = async () => {
    if (vault.brankas.length === 0) {
      const nama = await mintaBrankasBaru()
      if (!nama) return
      setForm(jb.itemKosong('login', nama))
      return
    }
    setForm(jb.itemKosong('login', brankasAktif ?? vault.brankas[0]))
  }

  const simpanItem = async (item: Item) => {
    await vault.simpan(item)
    setForm(null)
  }

  const buang = async (item: Item) => {
    if (!window.confirm(`Pindahkan "${item.judul}" ke Sampah? Tidak bisa dibatalkan.`)) return
    await vault.hapus(item)
    setDipilih(null)
  }

  const sematkan = (item: Item) => vault.ubah(item, { semat: !item.semat })
  const gandakan = (item: Item) => vault.duplikat(item)

  const tambahTag = async (item: Item) => {
    const nama = window.prompt('Nama tag baru')
    if (!nama?.trim()) return
    await vault.ubah(item, { tags: [...item.tags, nama.trim()] })
  }

  const pindahkan = async (item: Item, brankas: string) => {
    await vault.ubah(item, { brankas })
    setPindah(null)
  }

  /* ---------- tampilan ---------- */

  if (splash !== 'selesai') return <Splash keluar={splash === 'keluar'} />

  if (vault.gerbang !== null)
    return (
      <Gerbang
        mode={vault.gerbang}
        onKirim={vault.bukaDengan}
        galat={vault.galat}
        sibuk={vault.sibuk}
        key={vault.gerbang}
      />
    )

  return (
    <div className="jendela">
      <Kepala cari={cari} onCari={setCari} onBuat={tombolBuat} />

      <div className="isi">
        <Sidebar
          items={vault.items}
          brankas={vault.brankas}
          aktif={brankasAktif}
          tema={tema}
          onPilih={setBrankasAktif}
          onBrankasBaru={() => void mintaBrankasBaru()}
          onKunci={() => void vault.kunci()}
          onTema={balikTema}
          onSetelan={() => window.alert('Setelan belum ada di versi ini.')}
        />

        <DaftarItem
          daftar={daftar}
          sematan={sematan}
          totalItem={vault.items.length}
          aktifId={itemAktif?.id ?? null}
          urutNaik={urutNaik}
          onPilih={setDipilih}
          onBalikUrut={() => setUrutNaik((v) => !v)}
        />

        <PanelDetail
          item={itemAktif}
          kode={kode}
          sisa={sisa}
          idBrankas={vault.idBrankas}
          onSunting={() => itemAktif && setForm(itemAktif)}
          onHapus={() => itemAktif && void buang(itemAktif)}
          onSemat={() => itemAktif && void sematkan(itemAktif)}
          onGandakan={() => itemAktif && void gandakan(itemAktif)}
          onPindah={() => itemAktif && setPindah(itemAktif)}
          onTag={() => itemAktif && void tambahTag(itemAktif)}
        />
      </div>

      {form && (
        <FormItem
          awal={form}
          brankasList={vault.brankas}
          onTutup={() => setForm(null)}
          onSimpan={simpanItem}
        />
      )}

      {pindah && (
        <PilihBrankas
          judul={`Pindahkan "${pindah.judul}" ke brankas`}
          daftar={vault.brankas}
          onTutup={() => setPindah(null)}
          onPilih={(b) => void pindahkan(pindah, b)}
        />
      )}
    </div>
  )
}