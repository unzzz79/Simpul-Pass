import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

/**
 * Kepala khusus ponsel.
 *
 * Di desktop identitas aplikasi ada di bilah atas + sidebar. Di ponsel
 * keduanya tidak muat, jadi satu kepala dipakai untuk dua keadaan:
 *
 *   daftar   lambang + nama brankas + jumlah item + pencarian
 *   halaman  lambang + JUDUL HALAMAN (tanpa pencarian, tanpa panah kembali)
 *
 * Perpindahannya dianimasikan: identitas memudar naik, judul memudar turun,
 * dan baris pencarian MENYUSUT tingginya. Semua lewat `transition` pada nilai
 * yang bisa dianimasikan (opacity, transform, grid-template-rows) - bukan
 * `display: none`, karena `display` tidak bisa dianimasikan dan hasilnya
 * akan melompat.
 */
export function KepalaPonsel({
  jumlah,
  judul,
  judulHalaman,
  onBrankas,
  onKunci,
  cari,
  onCari,
  tema,
  onTema,
  adaNotifikasi,
}: {
  jumlah: number
  judul: string
  /**
   * Kalau diisi, kepala berpindah ke modus halaman: judul ini menggantikan
   * identitas brankas dan pencarian disembunyikan. `null` = modus daftar.
   */
  judulHalaman: string | null
  onBrankas: () => void
  onKunci: () => void
  cari: string
  onCari: (v: string) => void
  tema: 'terang' | 'gelap'
  onTema: () => void
  adaNotifikasi: boolean
}) {
  const halaman = judulHalaman !== null

  return (
    <header className={'pon-kepala' + (halaman ? ' modus-halaman' : '')}>
      {/*
        Lambang + nama brankas jadi SATU tombol. Sebelumnya lambang adalah
        elemen terpisah di luar tombol, jadi menekannya tidak membuka apa pun -
        terasa seperti ikon mati di samping tombol. Sekarang seluruh bagian kiri
        kepala adalah satu bidang tekan yang membuka popup brankas.
      */}
      <div className="pon-kepala-teks">
        <button
          className="pon-identitas"
          onClick={onBrankas}
          aria-hidden={halaman}
          tabIndex={halaman ? -1 : 0}
        >
          <span className="pon-lambang">
            <Ikon ikon={IKON.simpul} size={19} />
          </span>
          <span className="pon-identitas-teks">
            <span className="pon-nama">{judul}</span>
            <span className="pon-sub">{t('pon.ringkas.item', { n: jumlah })}</span>
          </span>
        </button>

        <span className="pon-halaman-judul" aria-hidden={!halaman}>
          {/* key = nama halaman: berpindah halaman memutar ulang animasinya */}
          <span key={judulHalaman} className="pon-halaman-teks">
            {judulHalaman}
          </span>
        </span>
      </div>

      {/* kunci brankas: satu-satunya aksi keamanan yang perlu ada di mana saja */}
      <button className="pon-ikon" onClick={onKunci} title={t('nav.kunci')}>
        <Ikon ikon={IKON.kunci} size={17} />
        {adaNotifikasi && <span className="pon-titik" />}
      </button>

      <button className="pon-ikon" onClick={onTema} title={t(tema === 'gelap' ? 'nav.terang' : 'nav.gelap')}>
        <Ikon ikon={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={17} />
      </button>

      {/*
        Pencarian hanya milik halaman daftar. Yang menyusut adalah WADAHNYA,
        bukan `display: none` - supaya tinggi kepala ikut turun dengan halus.
      */}
      <div className={'pon-cari-wadah' + (halaman ? ' tutup' : '')} aria-hidden={halaman}>
        {/*
          Lapis tambahan ini wajib. `.pon-cari` punya `height: 34px`, dan
          tinggi tetap membuat tinggi min-content sel tidak bisa nol - baris
          `0fr` akan berhenti di 34px, bukan menutup. Pembungkus tanpa tinggi
          tetap + `overflow: hidden` membuat selnya benar-benar bisa menyusut
          ke 0, sementara isinya terpotong.
        */}
        <div className="pon-cari-isi">
          <div className="pon-cari">
            <Ikon ikon={IKON.cari} size={15} />
            <input
              className="pon-cari-input"
              type="text"
              value={cari}
              onChange={(e) => onCari(e.target.value)}
              placeholder={t('kepala.cari')}
              autoComplete="off"
              spellCheck={false}
              tabIndex={halaman ? -1 : 0}
            />
            {cari && (
              <button className="pon-cari-hapus" onClick={() => onCari('')} aria-label={t('umum.hapus')}>
                <Ikon ikon={IKON.silang} size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}