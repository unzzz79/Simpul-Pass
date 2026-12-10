package id.simpul.app

import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

/**
 * Aktivitas utama SIMPUL untuk Android.
 *
 * WebView punya dua perilaku bawaan yang tidak pantas untuk aplikasi brankas:
 * menekan lama memunculkan menu "salin / pilih semua" beserta gagang seleksi
 * biru, dan setiap ketukan memunculkan kilau. CSS sudah mematikan keduanya,
 * tetapi WebView Android masih bisa memunculkan menu tahan-lama dari sisi
 * sistem, jadi dimatikan juga di sini.
 *
 * Pohon tampilan dipindai karena WebView dibuat Tauri sesudah `onCreate`;
 * pencarian diulang beberapa kali sampai WebView ketemu.
 */
class MainActivity : TauriActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    rapikanSetelahSiap(0)
  }

  private fun rapikanSetelahSiap(percobaan: Int) {
    window.decorView.postDelayed({
      if (!rapikan(window.decorView) && percobaan < 20) {
        rapikanSetelahSiap(percobaan + 1)
      }
    }, if (percobaan == 0) 120L else 150L)
  }

  /** @return true kalau sudah ada WebView yang dirapikan. */
  private fun rapikan(v: View): Boolean {
    if (v is WebView) {
      v.isLongClickable = false
      v.isHapticFeedbackEnabled = false
      v.setOnLongClickListener { true }
      v.overScrollMode = View.OVER_SCROLL_NEVER
      v.settings.setSupportZoom(false)
      v.settings.builtInZoomControls = false
      v.settings.displayZoomControls = false
      return true
    }
    if (v is ViewGroup) {
      var ketemu = false
      for (i in 0 until v.childCount) {
        if (rapikan(v.getChildAt(i))) ketemu = true
      }
      return ketemu
    }
    return false
  }
}
