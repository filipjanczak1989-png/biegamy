package run.biegamy.bieg.dziennik

import java.io.File
import run.biegamy.bieg.silnik.*

enum class Przywrocony { nowy, byl, uzupelniony, naprawiony, usuniety, inny }

// Zapisy treningów w katalogu aplikacji. Jeden szyfrowany plik na sesję, a po usuniętej sam numer, żeby nie wróciła z kopii ani z synchronizacji.
class Magazyn(val katalog: File, val sejf: Sejf) {
    init { katalog.mkdirs(); dokonczWycofania() }
    private fun obok(sesja: String, co: String): File { require(WZOR.matches(sesja)); return File(katalog, "$sesja.$co") }
    fun plik(sesja: String) = obok(sesja, "zapis")
    fun jest(sesja: String) = !wycofana(sesja) && plik(sesja).exists()
    fun wycofana(sesja: String) = obok(sesja, "wycofana").exists()
    fun lista(): List<String> = katalog.listFiles().orEmpty().filter { it.name.endsWith(".zapis") }.sortedByDescending { it.lastModified() }.map { it.name.removeSuffix(".zapis") }.filterNot(::wycofana)
    fun odczyt(sesja: String): Odczyt { check(!wycofana(sesja)) { "Trening usunięty." }; return odczytajZapis(plik(sesja).readBytes(), sejf) }

    // Znak usunięcia jest na dysku przed skasowaniem zapisu. Od tej chwili treningu nie ma na liście, w kopii ani w wysyłce, nawet gdy proces zginie przed skasowaniem.
    fun wycofaj(sesja: String) {
        obok(sesja, "wycofana").createNewFile()
        utrwalKatalog(katalog)
        plik(sesja).delete()
        utrwalKatalog(katalog)
        check(!plik(sesja).exists()) { "Telefon nie skasował zapisu treningu." }
    }
    // Usunięcie przerwane między znakiem a skasowaniem. Gdy telefon znowu odmówi, próbujemy przy następnym otwarciu.
    private fun dokonczWycofania() {
        val znaki = katalog.list().orEmpty().filter { it.endsWith(".wycofana") }.map { it.removeSuffix(".wycofana") }.filter(WZOR::matches)
        if (znaki.map { listOf("zapis", "zegar", "proba").map { co -> obok(it, co).delete() } }.flatten().any { it }) utrwalKatalog(katalog)
    }
    // Start przerwany między założeniem pliku a pierwszym wpisem. Nic w nim nie ma. Pliku nieczytelnego albo uszkodzonego nie ruszamy.
    fun usunPuste() { for (s in lista()) { val o = runCatching { odczyt(s) }.getOrNull() ?: continue; if (o.zdarzenia.isEmpty() && o.uszkodzony == null && !o.nowsza) plik(s).delete() } }

    // Kopia niczego w telefonie nie pogarsza: zastępuje tylko zapis nieczytelny albo taki, który jest dokładnym początkiem zapisu z kopii.
    fun przywroc(p: Kopia.Pozycja): Przywrocony {
        val nowe = odczytaj(p.dziennik)
        if (nowe.uszkodzony != null || nowe.uciety || nowe.nowsza || nowe.zdarzenia.firstOrNull()?.sesja != p.sesja) throw Kopia.ZlaKopia("Kopia zawiera uszkodzony trening.")
        if (wycofana(p.sesja)) return Przywrocony.usuniety
        val wynik = if (!jest(p.sesja)) Przywrocony.nowy else {
            val stare = runCatching { odczyt(p.sesja) }.getOrNull()
            when {
                stare == null || stare.uszkodzony != null && !stare.nowsza -> Przywrocony.naprawiony
                stare.nowsza -> return Przywrocony.byl
                stare.zdarzenia.size >= nowe.zdarzenia.size -> return if (stare.zdarzenia.subList(0, nowe.zdarzenia.size) == nowe.zdarzenia) Przywrocony.byl else Przywrocony.inny
                stare.zdarzenia == nowe.zdarzenia.subList(0, stare.zdarzenia.size) -> Przywrocony.uzupelniony
                else -> return Przywrocony.inny
            }
        }
        zapiszSesje(plik(p.sesja), nowe.zdarzenia, p.strefa, sejf)
        return wynik
    }
    fun doKopii(sesja: String): Kopia.Pozycja? = runCatching { odczyt(sesja) }.getOrNull()?.takeIf { it.zdarzenia.isNotEmpty() && it.uszkodzony == null && !it.nowsza }?.let { Kopia.Pozycja(sesja, it.naglowek?.strefa ?: "UTC", dziennikJawny(it.zdarzenia)) }
    private companion object { val WZOR = Regex("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}") }
}
