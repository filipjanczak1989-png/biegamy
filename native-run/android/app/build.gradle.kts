plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "run.biegamy.bieg.lab"
    compileSdk = 35
    buildToolsVersion = "35.0.0"
    sourceSets.getByName("main").assets.srcDir(rootProject.file("build/zasoby"))
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    // Osobny identyfikator: instaluje się obok BiegaMy One i niczego nie zastępuje.
    defaultConfig {
        applicationId = "run.biegamy.bieg.lab"
        minSdk = 28
        targetSdk = 35
        // Numer rośnie z każdym wydaniem: Android nie wgra starszego na nowsze. Właściwość „kod” służy wyłącznie próbie aktualizacji na emulatorze.
        versionCode = (findProperty("kod") as String? ?: "3").toInt()
        versionName = "0.3-lab"
    }
    buildFeatures { buildConfig = true }
    lint { abortOnError = true; checkReleaseBuilds = false; disable += setOf("OldTargetApi", "GradleDependency", "AndroidGradlePluginVersion") }
}

// Do instalacji idzie „release”, bez podpisu: podpisuje się go poza GitHubem (native-run/podpis). Odmiana „debug” ma podgląd dziennika i służy tylko próbom na emulatorze.
kotlin { jvmToolchain(17) }
dependencies { implementation(project(":dziennik")) }
