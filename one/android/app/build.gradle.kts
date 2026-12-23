plugins {
    id("com.android.application") version "8.9.2"
    id("org.jetbrains.kotlin.android") version "2.1.20"
}

layout.buildDirectory.set(layout.projectDirectory.dir("build/rc11"))

android {
    namespace = "run.biegamy.one.lab"
    compileSdk = 35
    sourceSets.getByName("main").assets.srcDir(rootProject.file(".cache/pakiet-v11"))
    buildToolsVersion = "35.0.0"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    buildFeatures { buildConfig = true }
    defaultConfig {
        buildConfigField("boolean", "SERWER", "false")
        applicationId = "run.biegamy.one.lab"
        minSdk = 28
        targetSdk = 35
        versionCode = 11
        versionName = "0.11-local"
    }
}

androidComponents {
    beforeVariants(selector().withBuildType("release")) { it.enable = false }
}

kotlin { jvmToolchain(17) }
