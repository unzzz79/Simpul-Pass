import { useEffect, useState } from 'react'
import { cariKategori } from '../data/kategori'
import { faviconDomain } from '../lib/ikon'
import { Ikon, IKON } from './Ikon'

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

  return (
    <span
      className={besar ? 'tile-besar' : 'tile'}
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
      title={k?.nama ?? kategori}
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
      ) : (
        <Ikon ikon={k?.ikon ?? IKON.simpul} size={besar ? 22 : 16} />
      )}
    </span>
  )
}