import { Ikon, IKON } from './Ikon'

type Props = {
  cari: string
  onCari: (nilai: string) => void
  onBuat: () => void
}

/** Header: merek, pencarian, tombol tampilan node (belum aktif) dan Buat. */
export function Kepala({ cari, onCari, onBuat }: Props) {
  return (
    <header className="header">
      <div className="merek">
        <span className="tanda">
          <Ikon ikon={IKON.simpul} size={15} />
        </span>
        SIMPUL
      </div>

      <div className="cari">
        <span className="kaca">
          <Ikon ikon={IKON.cari} size={15} />
        </span>
        <input
          className="input"
          placeholder="Cari di semua item…"
          value={cari}
          onChange={(e) => onCari(e.target.value)}
        />
        <span className="pintasan">Ctrl K</span>
      </div>

      <div className="aksi">
        <button className="btn btn-sekunder" disabled title="Mode node menyusul" style={{ opacity: 0.55 }}>
          <Ikon ikon={IKON.jaringan} size={14} /> Tampilan Node
        </button>
        <button className="btn btn-utama" onClick={onBuat}>
          <Ikon ikon={IKON.tambah} size={14} /> Buat
        </button>
      </div>
    </header>
  )
}