import java.io.File
import run.biegamy.bieg.dziennik.*
import run.biegamy.bieg.silnik.*
import run.biegamy.bieg.wysylka.*

// Telefon na próbę, bez Androida: prawdziwa kolejka, prawdziwe pliki, prawdziwe HTTP do serwera One na tym komputerze.
//   java -cp … SynchroKt <katalog> polacz <adres> <kod>
//   java -cp … SynchroKt <katalog> zgoda <sesja…>     człowiek wysyła te treningi
//   java -cp … SynchroKt <katalog> wycofaj <sesja…>   człowiek usuwa te treningi
//   java -cp … SynchroKt <katalog> tury <ile> [zabij po ms]
class SejfProbny(plik: File) : Sejf {
    private val glowny = if (plik.exists()) plik.readBytes() else ByteArray(32).also { java.security.SecureRandom().nextBytes(it); plik.writeBytes(it) }
    private fun c(tryb: Int, iv: ByteArray, opis: ByteArray) = javax.crypto.Cipher.getInstance("AES/GCM/NoPadding").apply { init(tryb, javax.crypto.spec.SecretKeySpec(glowny, "AES"), javax.crypto.spec.GCMParameterSpec(128, iv)); updateAAD(opis) }
    override fun zawin(klucz: ByteArray, opis: ByteArray): ByteArray { val iv = ByteArray(12).also { java.security.SecureRandom().nextBytes(it) }; return iv + c(1, iv, opis).doFinal(klucz) }
    override fun rozwin(zawiniety: ByteArray, opis: ByteArray): ByteArray = try { c(2, zawiniety.copyOf(12), opis).doFinal(zawiniety, 12, zawiniety.size - 12) } catch (_: java.security.GeneralSecurityException) { throw BrakKlucza() }
}
object Synchro {
    fun kolejka(k: File, zegar: () -> Long = System::currentTimeMillis) = Kolejka(File(k, "wysylka"), SejfProbny(File(k, "sejf")), Http(true), zegar) { .5 }
    fun tresc(k: File) = { s: String -> File(k, "$s.dziennik").takeIf { it.exists() }?.let { Podsumowanie.z(odczytaj(it.readBytes()).zdarzenia, "Europe/Warsaw") } }
}
fun main(a: Array<String>) {
    val k = File(a[0])
    // Czas przeskakuje do następnej próby, żeby godzina odstępu nie trwała godziny.
    var skok = 0L
    val q = Synchro.kolejka(k) { System.currentTimeMillis() + skok }
    val tresc = Synchro.tresc(k)
    when (a[1]) {
        "polacz" -> println(q.polacz(a[2], a[3], "Proba JVM").nazwa)
        "zgoda" -> a.drop(2).forEach { q.wyslij(tresc(it)!!) }
        "wycofaj" -> a.drop(2).forEach { File(k, "$it.dziennik").delete(); q.wycofaj(it) }
        "tury" -> {
            a.getOrNull(3)?.toLong()?.let { ms -> Thread { Thread.sleep(ms); Runtime.getRuntime().halt(137) }.start() }
            for (i in 1..a[2].toInt()) { val n = q.tura(tresc) ?: break; skok = maxOf(skok, n - System.currentTimeMillis() + 1) }
            println(Json.zapisz(q.lista().map { linkedMapOf("sesja" to it.sesja, "stan" to it.stan, "powod" to it.powod, "proby" to it.proby) }))
        }
    }
}
