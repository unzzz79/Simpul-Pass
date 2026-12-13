package id.simpul.app

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import id.simpul.app.data.PenyimpananAndroid

/**
 * Titik masuk Android.
 *
 * `enableEdgeToEdge()` membuat aplikasi menggambar sampai tepi layar; ruang
 * untuk bar notifikasi dan bar gestur disisakan oleh `WindowInsets` di
 * composable, bukan oleh Activity. Itu sebabnya di ponsel susunannya tetap
 * rapi meski layarnya penuh.
 */
class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        PenyimpananAndroid.siapkan(filesDir)
        setContent { App() }
    }
}