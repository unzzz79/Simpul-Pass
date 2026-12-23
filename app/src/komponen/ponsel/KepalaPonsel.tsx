import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'
import { ikonBrankas } from '../../lib/brankas-ikon'
import { LogoPadat } from '../LogoPadat'
import { MenuKepala } from './MenuKepala'
import type { Saring } from '../DaftarItem'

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
  subHalaman,
  onKembali,
  onBrankas,
  onKunci,
  cari,
  onCari,
  tema,
  onTema,
  adaNotifikasi,
  ikonVault,
  warnaVault,
  saring,
  onSaring,
  urutNaik,
  onBalikUrut,
  pilihMode,
  onMasukPilih,
  kanan,
  tampilMenu,
  sampah,
}: {
  jumlah: number
  judul: string
  /**
   * Kalau diisi, kepala berpindah ke modus halaman: judul ini menggantikan
   * identitas brankas dan pencarian disembunyikan. `null` = modus daftar.
   */
  judulHalaman: string | null
  /** baris kecil di bawah judul halaman (mis. "168 dari 261 akun login") */
  subHalaman?: string | null
  /**
   * Halaman berlapis (mis. rincian kartu risiko): panah kembali di kiri,
   * menu titik tiga disembunyikan - kepala tetap sama tinggi & gayanya
   * dengan halaman tab (Kaka, 22 Des 2026).
   */
  onKembali?: () => void
  onBrankas: () => void
  onKunci: () => void
  cari: string
  onCari: (v: string) => void
  tema: 'terang' | 'gelap'
  onTema: () => void
  adaNotifikasi: boolean
  /** ikon brankas aktif; null = Semua item (logo SIMPUL) */
  ikonVault: string | null
  warnaVault: string
  saring: Saring
  onSaring: (s: Saring) => void
  urutNaik: boolean
  onBalikUrut: () => void
  pilihMode: boolean
  onMasukPilih: () => void
  /** widget opsional di kanan kepala (mis. lingkaran hitung mundur 2FA) */
  kanan?: React.ReactNode
  /** paksa menu titik tiga tetap tampil walau ada panah kembali (Sampah) */
  tampilMenu?: boolean
  /** aksi halaman Sampah untuk menu titik tiga */
  sampah?: {
    ada: boolean
    onPulihSemua: () => void
    onHapusSemua: () => void
  }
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
      {onKembali && halaman && (
        <button
          className="pon-ikon-tombol pon-kembali"
          type="button"
          title={t('umum.kembali')}
          aria-label={t('umum.kembali')}
          onClick={onKembali}
        >
          <Ikon ikon={IKON.kiri} size={18} />
        </button>
      )}
      <div className="pon-kepala-teks">
        <button
          className="pon-identitas"
          onClick={onBrankas}
          aria-hidden={halaman}
          tabIndex={halaman ? -1 : 0}
        >
          <span
            className="pon-lambang"
            /* ikon + warna lambang mengikuti brankas aktif (permintaan Kaka
               18 Des 2026); "Semua item" memakai logo SIMPUL seperti desktop */
            style={
              ikonVault
                ? { background: warnaVault + '1A', color: warnaVault }
                : undefined
            }
          >
            {ikonVault ? (
              <Ikon ikon={ikonBrankas(ikonVault)} size={21} />
            ) : (
              <LogoPadat size={21} />
            )}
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
            {subHalaman && (
              <span className="pon-halaman-sub">{subHalaman}</span>
            )}
          </span>
        </span>
      </div>

      {kanan && <span className="pon-kepala-kanan">{kanan}</span>}

      {/* satu tombol menu menggantikan tombol tema + gembok (18 Des 2026) */}
      {/* 23 Des 2026: `tampilMenu` hanya MEMAKSA menu muncul (halaman Sampah);
          kalau false/undefined, menu tetap ikut aturan lama `!onKembali`.
          Sebelumnya `??` membuat App yang mengirim `false` menyembunyikan
          titik tiga di SEMUA halaman. */}
      {(tampilMenu || !onKembali) && (
      <MenuKepala
        tema={tema}
        onTema={onTema}
        onKunci={onKunci}
        adaNotifikasi={adaNotifikasi}
        daftar={!halaman}
        pilihMode={pilihMode}
        saring={saring}
        onSaring={onSaring}
        urutNaik={urutNaik}
        onBalikUrut={onBalikUrut}
        onMasukPilih={onMasukPilih}
        sampah={sampah}
      />
      )}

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
            <Ikon ikon={IKON.cari} size={16} />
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
                <Ikon ikon={IKON.silang} size={16} />
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}