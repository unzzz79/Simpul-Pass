import { Ikon, IKON } from './Ikon'

type Props = {
  judul: string
  daftar: string[]
  onTutup: () => void
  onPilih: (nama: string) => void
}

/** Modal pilih brankas tujuan (dipakai menu "Pindahkan ke brankas lain"). */
export function PilihBrankas({ judul, daftar, onTutup, onPilih }: Props) {
  return (
    <div className="tirai" onClick={onTutup}>
      <div className="modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 420 }}>
        <h3>{judul}</h3>
        {daftar.length === 0 ? (
          <p className="label">Belum ada brankas.</p>
        ) : (
          <div style={{ display: 'grid', gap: 6 }}>
            {daftar.map((b) => (
              <button key={b} className="nav-item" onClick={() => onPilih(b)}>
                <span className="ikon-kat">
                  <Ikon ikon={IKON.pindah} size={16} />
                </span>
                {b}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}