package run.biegamy.bieg.lab

import android.content.Context
import android.provider.Settings
import java.io.File
import java.util.UUID
import run.biegamy.bieg.dziennik.*
import run.biegamy.bieg.silnik.*

// Pliki sesji w prywatnym katalogu aplikacji. Obok dziennika leży zegar: początek sesji w czasie monotonicznym i uruchomienie telefonu.
class Sesje(private val k: Context) {
    private val katalog = File(k.filesDir, "sesje").apply { mkdirs() }
    private val pref = k.getSharedPreferences("bieg", Context.MODE_PRIVATE)

    fun plik(sesja: String): File { require(WZOR.matches(sesja)); return File(katalog, "$sesja.dziennik") }
    private fun zegar(sesja: String): File { require(WZOR.matches(sesja)); return File(katalog, "$sesja.zegar") }

    // W laboratorium nie ma konta One. Losowy, lokalny właściciel; konto podłączy host po decyzji (kontrakt, punkt 4).
    fun wlasciciel(): String = pref.getString("wlasciciel", null) ?: ("lokalny-" + UUID.randomUUID()).also { pref.edit().putString("wlasciciel", it).commit() }
    fun uruchomienie(): String = "b" + Settings.Global.getInt(k.contentResolver, Settings.Global.BOOT_COUNT, 0)

    fun zapiszZegar(sesja: String, poczatek: Long) {
        val nowy = File(katalog, "$sesja.zegar.nowy")
        nowy.outputStream().use { it.write("$poczatek ${uruchomienie()}".toByteArray()); it.fd.sync() }
        check(nowy.renameTo(zegar(sesja)))
    }
    // Początek w czasie monotonicznym, jeśli telefon nie był od tamtej pory uruchamiany ponownie.
    fun poczatek(sesja: String): Long? = runCatching { zegar(sesja).readText().split(' ') }.getOrNull()?.takeIf { it.size == 2 && it[1] == uruchomienie() }?.get(0)?.toLongOrNull()

    fun odczyt(sesja: String): Odczyt = odczytaj(plik(sesja).readBytes())
    // Prowadzenie głosem włącza człowiek. Ustawienie zostaje na następny trening.
    var glos: Boolean
        get() = pref.getBoolean("glos", false)
        set(x) { pref.edit().putBoolean("glos", x).apply() }

    // Bateria i liczba wypowiedzianych komunikatów. Tylko do karty próby, nie są częścią treningu.
    private fun proba(sesja: String): File { require(WZOR.matches(sesja)); return File(katalog, "$sesja.proba") }
    fun zapiszProbe(sesja: String, dane: Map<String, Any?>) { runCatching { proba(sesja).writeText(Json.zapisz(probaMapa(sesja) + dane)) } }
    private fun probaMapa(sesja: String): Map<String, Any?> = runCatching { Json.czytaj(proba(sesja).readText()) as Map<*, *> }.getOrNull()?.entries?.associate { it.key as String to it.value } ?: emptyMap()

    fun lista(): List<String> = katalog.listFiles().orEmpty().filter { it.name.endsWith(".dziennik") }.sortedByDescending { it.lastModified() }.map { it.name.removeSuffix(".dziennik") }
    // Zakończone dzienniki już się nie zmienią, więc czytamy je raz. Ekran pyta co sekundę, a godzina biegu to kilkaset kilobajtów.
    fun przerwana(aktywna: String?): String? = lista().firstOrNull { s ->
        if (s == aktywna || s in zamkniete) return@firstOrNull false
        val o = odczyt(s)
        val x = o.zdarzenia.lastOrNull()?.tresc
        val czeka = o.uszkodzony == null && !o.nowsza && x != null && x !is Zakoncz && x !is Wycofaj
        if (!czeka) zamkniete += s
        czeka
    }

    private fun nazwa(o: Odczyt, sesja: String, aktywna: String?, stan: Stan?) = when {
        o.nowsza -> "nowsza-wersja"
        o.uszkodzony != null || stan == null -> "uszkodzona"
        sesja == aktywna -> stan.stan.name
        o.zdarzenia.last().tresc is Zakoncz -> "zakonczona"
        else -> "przerwana"
    }
    // Cały wynik jednego treningu do podsumowania: policzony od nowa z dziennika, z licznikami próby.
    fun trening(sesja: String): Map<String, Any?> {
        val o = odczyt(sesja)
        val stan = if (o.zdarzenia.isEmpty()) null else Silnik().also { s -> o.zdarzenia.forEach(s::przyjmij) }.stan()
        val start = o.zdarzenia.firstOrNull()?.tresc as? Start
        return linkedMapOf("zapis" to nazwa(o, sesja, null, stan), "utc" to start?.utc, "rodzaj" to start?.rodzaj, "stan" to stan?.let(Koperta::stan), "proba" to liczniki(o.zdarzenia) + probaMapa(sesja))
    }

    // Zakończony trening się nie zmienia, więc liczymy go raz na życie procesu.
    fun opis(sesja: String, aktywna: String?): Map<String, Any?> = opisy[sesja] ?: nowyOpis(sesja, aktywna).also { if (it["stan"] == "zakonczona") opisy[sesja] = it }
    private fun nowyOpis(sesja: String, aktywna: String?): Map<String, Any?> {
        val o = odczyt(sesja)
        val stan = if (o.zdarzenia.isEmpty()) null else Silnik().also { s -> o.zdarzenia.forEach(s::przyjmij) }.stan()
        val start = o.zdarzenia.firstOrNull()?.tresc as? Start
        return linkedMapOf("sesja" to sesja, "utc" to start?.utc, "rodzaj" to start?.rodzaj, "stan" to nazwa(o, sesja, aktywna, stan),
            "metryZmierzone" to stan?.metryZmierzone, "metrySzacowane" to stan?.metrySzacowane, "czasAktywnyMs" to stan?.czasAktywnyMs, "czasCalkowityMs" to stan?.czasCalkowityMs, "przerw" to stan?.przerwy?.size)
    }

    // Zakończenie przerwanej sesji w miejscu ostatniego zapisu. Czas po nim nie jest doliczany.
    fun zakoncz(sesja: String) {
        val (d, o) = Dziennik.wznow(plik(sesja))
        d.use {
            val start = o.zdarzenia.first().tresc as Start
            val t = o.zdarzenia.last().t
            it.dopisz(sesja, t, Zakoncz(start.utc + t))
        }
    }
    // Trasa znika od razu. Zostaje sam identyfikator, żeby sesja nie wróciła przy synchronizacji.
    fun wycofaj(sesja: String) {
        val p = plik(sesja)
        if (p.exists() && odczyt(sesja).nowsza) throw BladKontraktu("nowsza-wersja")
        check(File(katalog, "$sesja.wycofana").createNewFile() || !p.exists())
        p.delete()
        zegar(sesja).delete()
        proba(sesja).delete()
        opisy.remove(sesja)
        check(!p.exists())
    }
    private companion object {
        val zamkniete: MutableSet<String> = java.util.concurrent.ConcurrentHashMap.newKeySet()
        val opisy = java.util.concurrent.ConcurrentHashMap<String, Map<String, Any?>>()
        val WZOR = Regex("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
    }
}
