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
        versionCode = 2
        versionName = "0.2-lab"
    }
    lint { abortOnError = true; checkReleaseBuilds = false; disable += setOf("OldTargetApi", "GradleDependency", "AndroidGradlePluginVersion") }
}

androidComponents { beforeVariants(selector().withBuildType("release")) { it.enable = false } }
kotlin { jvmToolchain(17) }
dependencies { implementation(project(":dziennik")) }
