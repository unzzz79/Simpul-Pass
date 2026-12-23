package com.unzzz.simpul.pass

import android.app.Activity
import android.content.Intent
import android.net.Uri
import androidx.activity.OnBackPressedCallback
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat
import androidx.credentials.CreatePublicKeyCredentialRequest
import androidx.credentials.GetPublicKeyCredentialOption
import androidx.credentials.provider.CallingAppInfo
import androidx.credentials.provider.PendingIntentHandler

/**
 * Jembatan tema aplikasi -> warna ikon bilah sistem Android.
 *
 * Kenapa ini harus native: warna ikon bilah status dan bilah navigasi diatur
 * oleh sistem lewat `WindowInsetsControllerCompat`, bukan oleh CSS. Tanpa
 * jembatan ini, tema aplikasi berubah jadi gelap tetapi ikon jam/baterai dan
 * tombol navigasi tetap hitam - persis yang dilaporkan Kaka.
 *
 * Dipanggil dari JS sebagai `window.SimpulBilah.atur(true)` saat tema gelap.
 * Jembatan ini HANYA mengubah terang/gelap ikon; tidak menyentuh data
 * brankas dan tidak membaca apa pun.
 */
class JembatanBilah(private val activity: Activity) {
  @JavascriptInterface
  fun atur(gelap: Boolean) {
    activity.runOnUiThread {
      val kendali = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
      /*
       * Namanya "isAppearanceLight..." yang artinya: bilah terang, jadi ikon
       * harus GELAP. Karena itu nilainya dibalik dari `gelap`.
       */
      kendali.isAppearanceLightStatusBars = !gelap
      kendali.isAppearanceLightNavigationBars = !gelap
    }
  }
}

/**
 * Getar sesaat (haptic) untuk umpan balik gulir mentok di ujung.
 *
 * Kenapa native: WebView Android tidak menjamin `navigator.vibrate` tanpa
 * izin VIBRATE, dan getaran pendek 8 ms lebih terasa sebagai "tik" halus
 * lewat VibrationEffect. Tidak menyentuh data apa pun.
 */
class JembatanGuncang(private val activity: Activity) {
  @JavascriptInterface
  fun getar(ms: Int) {
    val lama = ms.coerceIn(1, 40).toLong()
    activity.runOnUiThread {
      val v = if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.S) {
        val vm = activity.getSystemService("vibrator_manager") as android.os.VibratorManager
        vm.defaultVibrator
      } else {
        @Suppress("DEPRECATION")
        activity.getSystemService(android.content.Context.VIBRATOR_SERVICE) as android.os.Vibrator
      }
      if (!v.hasVibrator()) return@runOnUiThread
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.O) {
        v.vibrate(android.os.VibrationEffect.createOneShot(lama, android.os.VibrationEffect.DEFAULT_AMPLITUDE))
      } else {
        @Suppress("DEPRECATION")
        v.vibrate(lama)
      }
    }
  }
}

/**
 * Jembatan cadangan (Android).
 *
 * Kenapa perlu: Rust tidak punya izin menulis ke folder publik di Android —
 * percobaan sebelumnya gagal dengan "Read-only file system". Di sini
 * penulisan lewat MediaStore (Android 10+) sehingga berkas muncul di folder
 * Download dan bisa dipulihkan lewat pemilih berkas.
 *
 * Koleksi MediaStore.Downloads hanya mengizinkan RELATIVE_PATH "Download/"
 * (Android 11+ menolak "Documents" dengan "Primary directory Documents not
 * allowed for content://media/external/downloads") — jadi tulis ke Download.
 *
 * Isi brankas tetap terenkripsi; Kotlin hanya menyalin byte yang diberikan.
 */
class JembatanCadangan(private val activity: Activity) {
  /**
   * Salin berkas paket cadangan dari folder cache aplikasi ke Download.
   *
   * Dipakai kalau paket memuat lampiran (bisa puluhan MB): berkas dibaca
   * bertahap, jadi tidak perlu base64 raksasa yang lewat jembatan JS.
   */
  @JavascriptInterface
  fun simpanBerkas(nama: String, path: String): String {
    return try {
      val sumber = java.io.File(path)
      if (!sumber.isFile) return "!berkas cadangan sementara tidak ditemukan"
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
        val resolver = activity.contentResolver
        val nilai = android.content.ContentValues().apply {
          put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, nama)
          put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream")
          put(
            android.provider.MediaStore.MediaColumns.RELATIVE_PATH,
            android.os.Environment.DIRECTORY_DOWNLOADS
          )
          put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val uri = resolver.insert(
          android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,
          nilai
        ) ?: return "!gagal membuat berkas di Download"
        val keluar = resolver.openOutputStream(uri)
          ?: return "!gagal membuka berkas tujuan"
        keluar.use { tujuan ->
          sumber.inputStream().use { masuk -> masuk.copyTo(tujuan, 64 * 1024) }
        }
        nilai.clear()
        nilai.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(uri, nilai, null, null)
        sumber.delete()
        "Download/$nama"
      } else {
        val folder = java.io.File(
          android.os.Environment.getExternalStoragePublicDirectory(
            android.os.Environment.DIRECTORY_DOWNLOADS
          ),
          ""
        )
        if (!folder.exists()) folder.mkdirs()
        val berkas = java.io.File(folder, nama)
        sumber.inputStream().use { masuk ->
          berkas.outputStream().use { tujuan -> masuk.copyTo(tujuan, 64 * 1024) }
        }
        sumber.delete()
        berkas.absolutePath
      }
    } catch (e: Exception) {
      "!${e.message ?: "gagal menyimpan cadangan"}"
    }
  }

  @JavascriptInterface
  fun simpan(nama: String, isiBase64: String): String {
    return try {
      val bytes = android.util.Base64.decode(isiBase64, android.util.Base64.DEFAULT)
      if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
        val resolver = activity.contentResolver
        val nilai = android.content.ContentValues().apply {
          put(android.provider.MediaStore.MediaColumns.DISPLAY_NAME, nama)
          put(android.provider.MediaStore.MediaColumns.MIME_TYPE, "application/octet-stream")
          put(
            android.provider.MediaStore.MediaColumns.RELATIVE_PATH,
            android.os.Environment.DIRECTORY_DOWNLOADS
          )
          put(android.provider.MediaStore.MediaColumns.IS_PENDING, 1)
        }
        val uri = resolver.insert(
          android.provider.MediaStore.Downloads.EXTERNAL_CONTENT_URI,
          nilai
        ) ?: return "!gagal membuat berkas di Download"
        resolver.openOutputStream(uri)?.use { it.write(bytes) }
          ?: return "!gagal membuka berkas tujuan"
        nilai.clear()
        nilai.put(android.provider.MediaStore.MediaColumns.IS_PENDING, 0)
        resolver.update(uri, nilai, null, null)
        "Download/$nama"
      } else {
        val folder = java.io.File(
          android.os.Environment.getExternalStoragePublicDirectory(
            android.os.Environment.DIRECTORY_DOWNLOADS
          ),
          ""
        )
        if (!folder.exists()) folder.mkdirs()
        val berkas = java.io.File(folder, nama)
        berkas.writeBytes(bytes)
        berkas.absolutePath
      }
    } catch (e: Exception) {
      "!${e.message ?: "gagal menyimpan cadangan"}"
    }
  }
}

class MainActivity : TauriActivity() {
  /**
   * Jembatan keluar aplikasi.
   *
   * Dipakai JS saat tombol BACK ditekan dua kali. Yang dipanggil `finish()`,
   * bukan `System.exit` - `finish()` adalah jalan resmi Activity menutup diri,
   * sehingga proses tetap dibersihkan sistem dengan benar.
   */
  class JembatanKeluar(private val activity: Activity) {
    @JavascriptInterface
    fun keluar() {
      activity.runOnUiThread { activity.finish() }
    }

    /**
     * Buka tautan http/https di peramban bawaan (Kaka, 20 Des 2026).
     * Sebelumnya `buka_tautan` di Rust tidak punya cabang Android sehingga
     * tombol "Donasi sekarang" gagal dengan "sistem tidak didukung".
     */
    @JavascriptInterface
    fun bukaTautan(url: String) {
      val bersih = url.trim()
      if (!(bersih.startsWith("http://") || bersih.startsWith("https://"))) return
      activity.runOnUiThread {
        try {
          activity.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(bersih)))
        } catch (_: Exception) {
          /* tidak ada peramban / intent ditolak - tidak ada yang bisa dilakukan */
        }
      }
    }
  }

  /** WebView aktif, dipakai untuk memanggil penangan back di sisi JS. */
  private var simpulWebView: WebView? = null
  private var backTerpasang = false

  /* ---------------- Passkey (WebAuthn) — 23 Des 2026 ---------------- */

  /** Daftar aplikasi istimewa (peramban) untuk CallingAppInfo.getOrigin. */
  private fun allowlistJson(): String {
    SimpulKredensialAllowlist.teks?.let { return it }
    val teks = try {
      resources.openRawResource(R.raw.privileged_apps).bufferedReader().use { it.readText() }
    } catch (_: Throwable) {
      ""
    }
    SimpulKredensialAllowlist.teks = teks
    return teks
  }

  /**
   * Origin untuk pemanggil istimewa (peramban). null = bukan pemanggil
   * istimewa (aplikasi biasa, atau pemanggil asing yang menyetel origin).
   */
  private fun originIstimewa(info: CallingAppInfo): String? {
    return try {
      val o = info.getOrigin(allowlistJson())
      if (o.isNullOrEmpty()) null else o
    } catch (_: Throwable) {
      null
    }
  }

  /** Origin aplikasi Android: android:apk-key-hash:<base64url SHA-256 sertifikat>. */
  private fun originAndroid(info: CallingAppInfo): String {
    return try {
      if (android.os.Build.VERSION.SDK_INT >= 28) {
        val sig = info.signingInfo.apkContentsSigners.firstOrNull()?.toByteArray()
        if (sig != null) {
          val hash = java.security.MessageDigest.getInstance("SHA-256").digest(sig)
          val b64 = android.util.Base64.encodeToString(
            hash,
            android.util.Base64.NO_WRAP or android.util.Base64.NO_PADDING or android.util.Base64.URL_SAFE
          )
          return "android:apk-key-hash:$b64"
        }
      }
      ""
    } catch (_: Throwable) {
      ""
    }
  }

  /** Terima permintaan passkey dari sistem (buat kunci baru / login). */
  private fun tanganiPasskey(intent: Intent?) {
    if (intent == null) return
    try {
      val buat = PendingIntentHandler.retrieveProviderCreateCredentialRequest(intent)
      if (buat != null) {
        val r = buat.callingRequest as? CreatePublicKeyCredentialRequest
        if (r != null) {
          val info = buat.callingAppInfo
          val asal = originIstimewa(info) ?: originAndroid(info)
          SimpulPasskeyStore.titip(
            "buat", r.requestJson, r.clientDataHash,
            asal, info.packageName, "", null,
          )
          panggilJsPasskey()
        }
        return
      }
      val pakai = PendingIntentHandler.retrieveProviderGetCredentialRequest(intent)
      if (pakai != null) {
        val opsi = pakai.credentialOptions
          .firstOrNull { it is GetPublicKeyCredentialOption } as? GetPublicKeyCredentialOption
        if (opsi != null) {
          val info = pakai.callingAppInfo
          val asal = originIstimewa(info) ?: originAndroid(info)
          SimpulPasskeyStore.titip(
            "pakai", opsi.requestJson, opsi.clientDataHash,
            asal, info.packageName,
            intent.getStringExtra("simpul_passkey_cred") ?: "", pakai,
          )
          panggilJsPasskey()
        }
      }
    } catch (_: Throwable) {
      /* bukan permintaan passkey atau gagal dibaca */
    }
  }

  private fun panggilJsPasskey() {
    val w = simpulWebView ?: return
    w.post {
      w.evaluateJavascript(
        "(function(){try{window.__simpulPasskey && window.__simpulPasskey();}catch(e){}})()",
        null,
      )
    }
  }

  override fun onNewIntent(intent: Intent) {
    super.onNewIntent(intent)
    setIntent(intent)
    tanganiPasskey(intent)
  }

  /**
   * Tombol BACK Android: minta JS menutup lapisan yang terbuka lebih dulu.
   *
   * Kenapa perlu: TauriActivity menyetel `handleBackNavigation = false`, dan
   * AppPlugin bawaan Tauri hanya memanggil `webView.goBack()` selama masih ada
   * entri riwayat. Begitu entri habis (mis. sesudah keluar dari formulir
   * sunting), back diteruskan ke Activity -> finish() -> aplikasi tertutup
   * padahal layar detail masih terbuka.
   *
   * Callback ini didaftarkan SESUDAH plugin, jadi ia dipanggil lebih dulu.
   * Ia tidak pernah menutup aplikasi sendiri: JS yang memutuskan - menutup
   * lapisan, atau (di dasar layar) meminta satu tekanan lagi. `finish()`
   * hanya dipanggil bila JS tidak tersedia.
   */
  private fun pasangTombolBack() {
    if (backTerpasang) return
    backTerpasang = true
    onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
      override fun handleOnBackPressed() {
        val w = simpulWebView
        if (w == null) {
          finish()
          return
        }
        w.evaluateJavascript(
          "(function(){try{return window.__simpulBack && window.__simpulBack() ? 'ya' : 'tidak';}catch(e){return 'galat';}})()"
        ) { hasil ->
          val v = hasil?.trim('"') ?: ""
          /* 'ya' = sudah ditangani JS (lapisan ditutup / kabar muncul). */
          if (v == "ya") return@evaluateJavascript
          /* JS belum terpasang (halaman belum siap): tetap jangan exit;
             turunkan ke penanganan bawaan. */
          if (w.canGoBack()) w.goBack() else finish()
        }
      }
    })
  }
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    pasangTombolBack()
    tanganiPasskey(intent)

    /*
     * Area bilah navigasi sistem (strip di paling bawah, tempat tombol
     * back/home) dibuat BENAR-BENAR tembus.
     *
     * `enableEdgeToEdge()` sudah meminta itu, tetapi pada mode navigasi
     * 3 tombol Android tetap menggambar selubung abu-abu di belakangnya
     * ("contrast enforcement") supaya tombolnya terbaca. Itu sebabnya Kaka
     * melihat strip terang yang bukan bagian dari bilah tab.
     *
     * Selama ikonnya sudah kita atur sendiri lewat `JembatanBilah`,
     * selubung itu tidak perlu - dan tanpa selubung, latar aplikasi terlihat
     * sampai ke tepi bawah.
     */
    window.navigationBarColor = android.graphics.Color.TRANSPARENT
    window.statusBarColor = android.graphics.Color.TRANSPARENT
    if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.Q) {
      window.isNavigationBarContrastEnforced = false
      window.isStatusBarContrastEnforced = false
    }
  }

  /**
   * Dipanggil Tauri begitu WebView dibuat, sebelum halaman dimuat - jadi
   * jembatan sudah ada saat aplikasi pertama kali menggambar.
   */
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    simpulWebView = webView
    // Daftarkan di sini juga (idempoten): plugin Tauri bisa saja mendaftarkan
    // callback back-nya setelah onCreate, dan callback yang terdaftar TERAKHIR
    // yang dipanggil lebih dulu.
    pasangTombolBack()
    webView.addJavascriptInterface(JembatanBilah(this), "SimpulBilah")
    webView.addJavascriptInterface(JembatanKeluar(this), "SimpulKeluar")
    webView.addJavascriptInterface(JembatanSidikJari(this, webView), "SimpulSidikJari")
    webView.addJavascriptInterface(JembatanGuncang(this), "SimpulGuncang")
    webView.addJavascriptInterface(JembatanAutofill(), "SimpulAutofill")
    webView.addJavascriptInterface(JembatanPasskey(this), "SimpulPasskey")
    webView.addJavascriptInterface(JembatanCadangan(this), "SimpulCadangan")
  }
}