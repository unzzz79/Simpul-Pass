import { Ikon, IKON } from '../Ikon'
import { t } from '../../lib/bahasa'

/**
 * Kepala khusus ponsel.
 *
 * Di desktop identitas aplikasi ada di bilah atas + sidebar. Di ponsel
 * keduanya tidak muat, jadi satu kepala memuat: lambang, nama brankas, satu
 * baris ringkas status keamanan, lalu lonceng dan avatar.
 */
export function KepalaPonsel({
  jumlah,
  judul,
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
  onBrankas: () => void
  onKunci: () => void
  cari: string
  onCari: (v: string) => void
  tema: 'terang' | 'gelap'
  onTema: () => void
  adaNotifikasi: boolean
}) {
  return (
    <header className="pon-kepala">
      <div className="pon-lambang">
        <Ikon ikon={IKON.simpul} size={19} />
      </div>

      {/* menekan nama brankas membuka daftar brankas: pengganti sidebar */}
      <button className="pon-identitas" onClick={onBrankas}>
        <span className="pon-nama">{judul}</span>
        <span className="pon-sub">
          {t('pon.monitor.ringkas', { n: jumlah })}
        </span>
      </button>

      {/* kunci brankas: satu-satunya aksi keamanan yang perlu ada di mana saja */}
      <button className="pon-ikon" onClick={onKunci} title={t('nav.kunci')}>
        <Ikon ikon={IKON.kunci} size={17} />
        {adaNotifikasi && <span className="pon-titik" />}
      </button>

      <button className="pon-ikon" onClick={onTema} title={t(tema === 'gelap' ? 'nav.terang' : 'nav.gelap')}>
        <Ikon ikon={tema === 'gelap' ? IKON.matahari : IKON.bulan} size={17} />
      </button>

      {/* pencarian pindah ke sini: bilah atas desktop disembunyikan di ponsel */}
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
        />
        {cari && (
          <button className="pon-cari-hapus" onClick={() => onCari('')} aria-label={t('umum.hapus')}>
            <Ikon ikon={IKON.silang} size={14} />
          </button>
        )}
      </div>
    </header>
  )
}