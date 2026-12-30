plugins { id("org.jetbrains.kotlin.jvm"); application }
kotlin { jvmToolchain(17) }
dependencies { implementation(project(":wysylka")) }
application { mainClass.set("OdtworzKt") }
