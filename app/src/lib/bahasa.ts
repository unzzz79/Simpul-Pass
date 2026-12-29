/**
 * Teks antarmuka dalam empat bahasa.
 *
 * Urutan nilai: [Indonesia, English, 日本語, 中文].
 * Kunci memakai titik supaya mudah dicari: `setelan.bahasa`.
 *
 * `t()` membaca bahasa aktif dari modul ini; komponen cukup memanggil `t('kunci')`
 * di dalam render. Saat bahasa diganti, App ikut render ulang sehingga seluruh
 * pohon komponen memakai teks baru.
 */

export type Bahasa = 'id' | 'en' | 'jp' | 'cn'

export const BAHASA: { id: Bahasa; label: string; pendek: string }[] = [
  { id: 'id', label: 'Indonesia', pendek: 'ID' },
  { id: 'en', label: 'English', pendek: 'EN' },
  { id: 'jp', label: '日本語', pendek: 'JP' },
  { id: 'cn', label: '中文', pendek: 'CN' },
]

type Empat = [string, string, string, string]

const TEKS: Record<string, Empat> = {
  /* ---------- umum ---------- */
  'umum.batal': ['Batal', 'Cancel', 'キャンセル', '取消'],
  'umum.simpan': ['Simpan', 'Save', '保存', '保存'],
  'umum.menyimpan': ['Menyimpan…', 'Saving…', '保存中…', '保存中…'],
  // dipakai contoh(); jangan dihapus walau tidak ada t() literal di komponen
  'umum.contoh': ['contoh {isi}', 'e.g. {isi}', '例: {isi}', '例如 {isi}'],
  'form.wajib.kurang': ['Wajib diisi', 'Required', '必須', '必填'],
  'umum.salin': ['Salin', 'Copy', 'コピー', '复制'],
  'jendela.min': ['Perkecil', 'Minimize', '最小化', '最小化'],
  'jendela.maks': ['Perbesar', 'Maximize', '最大化', '最大化'],
  'jendela.pulih': ['Pulihkan ukuran', 'Restore', '元のサイズに戻す', '还原'],
  'jendela.tutup': ['Tutup', 'Close', '閉じる', '关闭'],
  'umum.hapus': ['Hapus', 'Delete', '削除', '删除'],
  'umum.selesai': ['Selesai', 'Done', '完了', '完成'],
  'umum.pindahkan': ['Pindahkan', 'Move', '移動', '移动'],
  'umum.buat': ['Buat', 'Create', '作成', '新建'],
  'umum.tutup': ['Tutup', 'Close', '閉じる', '关闭'],
  'umum.pilih.tanggal': ['Pilih tanggal', 'Pick a date', '日付を選ぶ', '选择日期'],
  'umum.kosongkan': ['Kosongkan', 'Clear', 'クリア', '清除'],
  'umum.hari.ini': ['Hari ini', 'Today', '今日', '今天'],
  'umum.bulan.sebelum': ['Bulan sebelumnya', 'Previous month', '前の月', '上个月'],
  'umum.bulan.sesudah': ['Bulan berikutnya', 'Next month', '次の月', '下个月'],
  'umum.kembali': ['Kembali', 'Back', '戻る', '返回'],
  'umum.sunting': ['Sunting', 'Edit', '編集', '编辑'],
  /* ---------- ponsel ---------- */
  'pon.nav.label': ['Navigasi utama', 'Main navigation', 'メインナビ', '主导航'],
  'pon.ringkas.item': ['{n} item', '{n} items', '{n} 件', '{n} 项'],
  'pon.tab.brankas': ['Brankas', 'Vault', '保管庫', '保险库'],
  'pon.tab.buat': ['Buat', 'Create', '作成', '创建'],
  'pon.tab.dukung': ['Dukung', 'Support', '支援', '支持'],
  'pon.tab.monitor': ['Monitor', 'Monitor', 'モニター', '监控'],
  'pon.tab.setelan': ['Pengaturan', 'Settings', '設定', '设置'],
  'pon.tab.pembuat': ['Pembuat sandi', 'Password generator', 'パスワード生成', '密码生成器'],
  'pon.detail.tarik': ['Tarik untuk memperbesar atau menutup', 'Drag to expand or close', 'ドラッグで拡大・閉じる', '拖动以展开或关闭'],
  'pon.brankas.jumlah': ['{n} item', '{n} items', '{n} 件', '{n} 项'],
  'pon.buat.judul': ['Buat', 'Create', '作成', '创建'],
  'pon.buat.item.ket': ['Simpan sandi, catatan, atau kartu ke brankas', 'Save a password, note, or card to a vault', 'パスワードやメモを保管庫に保存', '将密码、笔记或卡片保存到保险库'],
  'pon.buat.brankas': ['Brankas baru', 'New vault', '新しい保管庫', '新建保险库'],
  'pon.buat.brankas.ket': ['Kelompokkan item dengan brankas tersendiri', 'Group items in their own vault', '項目を専用の保管庫にまとめる', '将项目归入独立保险库'],
  'pon.buat.ket': ['Tambahkan item baru, atau buat sandi kuat lebih dulu.', 'Add a new item, or generate a strong password first.', '新しい項目を追加するか、先に強いパスワードを作成します。', '添加新项目，或先生成强密码。'],
  'pon.buat.item': ['Item baru', 'New item', '新しい項目', '新建项目'],

  /* ---------- pembuat sandi ---------- */
  'pembuat.acak': ['Acak ulang', 'Regenerate', '再生成', '重新生成'],
  'pembuat.salin': ['Salin sandi', 'Copy password', 'コピー', '复制密码'],
  'pembuat.panjang': ['Panjang karakter', 'Character length', '文字数', '字符长度'],
  'pembuat.besar': ['Huruf besar (A-Z)', 'Uppercase (A-Z)', '大文字 (A-Z)', '大写 (A-Z)'],
  'pembuat.kecil': ['Huruf kecil (a-z)', 'Lowercase (a-z)', '小文字 (a-z)', '小写 (a-z)'],
  'pembuat.angka': ['Angka (0-9)', 'Numbers (0-9)', '数字 (0-9)', '数字 (0-9)'],
  'pembuat.simbol': ['Simbol khusus (!@#%)', 'Symbols (!@#%)', '記号 (!@#%)', '符号 (!@#%)'],
  'pembuat.mirip': ['Hindari karakter mirip', 'Avoid look-alike characters', '似た文字を避ける', '避免相似字符'],
  'pembuat.kuat': ['Kuat', 'Strong', '強力', '强'],
  'pembuat.cukup': ['Cukup', 'Fair', '普通', '一般'],
  'pembuat.lemah': ['Lemah', 'Weak', '弱い', '弱'],
  'pembuat.entropi': ['{n} bit entropi', '{n} bits of entropy', '{n} ビットのエントロピー', '{n} 位熵'],
  'pembuat.kosong': ['Pilih minimal satu jenis karakter', 'Pick at least one character type', '文字種を1つ以上選んでください', '至少选择一种字符类型'],

  'umum.tersalin': ['Tersalin', 'Copied', 'コピーしました', '已复制'],
  'umum.gagal.salin': [
    'Gagal menyalin',
    'Failed to copy',
    'コピーできませんでした',
    '复制失败',
  ],
  'gerbang.sidik': ['Buka dengan sidik jari', 'Unlock with fingerprint', '指紋で開く', '使用指纹解锁'],
  'sidik.gagal': [
    'Sidik jari tidak cocok. Gunakan kata sandi.',
    'Fingerprint failed. Use your password.',
    '指紋が一致しません。パスワードを使用してください。',
    '指纹不匹配。请使用密码。',
  ],
  'setelan.sidik': ['Buka dengan sidik jari', 'Unlock with fingerprint', '指紋で開く', '使用指纹解锁'],
  'setelan.sidik.ket': [
    'Sentuh sensor untuk membuka brankas, tanpa mengetik kata sandi.',
    'Touch the sensor to unlock the vault without typing your password.',
    'パスワードを入力せずに、センサーに触れて金庫を開きます。',
    '触摸传感器即可解锁保险库，无需输入密码。',
  ],
  'sidik.aktif': ['Sidik jari aktif', 'Fingerprint enabled', '指紋を有効にしました', '指纹已启用'],
  'sidik.aktifkan': ['Aktifkan', 'Enable', '有効にする', '启用'],
  'sidik.matikan': ['Matikan', 'Disable', '無効にする', '停用'],
  'sidik.mati': ['Sidik jari dimatikan', 'Fingerprint disabled', '指紋を無効にしました', '指纹已停用'],
  'kabar.keluar': [
    'Tekan kembali sekali lagi untuk keluar dari aplikasi',
    'Press back again to exit the app',
    'もう一度戻るを押すとアプリを終了します',
    '再按一次返回键退出应用',
  ],

  /* ---------- sidebar ---------- */
  'semat.judul': ['Disematkan', 'Pinned', 'ピン留め', '已固定'],
  'semat.lainnya': [
    '{n} sematan lainnya',
    '{n} more pinned',
    '他{n}件のピン',
    '另有 {n} 个固定项',
  ],
  'nav.semua': ['Semua item', 'All items', 'すべての項目', '全部项目'],
  'nav.menu': ['Menu', 'Menu', 'メニュー', '菜单'],
  'nav.brankas': ['BRANKAS', 'VAULTS', '保管庫', '保险库'],
  'nav.monitor': ['SIMPUL Monitor', 'SIMPUL Monitor', 'SIMPUL モニター', 'SIMPUL 监控'],
  'nav.kunci': ['Kunci SIMPUL', 'Lock SIMPUL', 'SIMPUL をロック', '锁定 SIMPUL'],
  'nav.seluler': ['Dapatkan aplikasi seluler', 'Get the mobile app', 'モバイルアプリを入手', '获取移动应用'],
  'dukung.judul': ['Dukung SIMPUL', 'Support SIMPUL', 'SIMPUL を支援', '支持 SIMPUL'],
  'dukung.pesan': [
    'SIMPUL Pass gratis, tanpa iklan, tanpa akun. Kalau aplikasi ini berguna, pindai kode di bawah dari ponsel Anda.',
    'SIMPUL Pass is free, with no ads and no account. If it is useful to you, scan the code below with your phone.',
    'SIMPUL Pass は無料です。広告もアカウントもありません。お役に立てているなら、下のコードをスマートフォンで読み取ってください。',
    'SIMPUL Pass 免费，无广告，无需账号。如果它对您有帮助，请用手机扫描下方二维码。',
  ],
  'dukung.qr.alt': [
    'Kode QR dukungan untuk {nama}',
    'Support QR code for {nama}',
    '{nama} への支援用 QR コード',
    '支持 {nama} 的二维码',
  ],
  'dukung.ajak.atas': ['Dukung misi kami', 'Support our mission', '私たちの使命を支援する', '支持我们的使命'],
  'dukung.ajak.judul': [
    'SIMPUL Pass gratis, tanpa iklan dan tanpa akun.',
    'SIMPUL Pass is free, with no ads and no account.',
    'SIMPUL Pass は無料、広告なし、アカウント不要です。',
    'SIMPUL Pass 免费，无广告，无需账户。',
  ],
  'dukung.ajak.ket': [
    'Kalau bermanfaat untuk Anda, pindai kode di bawah dengan ponsel.',
    'If it is useful to you, scan the code below with your phone.',
    'お役に立てたなら、下のコードをスマートフォンでスキャンしてください。',
    '如果对您有帮助，请用手机扫描下方二维码。',
  ],
  'dukung.donasi': ['Donasi sekarang', 'Donate now', '今すぐ寄付', '立即捐赠'],
  'dukung.salin': ['Salin tautan', 'Copy link', 'リンクをコピー', '复制链接'],
  'dukung.tersalin': ['Tautan tersalin', 'Link copied', 'コピーしました', '链接已复制'],
  'dukung.buka': ['Buka di peramban', 'Open in browser', 'ブラウザで開く', '在浏览器中打开'],
  'nav.dukung': ['Dukung SIMPUL', 'Support SIMPUL', 'SIMPUL を支援', '支持 SIMPUL'],
  'nav.setelan': ['Setelan', 'Settings', '設定', '设置'],
  'nav.terang': ['Mode terang', 'Light mode', 'ライトモード', '浅色模式'],
  'nav.gelap': ['Mode gelap', 'Dark mode', 'ダークモード', '深色模式'],
  'nav.brankas.baru': ['Brankas baru', 'New vault', '新しい保管庫', '新建保险库'],
  'nav.brankas.ubah': ['Ubah brankas', 'Edit vault', '保管庫を編集', '编辑保险库'],

  /* ---------- kepala ---------- */
  'kepala.cari': ['Cari di semua item…', 'Search all items…', 'すべての項目を検索…', '搜索全部项目…'],
  'kepala.node': ['Tampilan node', 'Node view', 'ノード表示', '节点视图'],
  'node.keluar': ['Kembali ke daftar', 'Back to list', 'リストに戻る', '返回列表'],
  'node.judul': ['{n} akun surel', '{n} email accounts', 'メールアカウント {n} 件', '{n} 个邮箱账户'],
  'node.ket': [
    'Ukuran lingkaran mengikuti jumlah situs yang memakai akun itu',
    'Circle size follows how many sites use that account',
    '円の大きさは、そのアカウントを使うサイト数に応じます',
    '圆圈大小取决于使用该账户的网站数量',
  ],
  'node.situs': ['{n} situs', '{n} sites', 'サイト {n} 件', '{n} 个网站'],
  'node.semua': ['Semua akun', 'All accounts', 'すべてのアカウント', '全部账户'],

  /* ---------- daftar item ---------- */
  'daftar.saring': ['Saring daftar', 'Filter list', 'リストを絞り込む', '筛选列表'],
  'daftar.urut': ['Balik urutan', 'Reverse order', '並び順を反転', '反转顺序'],
  'daftar.pilih': ['Pilih item', 'Select items', '項目を選択', '选择条目'],
  'menu.filter': ['Filter', 'Filter', 'フィルター', '筛选'],
  'menu.urut': ['Urut', 'Sort', '並び替え', '排序'],
  'menu.pilih': ['Pilih item', 'Select items', '項目を選択', '选择条目'],
  'menu.kunci': ['Kunci Brankas', 'Lock Vault', '保管庫をロック', '锁定保险库'],
  'umum.aplikasi': ['aplikasi', 'app', 'アプリ', '应用'],
  'autofill.simpan.judul': ['Simpan sandi?', 'Save password?', 'パスワードを保存しますか？', '保存密码？'],
  'autofill.simpan.pesan': ['Simpan sandi untuk {s} ke SIMPUL?', 'Save the password for {s} to SIMPUL?', '{s} のパスワードを SIMPUL に保存しますか？', '将 {s} 的密码保存到 SIMPUL？'],
  'autofill.simpan.ya': ['Simpan', 'Save', '保存', '保存'],
  'daftar.kosong.judul': [
    'Brankas masih kosong',
    'The vault is empty',
    '保管庫はまだ空です',
    '保险库还是空的',
  ],
  'daftar.kosong.ket': [
    'Tambahkan item pertama, atau pulihkan brankas dari berkas cadangan.',
    'Add your first item, or restore the vault from a backup file.',
    '最初の項目を追加するか、バックアップから復元してください。',
    '添加第一项，或从备份文件恢复保险库。',
  ],
  'daftar.kosong.impor': [
    'Pulihkan dari cadangan',
    'Restore from backup',
    'バックアップから復元',
    '从备份恢复',
  ],
  'daftar.kosong.impor.csv': ['Impor', 'Import', 'インポート', '导入'],
  'daftar.kosong.brankas': [
    'Brankas ini belum berisi item.',
    'This vault has no items yet.',
    'この保管庫にはまだ項目がありません。',
    '此保险库尚无项目。',
  ],
  'daftar.kosong.saring': [
    'Tidak ada item yang cocok dengan filter',
    'No items match this filter',
    'このフィルターに一致する項目はありません',
    '没有符合此筛选的项目',
  ],
  'daftar.kosong.cari': [
    'Tidak ada item yang cocok dengan pencarian kamu',
    'No items match your search',
    '検索に一致する項目はありません',
    '没有符合搜索的项目',
  ],
  'daftar.kosong.cari.ket': [
    'Coba lagi dengan kata lain',
    'Try another keyword',
    '別のキーワードで試してください',
    '请尝试其他关键词',
  ],
  'daftar.kosong.saring.ket': [
    'Coba lagi dengan filter lain',
    'Try another filter',
    '別のフィルターで試してください',
    '请尝试其他筛选',
  ],
  'menu.kategori': ['Kategori', 'Category', 'カテゴリ', '分类'],
  'saring.semua': ['Semua', 'All', 'すべて', '全部'],
  'saring.tanpa.filter': ['Tanpa Filter', 'No Filter', 'フィルターなし', '无筛选'],
  'saring.2fa': ['2FA', '2FA', '2FA', '2FA'],
  'saring.2fa.ket': ['Akun dengan seed TOTP aktif', 'Accounts with an active TOTP seed', '有効な TOTP シードがあるアカウント', '已启用 TOTP 密钥的账号'],
  'saring.diubah': ['Diubah', 'Changed', '変更済み', '已修改'],
  'saring.diubah.ket': ['Baru diganti atau dimodifikasi', 'Recently changed or modified', '最近変更または修正', '最近更改或修改'],
  'saring.baru': ['Baru', 'New', '新規', '新建'],
  'saring.baru.ket': ['Baru ditambahkan ke brankas', 'Recently added to the vault', '保管庫に最近追加', '最近添加到保险库'],
  'passkey.judul.buat': ['Simpan passkey', 'Save passkey', 'パスキーを保存', '保存通行密钥'],
  'passkey.pesan.buat': [
    'Simpan passkey untuk {s} sebagai {a}?',
    'Save a passkey for {s} as {a}?',
    '{s} のパスキーを {a} として保存しますか？',
    '将 {s} 的通行密钥保存为 {a}？',
  ],
  'passkey.tombol.simpan': ['Simpan', 'Save', '保存', '保存'],
  'passkey.judul.pakai': ['Masuk dengan passkey', 'Sign in with passkey', 'パスキーでログイン', '使用通行密钥登录'],
  'passkey.pesan.pakai': [
    'Masuk ke {s} sebagai {a}?',
    'Sign in to {s} as {a}?',
    '{s} に {a} としてログインしますか？',
    '以 {a} 身份登录 {s}？',
  ],
  'passkey.tombol.masuk': ['Masuk', 'Sign in', 'ログイン', '登录'],
  'passkey.kabar.buat': [
    'Passkey untuk {s} tersimpan',
    'Passkey for {s} saved',
    '{s} のパスキーを保存しました',
    '{s} 的通行密钥已保存',
  ],
  'saring.passkey': ['Passkey', 'Passkey', 'パスキー', '通行密钥'],
  'saring.passkey.ket': ['Akun yang mengandung kunci sandi', 'Accounts that hold a passkey', 'パスキーを含むアカウント', '包含通行密钥的账号'],

  /* ---------- kartu kunci sandi (25 Des 2026) ---------- */
  'passkey.kartu': ['Kunci sandi', 'Passkey', 'パスキー', '通行密钥'],
  'passkey.nama.pengguna': ['Nama pengguna', 'Username', 'ユーザー名', '用户名'],
  'passkey.domain': ['Domain', 'Domain', 'ドメイン', '域名'],
  'passkey.kunci': ['Kunci', 'Key', 'キー', '密钥'],
  'passkey.kunci.ket': [
    'ID kredensial — bukan sandi, tidak bisa dipakai masuk langsung',
    'Credential ID — not a password, cannot be used to sign in directly',
    '資格情報ID — パスワードではなく、直接ログインには使えません',
    '凭据 ID — 不是密码，不能直接用于登录',
  ],
  'passkey.digunakan': ['Digunakan', 'Used', '使用回数', '已使用'],
  'passkey.digunakan.n': ['{n} kali', '{n} times', '{n}回', '{n} 次'],
  'passkey.terakhir': ['Terakhir {t}', 'Last {t}', '最終 {t}', '最近 {t}'],
  'passkey.perangkat': ['Perangkat', 'Device', 'デバイス', '设备'],
  'passkey.hapus': ['Hapus kunci sandi', 'Remove passkey', 'パスキーを削除', '删除通行密钥'],
  'passkey.hapus.judul': ['Hapus kunci sandi?', 'Remove passkey?', 'パスキーを削除しますか？', '删除通行密钥？'],
  'passkey.hapus.pesan': [
    'Kunci sandi untuk {s} akan dihapus dari akun ini. Masuk ke situs itu dengan kunci sandi tidak bisa lagi setelahnya.',
    'The passkey for {s} will be removed from this account. Signing in to that site with a passkey will no longer work.',
    '{s} のパスキーをこのアカウントから削除します。以降このサイトでパスキーを使ってログインできなくなります。',
    '将从此账户移除 {s} 的通行密钥。之后将无法再用通行密钥登录该网站。',
  ],
  'passkey.kabar.hapus': ['Kunci sandi dihapus', 'Passkey removed', 'パスキーを削除しました', '通行密钥已删除'],
  'daftar.terpilih': ['{n} terpilih', '{n} selected', '{n} 件選択', '已选 {n} 项'],

  /* ---------- panel detail ---------- */
  'detail.2fa.galat': [
    'Kode 2FA tidak bisa dihitung.',
    'The 2FA code cannot be generated.',
    '2FA コードを生成できません。',
    '无法生成 2FA 验证码。',
  ],
  'detail.pindah': ['Pindahkan ke brankas lain', 'Move to another vault', '別の保管庫へ移動', '移动到其他保险库'],
  'detail.gandakan': ['Gandakan', 'Duplicate', '複製', '复制'],
  'detail.sampah': ['Pindahkan ke Sampah', 'Move to Trash', 'ゴミ箱へ移動', '移至回收站'],
  'detail.kecualikan': ['Kecualikan dari pemantauan', 'Exclude from monitoring', '監視から除外', '排除监控'],
  'detail.tidak.ada': ['Tidak ada', 'None', 'なし', '无'],
  'detail.sandi': ['Kata sandi', 'Password', 'パスワード', '密码'],
  'detail.situs': ['Situs web', 'Website', 'ウェブサイト', '网站'],
  'detail.catatan': ['Catatan', 'Notes', 'メモ', '备注'],
  'detail.isi.terakhir': ['Pengisian otomatis terakhir', 'Last autofill', '最後の自動入力', '上次自动填充'],
  'detail.tidak.pernah': ['Tidak pernah', 'Never', 'なし', '从未'],
  'detail.diubah': ['Terakhir diubah', 'Last modified', '最終変更', '最后修改'],
  'detail.dibuat': ['Dibuat', 'Created', '作成日', '创建时间'],
  'detail.terhubung': ['Terhubung', 'Connected', '接続', '已连接'],
  'detail.tag': ['Tag Node', 'Node tags', 'ノードタグ', '节点标签'],
  'detail.tambah.tag': ['Tambah Tag', 'Add tag', 'タグを追加', '添加标签'],
  'detail.tambah.node': ['Tambah Node', 'Add node', 'ノードを追加', '添加节点'],
  'detail.hubungkan.akun': ['Hubungkan ke akun', 'Link to an account', 'アカウントに接続', '关联到账户'],
  'detail.hubungkan.ket': ['Pilih item yang sudah ada', 'Pick an existing item', '既存の項目を選ぶ', '选择已有条目'],
  'detail.hubungkan.cari': ['Cari item...', 'Search items...', '項目を検索...', '搜索条目...'],
  'detail.hubungkan.kosong': ['Tidak ada item yang bisa dihubungkan', 'No item to link', '接続できる項目がありません', '没有可关联的条目'],
  'detail.hubungkan.jumlah': ['{n} item bisa dihubungkan', '{n} items to link', '接続できる項目 {n} 件', '可关联 {n} 个条目'],
  'detail.tag.bebas': ['Tag bebas', 'Free tag', '自由タグ', '自由标签'],
  'detail.tag.bebas.ket': ['Tulis nama tag sendiri', 'Type your own tag', 'タグ名を入力', '输入标签名'],
  'kabar.tautan.ada': ['Item itu sudah terhubung', 'That item is already linked', 'すでに接続されています', '该项目已关联'],
  'detail.info': ['Info selengkapnya', 'More info', '詳細情報', '更多信息'],
  'detail.dimodifikasi': ['Dimodifikasi', 'Modified', '変更', '修改'],
  'detail.id.item': ['ID Item', 'Item ID', '項目 ID', '项目 ID'],
  'detail.id.brankas': ['ID Brankas', 'Vault ID', '保管庫 ID', '保险库 ID'],
  'detail.salin.sandi': ['Salin sandi', 'Copy password', 'パスワードをコピー', '复制密码'],
  'detail.buka.situs': ['Buka di peramban', 'Open in browser', 'ブラウザで開く', '在浏览器中打开'],
  'detail.salin.pengguna': ['Salin nama pengguna', 'Copy username', 'ユーザー名をコピー', '复制用户名'],
  'detail.salin.2fa': ['Salin kode 2FA', 'Copy 2FA code', '2FA コードをコピー', '复制 2FA 代码'],
  'detail.tampilkan.sandi': ['Tampilkan sandi', 'Show password', 'パスワードを表示', '显示密码'],
  'detail.sembunyikan.sandi': ['Sembunyikan sandi', 'Hide password', 'パスワードを隠す', '隐藏密码'],
  'detail.semat': ['Sematkan item', 'Pin item', 'ピン留めする', '固定此项目'],
  'detail.lepas.semat': ['Lepas sematan', 'Unpin', 'ピン留めを解除', '取消固定'],
  'detail.menu.lain': ['Menu lain', 'More actions', 'その他の操作', '更多操作'],
  'detail.bagikan.singkat': ['Bagikan', 'Share', '共有', '分享'],
  'detail.bagikan': ['Bagikan: belum tersedia di versi ini', 'Share: not available in this version yet', '共有：この版では未対応', '分享：此版本尚未提供'],
  'detail.pemantauan': ['Pemantauan kebocoran belum ada', 'Breach monitoring not yet available', '漏えい監視は未対応', '尚未提供泄露监控'],
  'detail.tag.baru': ['Nama tag baru', 'New tag name', '新しいタグ名', '新标签名称'],

  /* ---------- form item ---------- */
  'form.pilih.kategori': ['Buat item baru', 'Create a new item', '新しい項目を作成', '新建条目'],
  'seed.tahan': ['Tahan untuk melihat', 'Hold to reveal', '押して表示', '按住查看'],
  'seed.sembunyi': ['Sembunyikan', 'Hide', '隠す', '隐藏'],
  'seed.salin': ['Salin frasa', 'Copy phrase', 'フレーズをコピー', '复制助记词'],
  'seed.salin.judul': ['Salin frasa pemulihan', 'Copy recovery phrase', 'リカバリーフレーズをコピー', '复制恢复助记词'],
  'seed.salin.ket': [
    'Masukkan kunci master. Frasa akan terhapus dari clipboard setelah 30 detik.',
    'Enter your master key. The phrase is cleared from the clipboard after 30 seconds.',
    'マスターキーを入力してください。コピーは30秒後に消去されます。',
    '请输入主密钥。助记词将在 30 秒后从剪贴板清除。',
  ],
  'seed.kunci.master': ['Kunci master', 'Master key', 'マスターキー', '主密钥'],
  'seed.salah': ['Kunci master salah.', 'Wrong master key.', 'マスターキーが違います。', '主密钥错误。'],
  'seed.salah.blokir': [
    'Tiga kali salah. Tunggu 5 detik.',
    'Three wrong tries. Wait 5 seconds.',
    '3回間違えました。5秒お待ちください。',
    '错误三次，请等待 5 秒。',
  ],
  'seed.tunggu': ['Tunggu', 'Wait', '待機', '请稍候'],
  'gerbang.pulih.kunci': [
    'Kunci master baru',
    'New master key',
    '新しいマスターキー',
    '新的主密钥'],
  'gerbang.pulih.kunci.ket': [
    'Frasa benar. Sekarang buat kunci master baru. Frasa lama tetap berlaku sebagai cadangan.',
    'Phrase accepted. Now create a new master key. The phrase stays valid as a backup.',
    'フレーズを確認しました。新しいマスターキーを設定してください。',
    '短语已验证。请设置新的主密钥。'],
  'gerbang.pulih.pasang': [
    'Pulihkan dan pasang kunci',
    'Restore and set key',
    '復元して設定',
    '恢复并设置'],
  'gerbang.pulih.ulangi': ['Ulangi kunci baru', 'Repeat new key', '新しいキーを再入力', '再次输入'],
  'kartu.buang.judul': [
    'Buang perubahan?',
    'Discard changes?',
    '変更を破棄しますか？',
    '放弃更改？'],
  'kartu.buang.pesan': [
    'Isian atau perubahan yang belum disimpan akan hilang. Tindakan ini tidak dapat dibatalkan.',
    'Unsaved entries or changes will be lost. This cannot be undone.',
    '保存されていない入力や変更は失われます。元に戻せません。',
    '尚未保存的内容或更改将丢失，且无法恢复。'],
  'kartu.buang.ya': ['Ya, buang isian', 'Yes, discard', 'はい、破棄', '是，放弃'],
  'form.item.baru': ['Item baru', 'New item', '新しい項目', '新项目'],
  'form.sunting': ['Sunting item', 'Edit item', '項目を編集', '编辑项目'],
  'form.judul': ['Judul', 'Title', 'タイトル', '标题'],
  'form.pengguna': ['Email atau nama pengguna', 'Email or username', 'メールまたはユーザー名', '邮箱或用户名'],
  'form.sandi': ['Kata sandi', 'Password', 'パスワード', '密码'],
  'form.situs': ['Situs web (pisahkan dengan koma)', 'Websites (comma separated)', 'ウェブサイト（カンマ区切り）', '网址（逗号分隔）'],
  'form.seed': ['Seed 2FA (base32, opsional)', '2FA seed (base32, optional)', '2FA シード（base32・任意）', '2FA 密钥（base32，可选）'],
  'form.catatan': ['Catatan', 'Notes', 'メモ', '备注'],
  'pindai.judul': ['Pindai QR 2FA', 'Scan 2FA QR', '2FA QR をスキャン', '扫描 2FA 二维码'],
  'pindai.ket': [
    'Arahkan kamera ke kode QR dari situs yang memberi seed 2FA.',
    'Point the camera at the QR code from the site giving you the 2FA seed.',
    '2FA シードを表示しているサイトの QR コードにカメラを向けてください。',
    '将摄像头对准提供 2FA 密钥的网站二维码。',
  ],
  'pindai.petunjuk': [
    'Kode terbaca otomatis. Tidak ada gambar yang dikirim ke mana pun.',
    'The code is read automatically. No image is sent anywhere.',
    'コードは自動で読み取られます。画像はどこにも送信されません。',
    '二维码会自动读取，图像不会发送到任何地方。',
  ],
  'pindai.memulai': ['Menyalakan kamera…', 'Starting the camera…', 'カメラを起動中…', '正在启动摄像头…'],
  'pindai.galat.izin': [
    'Izin kamera ditolak. Beri izin kamera untuk SIMPUL di pengaturan sistem, lalu coba lagi.',
    'Camera permission denied. Allow camera access for SIMPUL in system settings, then try again.',
    'カメラの許可が拒否されました。システム設定で SIMPUL にカメラを許可してから再試行してください。',
    '摄像头权限被拒绝。请在系统设置中允许 SIMPUL 使用摄像头后重试。',
  ],
  'pindai.galat.umum': [
    'Kamera tidak bisa dibuka.',
    'The camera could not be opened.',
    'カメラを開けませんでした。',
    '无法打开摄像头。',
  ],
  'form.kustom.sensor.hidup': [
    'Sembunyikan isi kolom ini',
    'Hide this column',
    'この列を隠す',
    '隐藏此列',
  ],
  'form.kustom.sensor.mati': [
    'Tampilkan isi kolom ini',
    'Show this column',
    'この列を表示',
    '显示此列',
  ],
  'form.kustom.tambah': [
    'Buat kolom kustom',
    'Create custom field',
    'カスタム項目を作成',
    '创建自定义字段',
  ],
  'form.kustom.label': [
    'Nama kolom',
    'Field name',
    '項目名',
    '字段名称',
  ],
  'form.kustom.nilai': [
    'Isi',
    'Value',
    '値',
    '内容',
  ],
  /* contoh isian: pengguna perlu tahu bentuk isinya, bukan sekadar "Isi" */
  'form.kustom.contoh': [
    'Nomor langganan',
    'Subscription number',
    '会員番号',
    '订阅号',
  ],
  'form.kustom.hapus': [
    'Hapus kolom',
    'Remove field',
    '項目を削除',
    '删除字段',
  ],
  'form.tag': ['Tag (pisahkan dengan koma)', 'Tags (comma separated)', 'タグ（カンマ区切り）', '标签（逗号分隔）'],
  'form.ikon': ['Ikon', 'Icon', 'アイコン', '图标'],
  'form.unggah.ikon': ['Unggah ikon', 'Upload icon', 'アイコンをアップロード', '上传图标'],
  'form.favicon': ['Pakai favicon domain', 'Use domain favicon', 'ドメインの favicon を使う', '使用域名图标'],
  'form.ikon.ket': [
    'Tanpa unggahan, ikon diambil dari favicon domain. Dikecilkan jadi 64×64.',
    'Without an upload, the icon comes from the site favicon, shrunk to 64×64.',
    'アップロードがない場合、アイコンはドメインの favicon を64×64に縮小して使います。',
    '未上传时使用域名图标，缩小为 64×64。',
  ],
  'form.gagal.gambar': ['Gagal membaca gambar.', 'Could not read the image.', '画像を読み込めません。', '无法读取图片。'],

  /* ---------- pengaturan ---------- */
  'setelan.judul': ['Setelan', 'Settings', '設定', '设置'],
  'setelan.keamanan': ['Keamanan', 'Security', 'セキュリティ', '安全'],
  'setelan.autokunci': ['Kunci otomatis', 'Auto-lock', '自動ロック', '自动锁定'],
  'setelan.autokunci.ket': [
    'Brankas terkunci jika tidak ada aktivitas.',
    'The vault locks when there is no activity.',
    '操作がないと保管庫がロックされます。',
    '无操作时保险库自动锁定。',
  ],
  'setelan.klip': ['Bersihkan clipboard', 'Clear clipboard', 'クリップボードを消去', '清除剪贴板'],
  'setelan.klip.ket': [
    'Isi clipboard dihapus otomatis setelah disalin.',
    'Clipboard contents are cleared automatically after copying.',
    'コピー後にクリップボードの内容を自動で消去します。',
    '复制后自动清除剪贴板内容。',
  ],
  'setelan.frasa': ['Frasa pemulihan', 'Recovery phrase', 'リカバリーフレーズ', '恢复短语'],
  'setelan.frasa.ket': [
    'Jalan masuk bila kunci master lupa.',
    'The way back in if the master key is forgotten.',
    'マスターキーを忘れたときの入口です。',
    '忘记主密码时的入口。',
  ],
  'setelan.frasa.aktif': ['Aktif, baru diperbarui', 'Active, just updated', '有効・更新済み', '已启用，刚刚更新'],
  'setelan.frasa.baru': ['Buat frasa baru', 'Create a new phrase', '新しいフレーズを作成', '生成新短语'],
  'setelan.frasa.tanggal': [
    'Terakhir diperbarui {tgl}',
    'Last updated {tgl}',
    '最終更新 {tgl}',
    '最后更新 {tgl}'],
  'setelan.frasa.belum': [
    'Belum pernah dibuat',
    'Never created',
    'まだ作成されていません',
    '尚未创建'],
  'setelan.frasa.catatan': [
    'Frasa tidak tersimpan di berkas mana pun, jadi simpan dengan baik di tempat yang aman.',
    'The phrase is in no file, so keep it somewhere safe.',
    'フレーズはどこにも保存されないため、安全な場所に保管してください。',
    '短语不存于任何文件，请妥善保存在安全的地方。',
  ],
  'setelan.frasa.ket2': ['12 kata lebih ringkas, 24 kata lebih kuat.', '12 words is shorter, 24 words is stronger.', '12語は短く、24語はより強固です。', '12 个词更简短，24 个词更安全。'],
  'setelan.tampilan': ['Tampilan', 'Appearance', '外観', '外观'],
  'setelan.tema': ['Tema', 'Theme', 'テーマ', '主题'],
  'setelan.tema.ket': [
    'Mengubah warna tampilan antarmuka Anda.',
    'Changes the colour of the interface.',
    '画面の配色を変更します。',
    '更改界面的配色。',
  ],
  'setelan.terang': ['Terang', 'Light', 'ライト', '浅色'],
  'setelan.gelap': ['Gelap', 'Dark', 'ダーク', '深色'],
  'setelan.sistem': ['Ikuti sistem', 'Follow system', 'システムに従う', '跟随系统'],
  'setelan.bahasa': ['Bahasa', 'Language', '言語', '语言'],
  'setelan.bahasa.ket': [
    'Pilih bahasa untuk antarmuka Anda.',
    'Choose the language of the interface.',
    '画面の表示言語を選びます。',
    '选择界面语言。',
  ],
  'setelan.thumbnail': [
    'Thumbnail ikon domain',
    'Domain icon thumbnails',
    'ドメインアイコンのサムネイル',
    '域名图标缩略图',
  ],
  'setelan.thumbnail.ket': [
    'Matikan untuk memakai ikon kategori pada semua item.',
    'Turn off to use category icons on every item.',
    'オフにすると全項目でカテゴリアイコンを使います。',
    '关闭后所有项目改用分类图标。',
  ],
  'setelan.data': ['Data', 'Data', 'データ', '数据'],
  'setelan.lokasi': ['Lokasi brankas', 'Vault location', '保管庫の場所', '保险库位置'],
  'setelan.lokasi.ket': [
    'Tempat berkas brankas disimpan di perangkat ini.',
    'Where the vault file is kept on this device.',
    'この端末で保管庫ファイルを置く場所です。',
    '保险库文件在本设备上的存放位置。',
  ],
  'setelan.cadangkan': ['Cadangkan sekarang', 'Back up now', '今すぐバックアップ', '立即备份'],
  'setelan.cadangkan.ket': [
    'Salinan brankas beserta lampirannya disimpan ke folder Download dalam satu berkas terenkripsi.',
    'A copy of the vault and its attachments is saved to Download as one encrypted file.',
    '保管庫と添付ファイルの複製を、暗号化された 1 つのファイルとして Download に保存します。',
    '保险库及其附件会作为加密的单个文件保存到 Download 文件夹。',
  ],
  'setelan.cadangkan.tombol': ['Cadangkan', 'Back up', 'バックアップ', '备份'],
  'setelan.ganti.sandi': ['Ganti kata sandi utama', 'Change master password', 'マスターパスワードを変更', '更改主密码'],
  'setelan.ganti.ket': [
    'Mengubah kunci master tanpa mengenkripsi ulang item.',
    'Changes the master key without re-encrypting items.',
    '項目を再暗号化せずにマスターキーを変更します。',
    '更改主密码，不重新加密条目。',
  ],
  'setelan.sandi.lama': ['Kata sandi lama', 'Current password', '現在のパスワード', '当前密码'],
  'setelan.sandi.baru': ['Kata sandi baru', 'New password', '新しいパスワード', '新密码'],
  'setelan.sandi.ulang': ['Ulangi kata sandi baru', 'Repeat new password', '新しいパスワードを再入力', '再次输入新密码'],
  'setelan.ganti.tombol': ['Ganti', 'Change', '変更', '更改'],
  'setelan.hapus': ['Hapus brankas', 'Delete vault', '保管庫を削除', '删除保险库'],
  'setelan.hapus.ket': [
    'Berkas brankas dihapus dari perangkat ini.',
    'The vault file is removed from this device.',
    'この端末から保管庫ファイルを削除します。',
    '从本设备删除保险库文件。',
  ],
  'setelan.hapus.catatan': [
    'Tanpa cadangan, isinya tidak bisa dipulihkan.',
    'Without a backup, the contents cannot be recovered.',
    'バックアップがないと復元できません。',
    '没有备份将无法恢复。',
  ],
  'setelan.item.1': ['item', 'item', '件', '项'],
  'setelan.item.n': ['item', 'items', '件', '项'],
  'setelan.brankas.1': ['brankas', 'vault', '保管庫', '保险库'],
  'setelan.brankas.n': ['brankas', 'vaults', '保管庫', '保险库'],
  'hapus.kata': ['HAPUS', 'DELETE', '削除', '删除'],
  'setelan.hapus.ketik': ['Ketik {kata} untuk mengaktifkan', 'Type {kata} to enable', '{kata}と入力して有効化', '输入{kata}以启用'],
  'setelan.hapus.tanya.judul': [
    'Hapus semua data?',
    'Delete all data?',
    'すべてのデータを削除しますか？',
    '删除全部数据？'],
  'setelan.hapus.tanya.pesan': [
    'Seluruh item, brankas, dan pengaturan di perangkat ini akan dihapus. Tindakan ini tidak dapat dibatalkan.',
    'All items, vaults and settings on this device will be deleted. This cannot be undone.',
    'この端末のすべての項目、保管庫、設定が削除されます。元に戻せません。',
    '此设备上的全部条目、保险库和设置都将被删除，且无法恢复。'],
  'setelan.hapus.tanya.ya': [
    'Ya, hapus permanen',
    'Yes, delete permanently',
    'はい、完全に削除',
    '是，永久删除'],
  'setelan.hapus.permanen': ['Hapus permanen', 'Delete permanently', '完全に削除', '永久删除'],
  'setelan.tentang': ['Tentang', 'About', 'このアプリについて', '关于'],
  'setelan.versi': ['Versi', 'Version', 'バージョン', '版本'],
  'setelan.build': ['Build', 'Build', 'ビルド', '构建'],
  'setelan.tanggal': ['Tanggal', 'Date', '日付', '日期'],
  'setelan.format': ['Format vault', 'Vault format', '保管庫の形式', '保险库格式'],
  'setelan.jaringan': ['Jaringan', 'Network', 'ネットワーク', '网络'],
  'setelan.jaringan.ket': ['Lokal', 'Local', 'ローカル', '本地'],
  'setelan.perbarui': ['Ada versi baru', 'Update available', '新しいバージョン', '有新版本'],
  'setelan.perbarui.tombol': ['Perbarui', 'Update', '更新', '更新'],
  'setelan.perbarui.tersedia': [
    'Versi {v} tersedia',
    'Version {v} is available',
    'バージョン {v} が利用可能',
    '版本 {v} 可用',
  ],
  'perbarui.judul': [
    'Pembaruan tersedia',
    'Update available',
    'アップデートがあります',
    '有可用更新',
  ],
  'perbarui.sub': [
    'SIMPUL Pass versi baru sudah siap',
    'A new SIMPUL Pass version is ready',
    'SIMPUL Pass の新しいバージョンがあります',
    'SIMPUL Pass 新版本已就绪',
  ],
  'perbarui.terpasang': ['Versi terpasang', 'Installed version', 'インストール済み', '当前版本'],
  'perbarui.abaikan': ['Abaikan', 'Dismiss', '後で', '忽略'],
  'perbarui.tombol': ['Update', 'Update', '更新', '更新'],
  'perbarui.mengunduh': ['Mengunduh {n}%', 'Downloading {n}%', 'ダウンロード中 {n}%', '正在下载 {n}%'],
  'perbarui.selesai': [
    'Pembaruan terpasang. Buka ulang SIMPUL untuk memakainya.',
    'Update installed. Reopen SIMPUL to use it.',
    'アップデートをインストールしました。SIMPUL を開き直してください。',
    '更新已安装。请重新打开 SIMPUL。',
  ],
  'perbarui.jangan': [
    'Jangan tampilkan lagi sampai pembaruan berikutnya',
    "Don't show again until the next update",
    '次のアップデートまで表示しない',
    '下次更新前不再显示',
  ],
  'setelan.mati': ['Mati', 'Off', 'オフ', '关闭'],
  'setelan.jangan.bersih': ['Jangan dibersihkan', 'Do not clear', '消去しない', '不清除'],
  'setelan.menit': ['{n} menit', '{n} min', '{n} 分', '{n} 分钟'],
  'setelan.detik': ['{n} detik', '{n} sec', '{n} 秒', '{n} 秒'],
  'setelan.kata': ['{n} kata', '{n} words', '{n} 語', '{n} 个词'],

  /* ---------- gerbang ---------- */
  'gerbang.buat': ['Buat brankas SIMPUL', 'Create a SIMPUL vault', 'SIMPUL 保管庫を作成', '创建 SIMPUL 保险库'],
  'gerbang.buka': ['Buka kunci SIMPUL sekarang', 'Unlock SIMPUL now', '今すぐ SIMPUL のロックを解除', '立即解锁 SIMPUL'],
  'gerbang.sub.buat': [
    'Kunci master mengunci seluruh isi brankas di perangkat ini.',
    'The master key locks everything in this vault on this device.',
    'マスターキーはこの端末の保管庫全体を暗号化します。',
    '主密码保护本设备上的整个保险库内容。',
  ],
  'gerbang.sub.buka': ['Masukkan kunci master Anda', 'Enter your master key', 'マスターキーを入力してください', '请输入主密码'],
  'gerbang.kunci': ['Kunci master', 'Master key', 'マスターキー', '主密码'],
  'gerbang.ulangi': ['Ulangi kunci master', 'Repeat master key', 'マスターキーを再入力', '再次输入主密码'],
  'gerbang.memproses': ['Memproses…', 'Processing…', '処理中…', '处理中…'],
  'gerbang.lanjutkan': ['Lanjutkan', 'Continue', '続行', '继续'],
  'gerbang.buat.tombol': ['Buat brankas', 'Create vault', '保管庫を作成', '创建保险库'],
  'gerbang.lupa': ['Lupa kunci master?', 'Forgot your master key?', 'マスターキーをお忘れですか？', '忘记主密码？'],
  'gerbang.pulih': ['Pulihkan dengan frasa pemulihan', 'Recover with a recovery phrase', 'リカバリーフレーズで復元', '使用恢复短语恢复'],
  'gerbang.pulih.ket': [
    'Masukkan 12 atau 24 kata yang Anda catat saat membuat brankas. Frasa ini membuka brankas tanpa kunci master.',
    'Enter the 12 or 24 words you wrote down when you created the vault. This phrase unlocks the vault without the master key.',
    '保管庫作成時に記録した12語または24語を入力してください。マスターキーなしで解除できます。',
    '请输入创建保险库时记下的 12 或 24 个词，无需主密码即可解锁。',
  ],
  'gerbang.pulih.contoh': ['kata pertama kata kedua kata ketiga …', 'first word, second word, third word …', '最初の語 二番目の語 三番目の語 …', '第一个词 第二个词 第三个词 …'],
  'gerbang.pulih.tombol': ['Pulihkan brankas', 'Recover vault', '保管庫を復元', '恢复保险库'],
  'gerbang.kembali': ['Kembali ke kunci master', 'Back to master key', 'マスターキーに戻る', '返回主密码'],
  'gerbang.contoh': ['Mode contoh di browser. Data tidak disimpan.', 'Demo mode in browser. Nothing is saved.', 'ブラウザのデモモード。保存されません。', '浏览器演示模式，不会保存数据。'],

  /* ---------- kriteria sandi ---------- */
  'sandi.panjang': ['Minimal 15 karakter', 'At least 15 characters', '15文字以上', '至少 15 个字符'],
  'sandi.besar.kecil': ['Huruf besar dan huruf kecil', 'Upper and lower case', '大文字と小文字', '大小写字母'],
  'sandi.angka': ['Mengandung angka', 'Contains a number', '数字を含む', '包含数字'],
  'sandi.simbol': ['Mengandung simbol', 'Contains a symbol', '記号を含む', '包含符号'],
  'sandi.spasi': ['Tidak boleh ada spasi', 'No spaces allowed', 'スペースは使用不可', '不能包含空格'],

  /* ---------- frasa ---------- */
  'frasa.judul': ['Frasa pemulihan brankas', 'Vault recovery phrase', '保管庫のリカバリーフレーズ', '保险库恢复短语'],
  'frasa.ket': [
    '{n} kata ini satu-satunya jalan masuk bila kunci master lupa. Tidak tersimpan di mana pun. Begitu layar ini ditutup, frasa tidak dapat ditampilkan lagi.',
    'These {n} words are the only way in if you forget the master key. They are stored nowhere. Once this screen closes, the phrase cannot be shown again.',
    'この{n}語はマスターキーを忘れたときの唯一の入口です。どこにも保存されないため、この画面を閉じると再表示できません。',
    '这 {n} 个词是忘记主密码时唯一的入口。它们不保存在任何地方，关闭此页面后无法再次显示。',
  ],
  'frasa.salin': ['Salin frasa', 'Copy phrase', 'フレーズをコピー', '复制短语'],
  'frasa.catat': ['Frasa ini sudah dicatat di tempat aman', 'I have written this phrase down somewhere safe', 'このフレーズを安全な場所に記録しました', '我已将短语记录在安全的地方'],
  'frasa.masuk': ['Masuk ke brankas', 'Enter the vault', '保管庫へ入る', '进入保险库'],
  'frasa.simpan': ['Simpan frasa ini', 'Save this phrase', 'このフレーズを保存', '保存此短语'],
  'frasa.judul.baru': ['Frasa pemulihan baru', 'New recovery phrase', '新しいリカバリーフレーズ', '新的恢复短语'],

  /* ---------- kartu brankas ---------- */
  'brankas.baru': ['Brankas baru', 'New vault', '新しい保管庫', '新建保险库'],
  'brankas.ubah': ['Ubah brankas', 'Edit vault', '保管庫を編集', '编辑保险库'],
  'brankas.ket.baru': ['Wadah untuk mengelompokkan item.', 'A container for grouping items.', '項目をまとめるための入れ物です。', '用于归类条目的容器。'],
  'brankas.ket.ubah': ['{n} item di dalamnya ikut pindah kalau namanya diganti.', '{n} items move with it if you rename the vault.', '名前を変えると中の{n}件も一緒に移動します。', '重命名后其中的 {n} 个项目也会随之移动。'],
  'brankas.tanpa.nama': ['Brankas tanpa nama', 'Unnamed vault', '名前のない保管庫', '未命名保险库'],
  'brankas.contoh': ['contoh Kerja, Game, Keuangan', 'e.g. Work, Games, Finance', '例：仕事、ゲーム、家計', '例如：工作、游戏、财务'],
  'brankas.pratinjau': ['Pratinjau tampilan di sidebar', 'Preview in the sidebar', 'サイドバーの表示プレビュー', '侧栏预览'],
  'brankas.kembar': ['Nama itu sudah dipakai brankas lain.', 'That name is already used by another vault.', 'その名前は別の保管庫で使われています。', '该名称已被其他保险库使用。'],
  'brankas.panjang': ['Maksimal 40 karakter.', 'Maximum 40 characters.', '最大40文字です。', '最多 40 个字符。'],
  'brankas.sama': ['Huruf besar dan kecil dianggap sama.', 'Upper and lower case are treated the same.', '大文字と小文字は同じ扱いです。', '大小写视为相同。'],
  'brankas.nama': ['Nama brankas', 'Vault name', '保管庫の名前', '保险库名称'],
  'brankas.ikon': ['Ikon', 'Icon', 'アイコン', '图标'],
  'brankas.warna': ['Warna', 'Colour', '色', '颜色'],
  'brankas.pilihan': ['{n} pilihan', '{n} options', '{n} 個', '{n} 个选项'],
  'brankas.hapus': ['Hapus brankas', 'Delete vault', '保管庫を削除', '删除保险库'],
  'brankas.hapus.isi': ['Masih ada {n} item. Pindahkan atau hapus item itu dulu.', 'Still {n} items inside. Move or delete them first.', 'まだ{n}件あります。先に移動か削除をしてください。', '其中还有 {n} 个项目，请先移动或删除。'],
  'brankas.hapus.kosong': ['Brankas kosong. Tindakan ini tidak bisa dibatalkan.', 'The vault is empty. This cannot be undone.', '保管庫は空です。この操作は取り消せません。', '保险库为空。此操作无法撤销。'],
  'brankas.menghapus': ['Menghapus…', 'Deleting…', '削除中…', '删除中…'],
  'brankas.hapus.mati': ['Hapus permanen', 'Delete permanently', '完全に削除', '永久删除'],
  'brankas.buat.tombol': ['Buat brankas', 'Create vault', '保管庫を作成', '创建保险库'],

  /* ---------- monitor ---------- */
  'monitor.skor.aman': ['Aman', 'Secure', '安全', '安全'],
  'monitor.skor.perhatian': ['Berisiko', 'At risk', 'リスクあり', '有风险'],
  'monitor.skor.rentan': ['Rentan', 'Vulnerable', '脆弱', '脆弱'],
  'monitor.diperiksa': [
    'Diperiksa dari {n} akun login di {b} brankas · semuanya di perangkat ini',
    'Checked across {n} logins in {b} vaults · all on this device',
    '{b}個の保管庫の{n}件のログインを検査 · すべてこの端末内',
    '已检查 {b} 个保险库中的 {n} 个登录账号 · 全部在本机',
  ],
  'monitor.skor.judul': ['Indikator keamanan', 'Security indicator', 'セキュリティ指標', '安全指标'],
  'monitor.penjelasan': [
    'Akun login Anda dinilai berdasarkan empat jenis risiko.',
    'Your login accounts are rated on four types of risk.',
    'ログインアカウントは4種類のリスクで評価されます。',
    '您的登录账号按四类风险评分。',
  ],
  'monitor.petunjuk': [
    'Pilih kartu risiko di bawah untuk melihat rinciannya.',
    'Select a risk card below to see its details.',
    '下のリスクカードを選ぶと、詳細が表示されます。',
    '选择下方的风险卡片以查看详情。',
  ],
  'monitor.akun': ['akun', 'accounts', 'アカウント', '个账号'],
  'monitor.risiko.2fa': ['2FA', '2FA', '2FA', '2FA'],
  'monitor.risiko.lemah': ['Sandi lemah', 'Weak password', '弱いパスワード', '弱密码'],
  'monitor.risiko.sama': ['Sandi sama', 'Same password', '同じパスワード', '相同密码'],
  'monitor.risiko.hari': ['180 hari', '180 days', '180日', '180 天'],
  'detail.tanpa.brankas': ['tanpa brankas', 'no vault', '保管庫なし', '无保险库'],
  'setelan.galat.spasi': [
    'Kunci master tidak boleh ada spasi.',
    'The master key cannot contain spaces.',
    'マスターキーに空白は使えません。',
    '主密码不能包含空格。',
  ],
  'setelan.galat.syarat': [
    'Kunci master belum memenuhi semua syarat.',
    'The master key does not meet every requirement yet.',
    'マスターキーが条件を満たしていません。',
    '主密码尚未满足全部要求。',
  ],
  'setelan.galat.ulang': [
    'Ulangi kata sandi tidak sama.',
    'The repeated password does not match.',
    '確認用パスワードが一致しません。',
    '两次输入的密码不一致。',
  ],
  'setelan.galat.sidik': [
    'Verifikasi sidik jari gagal. Kata sandi tidak diubah.',
    'Fingerprint verification failed. The password was not changed.',
    '指紋認証に失敗しました。パスワードは変更されていません。',
    '指纹验证失败，密码未更改。',
  ],
  'setelan.galat.sandi.lama': [
    'Kata sandi saat ini salah.',
    'The current password is incorrect.',
    '現在のパスワードが正しくありません。',
    '当前密码不正确。',
  ],
  'setelan.sukses.sandi': [
    'Kata sandi utama berhasil diganti.',
    'Master password changed.',
    'マスターパスワードを変更しました。',
    '主密码已更改。',
  ],
  'monitor.judul': ['SIMPUL Monitor', 'SIMPUL Monitor', 'SIMPUL モニター', 'SIMPUL 监控'],
  /* 22 Des 2026: menu alat di Monitor (2FA Authenticator + daftar hitam) */
  'monitor.menu.auth': ['2FA Authenticator', '2FA Authenticator', '2FA 認証', '2FA 验证器'],
  'monitor.menu.auth.ket': ['{n} akun dengan seed TOTP', '{n} accounts with a TOTP seed', 'TOTP シードのあるアカウント {n} 件', '{n} 个已设置 TOTP 的账号'],
  'monitor.menu.hitam': ['Dikecualikan dari Monitor', 'Excluded from Monitor', 'モニターから除外', '已排除监控'],
  'monitor.menu.hitam.ket': ['{n} akun tidak ikut penilaian', '{n} accounts excluded from scoring', '評価対象外のアカウント {n} 件', '{n} 个账号不参与评分'],
  'monitor.menu.sampah': ['Sampah', 'Trash', 'ゴミ箱', '回收站'],
  'monitor.menu.sampah.ket': ['{n} item terhapus', '{n} deleted items', '削除済みアイテム {n} 件', '{n} 个已删除项目'],
  'auth.judul': ['2FA Authenticator', '2FA Authenticator', '2FA 認証', '2FA 验证器'],
  'auth.sub': ['{n} akun', '{n} accounts', 'アカウント {n} 件', '{n} 个账号'],
  'auth.ket': ['Ketuk akun untuk menyalin kodenya. Kode berganti tiap 30 detik.', 'Tap an account to copy its code. Codes refresh every 30 seconds.', 'アカウントをタップするとコードをコピーします。コードは30秒ごとに更新されます。', '点按账号即可复制验证码。验证码每 30 秒更新一次。'],
  'auth.kosong': ['Belum ada akun login dengan seed TOTP.', 'No login accounts with a TOTP seed yet.', 'TOTP シードを持つログインアカウントはまだありません。', '还没有设置 TOTP 密钥的登录账号。'],
  'auth.salin': ['Salin kode', 'Copy code', 'コードをコピー', '复制验证码'],
  'auth.galat': ['Seed tidak dikenali', 'Seed not recognized', 'シードを認識できません', '密钥无法识别'],
  'hitam.judul': ['Dikecualikan dari Monitor', 'Excluded from Monitor', 'モニターから除外', '已排除监控'],
  'hitam.sub': ['{n} akun', '{n} accounts', 'アカウント {n} 件', '{n} 个账号'],
  'hitam.ket': ['Akun ini tidak ikut penilaian risiko dan tidak dihitung di skor.', 'These accounts are skipped in risk scoring and the total.', 'これらのアカウントはリスク評価と集計から除外されます。', '这些账号不参与风险评估，也不计入总数。'],
  'hitam.kosong': ['Belum ada akun yang dikecualikan.', 'No accounts excluded yet.', '除外されたアカウントはまだありません。', '还没有被排除的账号。'],
  'hitam.pulih': ['Kembalikan', 'Restore', '戻す', '恢复'],
  'detail.kecualikan.monitor': ['Kecualikan dari Monitor', 'Exclude from Monitor', 'モニターから除外', '排除监控'],
  'detail.kembalikan.monitor': ['Kembalikan ke Monitor', 'Return to Monitor', 'モニターに戻す', '恢复到监控'],
  'monitor.total': ['Total login', 'Total logins', 'ログイン数', '登录总数'],
  'monitor.tanpa2fa': ['Tanpa 2FA', 'Without 2FA', '2FA なし', '无 2FA'],
  'monitor.ganda': ['Sandi dipakai ulang', 'Reused passwords', 'パスワードの再利用', '密码重复使用'],
  'monitor.lemah': ['Sandi lemah', 'Weak passwords', '弱いパスワード', '弱密码'],
  'monitor.tua': ['Lama tidak diubah', 'Not changed in a while', '長期間未変更', '长期未修改'],
  'monitor.ganda.ket': ['Satu kebocoran di salah satu situs membuka akun lain yang memakai sandi sama.', 'One breach at any site exposes every account sharing that password.', '1件の漏えいで同じパスワードの全アカウントが危険になります。', '一处泄露会波及所有使用相同密码的账号。'],
  'monitor.tanpa2fa.ket': ['Belum punya seed TOTP. Kalau sandinya bocor, tidak ada lapisan kedua.', 'No TOTP seed yet. If the password leaks, there is no second layer.', 'TOTP シードが未設定です。パスワードが漏れると第二の壁がありません。', '尚未设置 TOTP 密钥，密码泄露时没有第二层保护。'],
  'monitor.lemah.ket': [
    'Kurang dari 12 karakter. Sandi panjang lebih kuat daripada sandi rumit yang pendek.',
    'Fewer than 12 characters. A long password beats a short complex one.',
    '12文字未満です。短く複雑なものより、長いパスワードの方が強いです。',
    '少于 12 个字符。长密码比短而复杂的密码更强。',
  ],
  'monitor.catatan': [
    'SIMPUL Monitor belum memeriksa kebocoran data di internet. Pemeriksaan itu memerlukan koneksi keluar, dan fitur tersebut belum disertakan agar tidak ada data yang dikirim tanpa sepengetahuan Anda.',
    'SIMPUL Monitor does not check online breaches yet. That check needs outbound network, and the feature is not included so nothing is sent without your knowledge.',
    '正直な注記：SIMPUL Monitor はまだオンライン漏えいを確認していません。外部通信が必要で、無断送信を避けるため意図的に未実装です。',
    '实话：SIMPUL Monitor 尚未检查网络泄露，这需要外网连接，为避免静默发送数据而有意未实现。',
  ],
  'monitor.tua.ket': ['Lebih dari 180 hari. Bukan kesalahan, tapi layak diperiksa.', 'More than 180 days. Not a fault, but worth a look.', '180日以上経過。誤りではありませんが確認の価値があります。', '超过 180 天。并非错误，但值得检查。'],
  /* ---------- rincian risiko (halaman per kartu, 21 Des 2026) ---------- */
  'rinci.akun': ['{n} akun', '{n} accounts', '{n} アカウント', '{n} 个账号'],
  'rinci.dari': ['{a} dari {b} akun login', '{a} of {b} login accounts', '{a} / {b} ログインアカウント', '{b} 个登录账号中的 {a} 个'],
  'rinci.2fa.risiko': ['Tanpa 2FA', 'Without 2FA', '2FA なし', '无 2FA'],
  'rinci.2fa.aman': ['Dengan 2FA', 'With 2FA', '2FA あり', '有 2FA'],
  'rinci.2fa.risiko.ket': ['Belum punya seed TOTP. Kalau sandinya bocor, tidak ada lapisan kedua.', 'No TOTP seed yet. If the password leaks, there is no second layer.', 'TOTP シードが未設定です。パスワードが漏れると第二の壁がありません。', '尚未设置 TOTP 密钥，密码泄露时没有第二层保护。'],
  'rinci.2fa.aman.ket': ['Sudah punya seed TOTP. Lapisan kedua aktif.', 'TOTP seed is set. The second layer is active.', 'TOTP シード設定済み。第二の壁が有効です。', '已设置 TOTP 密钥，第二层保护已启用。'],
  'rinci.2fa.pil.risiko': ['Tanpa TOTP', 'No TOTP', 'TOTP なし', '无 TOTP'],
  'rinci.2fa.pil.aman': ['TOTP aktif', 'TOTP active', 'TOTP 有効', 'TOTP 已启用'],
  'rinci.lemah.risiko': ['Sandi lemah', 'Weak passwords', '弱いパスワード', '弱密码'],
  'rinci.lemah.aman': ['Sandi kuat', 'Strong passwords', '強いパスワード', '强密码'],
  'rinci.lemah.risiko.ket': ['Kurang dari 12 karakter. Sandi panjang lebih kuat daripada sandi rumit yang pendek.', 'Fewer than 12 characters. A long password beats a short complex one.', '12文字未満です。短く複雑なものより、長いパスワードの方が強いです。', '少于 12 个字符。长密码比短而复杂的密码更强。'],
  'rinci.lemah.aman.ket': ['12 karakter atau lebih.', '12 characters or more.', '12文字以上です。', '12 个字符或以上。'],
  'rinci.lemah.pil.risiko': ['Kurang dari 12', 'Under 12', '12文字未満', '少于 12'],
  'rinci.lemah.pil.aman': ['12+ karakter', '12+ chars', '12文字以上', '12+ 字符'],
  'rinci.sama.risiko': ['Sandi dipakai ulang', 'Reused passwords', 'パスワードの再利用', '密码重复使用'],
  'rinci.sama.aman': ['Sandi unik', 'Unique passwords', '固有のパスワード', '唯一密码'],
  'rinci.sama.risiko.ket': ['Satu kebocoran di salah satu situs membuka akun lain yang memakai sandi sama.', 'One breach at any site exposes every account sharing that password.', '1件の漏えいで同じパスワードの全アカウントが危険になります。', '一处泄露会波及所有使用相同密码的账号。'],
  'rinci.sama.aman.ket': ['Hanya dipakai di akun ini. Satu kebocoran tidak merembet ke mana-mana.', 'Used by this account only. One breach will not spread.', 'このアカウントだけで使用しています。漏えいが広がりません。', '仅此账号使用，一处泄露不会波及别处。'],
  'rinci.sama.pil.risiko': ['Dipakai ulang', 'Reused', '再利用', '重复使用'],
  'rinci.sama.pil.aman': ['Unik', 'Unique', '固有', '唯一'],
  'rinci.hari.risiko': ['Lama tidak diubah', 'Not changed in a while', '長期間未変更', '长期未修改'],
  'rinci.hari.aman': ['Baru diubah', 'Recently changed', '最近変更', '最近修改'],
  'rinci.hari.risiko.ket': ['Lebih dari 180 hari sejak sandi terakhir diganti. Bukan kesalahan, tapi layak diperiksa.', 'More than 180 days since the password was last changed. Not a fault, but worth a look.', 'パスワードの最終変更から180日以上経過。誤りではありませんが確認の価値があります。', '密码距上次修改已超过 180 天。并非错误，但值得检查。'],
  'rinci.hari.aman.ket': ['Diubah dalam 180 hari terakhir.', 'Changed within the last 180 days.', '180日以内に変更済みです。', '最近 180 天内修改过。'],
  'rinci.hari.pil.risiko': ['Lebih 180 hari', 'Over 180 days', '180日超', '超过 180 天'],

  /* ---------- kabar ---------- */
  'kabar.cadangan': [
    'Cadangan dibuat: {path}',
    'Backup created: {path}',
    'バックアップを作成しました：{path}',
    '已创建备份：{path}',
  ],

  /* ---------- pulihkan cadangan ---------- */
  'pulih.judul': ['Pulihkan dari cadangan', 'Restore from a backup', 'バックアップから復元', '从备份恢复'],
  'pulih.ket': [
    'Isi brankas dan lampirannya diganti dengan isi berkas cadangan.',
    'The vault and its attachments are replaced with the backup file.',
    '保管庫の中身と添付ファイルをバックアップの内容に置き換えます。',
    '用备份文件的内容替换保险库及其附件。',
  ],
  'pulih.catatan': [
    'Berkas lama disimpan sebagai vault.simpul.sebelum-pulih.',
    'The old file is kept as vault.simpul.sebelum-pulih.',
    '旧ファイルは vault.simpul.sebelum-pulih として残ります。',
    '旧文件保留为 vault.simpul.sebelum-pulih。',
  ],
  'pulih.pilih': ['Pilih berkas cadangan', 'Choose a backup file', 'バックアップファイルを選ぶ', '选择备份文件'],
  'pulih.buka': ['Pulihkan', 'Restore', '復元', '恢复'],
  'pulih.versi': ['Versi berkas', 'File version', 'ファイル版', '文件版本'],
  'pulih.jumlah': ['Jumlah item', 'Items', '項目数', '项目数'],
  'pulih.lampiran': ['Lampiran', 'Attachments', '添付ファイル', '附件'],
  'pulih.sandi': ['Kunci master berkas cadangan', 'Master key of the backup', 'バックアップのマスターキー', '备份的主密码'],
  'pulih.tombol': ['Ganti dengan cadangan ini', 'Replace with this backup', 'このバックアップで置き換える', '用此备份替换'],
  'pulih.memulihkan': ['Memulihkan…', 'Restoring…', '復元中…', '恢复中…'],

  /* ---------- impor ---------- */
  'impor.judul': ['Impor berkas', 'Import a file', 'ファイルを読み込む', '导入文件'],
  'impor.ket': [
    'Pilih berkas brankas format CSV. Masukkan sandi dari browser atau layanan penyedia penyimpanan sandi platform lain yang mendukung format .csv',
    'Choose a vault file in CSV format. Bring in passwords from a browser or another password manager that supports the .csv format.',
    'CSV 形式の保管庫ファイルを選びます。ブラウザや、.csv 形式に対応した他のパスワード管理サービスからパスワードを取り込めます。',
    '选择 CSV 格式的保险库文件。可导入浏览器或支持 .csv 格式的其他密码管理服务中的密码。',
  ],
  'impor.pilih': ['Pilih berkas CSV', 'Choose a CSV file', 'CSV ファイルを選ぶ', '选择 CSV 文件'],
  'impor.belum': ['Belum ada berkas dipilih', 'No file chosen yet', 'まだファイルが選ばれていません', '尚未选择文件'],
  'impor.buka': ['Pilih berkas', 'Choose file', 'ファイルを選ぶ', '选择文件'],
  'impor.jumlah': ['{n} baris terbaca', '{n} rows read', '{n} 行を読み込み', '已读取 {n} 行'],
  'impor.duplikat': ['{n} sudah ada, dilewati', '{n} already exist, skipped', '{n} 件は既存のため除外', '{n} 个已存在，已跳过'],
  'impor.dilewati': ['{n} baris kosong dilewati', '{n} empty rows skipped', '空行 {n} 件を除外', '跳过 {n} 个空行'],
  'impor.kolom.judul': ['Judul', 'Title', 'タイトル', '标题'],
  'impor.kolom.pengguna': ['Pengguna', 'Username', 'ユーザー名', '用户名'],
  'impor.kolom.domain': ['Domain', 'Domain', 'ドメイン', '域名'],
  'impor.kolom.jenis': ['Jenis', 'Type', '種類', '类型'],
  'impor.jenis.login': ['Masuk', 'Login', 'ログイン', '登录'],
  'impor.jenis.kartu': ['Kartu', 'Card', 'カード', '卡片'],
  'impor.jenis.identitas': ['Identitas', 'Identity', '本人確認', '身份'],
  'impor.jenis.catatan': ['Catatan', 'Note', 'メモ', '备注'],
  'impor.jenis.lain': ['Lain', 'Other', 'その他', '其他'],
  'impor.pilih.semua': ['Pilih semua yang belum ada', 'Select all new rows', '未登録をすべて選択', '全选新增项'],
  'impor.tombol': ['Impor {n} item', 'Import {n} items', '{n} 件を読み込む', '导入 {n} 个项目'],
  'impor.mengimpor': ['Mengimpor…', 'Importing…', '読み込み中…', '导入中…'],
  'impor.rapikan': ['Rapikan item lama', 'Tidy old items', '既存項目を整理', '整理旧条目'],
  'impor.rapikan.ket': [
    'Item yang sudah masuk sebelum brankas dipetakan belum punya wadah. Periksa dulu berapa yang bisa dipindah.',
    'Items imported before vaults were mapped have no home. Check how many can be moved first.',
    '庫が対応付けられる前に取り込んだ項目には保管場所がありません。まず移動可能な件数を確認します。',
    '在映射保险库之前导入的条目尚无归属。先检查可移动的数量。',
  ],
  'impor.rapikan.cek': ['Periksa', 'Check', '確認', '检查'],
  'impor.rapikan.hasil': [
    '{cocok} dari {total} item bisa dipindah ke brankas asalnya. {tidak} tidak cocok dan dibiarkan di tempatnya.',
    '{cocok} of {total} items can move to their original vault. {tidak} did not match and stay where they are.',
    '{total} 件中 {cocok} 件を元の保管庫へ移動できます。{tidak} 件は一致せずそのままです。',
    '{total} 个条目中有 {cocok} 个可移至原保险库。{tidak} 个未匹配，保持原样。',
  ],
  'impor.rapikan.jalan': ['Pindahkan {n} item', 'Move {n} items', '{n} 件を移動', '移动 {n} 个条目'],
  'impor.rapikan.selesai': ['{n} item dipindahkan ke brankas asalnya', '{n} items moved to their original vault', '{n} 件を元の保管庫へ移動しました', '已将 {n} 个条目移至原保险库'],
  'impor.rapikan.kosong': ['Tidak ada item lama yang perlu dirapikan', 'No old items need tidying', '整理が必要な既存項目はありません', '没有需要整理的旧条目'],
  'impor.hasil': ['{masuk} item masuk, {lewat} dilewati.', '{masuk} items added, {lewat} skipped.', '{masuk} 件を追加、{lewat} 件を除外。', '已添加 {masuk} 项，跳过 {lewat} 项。'],
  'impor.digabung': [
    '{n} baris judul & akunnya sama tetapi isinya beda — akan digabung ke item yang ada',
    '{n} rows share a title & account but differ in content — will be merged into the existing item',
    '{n} 行はタイトルとアカウントが同じで内容が異なります — 既存の項目に統合されます',
    '{n} 行标题与账户相同但内容不同 — 将合并到现有项目',
  ],
  'impor.digabung.hasil': [
    '{n} digabung ke item yang sudah ada.',
    '{n} merged into existing items.',
    '{n} 件を既存の項目に統合しました。',
    '已合并 {n} 项到现有项目。',
  ],
  'impor.digabung.ket': [
    'Judul dan akun sama, isi berbeda: sandi/2FA/catatan baru akan menambah yang kosong.',
    'Same title and account, different content: new password/2FA/note fills empty fields.',
    'タイトルとアカウントは同じだが内容が異なる: 空の項目を補います。',
    '标题和账户相同但内容不同：补齐空白字段。',
  ],
  'impor.jenis.gabung': ['Gabung', 'Merge', '統合', '合并'],

  /* ---------- sampah ---------- */
  'nav.sampah': ['Sampah', 'Trash', 'ゴミ箱', '回收站'],
  'sampah.judul': ['Sampah', 'Trash', 'ゴミ箱', '回收站'],
  'sampah.ket': [
    'Item di sini tidak muncul di daftar. Pulihkan, atau hapus permanen kalau sudah yakin.',
    'Items here do not appear in the list. Restore them, or delete permanently once sure.',
    'ここにある項目は一覧に表示されません。復元するか、確信がある場合のみ完全削除してください。',
    '此处的项目不会出现在列表中。可以恢复，确认后再永久删除。',
  ],
  'sampah.kosong': ['Sampah kosong.', 'Trash is empty.', 'ゴミ箱は空です。', '回收站是空的。'],
  'sampah.kosong.ket': [
    'Item yang dibuang akan tampil di sini sampai dihapus permanen.',
    'Deleted items show up here until they are permanently removed.',
    '削除した項目は、完全に消すまでここに表示されます。',
    '删除的项目会保留在这里，直到被永久移除。',
  ],
  'sampah.dibuang': ['Dibuang', 'Deleted', '削除日', '删除于'],
  'sampah.kosongkan': ['Kosongkan sampah', 'Empty trash', 'ゴミ箱を空にする', '清空回收站'],
  'sampah.pulihkan': ['Pulihkan', 'Restore', '復元', '恢复'],
  'sampah.pulih.semua': ['Pulihkan semua', 'Restore all', 'すべて復元', '全部恢复'],
  'sampah.hapus.semua': ['Hapus semua', 'Delete all', 'すべて削除', '全部删除'],
  'sampah.pulih.semua.judul': ['Pulihkan semua item?', 'Restore all items?', 'すべての項目を復元しますか？', '恢复所有项目？'],
  'sampah.pulih.semua.pesan': [
    '{n} item akan dikembalikan ke brankas asalnya.',
    '{n} items will be returned to their original vaults.',
    '{n} 件を元の保管庫に戻します。',
    '{n} 个项目将返回原来的保险库。',
  ],
  'sampah.hapus.semua.judul': ['Hapus semua item?', 'Delete all items?', 'すべての項目を削除しますか？', '删除所有项目？'],
  'sampah.hapus.semua.pesan': [
    '{n} item akan dihapus permanen. Tidak bisa dibatalkan.',
    '{n} items will be deleted permanently. This cannot be undone.',
    '{n} 件を完全に削除します。取り消せません。',
    '{n} 个项目将被永久删除，无法撤销。',
  ],
  'sampah.hapus.permanen': ['Hapus permanen', 'Delete permanently', '完全に削除', '永久删除'],
  'sampah.kosongkan.judul': ['Kosongkan Sampah?', 'Empty the Trash?', 'ゴミ箱を空にしますか？', '清空回收站？'],
  'sampah.kosongkan.pesan': [
    '{n} item akan dihapus permanen. Tidak bisa dibatalkan.',
    '{n} items will be deleted permanently. This cannot be undone.',
    '{n} 件を完全に削除します。取り消せません。',
    '{n} 个项目将被永久删除，无法撤销。',
  ],
  'sampah.buang.judul': ['Pindahkan ke Sampah?', 'Move to Trash?', 'ゴミ箱へ移動しますか？', '移至回收站？'],
  'sampah.buang.pesan': [
    '“{nama}” dipindah ke Sampah. Masih bisa dipulihkan selama belum dikosongkan.',
    '“{nama}” goes to Trash. It can be restored until the trash is emptied.',
    '「{nama}」をゴミ箱へ移動します。空にするまでは復元できます。',
    '“{nama}”将被移至回收站，在清空之前仍可恢复。',
  ],
  'sampah.buang.pesan.banyak': [
    '{n} item dipindah ke Sampah. Masih bisa dipulihkan selama belum dikosongkan.',
    '{n} items go to Trash. They can be restored until the trash is emptied.',
    '{n} 件をゴミ箱へ移動します。空にするまでは復元できます。',
    '{n} 个项目将移至回收站，清空之前仍可恢复。',
  ],
  'sampah.buang.tombol': ['Pindahkan', 'Move to Trash', 'ゴミ箱へ', '移至回收站'],
  'umum.lanjut': ['Lanjutkan', 'Continue', '続行', '继续'],

  /* ---------- pilih brankas ---------- */
  'pilih.brankas.kosong': ['Belum ada brankas.', 'No vaults yet.', '保管庫がありません。', '暂无保险库。'],
  'lampiran.judul': ['Lampiran', 'Attachments', '添付ファイル', '附件'],
  'lampiran.tambah': ['Tambah berkas', 'Add file', 'ファイルを追加', '添加文件'],
  'lampiran.membaca': ['Membaca…', 'Reading…', '読み込み中…', '读取中…'],
  'lampiran.kosong': ['Belum ada lampiran. Maksimal {n} berkas, 2 MB per berkas.', 'No attachments yet. Up to {n} files, 2 MB each.', '添付ファイルはまだありません。最大{n}件、1件あたり2 MBです。', '暂无附件。最多{n}个文件，每个不超过2 MB。'],
  'lampiran.hapus': ['Hapus', 'Remove', '削除', '移除'],
  'lampiran.lihat': ['Lihat', 'View', '表示', '查看'],
  'lampiran.unduh': ['Unduh', 'Download', 'ダウンロード', '下载'],
  'lampiran.batas.jumlah': ['Maksimal {n} lampiran.', 'Up to {n} attachments.', '添付は最大{n}件です。', '最多{n}个附件。'],
  'lampiran.batas.ukuran': ['{nama} lebih dari 2 MB.', '{nama} is over 2 MB.', '{nama} は2 MBを超えています。', '{nama}超过2 MB。'],
  'galat.sandi': [
    'Kata sandi salah. Coba lagi.',
    'Wrong password. Try again.',
    'パスワードが違います。もう一度お試しください。',
    '密码错误，请重试。',
  ],
  'galat.frasa.cocok': [
    'Frasa pemulihan tidak cocok. Periksa urutan dan ejaan katanya.',
    'The recovery phrase does not match. Check the order and spelling.',
    'リカバリーフレーズが一致しません。語順と綴りを確認してください。',
    '恢复短语不匹配，请检查顺序和拼写。',
  ],
  'galat.frasa.jumlah': [
    'Frasa pemulihan harus 12 atau 24 kata.',
    'The recovery phrase must be 12 or 24 words.',
    'リカバリーフレーズは12語または24語である必要があります。',
    '恢复短语必须为 12 或 24 个词。',
  ],
  'galat.belum.ada': [
    'Belum ada brankas di perangkat ini.',
    'There is no vault on this device yet.',
    'この端末にはまだ保管庫がありません。',
    '本设备上还没有保险库。',
  ],
  'galat.terkunci': [
    'Brankas terkunci. Buka dulu dengan kunci master.',
    'The vault is locked. Unlock it with the master key first.',
    '保管庫はロックされています。先にマスターキーで解除してください。',
    '保险库已锁定，请先用主密码解锁。',
  ],
  'galat.judul': [
    'Judul tidak boleh kosong.',
    'The title cannot be empty.',
    'タイトルは必須です。',
    '标题不能为空。',
  ],
  'galat.seed.kosong': [
    'Seed 2FA kosong.',
    'The 2FA seed is empty.',
    '2FA シードが空です。',
    '2FA 种子为空。',
  ],
  'galat.seed.karakter': [
    'Seed 2FA memuat karakter yang tidak sah. Periksa kembali kuncinya.',
    'The 2FA seed has invalid characters. Check the key again.',
    '2FA シードに無効な文字が含まれています。キーを確認してください。',
    '2FA 种子包含无效字符，请重新检查密钥。',
  ],
  'galat.seed': [
    'Seed 2FA tidak dikenali.',
    'The 2FA seed is not recognised.',
    '2FA シードを認識できません。',
    '无法识别该 2FA 种子。',
  ],
  'galat.umum': [
    'Terjadi kesalahan. Coba lagi.',
    'Something went wrong. Try again.',
    'エラーが発生しました。もう一度お試しください。',
    '发生错误，请重试。',
  ],
  'form.email': [
    'Email',
    'Email',
    'メール',
    '邮箱',
  ],
  'form.pengguna.saja': [
    'Nama pengguna',
    'Username',
    'ユーザー名',
    '用户名',
  ],
  'form.pisah': [
    'Pisahkan email dan nama pengguna',
    'Split email and username',
    'メールとユーザー名を分ける',
    '拆分邮箱和用户名',
  ],
  'form.gabung': [
    'Gabungkan jadi satu kolom',
    'Merge into one field',
    '1つの欄にまとめる',
    '合并为一个字段',
  ],
  'form.gabung.tolak': [
    'Kosongkan salah satu dulu untuk menggabungkan.',
    'Clear one of the two fields before merging.',
    'まとめる前に、どちらか一方を空にしてください。',
    '合并前请先清空其中一个字段。',
  ],
  'lampiran.tersimpan': [
    'Tersimpan di folder Unduhan.',
    'Saved to your Downloads folder.',
    'ダウンロードフォルダに保存しました。',
    '已保存到“下载”文件夹。',
  ],
  'lampiran.memuat': [
    'Memuat berkas…',
    'Loading file…',
    '読み込み中…',
    '正在加载文件…',
  ],
  'detail.node.buka': [
    'Buka akun {nama}',
    'Open the {nama} account',
    '{nama} のアカウントを開く',
    '打开 {nama} 账户',
  ],
  'detail.node.lepas': [
    'Lepas tautan ke {nama}',
    'Remove the link to {nama}',
    '{nama} へのリンクを外す',
    '取消与 {nama} 的关联',
  ],
  'kabar.tautan.lepas': [
    'Tautan ke {nama} dilepas.',
    'Link to {nama} removed.',
    '{nama} へのリンクを外しました。',
    '已取消与 {nama} 的关联。',
  ],
  'kabar.tag.ada': [
    'Tag itu sudah ada.',
    'That tag already exists.',
    'そのタグは既にあります。',
    '该标签已存在。',
  ],
  'detail.tag.contoh': [
    'Contoh: kerja, pribadi',
    'Example: work, personal',
    '例：仕事、個人',
    '例如：工作、个人',
  ],
  /* ---------- nama kategori & kelompoknya ---------- */
  'kategori.kelompok.Umum': ['Umum', 'General', '一般', '通用'],
  'kategori.kelompok.Teknologi': ['Teknologi', 'Technology', 'テクノロジー', '技术'],
  'kategori.kelompok.Keuangan': ['Keuangan', 'Finance', '金融', '财务'],
  'kategori.kelompok.Pribadi': ['Pribadi', 'Personal', '個人', '个人'],
  'kategori.kelompok.Lama': ['Lama', 'Legacy', '旧形式', '旧类型'],
  'kategori.login': ['Login', 'Login', 'ログイン', '登录'],
  'kategori.catatan': ['Catatan', 'Note', 'メモ', '笔记'],
  'kategori.identitas': ['Identitas', 'Identity', '身元情報', '身份信息'],
  'kategori.katasandi': ['Kata sandi', 'Password', 'パスワード', '密码'],
  'kategori.apikey': ['API Key', 'API Key', 'APIキー', 'API 密钥'],
  'kategori.lisensi': ['Lisensi perangkat lunak', 'Software license', 'ソフトウェアライセンス', '软件许可证'],
  'kategori.basisdata': ['Basis data', 'Database', 'データベース', '数据库'],
  'kategori.server': ['Server', 'Server', 'サーバー', '服务器'],
  'kategori.ssh': ['Kunci SSH', 'SSH key', 'SSHキー', 'SSH 密钥'],
  'kategori.wifi': ['WiFi', 'WiFi', 'Wi-Fi', 'WiFi'],
  'kategori.bank': ['Akun bank', 'Bank account', '銀行口座', '银行账户'],
  'kategori.kartu': ['Kartu kredit', 'Credit card', 'クレジットカード', '信用卡'],
  'kategori.crypto': ['Wallet crypto', 'Crypto wallet', '暗号資産ウォレット', '加密钱包'],
  'kategori.sim': ['Surat izin mengemudi', "Driver's license", '運転免許証', '驾驶证'],
  'kategori.medis': ['Rekam medis', 'Medical record', '診療記録', '病历'],
  'kategori.keanggotaan': ['Keanggotaan', 'Membership', '会員証', '会员卡'],
  'kategori.paspor': ['Paspor', 'Passport', 'パスポート', '护照'],
  'kategori.hadiah': ['Program hadiah', 'Rewards program', 'ポイントプログラム', '奖励计划'],
  'kategori.ssn': ['Nomor jaminan sosial', 'Social security number', '社会保障番号', '社会安全号码'],
  'kategori.kontak': ['Kontak', 'Contact', '連絡先', '联系人'],
  'kategori.alamat': ['Alamat', 'Address', '住所', '地址'],
  'kategori.passkey': ['Passkey', 'Passkey', 'パスキー', '通行密钥'],
  'kategori.produk': ['Kunci produk', 'Product key', 'プロダクトキー', '产品密钥'],
}

let bahasaAktif: Bahasa = 'id'

/** Baca pilihan bahasa tersimpan. */
export function bahasaTersimpan(): Bahasa {
  try {
    const nilai = localStorage.getItem('simpul-bahasa')
    if (nilai === 'id' || nilai === 'en' || nilai === 'jp' || nilai === 'cn') return nilai
  } catch {
    /* localStorage bisa diblokir */
  }
  return 'id'
}

export function setBahasa(b: Bahasa) {
  bahasaAktif = b
  try {
    localStorage.setItem('simpul-bahasa', b)
  } catch {
    /* abaikan */
  }
}

export function bahasaSekarang(): Bahasa {
  return bahasaAktif
}

function indeks(b: Bahasa): number {
  return b === 'id' ? 0 : b === 'en' ? 1 : b === 'jp' ? 2 : 3
}

/**
 * Ambil teks untuk kunci tertentu, dengan pengganti `{nama}`.
 * Kunci yang belum diterjemahkan dikembalikan apa adanya supaya kelihatan
 * saat pengembangan, bukan diam-diam kosong.
 */
export function t(kunci: string, ganti?: Record<string, string | number>): string {
  const baris = TEKS[kunci]
  if (!baris) return kunci
  let teks = baris[indeks(bahasaAktif)] ?? baris[0]
  if (ganti) {
    for (const [k, v] of Object.entries(ganti)) {
      teks = teks.split(`{${k}}`).join(String(v))
    }
  }
  return teks
}

/**
 * Jumlah item dengan bentuk jamak yang benar.
 *
 * Indonesia tidak membedakan tunggal/jamak, Inggris membedakannya, sedangkan
 * Jepang dan Mandarin memakai penanda satuan tanpa perubahan bentuk.
 */
export function jumlahItem(n: number): string {
  if (bahasaAktif === 'en') return `${n} ${n === 1 ? 'item' : 'items'}`
  if (bahasaAktif === 'jp') return `${n}件`
  if (bahasaAktif === 'cn') return `${n}项`
  return `${n} item`
}

/**
 * Nama kategori yang mengikuti bahasa aktif.
 *
 * Nama di `data/kategori.ts` adalah bahasa Indonesia dan dipakai sebagai
 * cadangan: kategori baru yang belum punya terjemahan tetap tampil dengan
 * namanya sendiri, bukan kunci mentah. Dulu panel "Buat item" memakai
 * `k.nama` langsung sehingga judul kelompok dan nama kategori tetap Indonesia
 * walau aplikasi sudah diganti ke English/日本語/中文.
 */
export function namaKategori(id: string, bawaan: string): string {
  const baris = TEKS[`kategori.${id}`]
  return baris ? baris[indeks(bahasaAktif)] ?? bawaan : bawaan
}

/** Nama kelompok kategori (Umum, Teknologi, ...) dalam bahasa aktif. */
export function namaKelompok(nama: string): string {
  const baris = TEKS[`kategori.kelompok.${nama}`]
  return baris ? baris[indeks(bahasaAktif)] ?? nama : nama
}

/* ---------- label & bagian formulir (data/jenis.ts) ---------- */
/*
 * Label isian tinggal di `data/jenis.ts` dalam bahasa Indonesia. Tabel ini
 * menerjemahkannya saat dirender; kunci berupa teks Indonesianya sendiri
 * karena `kunci` medan tidak unik (mis. `nomor` dipakai untuk nomor kartu,
 * paspor, SIM, dan jaminan sosial sekaligus).
 */
const LABEL_MEDAN: Record<string, Empat> = {
  'Alamat': ['Alamat', 'Address', '住所', '地址'],
  'Alamat / IP server': ['Alamat / IP server', 'Server address / IP', 'サーバーアドレス / IP', '服务器地址 / IP'],
  'Alamat jalan, P.O Box': ['Alamat jalan, P.O Box', 'Street address, P.O. Box', '番地・私書箱', '街道地址、邮政信箱'],
  'Alergi': ['Alergi', 'Allergies', 'アレルギー', '过敏史'],
  'BSSID (opsional)': ['BSSID (opsional)', 'BSSID (optional)', 'BSSID（任意）', 'BSSID（可选）'],
  'Berlaku sampai': ['Berlaku sampai', 'Valid until', '有効期限', '有效期至'],
  'CVV (kode keamanan)': ['CVV (kode keamanan)', 'CVV (security code)', 'CVV（セキュリティコード）', 'CVV（安全码）'],
  'Dokter': ['Dokter', 'Doctor', '主治医', '医生'],
  'Email': ['Email', 'Email', 'メール', '邮箱'],
  'Frasa pemulihan (12/24 kata)': ['Frasa pemulihan (12/24 kata)', 'Recovery phrase (12/24 words)', 'リカバリーフレーズ（12/24語）', '恢复短语（12/24 个词）'],
  'Golongan': ['Golongan', 'Class', '等級', '等级'],
  'Golongan darah': ['Golongan darah', 'Blood type', '血液型', '血型'],
  'Host': ['Host', 'Host', 'ホスト', '主机'],
  'Jalan dan nomor': ['Jalan dan nomor', 'Street and number', '番地', '街道与门牌号'],
  'Jaringan': ['Jaringan', 'Network', 'ネットワーク', '网络'],
  'Jenis kelamin': ['Jenis kelamin', 'Gender', '性別', '性别'],
  'Kadaluarsa': ['Kadaluarsa', 'Expiry date', '有効期限', '到期日'],
  'Keamanan': ['Keamanan', 'Security', 'セキュリティ', '安全性'],
  'Klinik / rumah sakit': ['Klinik / rumah sakit', 'Clinic / hospital', 'クリニック・病院', '诊所 / 医院'],
  'Kode pos': ['Kode pos', 'Postal code', '郵便番号', '邮政编码'],
  'Kota': ['Kota', 'City', '市区町村', '城市'],
  'Kunci API': ['Kunci API', 'API key', 'APIキー', 'API 密钥'],
  'Kunci pribadi': ['Kunci pribadi', 'Private key', '秘密鍵', '私钥'],
  'Kunci privat': ['Kunci privat', 'Private key', '秘密鍵', '私钥'],
  'LinkedIn': ['LinkedIn', 'LinkedIn', 'LinkedIn', 'LinkedIn'],
  'Lisensi key': ['Lisensi key', 'License key', 'ライセンスキー', '许可证密钥'],
  'Masa berlaku': ['Masa berlaku', 'Validity', '有効期間', '有效期限'],
  'Mesin': ['Mesin', 'Engine', 'エンジン', '引擎'],
  'Nama bank': ['Nama bank', 'Bank name', '銀行名', '银行名称'],
  'Nama basis data': ['Nama basis data', 'Database name', 'データベース名', '数据库名称'],
  'Nama dompet': ['Nama dompet', 'Wallet name', 'ウォレット名', '钱包名称'],
  'Nama jaringan (SSID)': ['Nama jaringan (SSID)', 'Network name (SSID)', 'ネットワーク名（SSID）', '网络名称（SSID）'],
  'Nama lengkap': ['Nama lengkap', 'Full name', '氏名', '姓名'],
  'Nama pada kartu': ['Nama pada kartu', 'Name on card', 'カード名義', '持卡人姓名'],
  'Nama pengguna': ['Nama pengguna', 'Username', 'ユーザー名', '用户名'],
  'Nama pengguna Instagram': ['Nama pengguna Instagram', 'Instagram username', 'Instagram ユーザー名', 'Instagram 用户名'],
  'Nama pengguna Reddit': ['Nama pengguna Reddit', 'Reddit username', 'Reddit ユーザー名', 'Reddit 用户名'],
  'Nama pengguna X': ['Nama pengguna X', 'X username', 'X ユーザー名', 'X 用户名'],
  'Negara': ['Negara', 'Country', '国', '国家'],
  'Negara / wilayah': ['Negara / wilayah', 'Country / region', '国・地域', '国家 / 地区'],
  'Negara bagian / provinsi': ['Negara bagian / provinsi', 'State / province', '州・県', '州 / 省'],
  'Negara penerbit': ['Negara penerbit', 'Issuing country', '発行国', '签发国'],
  'No. rekening': ['No. rekening', 'Account number', '口座番号', '账号'],
  'No. telepon': ['No. telepon', 'Phone number', '電話番号', '电话号码'],
  'Nomor SIM': ['Nomor SIM', 'Driver\'s license number', '運転免許証番号', '驾驶证号码'],
  'Nomor anggota': ['Nomor anggota', 'Member number', '会員番号', '会员号'],
  'Nomor jaminan sosial': ['Nomor jaminan sosial', 'Social security number', '社会保障番号', '社会安全号码'],
  'Nomor kartu': ['Nomor kartu', 'Card number', 'カード番号', '卡号'],
  'Nomor kartu / kode': ['Nomor kartu / kode', 'Card number / code', 'カード番号・コード', '卡号 / 代码'],
  'Nomor paspor': ['Nomor paspor', 'Passport number', 'パスポート番号', '护照号码'],
  'Nomor rekam medis': ['Nomor rekam medis', 'Medical record number', 'カルテ番号', '病历号'],
  'Organisasi': ['Organisasi', 'Organization', '組織', '组织'],
  'Organisasi / klub': ['Organisasi / klub', 'Organization / club', '団体・クラブ', '组织 / 俱乐部'],
  'Pemilik': ['Pemilik', 'Owner', '名義人', '持有人'],
  'Penerbit': ['Penerbit', 'Issuer', '発行機関', '签发机构'],
  'Pengguna': ['Pengguna', 'User', 'ユーザー', '用户'],
  'Penyedia': ['Penyedia', 'Provider', 'プロバイダー', '服务商'],
  'Poin terkumpul': ['Poin terkumpul', 'Points balance', '保有ポイント', '积分余额'],
  'Port': ['Port', 'Port', 'ポート', '端口'],
  'Port SSH': ['Port SSH', 'SSH port', 'SSHポート', 'SSH 端口'],
  'Produk': ['Produk', 'Product', '製品', '产品'],
  'Program': ['Program', 'Program', 'プログラム', '计划'],
  'Provinsi': ['Provinsi', 'Province', '州', '省'],
  'Sistem operasi': ['Sistem operasi', 'Operating system', 'OS', '操作系统'],
  'Situs web': ['Situs web', 'Website', 'ウェブサイト', '网站'],
  'Software': ['Software', 'Software', 'ソフトウェア', '软件'],
  'Tanggal lahir': ['Tanggal lahir', 'Date of birth', '生年月日', '出生日期'],
  'Tanggal terbit': ['Tanggal terbit', 'Issue date', '発行日', '签发日期'],
  'Telepon': ['Telepon', 'Phone', '電話', '电话'],
  'Tingkat': ['Tingkat', 'Tier', 'ランク', '等级'],
  'Tipe rekening': ['Tipe rekening', 'Account type', '口座種別', '账户类型'],
}

const BAGIAN_MEDAN: Record<string, Empat> = {
  'Detail pribadi': ['Detail pribadi', 'Personal details', '個人情報', '个人信息'],
  'Detail alamat': ['Detail alamat', 'Address details', '住所情報', '地址信息'],
  'Detail kontak': ['Detail kontak', 'Contact details', '連絡先情報', '联系方式'],
}

const CONTOH_MEDAN: Record<string, Empat> = {
  '12 Mei 1996': ['12 Mei 1996', '12 May 1996', '1996年5月12日', '1996年5月12日'],
  '12 Mei 2022': ['12 Mei 2022', '12 May 2022', '2022年5月12日', '2022年5月12日'],
  '12 Mei 2027': ['12 Mei 2027', '12 May 2027', '2027年5月12日', '2027年5月12日'],
  '31 Desember 2027': ['31 Desember 2027', '31 December 2027', '2027年12月31日', '2027年12月31日'],
  '12 atau 24 kata, dipisah spasi': ['12 atau 24 kata, dipisah spasi', '12 or 24 words, space separated', '12語または24語（スペース区切り）', '12 或 24 个词，用空格分隔'],
  'DKI Jakarta': ['DKI Jakarta', 'Jakarta', 'ジャカルタ', '雅加达'],
  'Dompet Utama': ['Dompet Utama', 'Main wallet', 'メインウォレット', '主钱包'],
  'Indonesia': ['Indonesia', 'Indonesia', 'インドネシア', '印度尼西亚'],
  'Jakarta Selatan': ['Jakarta Selatan', 'South Jakarta', '南ジャカルタ', '雅加达南部'],
  'Jl. Melati 5': ['Jl. Melati 5', '5 Melati Street', 'メラティ通り5', '茉莉街 5 号'],
  'Jl. Melati No. 5': ['Jl. Melati No. 5', '5 Melati Street', 'メラティ通り5', '茉莉街 5 号'],
  '0812 3456 7890': ['0812 3456 7890', '+1 555 0100', '090-1234-5678', '138 0013 8000'],
  'Klinik Sehat Sentosa': ['Klinik Sehat Sentosa', 'Sentosa Clinic', 'セントサクリニック', '圣淘沙诊所'],
  'Klub Lari Senayan': ['Klub Lari Senayan', 'Senayan Running Club', 'スナヤン・ランニングクラブ', '塞纳扬跑步俱乐部'],
  'Laki-laki / Perempuan': ['Laki-laki / Perempuan', 'Male / Female', '男性 / 女性', '男 / 女'],
  'PT Contoh Jaya': ['PT Contoh Jaya', 'Example Jaya Ltd', '例・ジャヤ株式会社', '示例佳雅有限公司'],
  'Polres Jakarta Selatan': ['Polres Jakarta Selatan', 'South Jakarta Police', '南ジャカルタ警察署', '雅加达南部警察局'],
  'Stamp kopi': ['Stamp kopi', 'Coffee stamp', 'コーヒースタンプ', '咖啡集章'],
  'Tabungan / Giro': ['Tabungan / Giro', 'Savings / Checking', '普通預金 / 当座預金', '储蓄 / 支票'],
  'aku@contoh.id': ['aku@contoh.id', 'me@example.com', '私@example.jp', '我@example.cn'],
  'contoh.id': ['contoh.id', 'example.com', 'example.jp', 'example.cn'],
  'db.contoh.id:5432': ['db.contoh.id:5432', 'db.example.com:5432', 'db.example.jp:5432', 'db.example.cn:5432'],
  'dr. Andi Saputra': ['dr. Andi Saputra', 'Dr. Andi Saputra', 'アンディ・サプトラ医師', '安迪·萨普特拉医生'],
  'nama@contoh.id': ['nama@contoh.id', 'name@example.com', '名前@example.jp', '姓名@example.cn'],
  'produksi': ['produksi', 'production', '本番', '生产环境'],
  'udang, debu': ['udang, debu', 'shrimp, dust', 'エビ、ほこり', '虾、灰尘'],
}

/** Label isian formulir dalam bahasa aktif. */
export function labelMedan(teks: string): string {
  const baris = LABEL_MEDAN[teks]
  return baris ? baris[indeks(bahasaAktif)] ?? teks : teks
}

/** Judul bagian formulir ("Detail pribadi", ...) dalam bahasa aktif. */
export function bagianMedan(teks: string): string {
  const baris = BAGIAN_MEDAN[teks]
  return baris ? baris[indeks(bahasaAktif)] ?? teks : teks
}

export function jumlahTeks(): number {
  return Object.keys(TEKS).length
}

/**
 * Awalan contoh isian pada formulir.
 * Bahasa Indonesia memakai "contoh", bahasa lain memakai padanannya.
 * Dipakai untuk placeholder supaya teks contoh tidak tertukar dengan
 * nilai yang benar-benar diisi pengguna.
 */
export function contoh(isi: string): string {
  const baris = CONTOH_MEDAN[isi]
  const teks = baris ? baris[indeks(bahasaAktif)] ?? isi : isi
  return t('umum.contoh', { isi: teks })
}
