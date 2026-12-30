package run.biegamy.bieg.dziennik

import java.io.File
import java.io.FileOutputStream
import java.nio.channels.FileChannel
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.nio.file.StandardOpenOption
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.crypto.Cipher
import javax.crypto.spec.GCMParameterSpec
import javax.crypto.spec.SecretKeySpec
import run.biegamy.bieg.silnik.*

// Szyfrowany zapis sesji. W środku jest niezmieniony dziennik native-run-v1, wiersz po wierszu, więc silnik i kontrakt nic o szyfrze nie wiedzą.
//   plik      „BMZ1 <nagłówek w base64>\n”, potem jeden wiersz base64 na jeden wpis dziennika
//   klucz     losowy, osobny dla każdej sesji. Leży w nagłówku zawinięty przez sejf urządzenia (Android Keystore)
//   wpis      AES-256-GCM, losowa jednorazówka. Podpisane razem z nim: skrót nagłówka i numer wpisu
//             Wpisu nie da się więc podmienić, przestawić, powtórzyć ani przenieść do innej sesji. Ucięcie końca widać tak samo jak w dzienniku jawnym
// Szyfrowanie jednego wpisu nie woła sejfu, więc pomiar nie czeka na układ kluczy telefonu.
class BrakKlucza : IllegalStateException("Telefon nie oddał klucza do tego zapisu.")
interface Sejf {
    fun zawin(klucz: ByteArray, opis: ByteArray): ByteArray
    // Rzuca BrakKlucza, gdy urządzenie nie ma już klucza głównego.
    fun rozwin(zawiniety: ByteArray, opis: ByteArray): ByteArray
}

internal object Aes {
    private val los = SecureRandom()
    fun losowe(n: Int) = ByteArray(n).also(los::nextBytes)
    fun zamknij(klucz: ByteArray, tresc: ByteArray, opis: ByteArray): ByteArray {
        val iv = losowe(12)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.ENCRYPT_MODE, SecretKeySpec(klucz, "AES"), GCMParameterSpec(128, iv))
        c.updateAAD(opis)
        return iv + c.doFinal(tresc)
    }
    fun otworz(klucz: ByteArray, dane: ByteArray, opis: ByteArray): ByteArray {
        require(dane.size > 28)
        val c = Cipher.getInstance("AES/GCM/NoPadding")
        c.init(Cipher.DECRYPT_MODE, SecretKeySpec(klucz, "AES"), GCMParameterSpec(128, dane, 0, 12))
        c.updateAAD(opis)
        return c.doFinal(dane, 12, dane.size - 12)
    }
    fun skrot(b: ByteArray): ByteArray = MessageDigest.getInstance("SHA-256").digest(b)
}

class Naglowek(val sesja: String, val strefa: String, internal val zawiniety: ByteArray, internal val wiersz: ByteArray) {
    private val skrot = Aes.skrot(wiersz)
    internal fun opisWpisu(nr: Long) = skrot + ByteArray(8) { (nr ushr (56 - 8 * it)).toByte() }
    internal companion object {
        const val ZNAK = "BMZ1 "
        fun opisKlucza(sesja: String) = "biegamy-sesja-1|$sesja".toByteArray()
        fun nowy(sesja: String, strefa: String, klucz: ByteArray, sejf: Sejf): Naglowek {
            val z = sejf.zawin(klucz, opisKlucza(sesja))
            val json = Json.zapisz(linkedMapOf("v" to 1, "sesja" to sesja, "strefa" to strefa, "klucz" to Base64.getEncoder().encodeToString(z)))
            return Naglowek(sesja, strefa, z, (ZNAK + Base64.getEncoder().encodeToString(json.toByteArray())).toByteArray())
        }
        fun czytaj(wiersz: ByteArray): Naglowek? = runCatching {
            val m = Json.czytaj(String(Base64.getDecoder().decode(String(wiersz, Charsets.US_ASCII).removePrefix(ZNAK)))) as Map<*, *>
            require(m["v"] == 1L)
            Naglowek(m["sesja"] as String, m["strefa"] as String, Base64.getDecoder().decode(m["klucz"] as String), wiersz)
        }.getOrNull()
    }
}

fun szyfrowany(dane: ByteArray) = dane.size >= Naglowek.ZNAK.length && String(dane, 0, Naglowek.ZNAK.length, Charsets.US_ASCII) == Naglowek.ZNAK

// Odczyt dowolnego zapisu: szyfrowanego albo jawnego z bazy 3. Reguły ucięcia, uszkodzenia i nowszej wersji są te same.
fun odczytajZapis(dane: ByteArray, sejf: Sejf?): Odczyt {
    if (!szyfrowany(dane)) return odczytaj(dane)
    val lf = '\n'.code.toByte()
    val granice = ArrayList<Int>()
    for (i in dane.indices) if (dane[i] == lf) granice += i
    if (granice.isEmpty()) return Odczyt(emptyList(), true, null, 0)
    val n = Naglowek.czytaj(dane.copyOf(granice[0])) ?: return Odczyt(emptyList(), false, 1, 0)
    val klucz = (sejf ?: throw BrakKlucza()).rozwin(n.zawiniety, Naglowek.opisKlucza(n.sesja))
    val jawne = java.io.ByteArrayOutputStream(dane.size)
    var zly = false
    var dobrych = 0
    for (i in 1 until granice.size) {
        val w = runCatching { Aes.otworz(klucz, Base64.getDecoder().decode(dane.copyOfRange(granice[i - 1] + 1, granice[i])), n.opisWpisu(i.toLong())) }.getOrNull()
        if (w == null) { zly = true; break }
        jawne.write(w); jawne.write('\n'.code)
        dobrych++
    }
    val o = odczytaj(jawne.toByteArray())
    val ucietyOgon = granice.last() != dane.size - 1
    val inna = o.zdarzenia.firstOrNull()?.let { it.sesja != n.sesja } == true
    val uszkodzony = if (inna) 1 else o.uszkodzony ?: if (zly) dobrych + 1 else null
    return Odczyt(if (inna) emptyList() else o.zdarzenia, uszkodzony == null && ucietyOgon, uszkodzony, granice[minOf(o.zdarzenia.size, dobrych)] + 1L, o.nowsza, n, klucz)
}

// Wpis katalogu też musi trafić na dysk. Bez tego po nagłej utracie zasilania nowy plik potrafi zniknąć w całości.
fun utrwalKatalog(katalog: File) { runCatching { FileChannel.open(katalog.toPath(), StandardOpenOption.READ).use { it.force(true) } } }

// Mały plik stanu zapisany w całości albo wcale.
fun zapiszCaly(plik: File, tresc: ByteArray) {
    val nowy = File(plik.parentFile, plik.name + ".nowy")
    FileOutputStream(nowy).use { it.write(tresc); it.fd.sync() }
    Files.move(nowy.toPath(), plik.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
    utrwalKatalog(plik.parentFile)
}

// Jawny zapis z bazy 3 zamienia się w szyfrowany dopiero wtedy, gdy odczyt nowego pliku z dysku daje bajt w bajt ten sam dziennik.
// Przerwane w dowolnym miejscu zostawia stary plik. Uszkodzonego i nowszego nie ruszamy.
fun zaszyfruj(jawny: File, cel: File, sejf: Sejf, strefa: String): Boolean {
    val dane = jawny.readBytes()
    val o = odczytaj(dane)
    if (o.uszkodzony != null || o.nowsza || o.zdarzenia.isEmpty()) return false
    val klucz = Aes.losowe(32)
    val n = Naglowek.nowy(o.zdarzenia.first().sesja, strefa, klucz, sejf)
    val b = java.io.ByteArrayOutputStream(dane.size * 2)
    b.write(n.wiersz); b.write('\n'.code)
    for (e in o.zdarzenia) { b.write(szyfrujWpis(n, klucz, e)) }
    zapiszCaly(cel, b.toByteArray())
    val po = odczytajZapis(cel.readBytes(), sejf)
    if (po.uszkodzony != null || po.uciety || po.zdarzenia != o.zdarzenia) { cel.delete(); return false }
    jawny.delete()
    utrwalKatalog(jawny.parentFile)
    return true
}
internal fun szyfrujWpis(n: Naglowek, klucz: ByteArray, e: Zdarzenie): ByteArray {
    val w = wiersz(e)
    return Base64.getEncoder().encode(Aes.zamknij(klucz, w.copyOf(w.size - 1), n.opisWpisu(e.nr))) + '\n'.code.toByte()
}
fun dziennikJawny(l: List<Zdarzenie>): ByteArray { val b = java.io.ByteArrayOutputStream(); l.forEach { b.write(wiersz(it)) }; return b.toByteArray() }
