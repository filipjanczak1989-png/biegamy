package run.biegamy.bieg.dziennik

import java.io.ByteArrayInputStream
import java.io.DataInputStream
import java.io.DataOutputStream
import java.io.InputStream
import java.io.OutputStream
import java.util.Base64
import javax.crypto.SecretKeyFactory
import javax.crypto.spec.PBEKeySpec
import run.biegamy.bieg.silnik.*

// Kopia wszystkich treningów zaszyfrowana hasłem człowieka. Klucz telefonu ginie razem z odinstalowaną aplikacją, dlatego kopia ma własny.
// Plik: „BMK1”, nagłówek z solą, potem rekordy AES-256-GCM. Każdy zna swój numer, a ostatni mówi, ile ich było, więc ucięta kopia się nie wczyta.
object Kopia {
    const val NAJKROTSZE_HASLO = 10
    private const val ITERACJE = 600_000
    private const val NAJWIEKSZY = 64 * 1024 * 1024
    class ZleHaslo : IllegalArgumentException("Hasło nie pasuje albo plik jest uszkodzony.")
    class ZlaKopia(powod: String) : IllegalArgumentException(powod)
    class Pozycja(val sesja: String, val strefa: String, val dziennik: ByteArray)

    private fun klucz(haslo: CharArray, sol: ByteArray, iteracje: Int): ByteArray {
        val s = PBEKeySpec(haslo, sol, iteracje, 256)
        try { return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(s).encoded } finally { s.clearPassword() }
    }
    private fun opis(naglowek: ByteArray, nr: Int, ostatni: Boolean) = Aes.skrot(naglowek) + "|$nr|$ostatni".toByteArray()

    fun zapisz(wy: OutputStream, haslo: CharArray, pozycje: Sequence<Pozycja>, iteracje: Int = ITERACJE): Int {
        require(haslo.size >= NAJKROTSZE_HASLO) { "Hasło musi mieć co najmniej $NAJKROTSZE_HASLO znaków." }
        val sol = Aes.losowe(16)
        val naglowek = Json.zapisz(linkedMapOf("v" to 1, "kdf" to "PBKDF2-HMAC-SHA256", "iteracje" to iteracje, "sol" to Base64.getEncoder().encodeToString(sol))).toByteArray()
        val k = klucz(haslo, sol, iteracje)
        val d = DataOutputStream(wy)
        d.write("BMK1".toByteArray()); d.writeInt(naglowek.size); d.write(naglowek)
        var nr = 0
        fun rekord(tresc: ByteArray, ostatni: Boolean) { val c = Aes.zamknij(k, tresc, opis(naglowek, nr++, ostatni)); d.writeInt(c.size); d.write(c) }
        for (p in pozycje) rekord(("${p.sesja}\n${p.strefa}\n").toByteArray() + p.dziennik, false)
        val ile = nr
        rekord("$ile".toByteArray(), true)
        d.flush()
        return ile
    }
    // Trening trafia do kazda od razu po odczytaniu, więc duża kopia nie musi się zmieścić w pamięci. Dopiero powrót z funkcji znaczy, że kopia jest cała.
    fun czytaj(we: InputStream, haslo: CharArray, kazda: (Pozycja) -> Unit): Int {
        val d = DataInputStream(we)
        fun blok(naj: Int): ByteArray { val n = d.readInt(); if (n !in 1..naj) throw ZlaKopia("To nie jest kopia treningów BiegaMy."); return ByteArray(n).also(d::readFully) }
        try {
            if (String(ByteArray(4).also(d::readFully), Charsets.US_ASCII) != "BMK1") throw ZlaKopia("To nie jest kopia treningów BiegaMy.")
            val naglowek = blok(1000)
            val m = Json.czytaj(String(naglowek)) as Map<*, *>
            if (m["v"] != 1L) throw ZlaKopia("Tę kopię zapisała nowsza wersja aplikacji. Zaktualizuj ją.")
            val iteracje = (m["iteracje"] as Long).toInt()
            if (m["kdf"] != "PBKDF2-HMAC-SHA256" || iteracje !in 1..5_000_000) throw ZlaKopia("Nieznany rodzaj kopii.")
            val k = klucz(haslo, Base64.getDecoder().decode(m["sol"] as String), iteracje)
            var nr = 0
            while (true) {
                val c = blok(NAJWIEKSZY)
                runCatching { Aes.otworz(k, c, opis(naglowek, nr, true)) }.getOrNull()?.let { if (String(it) != "$nr") throw ZlaKopia("Kopia jest niepełna."); return nr }
                val t = runCatching { Aes.otworz(k, c, opis(naglowek, nr, false)) }.getOrNull() ?: throw ZleHaslo()
                val a = t.indexOf('\n'.code.toByte())
                val b = (a + 1 until t.size).first { t[it] == '\n'.code.toByte() }
                val sesja = String(t, 0, a)
                val dziennik = t.copyOfRange(b + 1, t.size)
                val o = odczytaj(dziennik)
                if (o.uszkodzony != null || o.uciety || o.zdarzenia.firstOrNull()?.sesja != sesja) throw ZlaKopia("Kopia zawiera uszkodzony trening.")
                kazda(Pozycja(sesja, String(t, a + 1, b - a - 1), dziennik))
                nr++
            }
        } catch (e: java.io.EOFException) { throw ZlaKopia("Kopia jest niepełna.") }
    }
    fun czytaj(dane: ByteArray, haslo: CharArray): List<Pozycja> { val l = ArrayList<Pozycja>(); czytaj(ByteArrayInputStream(dane), haslo) { l += it }; return l }
}
