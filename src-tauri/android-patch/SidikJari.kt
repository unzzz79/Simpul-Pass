package com.unzzz.simpul.pass

import android.content.Context
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import android.webkit.JavascriptInterface
import android.webkit.WebView
import androidx.biometric.BiometricManager
import androidx.biometric.BiometricPrompt
import androidx.core.content.ContextCompat
import androidx.fragment.app.FragmentActivity
import java.security.KeyStore
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec

/**
 * Buka brankas dengan sidik jari (Android).
 *
 * Cara kerjanya BUKAN menyimpan kata sandi sebagai teks biasa. Sandi master
 * dienkripsi dengan kunci AES yang hidup di AndroidKeyStore dan kuncinya
 * menuntut autentikasi biometrik per pemakaian (`setUserAuthenticationRequired`).
 * Jadi tanpa sidik jari asli, kunci itu tidak bisa dipakai walau berkas
 * preferensinya dicuri - dan berkas preferensi tidak pernah memuat sandi
 * dalam bentuk terbuka.
 *
 * Konsekuensi keamanan yang perlu diketahui: sandi master tetap diekripsi
 * (bukan hanya hash), karena vault butuh sandi aslinya untuk menurunkan kunci
 * enkripsi. Itu standar di semua pengelola sandi yang punya buka-biometrik.
 *
 * Semua metode dipanggil dari JavaScript lewat `@JavascriptInterface`, sehingga
 * berjalan di thread latar. Yang menyentuh UI (BiometricPrompt) dikembalikan ke
 * thread utama.
 */
class JembatanSidikJari(
  private val activity: FragmentActivity,
  private val webView: WebView,
) {
  private val alias = "simpul_sidik_jari"
  private val prefs = activity.getSharedPreferences("simpul_sidik_jari", Context.MODE_PRIVATE)

  private fun keyStore(): KeyStore = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }

  /** Apakah perangkat punya sensor biometrik kuat dan sidik jari sudah terdaftar. */
  @JavascriptInterface
  fun tersedia(): Boolean {
    val kode = BiometricManager.from(activity)
      .canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)
    return kode == BiometricManager.BIOMETRIC_SUCCESS
  }

  /** Apakah sudah ada sandi tersimpan (jadi tombol sidik jari layak ditampilkan). */
  @JavascriptInterface
  fun siap(): Boolean = prefs.contains("sandi")

  /** Lupakan sandi tersimpan - dipakai saat sidik jari dimatikan di Pengaturan. */
  @JavascriptInterface
  fun hapus() {
    bersihkan()
    beriTahu("hapus", "true")
  }

  /**
   * Simpan sandi master untuk buka-biometrik.
   *
   * Kunci AES dibuat sekali, lalu enkripsi sandi lewat BiometricPrompt supaya
   * pengguna benar-benar menyentuh sensor saat mendaftarkan.
   */
  @JavascriptInterface
  fun pasang(sandi: String) {
    activity.runOnUiThread {
      try {
        val kunci = kunciBaru()
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, kunci)

        /*
         * `pending` diisi SEBELUM prompt tampil. Kalau diisi sesudah
         * `authenticate(...)`, ada saat di mana sidik jari yang cepat bisa
         * menyalakan callback sebelum pengendali hasilnya terpasang - sandinya
         * hilang tanpa pesan.
         */
        pending = { hasil ->
          if (hasil == null) {
            beriTahu("pasang", "\"batal\"")
          } else {
            try {
              val terenkripsi = hasil.doFinal(sandi.toByteArray(Charsets.UTF_8))
              prefs.edit()
                .putString("sandi", Base64.encodeToString(terenkripsi, Base64.NO_WRAP))
                .putString("iv", Base64.encodeToString(hasil.iv, Base64.NO_WRAP))
                .apply()
              beriTahu("pasang", "\"ok\"")
            } catch (e: Exception) {
              bersihkan()
              beriTahu("pasang", "\"gagal\"")
            }
          }
        }

        promptSidik()
          .authenticate(
            infoPrompt("Aktifkan sidik jari", "Sentuh sensor untuk mengizinkan"),
            BiometricPrompt.CryptoObject(cipher),
          )
      } catch (e: Exception) {
        pending = null
        beriTahu("pasang", "\"gagal\"")
      }
    }
  }

  /** Minta sidik jari, lalu kirim sandi master yang sudah didekripsi ke JavaScript. */
  @JavascriptInterface
  fun buka() {
    activity.runOnUiThread {
      val terenkripsi = prefs.getString("sandi", null)
      val iv = prefs.getString("iv", null)
      if (terenkripsi == null || iv == null) {
        beriTahu("buka", "\"tidak-ada\"")
        return@runOnUiThread
      }
      try {
        val kunci = keyStore().getKey(alias, null) as? SecretKey
        if (kunci == null) {
          beriTahu("buka", "\"tidak-ada\"")
          return@runOnUiThread
        }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(
          Cipher.DECRYPT_MODE,
          kunci,
          GCMParameterSpec(128, Base64.decode(iv, Base64.NO_WRAP)),
        )

        pending = { hasil ->
          if (hasil == null) {
            beriTahu("buka", "\"batal\"")
          } else {
            try {
              val sandi = String(
                hasil.doFinal(Base64.decode(terenkripsi, Base64.NO_WRAP)),
                Charsets.UTF_8,
              )
              beriTahu("buka", jsonString(sandi))
            } catch (e: Exception) {
              /* kunci kedaluwarsa (sidik jari baru terdaftar) - bersihkan */
              bersihkan()
              beriTahu("buka", "\"gagal\"")
            }
          }
        }
        promptSidik()
          .authenticate(
            infoPrompt("Buka dengan sidik jari", "Sentuh sensor untuk membuka brankas"),
            BiometricPrompt.CryptoObject(cipher),
          )
      } catch (e: Exception) {
        pending = null
        beriTahu("buka", "\"gagal\"")
      }
    }
  }

  /**
   * Konfirmasi sidik jari saja, tanpa membuka sandi tersimpan.
   * Dipakai sebelum mematikan sidik jari di Pengaturan (Kaka, 19 Des 2026).
   */
  @JavascriptInterface
  fun konfirmasi() {
    activity.runOnUiThread {
      try {
        pendingKonfirmasi = { beriTahu("konfirmasi", "\"ok\"") }
        promptSidik().authenticate(
          infoPrompt("Konfirmasi sidik jari", "Sentuh sensor untuk mematikan sidik jari"),
        )
      } catch (e: Exception) {
        pendingKonfirmasi = null
        beriTahu("konfirmasi", "\"gagal\"")
      }
    }
  }

  /**
   * Konfirmasi sidik jari untuk mengganti kata sandi.
   *
   * Prompt ini membawa cipher (mode enkripsi) yang sudah terotorisasi. Setelah
   * 'ok', [perbaruiSandi] memakai cipher yang sama untuk menyimpan sandi baru
   * - jadi cukup satu sentuhan, bukan dua (Kaka, 20 Des 2026).
   */
  @JavascriptInterface
  fun konfirmasiGanti() {
    activity.runOnUiThread {
      try {
        val kunci = kunciBaru()
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, kunci)
        pendingGanti = { hasil ->
          if (hasil == null) {
            cipherGanti = null
            beriTahu("konfirmasiGanti", "\"batal\"")
          } else {
            cipherGanti = hasil
            beriTahu("konfirmasiGanti", "\"ok\"")
          }
        }
        promptSidik()
          .authenticate(
            infoPrompt("Konfirmasi sidik jari", "Sentuh sensor untuk mengganti kata sandi"),
            BiometricPrompt.CryptoObject(cipher),
          )
      } catch (e: Exception) {
        pendingGanti = null
        cipherGanti = null
        beriTahu("konfirmasiGanti", "\"gagal\"")
      }
    }
  }

  /**
   * Simpan sandi master baru memakai cipher hasil [konfirmasiGanti].
   * Dipanggil setelah sandi brankas berhasil diganti; tanpa prompt baru.
   */
  @JavascriptInterface
  fun perbaruiSandi(sandi: String) {
    val cipher = cipherGanti
    cipherGanti = null
    if (cipher == null) {
      beriTahu("perbarui", "\"gagal\"")
      return
    }
    try {
      val terenkripsi = cipher.doFinal(sandi.toByteArray(Charsets.UTF_8))
      prefs.edit()
        .putString("sandi", Base64.encodeToString(terenkripsi, Base64.NO_WRAP))
        .putString("iv", Base64.encodeToString(cipher.iv, Base64.NO_WRAP))
        .apply()
      beriTahu("perbarui", "\"ok\"")
    } catch (e: Exception) {
      bersihkan()
      beriTahu("perbarui", "\"gagal\"")
    }
  }

  /** Batalkan cipher yang tersisa saat penggantian sandi gagal. */
  @JavascriptInterface
  fun batalkanGanti() {
    cipherGanti = null
    pendingGanti = null
  }

  /* ---------- internal ---------- */

  private var pending: ((Cipher?) -> Unit)? = null
  private var pendingKonfirmasi: (() -> Unit)? = null
  private var pendingGanti: ((Cipher?) -> Unit)? = null
  private var cipherGanti: Cipher? = null

  private fun bersihkan() {
    try {
      prefs.edit().clear().apply()
      keyStore().deleteEntry(alias)
    } catch (_: Exception) {
    }
  }

  @Suppress("DEPRECATION")
  private fun kunciBaru(): SecretKey {
    val ks = keyStore()
    if (ks.containsAlias(alias)) {
      val ada = ks.getKey(alias, null) as? SecretKey
      if (ada != null) return ada
    }
    val pembuat = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
    val spec = KeyGenParameterSpec.Builder(
      alias,
      KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT,
    )
      .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
      .setUserAuthenticationRequired(true)
      .setInvalidatedByBiometricEnrollment(true)
      .apply {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
          /* kunci ini menuntut sidik jari KUAT untuk tiap pemakaian */
          setUserAuthenticationParameters(
            0,
            KeyProperties.AUTH_BIOMETRIC_STRONG,
          )
        } else {
          setUserAuthenticationValidityDurationSeconds(-1)
        }
      }
      .build()
    pembuat.init(spec)
    return pembuat.generateKey()
  }

  private fun infoPrompt(judul: String, pesan: String): BiometricPrompt.PromptInfo =
    BiometricPrompt.PromptInfo.Builder()
      .setTitle(judul)
      .setSubtitle(pesan)
      .setNegativeButtonText(activity.getString(android.R.string.cancel))
      .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
      .build()

  private fun promptSidik(): BiometricPrompt =
    BiometricPrompt(
      activity,
      ContextCompat.getMainExecutor(activity),
      object : BiometricPrompt.AuthenticationCallback() {
        override fun onAuthenticationSucceeded(result: BiometricPrompt.AuthenticationResult) {
          val konfirmasi = pendingKonfirmasi
          if (konfirmasi != null) {
            pendingKonfirmasi = null
            konfirmasi()
            return
          }
          val ganti = pendingGanti
          if (ganti != null) {
            pendingGanti = null
            ganti(result.cryptoObject?.cipher)
            return
          }
          val cipher = result.cryptoObject?.cipher
          pending?.invoke(cipher)
          pending = null
        }

        override fun onAuthenticationError(errorCode: Int, errString: CharSequence) {
          if (pendingKonfirmasi != null) {
            pendingKonfirmasi = null
            beriTahu("konfirmasi", "\"batal\"")
          }
          if (pendingGanti != null) {
            pendingGanti = null
            cipherGanti = null
            beriTahu("konfirmasiGanti", "\"batal\"")
          }
          pending?.invoke(null)
          pending = null
        }

        override fun onAuthenticationFailed() {
          /* sidik tidak cocok - sensor boleh mencoba lagi, jangan kirim apa pun */
        }
      },
    )

  /** Kirim hasil ke JavaScript. Dipanggil di thread utama. */
  private fun beriTahu(jenis: String, nilaiJson: String) {
    val js = "window.__sidikJari && window.__sidikJari('$jenis', $nilaiJson)"
    webView.post { webView.evaluateJavascript(js, null) }
  }

  private fun jsonString(s: String): String {
    val sb = StringBuilder("\"")
    for (c in s) {
      when (c) {
        '\\' -> sb.append("\\\\")
        '"' -> sb.append("\\\"")
        '\n' -> sb.append("\\n")
        '\r' -> sb.append("\\r")
        '\t' -> sb.append("\\t")
        else -> if (c < ' ') sb.append(String.format("\\u%04x", c.code)) else sb.append(c)
      }
    }
    sb.append("\"")
    return sb.toString()
  }
}