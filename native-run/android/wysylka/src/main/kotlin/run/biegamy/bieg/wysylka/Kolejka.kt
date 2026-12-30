package run.biegamy.bieg.wysylka

import java.io.File
import java.util.Base64
import run.biegamy.bieg.dziennik.Podsumowanie
import run.biegamy.bieg.dziennik.Sejf
import run.biegamy.bieg.dziennik.zapiszCaly
import run.biegamy.bieg.silnik.*

// Kolejka wysyłki podsumowań do One. Kontrakt: native-run/kontrakt/synchro-1.md.
//   zgoda       wysyła człowiek, osobno każdy trening. Zakończenie biegu niczego nie wysyła
//   prawda      dziennik w telefonie. Kolejka go nie zmienia i nie usuwa, także po potwierdzeniu
//   powtórka    zawsze wolno wysłać drugi raz: numer sesji i skrót treści dają w One ten sam wynik
//   człowiek    podobny bieg, inna treść, zła data i inne konto czekają na decyzję. Nic nie rozstrzyga się samo
//   wycofanie   trwa, dopóki One go nie potwierdzi, jeśli trening mógł tam kiedykolwiek dojść
// Stan każdej sesji to mały plik zapisany w całości albo wcale. Przerwanie w dowolnym miejscu kończy się co najwyżej ponowną wysyłką.
enum class StanWysylki { oczekuje, decyzja, potwierdzony, wycofanie, wycofany }
data class Pozycja(val sesja: String, val stan: StanWysylki, val konto: String?, val odcisk: String?, val proby: Int, val nastepna: Long, val powod: String?, val moglDojsc: Boolean)
class Polaczenie(val adres: String, val konto: String, val nazwa: String, internal val klucz: String)
class Odpowiedz(val kod: Int, val tresc: String)
// Rzuca IOException, gdy odpowiedzi nie ma. To znaczy „nie wiadomo”, a nie „nie doszło”.
fun interface Droga { fun wyslij(adres: String, klucz: String?, tresc: String): Odpowiedz }

class Kolejka(private val katalog: File, private val sejf: Sejf, private val droga: Droga, private val zegar: () -> Long, private val los: () -> Double = Math::random) {
    init { katalog.mkdirs() }
    private fun plik(sesja: String): File { require(WZOR.matches(sesja)); return File(katalog, "$sesja.wysylka") }
    private val plikPolaczenia = File(katalog, "polaczenie")

    @Synchronized fun polaczenie(): Polaczenie? = runCatching {
        val m = Json.czytaj(plikPolaczenia.readText()) as Map<*, *>
        Polaczenie(m["adres"] as String, m["konto"] as String, m["nazwa"] as String, String(sejf.rozwin(Base64.getDecoder().decode(m["klucz"] as String), OPIS)))
    }.getOrNull()

    // Kod z One działa raz. Hasła do One aplikacja nie zna i o nie nie pyta.
    @Synchronized fun polacz(adres: String, kod: String, nazwaTelefonu: String): Polaczenie {
        val nazwa = nazwaTelefonu.filter { it.isLetterOrDigit() || it in " ._()+-" }.trim().take(40).ifEmpty { "Telefon" }
        val r = droga.wyslij(adres, null, Json.zapisz(linkedMapOf("v" to 1, "typ" to "polacz", "kod" to kod, "nazwa" to nazwa)))
        if (r.kod != 200) throw BladKontraktu(when (r.kod) { 401 -> "zly-kod"; 429 -> "za-duzo-prob"; 426 -> "starsze-one"; else -> "one-odmowilo" })
        val m = Json.czytaj(r.tresc) as Map<*, *>
        val p = Polaczenie(adres, m["konto"] as String, m["nazwa"] as? String ?: "", m["klucz"] as String)
        require(p.konto.length in 3..80 && p.klucz.length in 20..200)
        zapiszCaly(plikPolaczenia, Json.zapisz(linkedMapOf("v" to 1, "adres" to adres, "konto" to p.konto, "nazwa" to p.nazwa, "klucz" to Base64.getEncoder().encodeToString(sejf.zawin(p.klucz.toByteArray(), OPIS)))).toByteArray())
        return p
    }
    // Rozłączenie działa od razu w telefonie, nawet gdy One nie odpowiada. Treningi i ich stany zostają.
    @Synchronized fun rozlacz() {
        polaczenie()?.let { p -> runCatching { droga.wyslij(p.adres, p.klucz, Json.zapisz(linkedMapOf("v" to 1, "typ" to "odlacz"))) } }
        plikPolaczenia.delete()
    }

    fun stan(sesja: String): Pozycja? = runCatching {
        val m = Json.czytaj(plik(sesja).readText()) as Map<*, *>
        Pozycja(sesja, StanWysylki.valueOf(m["stan"] as String), m["konto"] as String?, m["odcisk"] as String?, (m["proby"] as Long).toInt(), m["nastepna"] as Long, m["powod"] as String?, m["moglDojsc"] as Boolean)
    }.getOrNull()
    private fun zapisz(p: Pozycja) = p.also { zapiszCaly(plik(p.sesja), Json.zapisz(linkedMapOf("v" to 1, "stan" to p.stan, "konto" to p.konto, "odcisk" to p.odcisk, "proby" to p.proby, "nastepna" to p.nastepna, "powod" to p.powod, "moglDojsc" to p.moglDojsc)).toByteArray()) }
    fun lista(): List<Pozycja> = katalog.listFiles().orEmpty().filter { it.name.endsWith(".wysylka") }.mapNotNull { stan(it.name.removeSuffix(".wysylka")) }

    // Człowiek wysyła ten trening na to konto. Konto zapisuje się teraz, więc późniejsza zmiana połączenia nie przeniesie treningu do kogoś innego.
    @Synchronized fun wyslij(t: Podsumowanie): Pozycja {
        val p = polaczenie() ?: throw BladKontraktu("brak-polaczenia")
        val jest = stan(t.sesja)
        if (jest?.stan == StanWysylki.wycofanie || jest?.stan == StanWysylki.wycofany) throw BladKontraktu("wycofany")
        if (jest != null && jest.konto != p.konto && jest.moglDojsc) throw BladKontraktu("inne-konto")
        return zapisz(Pozycja(t.sesja, StanWysylki.oczekuje, p.konto, t.odcisk, 0, 0, null, jest?.moglDojsc ?: false))
    }
    // Zwraca, czy One musi się jeszcze o tym dowiedzieć. Dziennik usuwa wywołujący, zanim kolejka cokolwiek wyśle.
    @Synchronized fun wycofaj(sesja: String): Boolean {
        val jest = stan(sesja)
        val doslal = jest?.moglDojsc == true
        zapisz(Pozycja(sesja, if (doslal) StanWysylki.wycofanie else StanWysylki.wycofany, jest?.konto, null, 0, 0, null, doslal))
        return doslal
    }
    fun wycofana(sesja: String) = stan(sesja)?.stan.let { it == StanWysylki.wycofanie || it == StanWysylki.wycofany }

    // Jedno przejście po kolejce. tresc oddaje podsumowanie policzone z dziennika albo null, gdy go już nie ma. Zwraca chwilę następnej próby.
    @Synchronized fun tura(tresc: (String) -> Podsumowanie?): Long? {
        val p = polaczenie() ?: return null
        val teraz = zegar()
        for (x in lista().filter { it.stan in CZEKA && it.nastepna <= teraz }.sortedBy { it.nastepna }) {
            if (x.konto != p.konto) { if (x.stan == StanWysylki.oczekuje) zapisz(x.copy(stan = StanWysylki.decyzja, powod = "inne-konto")); continue }
            if (!jedna(p, x, tresc)) break
        }
        decyzjeZOne(p, teraz)
        return lista().filter { it.stan in CZEKA && it.konto == p.konto }.minOfOrNull { it.nastepna }
    }
    // false: dalsze próby w tej turze nie mają sensu, bo One nie odpowiada albo nie zna już tego telefonu.
    private fun jedna(p: Polaczenie, x: Pozycja, tresc: (String) -> Podsumowanie?): Boolean {
        val zapytanie = if (x.stan == StanWysylki.wycofanie) linkedMapOf("v" to 1, "typ" to "wycofaj", "konto" to p.konto, "sesja" to x.sesja) else {
            val t = tresc(x.sesja) ?: run { zapisz(x.copy(stan = StanWysylki.decyzja, powod = "brak-zapisu")); return true }
            // Zgoda dotyczyła tamtych liczb. Gdyby nowsza wersja policzyła inne, pytamy jeszcze raz.
            if (t.odcisk != x.odcisk) { zapisz(x.copy(stan = StanWysylki.decyzja, powod = "nowe-liczby")); return true }
            linkedMapOf("v" to 1, "typ" to "wyslij", "konto" to p.konto, "trening" to t.mapa())
        }
        // „Mógł dojść” trafia na dysk przed wysłaniem. Inaczej wycofanie po utraconej odpowiedzi nie wiedziałoby, że jest co wycofać.
        val w = if (x.moglDojsc) x else zapisz(x.copy(moglDojsc = true))
        val r = try { droga.wyslij(p.adres, p.klucz, Json.zapisz(zapytanie)) } catch (_: java.io.IOException) { pozniej(w, "brak-polaczenia-z-one"); return false }
        when (r.kod) {
            200 -> przyjmij(p, w, r.tresc)
            401 -> { zapisz(w.copy(powod = "polacz-ponownie", nastepna = zegar() + H)); return false }
            403 -> zapisz(w.copy(powod = "brak-roli", nastepna = zegar() + 24 * H))
            409 -> zapisz(w.copy(stan = if (w.stan == StanWysylki.wycofanie) w.stan else StanWysylki.decyzja, powod = "inne-konto", nastepna = zegar() + 24 * H))
            426 -> { zapisz(w.copy(powod = "starsze-one", nastepna = zegar() + 24 * H)); return false }
            400, 413 -> zapisz(w.copy(stan = if (w.stan == StanWysylki.wycofanie) w.stan else StanWysylki.decyzja, powod = "odrzucony", nastepna = zegar() + 24 * H))
            else -> { pozniej(w, "one-zajete"); return false }
        }
        return true
    }
    // Potwierdza tylko odpowiedź o tej sesji, tym koncie i tej treści. Każda inna znaczy „nie wiadomo” i kończy się ponowieniem.
    private fun przyjmij(p: Polaczenie, x: Pozycja, tresc: String) {
        val m = runCatching { Json.czytaj(tresc) as Map<*, *> }.getOrNull()
        if (m == null || m["v"] != 1L || m["sesja"] != x.sesja || m["konto"] != p.konto || x.stan == StanWysylki.oczekuje && m["odcisk"] != x.odcisk) return pozniej(x, "dziwna-odpowiedz")
        val nowy = when (m["stan"]) {
            "wycofany" -> x.copy(stan = StanWysylki.wycofany, powod = if (x.stan == StanWysylki.wycofanie) null else "wycofany-w-one")
            "zapisany" -> x.copy(stan = StanWysylki.potwierdzony, powod = null)
            "duplikat" -> x.copy(stan = StanWysylki.potwierdzony, powod = "duplikat")
            "czeka" -> x.copy(stan = StanWysylki.decyzja, powod = "czeka-w-one", nastepna = zegar() + H)
            "inna-tresc", "zla-data" -> x.copy(stan = StanWysylki.decyzja, powod = m["stan"] as String)
            else -> return pozniej(x, "dziwna-odpowiedz")
        }
        // Na wycofanie odpowiedź „zapisany” nie jest potwierdzeniem.
        if (x.stan == StanWysylki.wycofanie && nowy.stan != StanWysylki.wycofany) return pozniej(x, "dziwna-odpowiedz")
        zapisz(nowy.copy(proby = 0))
    }
    // Rozstrzygnięcie zapada w One. Telefon tylko o nie pyta, najwyżej raz na godzinę.
    private fun decyzjeZOne(p: Polaczenie, teraz: Long) {
        val l = lista().filter { it.stan == StanWysylki.decyzja && it.powod == "czeka-w-one" && it.konto == p.konto && it.nastepna <= teraz }.take(100)
        if (l.isEmpty()) return
        val r = try { droga.wyslij(p.adres, p.klucz, Json.zapisz(linkedMapOf("v" to 1, "typ" to "stan", "konto" to p.konto, "sesje" to l.map { it.sesja }))) } catch (_: java.io.IOException) { return }
        val stany = if (r.kod == 200) runCatching { ((Json.czytaj(r.tresc) as Map<*, *>)["sesje"] as List<*>).associate { (it as Map<*, *>)["sesja"] to it["stan"] } }.getOrNull() else null
        for (x in l) zapisz(when (stany?.get(x.sesja)) {
            "zapisany" -> x.copy(stan = StanWysylki.potwierdzony, powod = null)
            "duplikat" -> x.copy(stan = StanWysylki.potwierdzony, powod = "duplikat")
            "wycofany" -> x.copy(stan = StanWysylki.wycofany, powod = "wycofany-w-one")
            else -> x.copy(nastepna = teraz + H)
        })
    }
    private fun pozniej(x: Pozycja, powod: String) {
        val n = minOf(x.proby + 1, 20)
        zapisz(x.copy(proby = n, powod = powod, nastepna = zegar() + (minOf(6.0 * H, 60_000.0 * (1L shl minOf(n - 1, 10))) * (.5 + los() / 2)).toLong()))
    }
    private companion object {
        const val H = 3_600_000L
        val CZEKA = setOf(StanWysylki.oczekuje, StanWysylki.wycofanie)
        val OPIS = "biegamy-polaczenie-1".toByteArray()
        val WZOR = Regex("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
    }
}
