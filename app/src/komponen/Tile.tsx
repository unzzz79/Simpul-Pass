import { useEffect, useState } from 'react'
import { cariKategori } from '../data/kategori'
import { namaKategori } from '../lib/bahasa'
import { faviconDomain } from '../lib/ikon'
import { Ikon, IKON } from './Ikon'
import { Logo } from './Logo'
import { DI_EKSTENSI } from '../jembatan'

type Props = {
  kategori: string
  /** ikon khusus (data URL) kalau pemakai mengunggahnya sendiri */
  ikon?: string
  /** domain untuk mengambil favicon */
  domain?: string
  besar?: boolean
}

/**
 * Kotak ikon item. Urutan: ikon unggahan pemakai → favicon domain →
 * ikon kategori. Favicon diambil langsung dari domainnya, tanpa layanan pihak
 * ketiga, dan kalau gagal diam-diam jatuh ke ikon kategori.
 */
export function Tile({ kategori, ikon, domain, besar }: Props) {
  const k = cariKategori(kategori)
  const [gagal, setGagal] = useState(false)
  const ukuran = besar ? 44 : 32

  useEffect(() => {
    setGagal(false)
  }, [ikon, domain])

  const favicon = !ikon ? faviconDomain(domain) : null
  const pakaiGambar = Boolean(ikon) || Boolean(favicon && !gagal)

  /* Ikon bergambar (favicon atau unggahan) memakai pelat putih netral, bukan
     latar pastel kategori: favicon umumnya monokrom — terukur 6 dari 15 situs
     besar memakai logo hitam yang hilang di atas tile gelap. */
  const kelas = [besar ? 'tile-besar' : 'tile', pakaiGambar ? 'tile-gambar' : '']
    .filter(Boolean)
    .join(' ')

  return (
    <span
      className={kelas}
      style={{
        /* warna diserahkan ke CSS lewat variabel: tema gelap perlu meredupkan
           latar pastel, dan itu tidak bisa dilakukan dari gaya sebaris */
        ['--tile-latar' as string]: k?.latar ?? '#EFF6FF',
        ['--tile-warna' as string]: k?.warna ?? '#2563EB',
        width: besar ? 44 : undefined,
        height: besar ? 44 : undefined,
        overflow: 'hidden',
        padding: 0,
      }}
      title={namaKategori(kategori, k?.nama ?? kategori)}
    >
      {pakaiGambar ? (
        <img
          src={ikon || favicon || ''}
          alt=""
          width={ukuran - 12}
          height={ukuran - 12}
          style={{ objectFit: 'contain', borderRadius: 4 }}
          onError={() => setGagal(true)}
        />
      ) : DI_EKSTENSI ? (
        /* Ekstensi memakai logo aplikasi, bukan ikon kategori (26 Des 2026).
           Kaka minta thumbnail-nya SIMPUL, supaya daftar di popup langsung
           dikenali sebagai SIMPUL Pass dan tidak tertukar dengan ikon situs. */
        <Logo ukuran={besar ? 26 : 20} />
      ) : (
        <Ikon ikon={k?.ikon ?? IKON.simpul} size={besar ? 22 : 16} />
      )}
    </span>
  )
}