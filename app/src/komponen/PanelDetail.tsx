import { memo, useEffect, useRef, useState } from 'react'
import { medanKategori } from '../data/jenis'
import type { Item } from '../hook/useVault'
import { DI_EKSTENSI, bukaTautan } from '../jembatan'
import { keUrl, tanggalIndo } from '../lib/format'
import { salin as salinAman } from '../lib/klip'
import { bagianMedan, labelMedan, t } from '../lib/bahasa'
import { useTotp } from '../hook/useTotp'
import { MedanSeed } from './MedanSeed'
import { TombolMata } from './TombolMata'
import { LampiranDaftar, bacaLampiran } from './Lampiran'
import { bacaKustom } from '../lib/kustom'
import { useSempit } from '../hook/useSempit'
import { MenuTitik3 } from './ponsel/MenuTitik3'
import { nilaiSandi } from '../lib/sandi'
import { ikonBrankas, warnaBrankas } from '../lib/brankas-ikon'
import { medanUmum } from '../data/jenis'
import { Ikon, IKON } from './Ikon'
import { MenuTambah } from './MenuTambah'
import { KartuPasskey } from './KartuPasskey'
import { LingkarHitung } from './LingkarHitung'

type Props = {
  item: Item | null
  /** seluruh item, untuk mendeteksi sandi yang dipakai ulang */
  items: Item[]
  /** rupa brankas: nama → ikon + warna, sama seperti di sidebar */
  gaya: Record<string, { ikon: string; warna: string }>
  idBrankas: string
  onSunting: () => void
  onHapus: () => void
  onSemat: () => void
  onGandakan: () => void
  onPindah: () => void
  onTag: () => void
  /** buka pemilih akun untuk menghubungkan ke item lain */
  onHubungkan: () => void
  /** pindah ke item lain lewat pil node (judul item tujuan) */
  onBukaNode: (judul: string) => void
  /** lepas tautan manual ke item lain */
  onLepasNode: (judul: string) => void
  /** kecualikan / kembalikan akun login dari penilaian Monitor */
  onKecualikan: () => void
  /** hapus kunci sandi (passkey) dari item ini */
  onHapusPasskey: () => void
}

/** Panel kanan: kepala item, menu titik tiga, lalu empat kartu. */
/**
 * Baris 2FA / TOTP — punya waktu sendiri.
 *
 * Hitung mundur berdetak tiap detik, dan sebelumnya hook-nya dipanggil di
 * `PanelDetail`: setiap detik SELURUH panel (kartu, semua field, daftar
 * lampiran) ikut dirender ulang. Di jendela desktop itu tidak terasa; di popup
 * 540px efeknya terlihat sebagai kedip pada panel rincian.
 *
 * Sekarang hanya komponen ini yang dirender ulang tiap detik. `memo` menjaga
 * agar induk tidak menggambar ulang dia saat tidak berubah.
 */
const BarisTotp = memo(function BarisTotp({ seed }: { seed: string }) {
  const { kode, sisa, galat } = useTotp(seed)
  const [kilau, setKilau] = useState(false)
  /*
   * 5 detik terakhir: angka kode memerah (diminta Kaka, 26 Des 2026).
   *
   * Sengaja TIDAK memakai `sisa <= 5` mentah-mentah sebagai satu-satunya
   * sumber. Di ekstensi ticker per detik sudah dimatikan supaya gulir tidak
   * tersendat, jadi `sisa` hanya berubah tiap 30 detik. Karena itu warna
   * dijadwalkan satu kali dengan setTimeout: satu render per jendela 30 detik,
   * bukan satu render per detik. Di desktop yang masih berdetak tiap detik,
   * nilainya tetap ikut karena efek ini jalan ulang setiap `sisa` berubah.
   */
  const [kritis, setKritis] = useState(false)

  useEffect(() => {
    if (!kode) {
      setKritis(false)
      return
    }
    /*
     * Ambang dihitung dari jam dinding, bukan dari `sisa` yang berupa
     * bilangan bulat. Dengan `(sisa - 5) * 1000` teks bisa memerah sampai
     * satu detik lebih lambat daripada cincin di sebelahnya, karena `sisa`
     * dibulatkan ke atas (5.001 terbaca "6"). Selisih itu terlihat sebagai
     * cincin merah tapi angka masih biru (Kaka, 28 Des 2026).
     */
    const sisaMs = 30000 - (Date.now() % 30000)
    if (sisaMs <= 5000) {
      setKritis(true)
      return
    }
    setKritis(false)
    const t = window.setTimeout(() => setKritis(true), sisaMs - 5000)
    return () => window.clearTimeout(t)
  }, [kode, sisa])

  useEffect(() => {
    if (!kode) return
    setKilau(true)
    const t = window.setTimeout(() => setKilau(false), 450)
    return () => window.clearTimeout(t)
  }, [kode])

  const salin = (teks: string) => void salinAman(teks)

  return (
    <div className="field">
      <span className="ikon-field">
        <Ikon ikon={IKON.perisai} size={17} />
      </span>
      <div className="isi-field">
        <div className="label">2FA / TOTP</div>
        <div className="nilai totp-baris">
          <span
            className={
              'mono totp-angka' + (kilau ? ' kilau' : '') + (kritis ? ' kritis' : '')
            }
          >
            {kode ? `${kode.slice(0, 3)} ${kode.slice(3)}` : '••• •••'}
          </span>
          {/* Cincin hitung mundur: garisnya ditebalkan, ukurannya tetap kecil,
              dan angkanya kembali di luar lingkaran (Kaka, 28 Des 2026).
              Dulu SVG di sini digambar ulang tiap detik, jadi terlihat seperti
              jarum jam yang melompat; sekarang LingkarHitung menggerakkan
              strokeDasharray per bingkai. */}
          <span className="totp-cincin">
            <LingkarHitung ukuran={20} tebal={3} angka={false} />
          </span>
          <span className="totp-sisa">{sisa}s</span>
          <span className="aksi-field">
            <button
              className="btn-ikon"
              onClick={() => kode && salin(kode)}
              aria-label={t('detail.salin.2fa')}
              disabled={!kode}
              title={kode ? t('detail.salin.2fa') : galat || t('detail.2fa.galat')}
            >
              <Ikon ikon={IKON.salin} size={15} />
            </button>
          </span>
        </div>
        {!kode && galat && (
          <p className="wajib-kurang" role="alert" style={{ margin: 0 }}>
            {t('detail.2fa.galat')} {galat}
          </p>
        )}
      </div>
    </div>
  )
})

/**
 * Id item yang terakhir ditampilkan panel detail.
 *
 * Dipakai untuk membedakan "panel baru dipasang karena popup dibuka" dari
 * "panel dipasang ulang karena Kaka memilih item lain". Tanpa ini kedua
 * kejadian tampak sama bagi CSS, dan fade-nya ikut jalan saat popup pertama
 * dibuka — terlihat sebagai kedipan.
 */
let idTerakhir: string | null = null

export function PanelDetail({
  item,
  items,
  gaya,
  idBrankas,
  onSunting,
  onHapus,
  onSemat,
  onGandakan,
  onPindah,
  onTag,
  onHubungkan,
  onBukaNode,
  onLepasNode,
  onKecualikan,
  onHapusPasskey,
}: Props) {
  /*
   * Fade ganti-item hanya saat item BERGANTI, bukan saat panel pertama lahir.
   *
   * App memberi `key={item.id}` pada PanelDetail, jadi tiap pilih item
   * komponennya dipasang ulang — animasi di CSS otomatis jalan lagi. Itu yang
   * kita mau untuk pergantian, tapi salah untuk pemasangan pertama: begitu
   * popup dibuka dan brankas selesai dimuat, panel detail langsung memudar
   * dari kosong — Kaka melihatnya sebagai "berkedip saat pertama dibuka".
   *
   * Penandanya disimpan di tingkat modul, bukan ref, justru karena komponen
   * ini dipasang ulang setiap kali item berganti.
   */
  const [animasi] = useState(() => {
    const kini = item?.id ?? null
    const beda = idTerakhir !== null && idTerakhir !== kini
    idTerakhir = kini
    return beda
  })

  /*
   * Jendela ekstensi tidak punya tampilan node (26 Des 2026).
   *
   * Pil node dan pil tautan hanya jalan pintas ke item lain lewat kanvas —
   * di popup 780px kanvasnya tidak ada, jadi pil itu jadi jebakan: diklik,
   * tidak terjadi apa-apa. Disembunyikan; tag tetap tampil karena itu data.
   */
  const nodeTampil = DI_EKSTENSI ? [] : (item?.nodes ?? [])
  const tautanTampil = DI_EKSTENSI ? [] : (item?.tautan ?? [])

  const [menu, setMenu] = useState(false)
  const sempit = useSempit()
  const [tampilSandi, setTampilSandi] = useState(false)
  /* kolom kustom bertanda sensor yang sedang dibuka; disimpan per label
     supaya membuka satu kolom tidak ikut membuka yang lain */
  const [tampilKustom, setTampilKustom] = useState<Set<string>>(new Set())
  const tukarKustom = (label: string) =>
    setTampilKustom((p) => {
      const b = new Set(p)
      if (b.has(label)) b.delete(label)
      else b.add(label)
      return b
    })
  const [infoBuka, setInfoBuka] = useState(true)
  const [tagBuka, setTagBuka] = useState(true)
  const [menuTambah, setMenuTambah] = useState(false)
  const tombolTambah = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    setTampilSandi(false)
    setMenu(false)
  }, [item?.id])

  // sandi tersembunyi lagi setelah 30 detik (DESIGN.md 3.2)
  useEffect(() => {
    if (!tampilSandi) return
    const t = setTimeout(() => setTampilSandi(false), 30000)
    return () => clearTimeout(t)
  }, [tampilSandi])

  /* brankas kosong: panel dibiarkan bersih. Ajakan mengisi sudah ada di
     kolom daftar, jadi tulisan "pilih satu item" hanya mengulang. */
  if (!item) return <div className="kosong-panel" aria-hidden="true" />

  const salin = (teks: string) => void salinAman(teks)

  /* kolom inti yang dipakai formulir kategori ini; dipakai untuk menyembunyikan
     blok yang memang tidak ada di formulir (mis. Catatan tidak punya email) */
  const umum = medanUmum(item.kategori)
  const sandiKembar = items.some((x) => x.id !== item.id && x.sandi && x.sandi === item.sandi)
  const nilai = item.sandi ? nilaiSandi(item.sandi, item.diubah, sandiKembar) : null
  const perisai =
    nilai?.status === 'aman'
      ? IKON.perisaiAman
      : nilai?.status === 'waspada'
        ? IKON.perisaiWaspada
        : IKON.perisaiBahaya
  const alasan = nilai && nilai.kode ? t(`detail.sandi.${nilai.kode}`, { n: nilai.angka }) : ''

  return (
    <div className="detail">
      {/* Pembungkus dalam untuk animasi ganti-item.
          Animasi TIDAK boleh dipasang di `.detail` sendiri: elemen itu yang
          menggulir (`overflow-y: auto`). `transform` pada wadah gulir membuat
          ia jadi containing block, dan selama 180 ms animasi berjalan gulir di
          dalamnya terasa kedut. Jadi fade-nya dipasang di pembungkus ini,
          sementara wadah gulirnya tetap tenang. (26 Des 2026) */}
      <div className={'detail-isi' + (animasi ? ' ganti' : '')}>
      <div className="detail-kepala">
        <div className="detail-judul">
          <h2 title={item.judul}>{item.judul}</h2>
          <div className="sub-baris">
            <span
              className={'detail-brankas' + (item.brankas ? '' : ' tanpa')}
              style={
                item.brankas
                  ? {
                      /* ikon dan judul memakai warna brankas yang sama — satu
                         warna untuk satu penanda, tanpa lingkaran latar */
                      color: warnaBrankas(gaya[item.brankas]?.warna),
                      background: warnaBrankas(gaya[item.brankas]?.warna) + '14',
                    }
                  : undefined
              }
            >
              {item.brankas ? (
                <>
                  <span className="ikon-brankas-mini" aria-hidden="true">
                    {(() => {
                      const Simbol = ikonBrankas(gaya[item.brankas]?.ikon)
                      return <Simbol size={13} strokeWidth={2} />
                    })()}
                  </span>
                  {item.brankas}
                </>
              ) : (
                <>
                  <Ikon ikon={IKON.pindah} size={13} />
                  {t('detail.tanpa.brankas')}
                </>
              )}
            </span>
          </div>
        </div>

        <div className="tombol-baris">
          <button className="btn btn-sekunder" onClick={onSunting}>
            <Ikon ikon={IKON.pensil} size={14} /> {t('umum.sunting')}
          </button>

          {/*
            PONSEL: menu titik tiga memakai komponennya sendiri.
            Desktop tetap memakai blok di bawah ini, tanpa perubahan apa pun -
            seluruh isinya hanya dijalankan saat `sempit` bernilai false.
          */}
          {sempit ? (
            <MenuTitik3
              semat={!!item.semat}
              login={item.kategori === 'login'}
              kecuali={!!item.kecuali_monitor}
              onPindah={onPindah}
              onGandakan={onGandakan}
              onSemat={onSemat}
              onHapus={onHapus}
              onKecualikan={onKecualikan}
            />
          ) : (
            <>
          <button className="btn-ikon" onClick={() => setMenu((v) => !v)} aria-label={t('detail.menu.lain')}>
            <Ikon ikon={IKON.titik3} size={16} tebal={2.5} />
          </button>

          {menu && (
            <div className="menu">
              <button
                onClick={() => {
                  setMenu(false)
                  onPindah()
                }}
              >
                <Ikon ikon={IKON.pindah} size={15} /> {t('detail.pindah')}
              </button>
              <button
                onClick={() => {
                  setMenu(false)
                  onGandakan()
                }}
              >
                <Ikon ikon={IKON.duplikat} size={15} /> {t('detail.gandakan')}
              </button>
              <button
                onClick={() => {
                  setMenu(false)
                  onSemat()
                }}
              >
                <Ikon ikon={IKON.bintang} size={15} isi={item.semat} /> {item.semat ? t('detail.lepas.semat') : t('detail.semat')}
              </button>
              <button disabled title={t('detail.bagikan')}>
                <Ikon ikon={IKON.bagikan} size={15} /> {t('detail.bagikan.singkat')}
              </button>
              <hr />
              <button
                className="bahaya"
                onClick={() => {
                  setMenu(false)
                  onHapus()
                }}
              >
                <Ikon ikon={IKON.sampah} size={15} /> {t('detail.sampah')}
              </button>
              {/* "Kecualikan dari Monitor" hanya berarti kalau Monitor ada.
                  Di ekstensi Monitor tidak dipakai, jadi butir ini hilang
                  (26 Des 2026). */}
              {item.kategori === 'login' && !DI_EKSTENSI && (
                <button
                  onClick={() => {
                    setMenu(false)
                    onKecualikan()
                  }}
                >
                  <Ikon ikon={IKON.mata} size={15} />{' '}
                  {item.kecuali_monitor
                    ? t('detail.kembalikan.monitor')
                    : t('detail.kecualikan.monitor')}
                </button>
              )}
            </div>
          )}
            </>
          )}
        </div>
      </div>

      {/* Kartu kunci sandi (passkey) — berdiri sendiri, paling atas. */}
      <KartuPasskey item={item} onHapus={onHapusPasskey} />

      <div className="kartu">
        {/* Hanya kolom yang benar-benar ada di formulir kategori ini yang
            ditampilkan. Catatan tidak punya email/sandi/situs, jadi blok itu
            tidak muncul sama sekali — bukan diisi "Tidak ada". */}
        {umum.has('email') && (item.tambahan?.['pengguna'] ?? '').trim() !== '' && (
          <div className="field">
            <span className="ikon-field">
              <Ikon ikon={IKON.tag} size={17} />
            </span>
            <div className="isi-field">
              <div className="label">{t('form.pengguna.saja')}</div>
              <div className="nilai">
                {item.tambahan!['pengguna']}
                <span className="aksi-field">
                  <button
                    className="btn-ikon"
                    onClick={() => salin(item.tambahan!['pengguna'])}
                    aria-label={t('detail.salin.pengguna')}
                  >
                    <Ikon ikon={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            </div>
          </div>
        )}

        {umum.has('email') && item.email && (
          <div className="field">
            <span className="ikon-field">
              <Ikon ikon={IKON.surat} size={17} />
            </span>
            <div className="isi-field">
              <div className="label">
                {(item.tambahan?.['pengguna'] ?? '').trim() ? t('form.email') : t('form.pengguna')}
              </div>
              <div className="nilai">
                {item.email}
                <span className="aksi-field">
                  <button className="btn-ikon" onClick={() => salin(item.email!)} aria-label={t('detail.salin.pengguna')}>
                    <Ikon ikon={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            </div>
          </div>
        )}

        {umum.has('sandi') && item.sandi && (
        <div className="field">
          <span className="ikon-field">
            <Ikon ikon={IKON.kunciKecil} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">{t('detail.sandi')}</div>
            {item.sandi ? (
              <div className="nilai mono">
                {tampilSandi ? item.sandi : '••••••••••'}
                <span className="aksi-field">
                  {nilai && (
                    <span
                      className={'perisai-sandi perisai-' + nilai.status}
                      role="img"
                      aria-label={[t(`detail.sandi.${nilai.status}`), alasan].filter(Boolean).join(' · ')}
                      title={[t(`detail.sandi.${nilai.status}`), alasan].filter(Boolean).join(' · ')}
                    >
                      <Ikon ikon={perisai} size={15} />
                    </span>
                  )}
                  <button
                    className="btn-ikon tombol-mata"
                    onClick={() => setTampilSandi((v) => !v)}
                    aria-label={tampilSandi ? t('detail.sembunyikan.sandi') : t('detail.tampilkan.sandi')}
                    title={tampilSandi ? t('detail.sembunyikan.sandi') : t('detail.tampilkan.sandi')}
                  >
                    {/* dua ikon bertumpuk, berganti dengan animasi */}
                    <Ikon
                      ikon={IKON.mata}
                      size={15}
                      className={'lapis-mata' + (tampilSandi ? '' : ' aktif')}
                    />
                    <Ikon
                      ikon={IKON.mataTutup}
                      size={15}
                      className={'lapis-mata' + (tampilSandi ? ' aktif' : '')}
                    />
                  </button>
                  <button className="btn-ikon" onClick={() => salin(item.sandi!)} aria-label={t('detail.salin.sandi')}>
                    <Ikon ikon={IKON.salin} size={15} />
                  </button>
                </span>
              </div>
            ) : null}
          </div>
        </div>
        )}

        {/*
          Urutan kartu detail mengikuti permintaan Kaka (29 Des 2026):
          nama pengguna, email, kata sandi, 2FA, situs web, catatan,
          kolom custom, lampiran - lampiran paling bawah.
        */}
        {/* 2FA tepat setelah kata sandi (Kaka, 29 Des 2026). */}
        {item.totp && <BarisTotp seed={item.totp} />}

        {[...new Set(medanKategori(item.kategori).map((m) => m.bagian ?? ''))].map((bagian) => {
          const isi = medanKategori(item.kategori)
            .filter((m) => (m.bagian ?? '') === bagian)
            .filter((m) => (item.tambahan[m.kunci] ?? '').trim() !== '')
            // 'pengguna' punya barisnya sendiri di atas (lihat blok identitas)
            .filter((m) => m.kunci !== 'pengguna')
          if (!isi.length) return null
          return (
            <div key={bagian || 'utama'} className="bagian-detail">
              {bagian && <h4 className="judul-bagian">{bagianMedan(bagian)}</h4>}
              {isi.map((m) => {
                const nilai = item.tambahan[m.kunci]
                if (m.seed) {
                  return <MedanSeed key={m.kunci} label={labelMedan(m.label)} nilai={nilai} onSalin={salin} />
                }
                return (
                  <div className="field" key={m.kunci}>
                    <span className="ikon-field">
                      <Ikon ikon={IKON.dokumen} size={17} />
                    </span>
                    <div className="isi-field">
                      <div className="label">{labelMedan(m.label)}</div>
                      <div className="nilai">
                        {m.rahasia ? '••••••••' : nilai}
                        <span className="aksi-field">
                          <button
                            className="btn-ikon"
                            onClick={() => salin(nilai)}
                            aria-label={`${t('umum.salin')} ${labelMedan(m.label)}`}
                          >
                            <Ikon ikon={IKON.salin} size={15} />
                          </button>
                        </span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )
        })}

        {umum.has('domain') && item.domain.length > 0 && (
        <div className="field">
          <span className="ikon-field">
            <Ikon ikon={IKON.dunia} size={17} />
          </span>
          <div className="isi-field">
            <div className="label">{t('detail.situs')}</div>
            {item.domain.length ? (
              <div>
                {item.domain.map((d) => {
                  const url = keUrl(d)
                  return (
                    <div key={d} className="situs-baris">
                      <button
                        className="nilai tautan-domain"
                        onClick={() => bukaTautan(url).catch(() => {})}
                        title={`${t('detail.buka.situs')} — ${url}`}
                      >
                        {url}
                      </button>
                      <button
                        className="btn-ikon"
                        onClick={() => salin(url)}
                        aria-label={`Salin ${url}`}
                        style={{ marginLeft: 'auto' }}
                      >
                        <Ikon ikon={IKON.salin} size={15} />
                      </button>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="nilai kosong">{t('detail.tidak.ada')}</div>
            )}
          </div>
        </div>
        )}

        {item.catatan ? (
          <div className="field">
            <span className="ikon-field">
              <Ikon ikon={IKON.dokumen} size={17} />
            </span>
            <div className="isi-field">
              <div className="label">{t('detail.catatan')}</div>
              <div className="kotak-catatan">{item.catatan}</div>
            </div>
          </div>
        ) : null}

        {/* Kolom buatan sendiri: setelah catatan (Kaka, 29 Des 2026). */}
        {bacaKustom(item.tambahan).length > 0 && (
          <div className="bagian-detail bagian-kustom">
            {bacaKustom(item.tambahan).map((k) => (
              <div className="field" key={k.label}>
                <span className="ikon-field">
                  <Ikon ikon={IKON.dokumen} size={17} />
                </span>
                <div className="isi-field">
                  <div className="label">{k.label}</div>
                  <div className="nilai">
                    {k.sensor && !tampilKustom.has(k.label)
                      ? k.nilai
                        ? '••••••••'
                        : '—'
                      : k.nilai || '—'}
                    <span className="aksi-field">
                      {k.sensor && k.nilai && (
                        <TombolMata
                          tampil={tampilKustom.has(k.label)}
                          onKlik={() => tukarKustom(k.label)}
                        />
                      )}
                      {k.nilai && (
                        <button
                          className="btn-ikon"
                          onClick={() => salin(k.nilai)}
                          aria-label={`Salin ${k.label}`}
                        >
                          <Ikon ikon={IKON.salin} size={15} />
                        </button>
                      )}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {bacaLampiran(item.tambahan['lampiran']).length > 0 && (
          <div className="bagian-detail">
            <LampiranDaftar nilai={item.tambahan['lampiran']} />
          </div>
        )}
      </div>

      <div className="kartu">
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon ikon={IKON.riwayat} size={14} /> {t('detail.isi.terakhir')}
          </span>
          <span className="nilai-meta">{t('detail.tidak.pernah')}</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon ikon={IKON.pensil} size={14} /> {t('detail.diubah')}
          </span>
          <span className="nilai-meta ada">{tanggalIndo(item.diubah)}</span>
        </div>
        <div className="baris-meta">
          <span className="label-meta">
            <Ikon ikon={IKON.kalender} size={14} /> {t('detail.dibuat')}
          </span>
          <span className="nilai-meta ada">{tanggalIndo(item.dibuat)}</span>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <button
            className="kartu-lipat-kepala"
            type="button"
            onClick={() => setTagBuka((v) => !v)}
            aria-expanded={tagBuka}
            aria-controls="kartu-tag-isi"
          >
            <Ikon ikon={IKON.tag} size={15} /> {t('detail.tag')}
            <span className="kanan">
              {(() => {
                const jumlah = nodeTampil.length + tautanTampil.length + item.tags.length
                return jumlah > 0 ? `${jumlah} ${t('detail.terhubung')}` : ''
              })()}
              <Ikon
                ikon={IKON.panahBawah}
                size={14}
                className={'panah-lipat' + (tagBuka ? ' terbuka' : '')}
              />
            </span>
          </button>
        </h4>
        <div id="kartu-tag-isi" className={'lipat' + (tagBuka ? ' terbuka' : '')}>
          <div className="lipat-dalam">
            <div className="pil-baris">
              {/*
                * Tautan manual bisa dilepas; node otomatis tidak.
                *
                * `nodes` dihitung ulang Rust setiap simpan (node.rs), jadi
                * tombol lepas di sana hanya akan menghapusnya sampai simpan
                * berikutnya. `tautan` milik pemakai, jadi hanya pil ini yang
                * mendapat tombol silang.
                */}
              {tautanTampil.map((n, i) => (
                <span
                  key={`tautan-${n}`}
                  className={`pil pil-node pil-klik pil-wrap warna-${i % 4}`}
                >
                  <button
                    type="button"
                    className="pil-utama"
                    title={t('detail.node.buka', { nama: n })}
                    onClick={() => onBukaNode(n)}
                  >
                    <span className="dot" />
                    {n}
                  </button>
                  <button
                    type="button"
                    className="pil-lepas"
                    title={t('detail.node.lepas', { nama: n })}
                    aria-label={t('detail.node.lepas', { nama: n })}
                    onClick={() => onLepasNode(n)}
                  >
                    <Ikon ikon={IKON.silang} size={11} />
                  </button>
                </span>
              ))}
              {nodeTampil.map((n, i) => (
                <button
                  key={`node-${n}`}
                  type="button"
                  className={`pil pil-node pil-klik warna-${i % 4}`}
                  title={t('detail.node.buka', { nama: n })}
                  onClick={() => onBukaNode(n)}
                >
                  <span className="dot" />
                  {n}
                </button>
              ))}
              {item.tags.map((tag, i) => (
                <span key={tag} className={`pil warna-${i % 4}`}>
                  <span className="dot" />
                  {tag}
                </span>
              ))}
              {!DI_EKSTENSI && (
                <button
                  ref={tombolTambah}
                  type="button"
                  className={'pil pil-tambah' + (menuTambah ? ' terbuka' : '')}
                  aria-haspopup="menu"
                  aria-expanded={menuTambah}
                  onClick={() => setMenuTambah((v) => !v)}
                >
                  <Ikon ikon={IKON.tambah} size={12} /> {t('detail.tambah.node')}
                </button>
              )}
              {menuTambah && (
                <MenuTambah
                  jangkar={tombolTambah.current}
                  onHubungkan={onHubungkan}
                  onTag={onTag}
                  onTutup={() => setMenuTambah(false)}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="kartu">
        <h4>
          <button
            className="kartu-lipat-kepala"
            type="button"
            onClick={() => setInfoBuka((v) => !v)}
            aria-expanded={infoBuka}
            aria-controls="kartu-info-isi"
            aria-label={infoBuka ? t('detail.info.tutup') : t('detail.info.buka')}
          >
            <Ikon ikon={IKON.info} size={15} /> {t('detail.info')}
            <span className="kanan">
              <Ikon
                ikon={IKON.panahBawah}
                size={14}
                className={'panah-lipat' + (infoBuka ? ' terbuka' : '')}
              />
            </span>
          </button>
        </h4>
        <div id="kartu-info-isi" className={'lipat' + (infoBuka ? ' terbuka' : '')}>
          <div className="lipat-dalam">
            <div className="baris-meta">
              <span className="label-meta">{t('detail.dimodifikasi')}</span>
              <span className="nilai-meta ada">{item.ubah_kali} kali</span>
            </div>
            <div style={{ paddingTop: 8 }}>
              <div className="label">{t('detail.id.item')}</div>
              <div className="id-mono" title={item.id}>
                {item.id || '·'}
              </div>
            </div>
            <div style={{ paddingTop: 8 }}>
              <div className="label">{t('detail.id.brankas')}</div>
              <div className="id-mono" title={idBrankas}>
                {idBrankas || '·'}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  )
}