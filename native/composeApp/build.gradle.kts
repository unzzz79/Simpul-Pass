plugins {
    kotlin("multiplatform")
    id("org.jetbrains.compose")
    id("org.jetbrains.kotlin.plugin.compose")
}

kotlin {
    jvmToolchain(21)

    /* Android menyusul setelah jendela desktop terbukti jalan. */
    jvm("desktop")

    sourceSets {
        val commonMain by getting {
            dependencies {
                implementation(compose.runtime)
                implementation(compose.foundation)
                implementation(compose.material3)
                implementation(compose.materialIconsExtended)
                implementation(compose.ui)
            }
        }
        val desktopMain by getting {
            dependencies {
                implementation(compose.desktop.currentOs)
                /* JNA: dipakai binding UniFFI untuk memanggil vault_bridge.dll */
                implementation("net.java.dev.jna:jna:5.14.0")
            }
        }
    }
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
                /* ikon dipakai kalau berkasnya ada; kalau tidak, bawaan Java */
                iconFile.set(project.file("ikon/simpul.ico"))
            }
        }
    }
}