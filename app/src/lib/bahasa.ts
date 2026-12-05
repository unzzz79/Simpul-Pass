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
  'umum.contoh': ['contoh {isi}', 'e.g. {isi}', '例: {isi}', '例如 {isi}'],
  'umum.kembali': ['Kembali', 'Back', '戻る', '返回'],
  'umum.sunting': ['Sunting', 'Edit', '編集', '编辑'],
  'umum.salin': ['Salin', 'Copy', 'コピー', '复制'],
  'umum.tersalin': ['Tersalin', 'Copied', 'コピーしました', '已复制'],

  /* ---------- sidebar ---------- */
  'semat.judul': ['Disematkan', 'Pinned', 'ピン留め', '已固定'],
  'semat.lainnya': [
    '{n} sematan lainnya',
    '{n} more pinned',
    '他{n}件のピン',
    '另有 {n} 个固定项',
  ],
  'nav.item': ['item', 'items', '件', '项'],
  'nav.semua': ['Semua item', 'All items', 'すべての項目', '全部项目'],
  'nav.menu': ['Menu', 'Menu', 'メニュー', '菜单'],
  'nav.brankas': ['BRANKAS', 'VAULTS', '保管庫', '保险库'],
  'nav.monitor': ['SIMPUL Monitor', 'SIMPUL Monitor', 'SIMPUL モニター', 'SIMPUL 监控'],
  'nav.kunci': ['Kunci SIMPUL', 'Lock SIMPUL', 'SIMPUL をロック', '锁定 SIMPUL'],
  'nav.seluler': ['Dapatkan aplikasi seluler', 'Get the mobile app', 'モバイルアプリを入手', '获取移动应用'],
  'nav.setelan': ['Setelan', 'Settings', '設定', '设置'],
  'nav.terang': ['Mode terang', 'Light mode', 'ライトモード', '浅色模式'],
  'nav.gelap': ['Mode gelap', 'Dark mode', 'ダークモード', '深色模式'],
  'nav.brankas.baru': ['Brankas baru', 'New vault', '新しい保管庫', '新建保险库'],

  /* ---------- kepala ---------- */
  'kepala.cari': ['Cari di semua item…', 'Search all items…', 'すべての項目を検索…', '搜索全部项目…'],
  'kepala.node': ['Tampilan Node', 'Node view', 'ノード表示', '节点视图'],
  'kepala.node.menyusul': ['Mode node menyusul', 'Node view coming soon', 'ノード表示は準備中', '节点视图即将推出'],

  /* ---------- daftar item ---------- */
  'daftar.saring': ['Saring daftar', 'Filter list', 'リストを絞り込む', '筛选列表'],
  'daftar.urut': ['Balik urutan', 'Reverse order', '並び順を反転', '反转顺序'],
  'daftar.pilih': ['Pilih beberapa', 'Select multiple', '複数選択', '多选'],
  'daftar.tanpa.saringan': ['Tanpa saringan', 'No filter', 'フィルターなし', '无筛选'],
  'daftar.kosong': [
    'Brankas masih kosong. Tekan Buat untuk menambah item pertama.',
    'This vault is empty. Press Create to add your first item.',
    '保管庫は空です。「作成」で最初の項目を追加できます。',
    '保险库为空。点击“新建”添加第一项。',
  ],
  'daftar.kosong.judul': [
    'Tidak ada item apa pun',
    'There are no items yet',
    '項目はまだありません',
    '暂无任何项目',
  ],
  'daftar.kosong.ket': [
    'Klik tombol Buat untuk memulai, atau impor cadangan dari Bitwarden, 1Password, Proton Pass, dan lainnya.',
    'Press Create to get started, or import a backup from Bitwarden, 1Password, Proton Pass and others.',
    '「作成」で開始するか、Bitwarden・1Password・Proton Pass などのバックアップを読み込めます。',
    '点击“新建”开始，或从 Bitwarden、1Password、Proton Pass 等导入备份。',
  ],
  'daftar.kosong.impor': ['Impor cadangan', 'Import backup', 'バックアップを読み込む', '导入备份'],
  'daftar.kosong.brankas': [
    'Brankas ini belum berisi item.',
    'This vault has no items yet.',
    'この保管庫にはまだ項目がありません。',
    '此保险库尚无项目。',
  ],
  'daftar.kosong.saring': [
    'Tidak ada item yang cocok dengan saringan ini.',
    'No items match this filter.',
    'このフィルターに一致する項目はありません。',
    '没有符合此筛选的项目。',
  ],
  'daftar.kosong.cari': [
    'Tidak ada item yang cocok dengan pencarian.',
    'No items match your search.',
    '検索に一致する項目はありません。',
    '没有符合搜索的项目。',
  ],
  'saring.semua': ['Semua', 'All', 'すべて', '全部'],
  'saring.tanpa.filter': ['Tanpa Filter', 'No Filter', 'フィルターなし', '无筛选'],
  'saring.2fa': ['2FA', '2FA', '2FA', '2FA'],
  'saring.2fa.ket': ['Akun dengan seed TOTP aktif', 'Accounts with an active TOTP seed', '有効な TOTP シードがあるアカウント', '已启用 TOTP 密钥的账号'],
  'saring.diubah': ['Diubah', 'Changed', '変更済み', '已修改'],
  'saring.diubah.ket': ['Baru diganti atau dimodifikasi', 'Recently changed or modified', '最近変更または修正', '最近更改或修改'],
  'saring.baru': ['Baru', 'New', '新規', '新建'],
  'saring.baru.ket': ['Baru ditambahkan ke brankas', 'Recently added to the vault', '保管庫に最近追加', '最近添加到保险库'],
  'saring.passkey': ['Passkey', 'Passkey', 'パスキー', '通行密钥'],
  'saring.passkey.ket': ['Akun yang mengandung kunci sandi', 'Accounts that hold a passkey', 'パスキーを含むアカウント', '包含通行密钥的账号'],
  'daftar.hari3': ['3 hari', '3 days', '3日', '3 天'],
  'daftar.terpilih': ['{n} terpilih', '{n} selected', '{n} 件選択', '已选 {n} 项'],

  /* ---------- panel detail ---------- */
  'detail.pilih': ['Pilih satu item untuk melihat detail', 'Select an item to see details', '項目を選ぶと詳細が表示されます', '选择一项以查看详情'],
  'detail.lokal': ['Lokal · terenkripsi', 'Local · encrypted', 'ローカル・暗号化済み', '本地 · 已加密'],
  'detail.2fa.galat': [
    'Kode 2FA tidak bisa dihitung.',
    'The 2FA code cannot be generated.',
    '2FA コードを生成できません。',
    '无法生成 2FA 验证码。',
  ],
  'detail.disematkan': ['Disematkan', 'Pinned', 'ピン留め', '已固定'],
  'detail.pindah': ['Pindahkan ke brankas lain', 'Move to another vault', '別の保管庫へ移動', '移动到其他保险库'],
  'detail.gandakan': ['Gandakan', 'Duplicate', '複製', '复制'],
  'detail.tulis.otomatis': ['Tulis otomatis', 'Autofill', '自動入力', '自动填充'],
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
  'detail.tag': ['Tag Node', 'Node tags', 'ノードタグ', '节点标签'],
  'detail.tambah.tag': ['Tambah Tag', 'Add tag', 'タグを追加', '添加标签'],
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
  'detail.bagikan': ['Bagikan: belum tersedia di versi ini', 'Share: not available in this version yet', '共有：この版では未対応', '分享：此版本尚未提供'],
  'detail.ekstensi': ['Perlu ekstensi peramban: belum tersedia', 'Needs a browser extension: not available yet', 'ブラウザ拡張が必要：未対応', '需要浏览器扩展：尚未提供'],
  'detail.pemantauan': ['Pemantauan kebocoran belum ada', 'Breach monitoring not yet available', '漏えい監視は未対応', '尚未提供泄露监控'],
  'detail.sandi.aman': ['Sandi kuat', 'Strong password', '強いパスワード', '强密码'],
  'detail.sandi.waspada': ['Perlu diperhatikan', 'Needs attention', '注意が必要', '需要注意'],
  'detail.sandi.bahaya': ['Sandi lemah', 'Weak password', '弱いパスワード', '弱密码'],
  'detail.sandi.pendek': ['{n} karakter', '{n} characters', '{n}文字', '{n} 个字符'],
  'detail.sandi.ganda': [
    'dipakai di item lain',
    'used on another item',
    '他の項目と重複',
    '与其他项目重复',
  ],
  'detail.sandi.tua': [
    '{n} hari sejak diubah',
    '{n} days since changed',
    '変更から{n}日',
    '距上次修改 {n} 天',
  ],
  'detail.buka.info': ['Buka info', 'Open info', '情報を開く', '展开信息'],
  'detail.tutup.info': ['Tutup info', 'Close info', '情報を閉じる', '收起信息'],
  'detail.tag.baru': ['Nama tag baru', 'New tag name', '新しいタグ名', '新标签名称'],

  /* ---------- form item ---------- */
  'form.pilih.kategori': ['Buat item baru', 'Create a new item', '新しい項目を作成', '新建条目'],
  'form.pilih.kategori.ket': [
    'Pilih jenisnya lebih dulu. Isian menyesuaikan jenis.',
    'Pick a type first. The fields follow the type.',
    '先に種類を選んでください。入力欄が変わります。',
    '请先选择类型。字段会随之变化。',
  ],
  'form.isian': ['{n} isian khusus', '{n} extra fields', '専用{n}項目', '{n} 个专属字段'],
  'form.isian.umum': ['Isian umum', 'Standard fields', '一般項目', '通用字段'],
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
  'form.jenis': ['Jenis item', 'Item type', '種類', '类型'],
  'form.brankas': ['Brankas', 'Vault', '保管庫', '保险库'],
  'form.pengguna': ['Nama pengguna / email', 'Username / email', 'ユーザー名 / メール', '用户名 / 邮箱'],
  'form.sandi': ['Kata sandi', 'Password', 'パスワード', '密码'],
  'form.situs': ['Situs web (pisahkan dengan koma)', 'Websites (comma separated)', 'ウェブサイト（カンマ区切り）', '网址（逗号分隔）'],
  'form.seed': ['Seed 2FA (base32, opsional)', '2FA seed (base32, optional)', '2FA シード（base32・任意）', '2FA 密钥（base32，可选）'],
  'form.catatan': ['Catatan', 'Notes', 'メモ', '备注'],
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
  'setelan.sub': [
    'Tidak ada telemetri. Tidak ada akun. Semua pilihan disimpan di perangkat ini.',
    'No telemetry. No account. Everything is stored on this device.',
    'テレメトリなし。アカウント不要。設定はすべてこの端末に保存されます。',
    '无遥测，无账号。所有设置都保存在本设备上。',
  ],
  'setelan.keamanan': ['Keamanan', 'Security', 'セキュリティ', '安全'],
  'setelan.autokunci': ['Kunci otomatis', 'Auto-lock', '自動ロック', '自动锁定'],
  'setelan.autokunci.ket': ['Brankas terkunci sendiri kalau tidak ada aktivitas.', 'The vault locks itself after inactivity.', '操作がないと自動でロックされます。', '无操作时保险库会自动锁定。'],
  'setelan.klip': ['Bersihkan clipboard', 'Clear clipboard', 'クリップボードを消去', '清除剪贴板'],
  'setelan.klip.ket': ['Isi clipboard dihapus otomatis setelah disalin.', 'Clipboard is cleared automatically after copying.', 'コピー後にクリップボードを自動で消去します。', '复制后自动清除剪贴板。'],
  'setelan.frasa': ['Frasa pemulihan', 'Recovery phrase', 'リカバリーフレーズ', '恢复短语'],
  'setelan.frasa.ket': [
    'Jalur masuk bila kunci master lupa. Hanya kunci turunannya yang disimpan. Frasa itu sendiri tidak tersimpan di berkas mana pun.',
    'The way back in if you forget your master key. Only its derived key is stored. The phrase itself is in no file.',
    'マスターキーを忘れたときの入口。保存されるのは派生キーだけで、フレーズ自体はどこにも保存されません。',
    '忘记主密码时的入口。只保存派生密钥，短语本身不存在于任何文件。',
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
  'setelan.sandi.tidak.cocok': [
    'Kata sandi ulangan tidak cocok',
    'Confirmation does not match',
    '確認用パスワードが一致しません',
    '两次输入的密码不一致'],
  'setelan.frasa.ket2': ['12 kata lebih ringkas, 24 kata lebih kuat.', '12 words is shorter, 24 words is stronger.', '12語は短く、24語はより強固です。', '12 个词更简短，24 个词更安全。'],
  'setelan.tampilan': ['Tampilan', 'Appearance', '外観', '外观'],
  'setelan.tema': ['Tema', 'Theme', 'テーマ', '主题'],
  'setelan.tema.ket': ['Ikuti sistem berarti mengikuti setelan Windows.', 'Follow system uses your Windows setting.', 'システムに従うと Windows の設定に合わせます。', '跟随系统即使用 Windows 的设置。'],
  'setelan.terang': ['Terang', 'Light', 'ライト', '浅色'],
  'setelan.gelap': ['Gelap', 'Dark', 'ダーク', '深色'],
  'setelan.sistem': ['Ikuti sistem', 'Follow system', 'システムに従う', '跟随系统'],
  'setelan.bahasa': ['Bahasa', 'Language', '言語', '语言'],
  'setelan.bahasa.ket': ['Bahasa antarmuka. Tidak mengubah isi item.', 'Interface language. Item contents are unchanged.', '表示言語のみ変更します。', '仅更改界面语言，不影响条目内容。'],
  'setelan.data': ['Data', 'Data', 'データ', '数据'],
  'setelan.lokasi': ['Lokasi brankas', 'Vault location', '保管庫の場所', '保险库位置'],
  'setelan.cadangkan': ['Cadangkan sekarang', 'Back up now', '今すぐバックアップ', '立即备份'],
  'setelan.cadangkan.ket': ['Menyalin berkas brankas (tetap terenkripsi) ke folder Documents.', 'Copies the vault file (still encrypted) to Documents.', '保管庫ファイル（暗号化のまま）を Documents にコピーします。', '将保险库文件（仍加密）复制到“文档”文件夹。'],
  'setelan.cadangkan.tombol': ['Cadangkan', 'Back up', 'バックアップ', '备份'],
  'setelan.ganti.sandi': ['Ganti kata sandi utama', 'Change master password', 'マスターパスワードを変更', '更改主密码'],
  'setelan.ganti.ket': ['Item tidak dienkripsi ulang. Hanya kunci pembungkusnya yang berganti.', 'Items are not re-encrypted. Only the wrapping key changes.', '項目は再暗号化されません。ラッピングキーだけが変わります。', '不会重新加密条目，只更换包装密钥。'],
  'setelan.sandi.lama': ['Kata sandi lama', 'Current password', '現在のパスワード', '当前密码'],
  'setelan.sandi.baru': ['Kata sandi baru', 'New password', '新しいパスワード', '新密码'],
  'setelan.sandi.ulang': ['Ulangi kata sandi baru', 'Repeat new password', '新しいパスワードを再入力', '再次输入新密码'],
  'setelan.ganti.tombol': ['Ganti', 'Change', '変更', '更改'],
  'setelan.hapus': ['Hapus brankas', 'Delete vault', '保管庫を削除', '删除保险库'],
  'setelan.hapus.ket': ['Menghapus berkas brankas dari perangkat ini. Tanpa cadangan, isinya hilang selamanya.', 'Removes the vault file from this device. Without a backup, its contents are gone forever.', 'この端末から保管庫ファイルを削除します。バックアップがないと復元できません。', '从本设备删除保险库文件。没有备份将永远丢失。'],
  'setelan.hapus.ketik': ['Ketik HAPUS untuk mengaktifkan', 'Type HAPUS to enable', 'HAPUS と入力して有効化', '输入 HAPUS 以启用'],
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
  'setelan.format': ['Format vault', 'Vault format', '保管庫の形式', '保险库格式'],
  'setelan.jaringan': ['Jaringan', 'Network', 'ネットワーク', '网络'],
  'setelan.jaringan.ket': ['Tidak ada data yang dikirim', 'No data is sent', 'データ送信はありません', '不发送任何数据'],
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
  'gerbang.membuka': ['Membuka…', 'Unlocking…', '解除中…', '解锁中…'],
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
  'frasa.catat': ['Aku sudah mencatat frasa ini di tempat aman', 'I have written this phrase down somewhere safe', 'このフレーズを安全な場所に記録しました', '我已将短语记录在安全的地方'],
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
  'brankas.hapus.tanya': ['Hapus brankas “{nama}”?', 'Delete the vault “{nama}”?', '保管庫「{nama}」を削除しますか？', '删除保险库“{nama}”？'],
  'brankas.hapus.isi': ['Masih ada {n} item. Pindahkan atau hapus item itu dulu.', 'Still {n} items inside. Move or delete them first.', 'まだ{n}件あります。先に移動か削除をしてください。', '其中还有 {n} 个项目，请先移动或删除。'],
  'brankas.hapus.kosong': ['Brankas kosong. Tindakan ini tidak bisa dibatalkan.', 'The vault is empty. This cannot be undone.', '保管庫は空です。この操作は取り消せません。', '保险库为空。此操作无法撤销。'],
  'brankas.menghapus': ['Menghapus…', 'Deleting…', '削除中…', '删除中…'],
  'brankas.hapus.mati': ['Hapus permanen', 'Delete permanently', '完全に削除', '永久删除'],
  'brankas.buat.tombol': ['Buat brankas', 'Create vault', '保管庫を作成', '创建保险库'],

  /* ---------- monitor ---------- */
  'monitor.skor.aman': ['Aman', 'Secure', '安全', '安全'],
  'monitor.skor.perhatian': ['Perlu perhatian', 'Needs attention', '要注意', '需注意'],
  'monitor.skor.rentan': ['Rentan', 'Vulnerable', '脆弱', '脆弱'],
  'monitor.diperiksa': [
    'Diperiksa dari {n} item di {b} brankas · semuanya di perangkat ini',
    'Checked across {n} items in {b} vaults · all on this device',
    '{b}個の保管庫の{n}件を検査 · すべてこの端末内',
    '已检查 {b} 个保险库中的 {n} 个项目 · 全部在本机',
  ],
  'monitor.penjelasan': [
    'Skor turun karena sandi lemah, sandi dipakai ulang, item tanpa 2FA, dan item yang lama tidak diubah.',
    'The score drops for weak passwords, reused passwords, items without 2FA, and stale items.',
    '弱いパスワード、使い回し、2FA未設定、長期間未更新の項目でスコアが下がります。',
    '弱密码、重复使用、未启用 2FA 以及长期未更新的项目会拉低分数。',
  ],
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
  'setelan.sukses.sandi': [
    'Kata sandi utama berhasil diganti.',
    'Master password changed.',
    'マスターパスワードを変更しました。',
    '主密码已更改。',
  ],
  'monitor.judul': ['SIMPUL Monitor', 'SIMPUL Monitor', 'SIMPUL モニター', 'SIMPUL 监控'],
  'monitor.perlu': ['Perlu perhatian', 'Needs attention', '要確認', '需要注意'],
  'monitor.total': ['Total item', 'Total items', '項目数', '项目总数'],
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
    'Isi brankas sekarang akan diganti isi cadangan. Berkas lama disimpan sebagai vault.simpul.sebelum-pulih.',
    'The current vault is replaced by the backup. The old file is kept as vault.simpul.sebelum-pulih.',
    '現在の保管庫をバックアップの内容に置き換えます。旧ファイルは vault.simpul.sebelum-pulih として残ります。',
    '当前的保险库会被备份内容替换，旧文件保留为 vault.simpul.sebelum-pulih。',
  ],
  'pulih.pilih': ['Pilih berkas cadangan', 'Choose a backup file', 'バックアップファイルを選ぶ', '选择备份文件'],
  'pulih.buka': ['Pulihkan', 'Restore', '復元', '恢复'],
  'pulih.versi': ['Versi berkas', 'File version', 'ファイル版', '文件版本'],
  'pulih.jumlah': ['Jumlah item', 'Items', '項目数', '项目数'],
  'pulih.sandi': ['Kunci master berkas cadangan', 'Master key of the backup', 'バックアップのマスターキー', '备份的主密码'],
  'pulih.tombol': ['Ganti dengan cadangan ini', 'Replace with this backup', 'このバックアップで置き換える', '用此备份替换'],
  'pulih.memulihkan': ['Memulihkan…', 'Restoring…', '復元中…', '恢复中…'],

  /* ---------- impor ---------- */
  'impor.judul': ['Impor dari peramban', 'Import from a browser', 'ブラウザから読み込み', '从浏览器导入'],
  'impor.ket': [
    'Berkas CSV hasil ekspor sandi dari Chrome, Edge, Brave, atau Firefox. Tidak ada data yang dikirim ke mana pun.',
    'A CSV file exported from Chrome, Edge, Brave or Firefox. Nothing is sent anywhere.',
    'Chrome・Edge・Brave・Firefox から書き出した CSV。どこにも送信しません。',
    'Chrome、Edge、Brave 或 Firefox 导出的 CSV 文件。不会向任何地方发送数据。',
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
  'impor.pilih.semua': ['Pilih semua yang belum ada', 'Select all new rows', '未登録をすべて選択', '全选新增项'],
  'impor.tujuan': ['Masukkan ke brankas', 'Import into vault', '取り込み先の保管庫', '导入到保险库'],
  'impor.tombol': ['Impor {n} item', 'Import {n} items', '{n} 件を読み込む', '导入 {n} 个项目'],
  'impor.mengimpor': ['Mengimpor…', 'Importing…', '読み込み中…', '导入中…'],
  'impor.hasil': ['{masuk} item masuk, {lewat} dilewati.', '{masuk} items added, {lewat} skipped.', '{masuk} 件を追加、{lewat} 件を除外。', '已添加 {masuk} 项，跳过 {lewat} 项。'],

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
  return t('umum.contoh', { isi })
}
