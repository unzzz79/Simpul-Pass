import { t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'

type Props = {
  tampil: boolean
  onKlik: () => void
  /** ukuran ikon dalam piksel */
  ukuran?: number
  /** label pembaca layar saat sandi tersembunyi */
  labelSembunyi?: string
  labelTampil?: string
}

/**
 * Tombol mata dengan dua ikon bertumpuk: mata biasa saat sandi tersembunyi,
 * mata dicoret saat sandi terlihat. Peralihan ikonnya dianimasikan lewat CSS.
 */
export function TombolMata({
  tampil,
  onKlik,
  ukuran = 15,
  labelSembunyi = t('detail.tampilkan.sandi'),
  labelTampil = t('detail.sembunyikan.sandi'),
}: Props) {
  return (
    <button
      className="btn-ikon tombol-mata"
      type="button"
      onClick={onKlik}
      aria-label={tampil ? labelTampil : labelSembunyi}
      title={tampil ? labelTampil : labelSembunyi}
      aria-pressed={tampil}
    >
      <Ikon ikon={IKON.mata} size={ukuran} className={'lapis-mata' + (tampil ? '' : ' aktif')} />
      <Ikon
        ikon={IKON.mataTutup}
        size={ukuran}
        className={'lapis-mata' + (tampil ? ' aktif' : '')}
      />
    </button>
  )
}