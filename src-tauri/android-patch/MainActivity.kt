package com.unzzz.simpul.pass

import android.app.Activity
import android.os.Bundle
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge
import androidx.core.view.WindowCompat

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

class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
  }

  /**
   * Dipanggil Tauri begitu WebView dibuat, sebelum halaman dimuat - jadi
   * jembatan sudah ada saat aplikasi pertama kali menggambar.
   */
  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    webView.addJavascriptInterface(JembatanBilah(this), "SimpulBilah")
  }
}