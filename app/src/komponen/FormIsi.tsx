import { useEffect, useMemo, useState } from 'react'
import { cariKategori } from '../data/kategori'
import { medanKategori, medanUmum, BISA_PISAH } from '../data/jenis'
import { IdentitasKolom } from './IdentitasKolom'
import { Kalender } from './Kalender'
import { TombolMata } from './TombolMata'
import type { Item } from '../hook/useVault'
import * as jb from '../jembatan'
import { pecahDaftar } from '../lib/format'
import { bacaIkon } from '../lib/ikon'
import { bagianMedan, contoh, labelMedan, namaKategori, t } from '../lib/bahasa'
import { Ikon, IKON } from './Ikon'
import { LampiranMedan } from './Lampiran'
import { GeneratorSandi } from './GeneratorSandi'
import { PindaiQr } from './PindaiQr'
import { Tile } from './Tile'
import { AWALAN_KUSTOM, bacaKustom, tulisKustom, type KolomKustom } from '../lib/kustom'

/** Label kolom: tanda * bila wajib, catatan merah bila wajib tapi kosong. */
function LabelMedan({ teks, salah }: { teks: string; salah: boolean }) {
  return (
    <label className="label label-medan">
      <span>{teks}</span>
      {salah && <span className="wajib-kurang">• {t('form.wajib.kurang')}</span>}
    </label>
  )
}

type Props = {
  awal: Item
  brankasList: string[]
  onTutup: () => void
  onSimpan: (item: Item) => Promise<void>
  /** dipanggil setiap kali status "ada isian belum disimpan" berubah */
  onKotor?: (kotor: boolean) => void
  /** true saat kartu induk sedang menyembunyikan formulir */
  nonaktif?: boolean
}

/**
 * Isi formulir item — tanpa tirai dan tanpa kartu sendiri.
 *
 * Dipakai `KartuItem` sebagai langkah kedua, supaya panel kategori dan
 * formulir berada dalam satu kartu yang sama.
 */
export function IsiForm({ awal, brankasList, onTutup, onSimpan, onKotor, nonaktif }: Props) {
  const kategori = awal.kategori || 'login'
  const [f, setF] = useState({
    brankas: awal.brankas || brankasList[0] || '',
    judul: awal.judul,
    email: awal.email ?? '',
    sandi: awal.sandi ?? '',
    domain: awal.domain.join(', '),
    catatan: awal.catatan ?? '',
    totp: awal.totp ?? '',
    tags: awal.tags.join(', '),
  })
  const [tambahan, setTambahan] = useState<Record<string, string>>({ ...awal.tambahan })
  /* kolom buatan sendiri; disimpan terpisah saat menyunting, ditulis ulang ke
     `tambahan` di kunci `kustom:*` ketika formulir dikirim */
  const [kustom, setKustom] = useState<KolomKustom[]>(bacaKustom(awal.tambahan))
  const [ikon, setIkon] = useState(awal.ikon)
  const [sibuk, setSibuk] = useState(false)
  const [tampilSandi, setTampilSandi] = useState(false)
  const [pindai, setPindai] = useState(false)
  /* kolom kustom bersensor yang sedang dibuka, disimpan per indeks */
  const [bukaKustom, setBukaKustom] = useState<Set<number>>(new Set())
  const tukarBukaKustom = (i: number) =>
    setBukaKustom((p) => {
      const b = new Set(p)
      if (b.has(i)) b.delete(i)
      else b.add(i)
      return b
    })
  /* indeks baris yang baru ditambah — dipakai sekali untuk animasi masuk */
  const [baruKustom, setBaruKustom] = useState(-1)
  /* indeks baris yang sedang dianimasikan keluar. Baris baru benar-benar
     dibuang setelah animasinya selesai, supaya tidak hilang mendadak. */
  const [keluarKustom, setKeluarKustom] = useState(-1)
  /* kolom nama pengguna sedang dianimasikan menutup */
  const [keluarPisah, setKeluarPisah] = useState(false)
  /* kolom identitas terbelah jadi Email + Nama pengguna. Awalnya menyatu —
     hanya terbelah kalau pemakai menekan tombol + atau item lama sudah punya
     nama pengguna tersimpan. */
  const [pisah, setPisah] = useState(
    Boolean((awal.tambahan?.['pengguna'] ?? '').trim()),
  )
  const [galat, setGalat] = useState('')
  /* kunci kolom yang wajib tapi masih kosong saat Simpan ditekan */
  const [kurang, setKurang] = useState<string[]>([])

  /* begitu pemakai menyunting apa pun, pesan galat lama dibuang:
     pesannya memang menetap di tempatnya, tapi tidak boleh terus terlihat
     setelah kesalahannya diperbaiki */
  const hapusGalat = () => setGalat('')

  /*
   * Hapus kolom kustom dengan animasi keluar lebih dulu. Baris dibuang dari
   * state setelah 160 ms (sedikit di bawah durasi animasi 180 ms) supaya
   * tidak berkedip hilang sebelum sempat mengecil.
   */
  const hapusKustom = (i: number) => {
    hapusGalat()
    setKeluarKustom(i)
    setBaruKustom(-1)
    window.setTimeout(() => {
      setKustom((p) => p.filter((_, j) => j !== i))
      setKeluarKustom(-1)
      setBukaKustom(new Set())
    }, 160)
  }

  /* kolom yang mulai diperbaiki langsung kehilangan tanda merahnya */
  const bersihkan = (kunci: string) =>
    setKurang((p) => (p.includes(kunci) ? p.filter((k) => k !== kunci) : p))

  const ubah =
    (k: keyof typeof f) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      hapusGalat()
      bersihkan(String(k))
      setF((p) => ({ ...p, [k]: e.target.value }))
    }

  const ubahTambahan = (kunci: string, nilai: string) => {
    hapusGalat()
    bersihkan(kunci)
    setTambahan((p) => ({ ...p, [kunci]: nilai }))
  }

  /* pesan ringkas mengikuti jumlah kolom yang MASIH kurang, bukan angka
     saat tombol ditekan — begitu satu kolom diisi, angkanya ikut turun */
  const pesanTampil = kurang.length
    ? kurang.length === 1
      ? 'Satu kolom wajib belum diisi.'
      : `${kurang.length} kolom wajib belum diisi.`
    : galat

  const salah = (kunci: string) => kurang.includes(kunci)
  const kelas = (dasar: string, kunci: string) =>
    dasar + (salah(kunci) ? ' galat-medan' : '')

  const Label = ({ teks, kunci }: { teks: string; kunci: string }) => (
    <LabelMedan teks={teks} salah={salah(kunci)} />
  )

  const umum = medanUmum(kategori)

  /* ada isian yang belum disimpan? bandingkan dengan nilai awal */
  const kotor = useMemo(() => {
      const asal = awal.tambahan ?? {}
      const semua = new Set([...Object.keys(asal), ...Object.keys(tambahan)])
      for (const k of semua) {
        if (k.startsWith(AWALAN_KUSTOM)) continue
        if ((asal[k] ?? '') !== (tambahan[k] ?? '')) return true
      }
      if (JSON.stringify(bacaKustom(asal)) !== JSON.stringify(kustom)) return true
    return (
      f.brankas !== (awal.brankas || brankasList[0] || '') ||
      f.judul !== awal.judul ||
      f.email !== (awal.email ?? '') ||
      f.sandi !== (awal.sandi ?? '') ||
      f.domain !== awal.domain.join(', ') ||
      f.catatan !== (awal.catatan ?? '') ||
      f.totp !== (awal.totp ?? '') ||
      f.tags !== awal.tags.join(', ') ||
      ikon !== awal.ikon
    )
  }, [kategori, f, tambahan, ikon, awal, brankasList, kustom])

  useEffect(() => {
    onKotor?.(kotor)
  }, [kotor, onKotor])

  const pilihIkon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const berkas = e.target.files?.[0]
    if (!berkas) return
    try {
      setIkon(await bacaIkon(berkas))
      setGalat('')
    } catch (err) {
      setGalat(err instanceof Error ? err.message : t('form.gagal.gambar'))
    } finally {
      e.target.value = ''
    }
  }

  return (
    <form
      id="form-item"
      className="form-grid"
      aria-hidden={nonaktif ? true : undefined}
      onSubmit={async (e) => {
        e.preventDefault()

        /* kumpulkan semua kolom wajib yang masih kosong sekaligus,
           supaya pemakai melihat seluruhnya, bukan satu per satu */
        const kosong: string[] = []
        if (!f.judul.trim()) kosong.push('judul')
        if (kategori === 'login' && !f.email.trim()) kosong.push('email')
        medanKategori(kategori).forEach((m) => {
          if (m.wajib && !(tambahan[m.kunci] ?? '').trim()) kosong.push(m.kunci)
        })

        if (kosong.length) {
          setKurang(kosong)
          setGalat('')
          requestAnimationFrame(() => {
            const el = document.querySelector<HTMLElement>(
              '.modal-item .galat-medan',
            )
            el?.focus({ preventScroll: true })
            el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
          })
          return
        }

        setKurang([])
        setSibuk(true)
        setGalat('')
        try {
          await onSimpan({
            ...awal,
            kategori,
            brankas: f.brankas,
            judul: f.judul.trim(),
            email: f.email.trim() || null,
            sandi: f.sandi || null,
            domain: pecahDaftar(f.domain),
            catatan: f.catatan.trim() || null,
            totp: f.totp.trim() || null,
            tags: pecahDaftar(f.tags),
            tambahan: tulisKustom(tambahan, kustom),
            ikon,
          })
        } catch (err) {
          setGalat(jb.pesanError(err))
        } finally {
          setSibuk(false)
        }
      }}
    >
      <Label teks={t('form.judul')} kunci="judul" />
      <input
        className={kelas('input', 'judul')}
        autoFocus
        value={f.judul}
        onChange={ubah('judul')}
        placeholder={contoh('GitHub')}
      />

      {(umum.has('pengguna') || umum.has('email')) && (
        <IdentitasKolom
          bisaPisah={BISA_PISAH.includes(kategori)}
          pisah={pisah}
          keluar={keluarPisah}
          email={f.email}
          pengguna={tambahan['pengguna'] ?? ''}
          salahEmail={salah('email')}
          salahPengguna={salah('pengguna')}
          onEmail={(v) => {
            hapusGalat()
            bersihkan('email')
            setF((p) => ({ ...p, email: v }))
          }}
          onPengguna={(v) => ubahTambahan('pengguna', v)}
          onPisah={() => {
            hapusGalat()
            bersihkan('pengguna')
            /*
             * Kolom email TIDAK dikosongkan dan isinya tidak ditebak-tebak.
             * Menambah kolom nama pengguna kini hanya menambah satu kolom
             * kosong di bawahnya — persis seperti menambah kolom kustom.
             * Kalau pemakai memang mengisi nama pengguna di kolom gabungan,
             * isinya tetap di sana sampai ia sendiri memindahkannya.
             */
            setPisah(true)
          }}
          onGabung={() => {
            hapusGalat()
            bersihkan('email')
            bersihkan('pengguna')
            const pengguna = (tambahan['pengguna'] ?? '').trim()
            const email = f.email.trim()
            // tolak menggabung bila dua-duanya terisi: mana yang dipakai?
            // diperiksa SEBELUM animasi, supaya kolom tidak sempat menutup
            // lalu muncul lagi karena penggabungan ditolak
            if (pengguna && email) {
              setGalat(t('form.gabung.tolak'))
              return
            }
            /*
             * Aturan tetap: yang punya animasi masuk harus punya animasi
             * keluar. Kolom digabung setelah 150 ms (animasi 180 ms), jadi
             * tidak hilang mendadak.
             */
            setKeluarPisah(true)
            /*
             * Dibuang setelah 200 ms: animasi menutup berjalan 180 ms, jadi
             * tersisa 20 ms untuk memastikan animasinya benar-benar tuntas.
             * Sebelumnya 210 ms melawan animasi 220 ms — elemen dihapus
             * sebelum selesai, sisa tinggi terpotong mendadak.
             */
            window.setTimeout(() => {
              setKeluarPisah(false)
              setF((p) => ({ ...p, email: email || pengguna }))
              setTambahan((p) => ({ ...p, pengguna: '' }))
              setPisah(false)
            }, 200)
          }}
        />
      )}

      {kategori === 'katasandi' && (
        <GeneratorSandi onHasil={(sandi) => setF((p) => ({ ...p, sandi }))} />
      )}

      {umum.has('sandi') && (
        <>
          <Label teks={t('form.sandi')} kunci="sandi" />
          {/* wajib TombolMata: kolom sandi tanpa ini terlihat sebagai teks biasa */}
          <div className="input-pil">
            <input
              className={kelas('input mono', 'sandi')}
              type={tampilSandi ? 'text' : 'password'}
              value={f.sandi}
              onChange={ubah('sandi')}
              placeholder={contoh('KudaBiru#2026')}
            />
            <TombolMata tampil={tampilSandi} onKlik={() => setTampilSandi((v) => !v)} />
          </div>
        </>
      )}

      {/* isian khas jenis item, dikelompokkan per bagian */}
      {[...new Set(medanKategori(kategori).map((m) => m.bagian ?? ''))].map((bagian) => (
        <div key={bagian || 'utama'} className="medan-bagian">
          {bagian && <h4 className="judul-bagian-form">{bagianMedan(bagian)}</h4>}
          {medanKategori(kategori)
            .filter((m) => (m.bagian ?? '') === bagian)
            // 'pengguna' dirender oleh IdentitasKolom, bukan loop ini
            .filter((m) => m.kunci !== 'pengguna')
            .map((m) => (
              <div key={m.kunci} className="medan-satu">
                <Label teks={labelMedan(m.label)} kunci={m.kunci} />
                {m.panjang ? (
                  <textarea
                    className={kelas('input area-panjang', m.kunci)}
                    rows={4}
                    value={tambahan[m.kunci] ?? ''}
                    onChange={(e) => ubahTambahan(m.kunci, e.target.value)}
                    placeholder={m.placeholder ? contoh(m.placeholder) : undefined}
                  />
                ) : m.jenis === 'date' ? (
                  <Kalender
                    nilai={tambahan[m.kunci] ?? ''}
                    onChange={(v) => ubahTambahan(m.kunci, v)}
                  />
                ) : (
                  <input
                    className={kelas('input', m.kunci)}
                    type={m.rahasia ? 'password' : (m.jenis ?? 'text')}
                    value={tambahan[m.kunci] ?? ''}
                    onChange={(e) => ubahTambahan(m.kunci, e.target.value)}
                    placeholder={m.placeholder ? contoh(m.placeholder) : undefined}
                  />
                )}
              </div>
            ))}
        </div>
      ))}

      {umum.has('domain') && (
        <>
          <Label teks={t('form.situs')} kunci="domain" />
          <input
            className={kelas('input', 'domain')}
            value={f.domain}
            onChange={ubah('domain')}
            placeholder={contoh('github.com, gist.github.com')}
          />
        </>
      )}

      {umum.has('totp') && (
        <>
          <Label teks={t('form.seed')} kunci="totp" />
          {/* Tombol kamera di samping kolom: memindai QR otpauth:// dari situs
              yang sedang mendaftarkan 2FA. Hanya aplikasi yang punya jendela
              sendiri yang bisa membuka kamera. */}
          <div className="input-pil">
            <input
              className={kelas('input mono', 'totp')}
              value={f.totp}
              onChange={ubah('totp')}
              placeholder={contoh('JBSWY3DPEHPK3PXP')}
            />
            <button
              type="button"
              className="btn-ikon btn-kamera"
              title={t('pindai.judul')}
              aria-label={t('pindai.judul')}
              onClick={() => setPindai(true)}
            >
              <Ikon ikon={IKON.kamera} size={17} />
            </button>
          </div>
        </>
      )}

      {pindai && (
        <PindaiQr
          onHasil={(seed) => {
            /* Hanya isi kolomnya. Pemindai menutup dirinya sendiri lewat
               animasi, baru `onTutup` melepasnya — kalau di sini langsung
               `setPindai(false)`, ia hilang seketika tanpa animasi. */
            setF((p) => ({ ...p, totp: seed }))
          }}
          onTutup={() => setPindai(false)}
        />
      )}

      <LampiranMedan nilai={tambahan['lampiran']} onChange={(json) => ubahTambahan('lampiran', json)} />

      <Label teks={t('form.catatan')} kunci="catatan" />
      {/* textarea, bukan input: catatan perlu baris baru */}
      <textarea
        className={kelas('input area-catatan', 'catatan')}
        rows={4}
        value={f.catatan}
        onChange={ubah('catatan')}
        placeholder={contoh(
          'catatan bebas: nomor darurat, langkah pemulihan, atau hal yang perlu diingat',
        )}
      />

      <Label teks={t('form.tag')} kunci="tags" />
      <input
        className={kelas('input', 'tags')}
        value={f.tags}
        onChange={ubah('tags')}
        placeholder={contoh('kerja, kode')}
      />

      <label className="label">{t('form.ikon')}</label>
      <div className="ikon-baris">
        <Tile kategori={kategori} ikon={ikon} domain={pecahDaftar(f.domain)[0]} />
        <div style={{ display: 'grid', gap: 4 }}>
          <label className="btn btn-sekunder" style={{ cursor: 'pointer' }}>
            <Ikon ikon={IKON.tambah} size={13} /> {t('form.unggah.ikon')}
            <input type="file" accept="image/*" onChange={pilihIkon} style={{ display: 'none' }} />
          </label>
          {ikon && (
            <button type="button" className="btn btn-sekunder" onClick={() => setIkon('')}>
              {t('form.favicon')}
            </button>
          )}
        </div>
        <span className="label" style={{ maxWidth: 210 }}>
          {t('form.ikon.ket')}
        </span>
      </div>

      {/* kolom buatan sendiri — bentuknya sama dengan medan template:
          label di atas, isian selebar formulir, tombol hapus di dalam kolom */}
      {kustom.map((k, i) => (
        <div
          className={
            'medan-satu' +
            (baruKustom === i ? ' medan-baru' : '') +
            (keluarKustom === i ? ' medan-keluar' : '')
          }
          key={i}
        >
          {/* nama kolom ditulis di tempat label, jadi tidak ada kolom terpisah
              yang membuat barisnya beda bentuk dari Email / Nama pengguna */}
          <input
            className="label-kustom"
            value={k.label}
            maxLength={32}
            placeholder={t('form.kustom.label')}
            aria-label={t('form.kustom.label')}
            onChange={(e) =>
              setKustom((p) => p.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))
            }
          />
          <div className={'input-pil' + (k.sensor ? ' ada-sensor' : '')}>
            <input
              className="input"
              type={k.sensor && !bukaKustom.has(i) ? 'password' : 'text'}
              value={k.nilai}
              placeholder={contoh(t('form.kustom.contoh'))}
              aria-label={k.label || t('form.kustom.nilai')}
              onChange={(e) => {
                hapusGalat()
                setKustom((p) => p.map((x, j) => (j === i ? { ...x, nilai: e.target.value } : x)))
              }}
            />
            <div className="kustom-aksi">
              <button
                type="button"
                className={'btn-ikon kustom-sensor' + (k.sensor ? ' aktif' : '')}
                title={k.sensor ? t('form.kustom.sensor.mati') : t('form.kustom.sensor.hidup')}
                aria-label={k.sensor ? t('form.kustom.sensor.mati') : t('form.kustom.sensor.hidup')}
                aria-pressed={!!k.sensor}
                onClick={() => {
                  hapusGalat()
                  setKustom((p) =>
                    p.map((x, j) => (j === i ? { ...x, sensor: !x.sensor } : x)),
                  )
                }}
              >
                {/* ikon gembok, bukan mata: mata dipakai tombol lihat di
                    sebelahnya — dua mata berdampingan membingungkan */}
                <Ikon ikon={k.sensor ? IKON.kunci : IKON.kunciKecil} size={15} />
              </button>
              {k.sensor && k.nilai.length > 0 && (
                // memakai komponen yang sama dengan kolom sandi: satu sumber
                // aturan ikon, jadi tidak bisa terbalik sendiri
                <TombolMata tampil={bukaKustom.has(i)} onKlik={() => tukarBukaKustom(i)} />
              )}
              <button
                type="button"
                className="btn-ikon kustom-hapus"
                title={t('form.kustom.hapus')}
                aria-label={t('form.kustom.hapus')}
                onClick={() => hapusKustom(i)}
              >
                <Ikon ikon={IKON.silang} size={15} />
              </button>
            </div>
          </div>
        </div>
      ))}

      {/* Bentuknya mengikuti kolom lain: kotak selebar formulir, bukan pil
          kecil — supaya jelas ini menambah satu kolom, bukan membuka menu. */}
      <button
        type="button"
        className="kustom-tambah"
        onClick={() => {
          hapusGalat()
          // indeks dihitung di luar pembaru state: memanggil setState di dalam
          // fungsi pembaru membuat React membuang hasilnya saat render ganda
          setBaruKustom(kustom.length)
          setKustom((p) => [...p, { label: '', nilai: '' }])
        }}
      >
        <Ikon ikon={IKON.tambah} size={14} />
        {t('form.kustom.tambah')}
      </button>

      {/* ruang galat selalu ada: tinggi tidak berubah saat pesan muncul,
          jadi kartu tidak melonjak. Teksnya hanya terlihat bila ada galat. */}
      <p
        className={'form-galat' + (pesanTampil ? ' tampil' : '')}
        role="status"
        aria-live="polite"
      >
        {pesanTampil || '\u00A0'}
      </p>

      <div className="kaki-form">
        <button type="button" className="btn btn-sekunder" onClick={onTutup}>
          {t('umum.batal')}
        </button>
        <button className="btn btn-utama" type="submit" disabled={sibuk || !f.judul.trim()}>
          {sibuk ? t('umum.menyimpan') : t('umum.simpan')}
        </button>
      </div>
    </form>
  )
}

/** Nama kategori untuk kepala kartu. */
export function judulKategori(kategori: string) {
  const k = cariKategori(kategori)
  return k ? namaKategori(k.id, k.nama) : kategori
}
