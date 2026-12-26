import { useEffect, useState } from 'react'
import { cariKategori } from '../data/kategori'
import { namaKategori } from '../lib/bahasa'
import { faviconDomain, tandaiFaviconGagal } from '../lib/ikon'
import { thumbnailAktif } from '../hook/usePengaturan'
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

  /*
   * Saklar "Thumbnail ikon domain" di Setelan (Kaka, 27 Des 2026).
   *
   * Saat dimatikan, semua baris memakai ikon kategori: tidak ada favicon yang
   * diunduh, tidak ada ikon unggahan yang dipakai. Ini bukan preferensi kosmetik
   * belaka — mematikannya membuat daftar nol permintaan jaringan.
   */
  const bolehThumbnail = thumbnailAktif()
  const favicon = !ikon && bolehThumbnail ? faviconDomain(domain) : null
  const pakaiGambar = bolehThumbnail && (Boolean(ikon) || Boolean(favicon && !gagal))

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
          /* `lazy` + `decoding="async"`: hanya favicon yang benar-benar terlihat
             yang diunduh dan di-decode. Tanpa ini, 173 gambar sekaligus membuat
             gulir popup tersendat (terukur 174 ms median, 18 dari 22 bingkai
             di atas 24 ms). */
          loading="lazy"
          decoding="async"
          style={{ objectFit: 'contain', borderRadius: 4 }}
          onError={() => {
            /* domain yang gagal diingat sekali saja; tanpa ini tiap baris yang
               digulir masuk mencoba lagi dan menggambar ulang (berat di popup) */
            if (!ikon) tandaiFaviconGagal(domain)
            setGagal(true)
          }}
        />
      ) : (
        <Ikon ikon={k?.ikon ?? IKON.simpul} size={besar ? 22 : 16} />
      )}
    </span>
  )
}