package com.unzzz.simpul.pass

import android.app.assist.AssistStructure
import android.content.Context
import android.os.CancellationSignal
import android.service.autofill.AutofillService
import android.service.autofill.Dataset
import android.service.autofill.FillCallback
import android.service.autofill.FillRequest
import android.service.autofill.FillResponse
import android.service.autofill.SaveCallback
import android.service.autofill.SaveInfo
import android.service.autofill.SaveRequest
import android.view.View
import android.view.autofill.AutofillId
import android.view.autofill.AutofillValue
import android.widget.RemoteViews
import org.json.JSONArray
import org.json.JSONObject

/**
 * Simpanan kredensial di memori proses untuk layanan autofill.
 *
 * Kenapa lewat memori, bukan membaca berkas brankas: isi brankas terenkripsi
 * dan hanya bisa dibuka di WebView. Selama brankas terbuka, JS mengirim daftar
 * ringkas (judul, pengguna, sandi, domain) ke sini lewat `SimpulAutofill.atur`.
 * Begitu brankas dikunci, JS mengirim daftar kosong. Tidak ada yang ditulis ke
 * disk, jadi layanan autofill tidak pernah memegang data saat brankas terkunci.
 */
data class Kredensial(
  val judul: String,
  val pengguna: String,
  val sandi: String,
  val domain: String,
)

object SimpulAutofillStore {
  @Volatile
  var daftar: List<Kredensial> = emptyList()

  /** Permintaan simpan dari sistem (onSaveRequest) yang belum dijemput JS. */
  private val simpanan = java.util.Collections.synchronizedList(ArrayList<String>())

  fun atur(json: String) {
    val hasil = ArrayList<Kredensial>()
    try {
      val arr = JSONArray(json)
      for (i in 0 until arr.length()) {
        val o = arr.optJSONObject(i) ?: continue
        val sandi = o.optString("sandi")
        if (sandi.isEmpty()) continue
        hasil.add(
          Kredensial(
            o.optString("judul"),
            o.optString("pengguna"),
            sandi,
            o.optString("domain"),
          )
        )
      }
    } catch (_: Throwable) {
      /* JSON rusak: biarkan daftar lama, jangan sampai layanan tumbang */
    }
    daftar = hasil
  }

  fun taruhSimpanan(pengguna: String, sandi: String, asal: String) {
    if (sandi.isEmpty()) return
    val o = JSONObject()
    o.put("pengguna", pengguna)
    o.put("sandi", sandi)
    o.put("asal", asal)
    simpanan.add(o.toString())
  }

  fun ambilSimpanan(): String {
    val arr = JSONArray()
    synchronized(simpanan) {
      for (s in simpanan) {
        try {
          arr.put(JSONObject(s))
        } catch (_: Throwable) {
        }
      }
      simpanan.clear()
    }
    return arr.toString()
  }
}

/** Jembatan JS <-> layanan autofill. */
class JembatanAutofill {
  @android.webkit.JavascriptInterface
  fun atur(json: String) = SimpulAutofillStore.atur(json)

  @android.webkit.JavascriptInterface
  fun ambilSimpanan(): String = SimpulAutofillStore.ambilSimpanan()
}

/**
 * Layanan Autofill Android untuk SIMPUL Pass.
 *
 * Dua peran:
 *  1. Menyodorkan akun dari brankas yang sedang terbuka saat sebuah formulir
 *     meminta username/email + sandi (onFillRequest).
 *  2. Meminta sistem menampilkan ajakan "simpan sandi?" setelah pengguna
 *     mengisi formulir (SaveInfo). Nilainya dititipkan ke JS lewat antrean
 *     `ambilSimpanan`; JS yang menampilkan konfirmasi dan menyimpan ke brankas.
 */
class SimpulAutofillService : AutofillService() {
  private data class Medan(
    val id: AutofillId,
    val pengguna: Boolean,
    val sandi: Boolean,
  )

  private fun kumpulMedan(
    node: AssistStructure.ViewNode,
    keluar: MutableList<Medan>,
    domain: Array<String>,
  ) {
    val web = node.webDomain
    if (!web.isNullOrEmpty() && domain[0].isEmpty()) domain[0] = web
    val hints = node.autofillHints ?: emptyArray()
    val id = node.autofillId
    if (id != null && hints.isNotEmpty()) {
      for (h in hints) {
        when (h) {
          View.AUTOFILL_HINT_USERNAME, View.AUTOFILL_HINT_EMAIL_ADDRESS ->
            keluar.add(Medan(id, true, false))
          View.AUTOFILL_HINT_PASSWORD -> keluar.add(Medan(id, false, true))
        }
      }
    }
    for (i in 0 until node.childCount) kumpulMedan(node.getChildAt(i), keluar, domain)
  }

  override fun onFillRequest(
    request: FillRequest,
    cancellationSignal: CancellationSignal,
    callback: FillCallback,
  ) {
    try {
      val struktur = request.fillContexts.lastOrNull()?.structure
      if (struktur == null) {
        callback.onSuccess(null)
        return
      }
      val medan = ArrayList<Medan>()
      val domain = arrayOf("")
      for (w in 0 until struktur.windowNodeCount) {
        kumpulMedan(struktur.getWindowNodeAt(w).rootViewNode, medan, domain)
      }
      if (medan.isEmpty()) {
        callback.onSuccess(null)
        return
      }

      val semua = SimpulAutofillStore.daftar
      if (semua.isEmpty()) {
        callback.onSuccess(null)
        return
      }

      val web = domain[0]
      val cocok = if (web.isNotEmpty()) {
        semua.filter {
          it.domain.isNotEmpty() &&
            (web.contains(it.domain, ignoreCase = true) ||
              it.domain.contains(web, ignoreCase = true))
        }
      } else {
        semua
      }
      val kandidat = (if (cocok.isNotEmpty()) cocok else semua).take(8)

      val pembangun = FillResponse.Builder()
      var adaDataset = false
      for (k in kandidat) {
        val presentasi = RemoteViews(packageName, android.R.layout.simple_list_item_1)
        val label = if (k.pengguna.isNotEmpty()) "${k.judul} · ${k.pengguna}" else k.judul
        presentasi.setTextViewText(android.R.id.text1, label)
        val d = Dataset.Builder(presentasi)
        var adaIsi = false
        for (m in medan) {
          val teks = if (m.pengguna) k.pengguna else k.sandi
          if (teks.isEmpty()) continue
          d.setValue(m.id, AutofillValue.forText(teks))
          adaIsi = true
        }
        if (adaIsi) {
          pembangun.addDataset(d.build())
          adaDataset = true
        }
      }

      if (!adaDataset) {
        callback.onSuccess(null)
        return
      }

      val idSandi = medan.filter { it.sandi }.map { it.id }.distinct()
      val idPengguna = medan.filter { it.pengguna }.map { it.id }.distinct()
      if (idSandi.isNotEmpty()) {
        val ids = (idPengguna + idSandi).distinct().toTypedArray()
        val info = SaveInfo.Builder(SaveInfo.SAVE_DATA_TYPE_PASSWORD, ids).build()
        pembangun.setSaveInfo(info)
      }

      callback.onSuccess(pembangun.build())
    } catch (_: Throwable) {
      callback.onSuccess(null)
    }
  }

  private fun kumpulNilai(node: AssistStructure.ViewNode, hasil: MutableMap<String, String>) {
    val hints = node.autofillHints ?: emptyArray()
    val teks = node.text?.toString()
      ?: node.autofillValue?.takeIf { it.isText }?.textValue?.toString()
    if (!teks.isNullOrEmpty()) {
      for (h in hints) {
        when (h) {
          View.AUTOFILL_HINT_USERNAME, View.AUTOFILL_HINT_EMAIL_ADDRESS ->
            if (!hasil.containsKey("pengguna")) hasil["pengguna"] = teks
          View.AUTOFILL_HINT_PASSWORD -> hasil["sandi"] = teks
        }
      }
    }
    for (i in 0 until node.childCount) kumpulNilai(node.getChildAt(i), hasil)
  }

  override fun onSaveRequest(request: SaveRequest, callback: SaveCallback) {
    try {
      val struktur = request.fillContexts.lastOrNull()?.structure
      val hasil = HashMap<String, String>()
      if (struktur != null) {
        for (w in 0 until struktur.windowNodeCount) {
          kumpulNilai(struktur.getWindowNodeAt(w).rootViewNode, hasil)
        }
      }
      val sandi = hasil["sandi"].orEmpty()
      if (sandi.isNotEmpty()) {
        val asal = request.fillContexts.lastOrNull()?.structure?.let { s ->
          var d = ""
          for (w in 0 until s.windowNodeCount) {
            val daftarNode = ArrayList<AssistStructure.ViewNode>()
            fun cari(n: AssistStructure.ViewNode) {
              if (!n.webDomain.isNullOrEmpty()) d = n.webDomain!!
              for (i in 0 until n.childCount) cari(n.getChildAt(i))
            }
            cari(s.getWindowNodeAt(w).rootViewNode)
          }
          d
        }.orEmpty()
        SimpulAutofillStore.taruhSimpanan(hasil["pengguna"].orEmpty(), sandi, asal)
      }
      callback.onSuccess()
    } catch (_: Throwable) {
      callback.onSuccess()
    }
  }
}
