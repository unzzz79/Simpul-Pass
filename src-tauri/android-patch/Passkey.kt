package com.unzzz.simpul.pass

import android.app.Activity
import android.app.PendingIntent
import android.content.Intent
import android.os.CancellationSignal
import android.os.OutcomeReceiver
import android.webkit.JavascriptInterface
import androidx.credentials.CreatePublicKeyCredentialResponse
import androidx.credentials.GetCredentialResponse
import androidx.credentials.PublicKeyCredential
import androidx.credentials.exceptions.ClearCredentialException
import androidx.credentials.exceptions.CreateCredentialException
import androidx.credentials.exceptions.CreateCredentialUnknownException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.GetCredentialUnknownException
import androidx.credentials.provider.BeginCreateCredentialRequest
import androidx.credentials.provider.BeginCreateCredentialResponse
import androidx.credentials.provider.BeginCreatePublicKeyCredentialRequest
import androidx.credentials.provider.BeginGetCredentialRequest
import androidx.credentials.provider.BeginGetCredentialResponse
import androidx.credentials.provider.BeginGetPublicKeyCredentialOption
import androidx.credentials.provider.CredentialEntry
import androidx.credentials.provider.CredentialProviderService
import androidx.credentials.provider.CreateEntry
import androidx.credentials.provider.PendingIntentHandler
import androidx.credentials.provider.ProviderGetCredentialRequest
import androidx.credentials.provider.ProviderClearCredentialStateRequest
import androidx.credentials.provider.PublicKeyCredentialEntry
import org.json.JSONArray
import org.json.JSONObject

/**
 * Passkey SIMPUL (23 Des 2026).
 *
 * SIMPUL terdaftar sebagai penyedia passkey Android lewat Credential Manager:
 *  - `SimpulKredensialService` menjawab pertanyaan sistem (daftar passkey mana
 *    yang cocok untuk situs/akun ini),
 *  - `MainActivity` menerima permintaan setelah pengguna memilih entri SIMPUL,
 *    lalu menyerahkannya ke JS (yang memegang brankas terenkripsi) untuk
 *    konfirmasi, tanda tangan di Rust, dan jawaban.
 *
 * Kenapa lewat JS lalu Rust: kunci privat passkey disimpan di dalam vault yang
 * terenkripsi (format sama dengan item SIMPUL lain). Kotlin hanya memegang
 * daftar RINGKAS (id kredensial, domain, nama akun) di memori proses selama
 * aplikasi berjalan - tidak pernah kunci privat, tidak pernah ditulis ke disk.
 */
data class PasskeyRingkas(
  val id: String,
  val rpId: String,
  val rpNama: String,
  val pengguna: String,
  val tampil: String,
)

object SimpulPasskeyStore {
  /** Daftar ringkas yang dikirim JS selama brankas terbuka (metadata saja). */
  @Volatile
  var daftar: List<PasskeyRingkas> = emptyList()

  /** Permintaan yang menunggu jawaban JS (satu pada satu waktu). */
  @Volatile
  var mode: String = "" // "buat" | "pakai"
  @Volatile
  var requestJson: String = ""
  @Volatile
  var clientDataHash: String = ""
  @Volatile
  var origin: String = ""
  @Volatile
  var caller: String = ""
  @Volatile
  var credId: String = ""
  @Volatile
  var permintaanPakai: ProviderGetCredentialRequest? = null

  fun aturDaftar(json: String) {
    val hasil = ArrayList<PasskeyRingkas>()
    try {
      val arr = JSONArray(json)
      for (i in 0 until arr.length()) {
        val o = arr.optJSONObject(i) ?: continue
        val id = o.optString("id")
        if (id.isEmpty()) continue
        hasil.add(
          PasskeyRingkas(
            id = id,
            rpId = o.optString("rpId"),
            rpNama = o.optString("rpNama"),
            pengguna = o.optString("pengguna"),
            tampil = o.optString("tampil"),
          )
        )
      }
      daftar = hasil
    } catch (_: Throwable) {
      /* JSON rusak: biarkan daftar lama */
    }
  }

  fun titip(
    mode: String,
    requestJson: String,
    hash: ByteArray?,
    origin: String,
    caller: String,
    credId: String,
    pakai: ProviderGetCredentialRequest?,
  ) {
    this.mode = mode
    this.requestJson = requestJson
    this.clientDataHash =
      if (hash == null) ""
      else android.util.Base64.encodeToString(
        hash,
        android.util.Base64.URL_SAFE or android.util.Base64.NO_PADDING or android.util.Base64.NO_WRAP
      )
    this.origin = origin
    this.caller = caller
    this.credId = credId
    this.permintaanPakai = pakai
  }

  fun ambilJson(): String {
    if (mode.isEmpty()) return ""
    val o = JSONObject()
    o.put("mode", mode)
    o.put("requestJson", requestJson)
    o.put("clientDataHash", clientDataHash)
    o.put("origin", origin)
    o.put("privileged", origin.isNotEmpty())
    o.put("caller", caller)
    o.put("credId", credId)
    return o.toString()
  }

  fun bersihkan() {
    mode = ""
    requestJson = ""
    clientDataHash = ""
    origin = ""
    caller = ""
    credId = ""
    permintaanPakai = null
  }
}

/** Jembatan JS <-> passkey native. */
class JembatanPasskey(private val activity: Activity) {
  @JavascriptInterface
  fun aturDaftar(json: String) = SimpulPasskeyStore.aturDaftar(json)

  @JavascriptInterface
  fun ambilPermintaan(): String = SimpulPasskeyStore.ambilJson()

  @JavascriptInterface
  fun jawab(json: String) {
    activity.runOnUiThread {
      try {
        val s = SimpulPasskeyStore
        val hasil = Intent()
        when (s.mode) {
          "buat" -> {
            PendingIntentHandler.setCreateCredentialResponse(
              hasil,
              CreatePublicKeyCredentialResponse(json),
            )
            activity.setResult(Activity.RESULT_OK, hasil)
          }
          "pakai" -> {
            val req = s.permintaanPakai
            if (req != null) {
              @Suppress("DEPRECATION")
              PendingIntentHandler.setGetCredentialResponse(
                hasil,
                GetCredentialResponse(PublicKeyCredential(json)),
              )
              activity.setResult(Activity.RESULT_OK, hasil)
            }
          }
        }
      } catch (_: Throwable) {
        /* gagal menyusun jawaban: activity berakhir tanpa hasil */
      }
      SimpulPasskeyStore.bersihkan()
      activity.finish()
    }
  }

  @JavascriptInterface
  fun batal() {
    activity.runOnUiThread {
      SimpulPasskeyStore.bersihkan()
      activity.setResult(Activity.RESULT_CANCELED)
      activity.finish()
    }
  }
}

/**
 * Layanan penyedia passkey untuk Android Credential Manager.
 *
 * Fase tanya (begin): sistem bertanya apakah SIMPUL punya passkey untuk
 * permintaan ini. SIMPUL menjawab dengan daftar entri (satu per passkey yang
 * cocok domainnya); tiap entri membawa PendingIntent ke MainActivity.
 */
class SimpulKredensialService : CredentialProviderService() {

  private fun niat(mode: String, credId: String): PendingIntent {
    val isi = Intent(applicationContext, MainActivity::class.java).apply {
      action = if (mode == "buat") AKSI_BUAT else AKSI_PAKAI
      addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
      putExtra("simpul_passkey_mode", mode)
      if (credId.isNotEmpty()) putExtra("simpul_passkey_cred", credId)
    }
    val kode = ((mode.hashCode() * 31) + credId.hashCode()) and 0x7fffffff
    return PendingIntent.getActivity(
      applicationContext,
      kode,
      isi,
      PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
  }

  override fun onBeginCreateCredentialRequest(
    request: BeginCreateCredentialRequest,
    cancellationSignal: CancellationSignal,
    callback: OutcomeReceiver<BeginCreateCredentialResponse, CreateCredentialException>,
  ) {
    try {
      if (request !is BeginCreatePublicKeyCredentialRequest) {
        callback.onError(CreateCredentialUnknownException())
        return
      }
      callback.onResult(
        BeginCreateCredentialResponse(
          createEntries = listOf(CreateEntry("SIMPUL Pass", niat("buat", "")))
        )
      )
    } catch (_: Throwable) {
      callback.onError(CreateCredentialUnknownException())
    }
  }

  override fun onBeginGetCredentialRequest(
    request: BeginGetCredentialRequest,
    cancellationSignal: CancellationSignal,
    callback: OutcomeReceiver<BeginGetCredentialResponse, GetCredentialException>,
  ) {
    try {
      val entri = ArrayList<CredentialEntry>()
      val opsiList = request.beginGetCredentialOptions.filterIsInstance<BeginGetPublicKeyCredentialOption>()
      for (opsi in opsiList) {
        val q = JSONObject(opsi.requestJson)
        val rp = q.optString("rpId", "")
        val allow = q.optJSONArray("allowCredentials")
        val izin = HashSet<String>()
        if (allow != null) {
          for (i in 0 until allow.length()) {
            val id = allow.optJSONObject(i)?.optString("id") ?: ""
            if (id.isNotEmpty()) izin.add(id)
          }
        }
        for (p in SimpulPasskeyStore.daftar) {
          if (!p.rpId.equals(rp, ignoreCase = true)) continue
          if (izin.isNotEmpty() && !izin.contains(p.id)) continue
          val nama = p.pengguna.ifEmpty { p.rpNama.ifEmpty { p.rpId } }
          entri.add(
            PublicKeyCredentialEntry(
              context = this,
              username = nama,
              pendingIntent = niat("pakai", p.id),
              beginGetPublicKeyCredentialOption = opsi,
              displayName = p.rpNama.ifEmpty { p.rpId },
            )
          )
        }
      }
      callback.onResult(BeginGetCredentialResponse(credentialEntries = entri))
    } catch (_: Throwable) {
      callback.onError(GetCredentialUnknownException())
    }
  }

  override fun onClearCredentialStateRequest(
    request: ProviderClearCredentialStateRequest,
    cancellationSignal: CancellationSignal,
    callback: OutcomeReceiver<Void?, ClearCredentialException>,
  ) {
    callback.onResult(null)
  }

  companion object {
    const val AKSI_BUAT = "com.unzzz.simpul.pass.PASSKEY_BUAT"
    const val AKSI_PAKAI = "com.unzzz.simpul.pass.PASSKEY_PAKAI"
  }
}

/** Cache daftar aplikasi istimewa (peramban) untuk CallingAppInfo.getOrigin. */
object SimpulKredensialAllowlist {
  @Volatile
  var teks: String? = null
}
