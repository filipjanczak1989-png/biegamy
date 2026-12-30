package run.biegamy.bieg.dziennik

import java.io.File
import java.io.FileOutputStream
import java.util.zip.CRC32
import run.biegamy.bieg.silnik.*

// Dziennik sesji: jeden plik, tylko dopisywanie, suma kontrolna w każdym wierszu. Prawda o treningu jest tutaj, a nie w pamięci usługi.
// uciety: brak końca ostatniego wiersza, czyli zapis przerwany w pół. uszkodzony: pełny wiersz, który się nie zgadza, także ostatni.
// nowsza: poprawny wiersz nowszej wersji. Takiego pliku ta aplikacja nie wznawia, nie obcina i nie usuwa.
class Odczyt(val zdarzenia: List<Zdarzenie>, val uciety: Boolean, val uszkodzony: Int?, val dobrychBajtow: Long, val nowsza: Boolean = false, val naglowek: Naglowek? = null, internal val klucz: ByteArray? = null)

fun suma(json: ByteArray): String = CRC32().apply { update(json) }.value.toString(16).padStart(8, '0')
fun wiersz(e: Zdarzenie): ByteArray { val j = Koperta.zapisz(e).toByteArray(); return suma(j).toByteArray() + ' '.code.toByte() + j + '\n'.code.toByte() }

fun odczytaj(dane: ByteArray): Odczyt {
    val l = ArrayList<Zdarzenie>()
    var od = 0
    var nr = 0
    while (od < dane.size) {
        var k = od
        while (k < dane.size && dane[k] != '\n'.code.toByte()) k++
        if (k == dane.size) return Odczyt(l, true, null, od.toLong())
        nr++
        val json = if (k - od > 9 && dane[od + 8] == ' '.code.toByte()) dane.copyOfRange(od + 9, k) else null
        if (json == null || String(dane, od, 8, Charsets.US_ASCII) != suma(json)) return Odczyt(l, false, nr, od.toLong())
        val tekst = String(json, Charsets.UTF_8)
        if (Koperta.nowsza(tekst)) return Odczyt(l, false, nr, od.toLong(), true)
        val e = runCatching { sprawdzZdarzenie(Koperta.czytaj(tekst), l.lastOrNull()) }.getOrNull() ?: return Odczyt(l, false, nr, od.toLong())
        l += e
        od = k + 1
    }
    return Odczyt(l, false, null, od.toLong())
}

// Otwarty dziennik jednej sesji. Dopisuje jeden wątek usługi. utrwal: decyzja człowieka jest na dysku, zanim ktokolwiek ją potwierdzi.
class Dziennik private constructor(val plik: File, private val wy: FileOutputStream, private var ostatnie: Zdarzenie?, private val naglowek: Naglowek?, private val klucz: ByteArray?) : AutoCloseable {
    private var utrwalonyT = ostatnie?.t ?: 0L
    val ostatni get() = ostatnie

    fun dopisz(sesja: String, t: Long, tresc: Tresc): Zdarzenie {
        val e = sprawdzZdarzenie(Zdarzenie(sesja, (ostatnie?.nr ?: 0) + 1, maxOf(t, ostatnie?.t ?: 0), tresc), ostatnie)
        wy.write(if (naglowek != null) szyfrujWpis(naglowek, klucz!!, e) else wiersz(e))
        ostatnie = e
        if (tresc !is Polozenie && tresc !is Takt || e.t - utrwalonyT >= CO_ILE) { wy.fd.sync(); utrwalonyT = e.t }
        return e
    }

    override fun close() { runCatching { wy.fd.sync() }; wy.close() }

    companion object {
        const val CO_ILE = 5_000L
        fun nowy(plik: File): Dziennik = zaloz(plik, null, null)
        // Nagłówek z zawiniętym kluczem jest na dysku przed pierwszym wpisem: bez niego wszystko po nim byłoby nie do odczytania.
        fun nowy(plik: File, sesja: String, strefa: String, sejf: Sejf): Dziennik { val k = Aes.losowe(32); return zaloz(plik, Naglowek.nowy(sesja, strefa, k, sejf), k) }
        private fun zaloz(plik: File, n: Naglowek?, k: ByteArray?): Dziennik {
            check(plik.createNewFile()) { "Ta sesja już ma dziennik." }
            val wy = FileOutputStream(plik, true)
            if (n != null) { wy.write(n.wiersz + '\n'.code.toByte()); wy.fd.sync() }
            utrwalKatalog(plik.absoluteFile.parentFile)
            return Dziennik(plik, wy, null, n, k)
        }
        // Ucięty ogon znika z pliku dopiero tutaj, przy świadomym wznowieniu. Uszkodzonego w środku pliku nie dotykamy.
        fun wznow(plik: File, sejf: Sejf? = null): Pair<Dziennik, Odczyt> {
            val o = odczytajZapis(plik.readBytes(), sejf)
            check(!o.nowsza) { "Dziennik zapisała nowsza wersja aplikacji." }
            check(o.uszkodzony == null && o.zdarzenia.isNotEmpty()) { "Dziennik jest uszkodzony." }
            val wy = FileOutputStream(plik, true)
            if (o.uciety) { wy.channel.truncate(o.dobrychBajtow); wy.fd.sync() }
            return Dziennik(plik, wy, o.zdarzenia.last(), o.naglowek, o.klucz) to o
        }
    }
}

// Liczniki próby terenowej: bez trasy, daty i identyfikatorów, więc wolno je pokazać i przepisać do karty odbioru.
// ciszaDziennikaMs mówi, czy telefon uśpił pomiar. lukaGpsMs mówi o odbiorniku. To dwie różne usterki.
fun liczniki(l: List<Zdarzenie>): Map<String, Long?> {
    var pierwszy: Long? = null
    var ostatni: Long? = null
    var luka = 0L
    var cisza = 0L
    var odczytow = 0L
    var przerw = 0L
    var przerwaMs = 0L
    var pauza = false
    for ((i, e) in l.withIndex()) {
        if (i > 0 && e.tresc !is Przerwa && e.tresc !is Wycofaj) cisza = maxOf(cisza, e.t - l[i - 1].t)
        when (val x = e.tresc) {
            is Polozenie -> if (!pauza) { odczytow++; if (pierwszy == null) pierwszy = e.t; ostatni?.let { luka = maxOf(luka, e.t - it) }; ostatni = e.t }
            Pauza -> { pauza = true; ostatni = null }
            Wznow -> pauza = false
            is Przerwa -> { przerw++; przerwaMs += x.`do` - x.od; ostatni = null }
            is Zakoncz -> ostatni?.let { luka = maxOf(luka, e.t - it) }
            else -> {}
        }
    }
    return linkedMapOf("pierwszyOdczytMs" to pierwszy, "lukaGpsMs" to if (odczytow > 0) luka else null, "ciszaDziennikaMs" to cisza, "odczytow" to odczytow, "przerw" to przerw, "przerwaMs" to przerwaMs)
}
