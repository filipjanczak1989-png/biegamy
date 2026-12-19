plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "pl.biegamy.proba"
    sourceSets.getByName("main").assets.srcDir(layout.buildDirectory.dir("generated/silnik"))
    compileSdk = 35
    defaultConfig {
        applicationId = "pl.biegamy.proba"
        minSdk = 33
        targetSdk = 35
        versionCode = 1
        versionName = "0.1-proba"
    }
}

val silnik by tasks.registering(Exec::class) {
    workingDir(rootDir)
    commandLine("node", "buduj.cjs")
}
tasks.named("preBuild").configure { dependsOn(silnik) }
