plugins {
    kotlin("multiplatform")
    id("org.jetbrains.compose")
    id("org.jetbrains.kotlin.plugin.compose")
    kotlin("plugin.serialization")
    id("com.android.application")
}

kotlin {
    jvmToolchain(17)

    /* Dua target dari satu kode tampilan. */
    androidTarget()
    jvm("desktop")

    sourceSets {
        val commonMain by getting {
            dependencies {
                implementation(compose.runtime)
                implementation(compose.foundation)
                implementation(compose.material3)
                implementation(compose.materialIconsExtended)
                implementation(compose.ui)
                implementation(compose.components.resources)
                implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.7.3")
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.8.1")
            }
        }
        /* jvmMain: kode JVM yang dipakai desktop dan Android sekaligus */
        val jvmMain by creating {
            dependsOn(commonMain)
            dependencies {
                implementation("org.jetbrains.kotlinx:kotlinx-coroutines-core:1.8.1")
            }
        }
        val androidMain by getting {
            dependsOn(jvmMain)
            dependencies {
                implementation("androidx.activity:activity-compose:1.9.3")
                /* JNA dari AAR: membawa pustaka asli untuk tiap ABI Android */
                implementation("net.java.dev.jna:jna:5.14.0@aar")
            }
        }
        val desktopMain by getting {
            dependsOn(jvmMain)
            dependencies {
                implementation(compose.desktop.currentOs)
                /* JNA: dipakai binding UniFFI untuk memanggil vault_bridge.dll */
                implementation("net.java.dev.jna:jna:5.14.0")
            }
        }
    }
}

android {
    namespace = "id.simpul.app"
    compileSdk = 35

    defaultConfig {
        /* paket berbeda dari versi WebView supaya bisa dipasang berdampingan */
        applicationId = "id.simpul.native"
        minSdk = 24
        targetSdk = 35
        versionCode = 1
        versionName = "0.1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    sourceSets["main"].jniLibs.srcDir("src/androidMain/jniLibs")

    packaging {
        /*
         * Pustaka asli diekstrak ke disk, bukan dibaca dari dalam APK:
         * JNA memerlukan berkas .so yang bisa dibuka sebagai pustaka.
         */
        jniLibs.useLegacyPackaging = true
        resources.excludes += "/META-INF/{AL2.0,LGPL2.1}"
    }
}

/*
 * Uji dijalankan lewat task sendiri, bukan dengan menukar `mainClass`.
 * Menukar mainClass lewat perintah teks pernah membuat paket desktop rilis
 * menunjuk kelas uji, dan aplikasi menolak dibuka ("Failed to launch JVM").
 */
tasks.register<JavaExec>("ujiDesktop") {
    group = "verifikasi"
    description = "Menjalankan kelas uji desktop tanpa mengubah mainClass"

    val kelasUji = (project.findProperty("kelasUji") as String?) ?: "id.simpul.app.UjiSinkronKt"
    mainClass.set(kelasUji)

    val kompilasi = kotlin.targets.getByName("desktop").compilations.getByName("main")
    classpath = files(kompilasi.output.allOutputs, kompilasi.runtimeDependencyFiles)
}

compose.desktop {
    application {
        mainClass = "id.simpul.app.MainKt"

        nativeDistributions {
            targetFormats(
                org.jetbrains.compose.desktop.application.dsl.TargetFormat.Msi,
                org.jetbrains.compose.desktop.application.dsl.TargetFormat.Exe,
            )
            packageName = "SIMPUL"
            packageVersion = "1.0.0"
            description = "SIMPUL — brankas sandi lokal"
            windows {
                menuGroup = "SIMPUL"
                shortcut = true
            }
        }
    }
}