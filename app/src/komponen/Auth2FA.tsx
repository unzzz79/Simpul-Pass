import { t } from '../lib/bahasa'
import { salin } from '../lib/klip'
import type { Item } from '../hook/useVault'
import { useTotp } from '../hook/useTotp'
import { Ikon, IKON } from './Ikon'
import { Tile } from './Tile'

/**
 * Halaman 2FA Authenticator di Monitor (Kaka, 22 Des 2026).
 *
 * Daftar akun login yang punya seed TOTP: thumbnail, judul, email, kode 6
 * angka, dan bar hitung mundur 30 detik. Mengetuk baris menyalin kodenya.
 * Tiap baris punya `useTotp` sendiri supaya penggantian kode tiap detik hanya
 * merender baris itu, bukan seluruh halaman.
 */
function BarisAuth({ item }: { item: Item }) {
  const { kode, sisa, galat } = useTotp(item.totp)
  const teks = kode ? kode.replace(/^(\d{3})(\d{3})$/, '$1 $2') : '••• •••'
  const persen = Math.max(0, Math.min(100, (sisa / 30) * 100))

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
        <span className={galat ? 'auth-kode auth-galat' : 'auth-kode'}>{teks}</span>
        {galat ? (
          <span className="auth-sisa">{t('auth.galat')}</span>
        ) : (
          <>
            <span className="auth-bar" aria-hidden="true">
              <span style={{ width: `${persen}%` }} />
            </span>
            <span className="auth-sisa">{sisa} dtk</span>
          </>
        )}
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
