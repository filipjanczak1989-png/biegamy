package run.biegamy.bieg.dziennik

import java.time.Instant
import java.util.Locale
import run.biegamy.bieg.silnik.*

// Trasa jednego treningu jako zwykły GPX. Powstaje tylko z osobnej czynności człowieka i z podsumowaniem nie ma nic wspólnego.
// W pliku są położenia, wysokość i czas. Nie ma właściciela, numeru sesji, telefonu ani planu.
object Trasa {
    private const val PRZERWA_MS = 15_000L
    // null: trening bez końca albo bez dwóch wiarygodnych położeń. Odczyty z pauzy i słabsze niż granica silnika tu nie wchodzą.
    fun gpx(zdarzenia: List<Zdarzenie>): String? {
        val start = zdarzenia.firstOrNull()?.tresc as? Start ?: return null
        if (zdarzenia.last().tresc !is Zakoncz) return null
        val czesci = arrayListOf(ArrayList<Pair<Long, Polozenie>>())
        var pauza = false
        for (e in zdarzenia) when (val x = e.tresc) {
            Pauza -> { pauza = true; czesci.add(ArrayList()) }
            Wznow -> pauza = false
            is Przerwa -> czesci.add(ArrayList())
            is Polozenie -> if (!pauza && x.dokl <= Progi.doklMax) {
                if (czesci.last().lastOrNull()?.let { e.t - it.first > PRZERWA_MS } == true) czesci.add(ArrayList())
                if (czesci.last().lastOrNull()?.first != e.t) czesci.last().add(e.t to x)
            }
            else -> {}
        }
        val dobre = czesci.filter { it.size > 1 }
        if (dobre.isEmpty()) return null
        fun liczba(x: Double, m: Int) = String.format(Locale.ROOT, "%.${m}f", x)
        return buildString {
            append("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<gpx version=\"1.1\" creator=\"BiegaMy Bieg\" xmlns=\"http://www.topografix.com/GPX/1/1\"><trk><type>running</type>")
            for (c in dobre) {
                append("<trkseg>\n")
                for ((t, p) in c) {
                    append("<trkpt lat=\"").append(liczba(p.lat, 7)).append("\" lon=\"").append(liczba(p.lon, 7)).append("\">")
                    p.wys?.let { append("<ele>").append(liczba(it, 1)).append("</ele>") }
                    append("<time>").append(Instant.ofEpochMilli(start.utc + t)).append("</time></trkpt>\n")
                }
                append("</trkseg>")
            }
            append("</trk></gpx>\n")
        }
    }
}
