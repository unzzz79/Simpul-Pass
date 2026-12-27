import { t } from '../lib/bahasa'
import { salin } from '../lib/klip'
import type { Item } from '../hook/useVault'
import { useTotp } from '../hook/useTotp'
import { Ikon, IKON } from './Ikon'
import { LingkarHitung } from './LingkarHitung'
import { Tile } from './Tile'

/**
 * Halaman 2FA Authenticator di Monitor (Kaka, 22 Des 2026, dirapikan lagi).
 *
 * Daftar akun login yang punya seed TOTP: thumbnail, judul, email, dan kode
 * 6 angka dalam pil biru transparan. Hitung mundur tidak lagi di tiap baris —
 * satu lingkaran di header (pojok kanan atas) dengan angka di tengahnya.
 * Sepuluh detik terakhir teks kode berubah merah. Mengetuk baris menyalin
 * kodenya.
 */
function BarisAuth({ item }: { item: Item }) {
  const { kode, sisa, galat } = useTotp(item.totp)
  const teks = kode ? kode.replace(/^(\d{3})(\d{3})$/, '$1 $2') : '••• •••'
  /* 5 detik terakhir memerah, dihitung dari jam dinding supaya sama persis
     dengan cincin di header yang bergerak per bingkai (Kaka, 28 Des 2026). */
  const merah = !!kode && 30000 - (Date.now() % 30000) <= 5000

  return (
    <button
      className="auth-baris"
      type="button"
      onClick={() => {
        if (kode) void salin(kode)
      }}
      title={t('auth.salin')}
    >
      <Tile kategori={item.kategori} ikon={item.ikon} domain={item.domain?.[0]} />
      <span className="rinci-teks">
        <span className="rinci-nama">{item.judul}</span>
        <span className="rinci-meta">{item.email || item.brankas}</span>
      </span>
      <span className="auth-kanan">
        <span
          className={
            'auth-kode' + (galat ? ' auth-galat' : '') + (merah ? ' merah' : '')
          }
        >
          {teks}
        </span>
      </span>
    </button>
  )
}

export function Auth2FA({
  items,
  onKembali,
}: {
  items: Item[]
  onKembali: () => void
}) {
  const daftar = items.filter((i) => i.kategori === 'login' && !!i.totp)

  return (
    <div className="halaman auth-halaman">
      <div className="halaman-kepala">
        <div className="halaman-judul">
          <button
            className="btn-ikon"
            type="button"
            title={t('umum.kembali')}
            onClick={onKembali}
          >
            <Ikon ikon={IKON.kiri} size={16} />
          </button>
          <div>
            <h2>{t('auth.judul')}</h2>
            <p className="label" style={{ margin: 0 }}>
              {t('auth.sub', { n: daftar.length })}
            </p>
          </div>
        </div>
        {daftar.length > 0 && <LingkarHitung ukuran={44} />}
      </div>

      {daftar.length === 0 ? (
        <div className="kartu auth-kosong">
          <Ikon ikon={IKON.perisaiWaspada} size={26} />
          <p>{t('auth.kosong')}</p>
        </div>
      ) : (
        <>
          <p className="label auth-ket">{t('auth.ket')}</p>
          <div className="kartu daftar-auth">
            {daftar.map((it) => (
              <BarisAuth key={it.id} item={it} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
