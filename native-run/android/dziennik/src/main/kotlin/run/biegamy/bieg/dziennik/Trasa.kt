package run.biegamy.bieg.dziennik

import run.biegamy.bieg.silnik.*

// Jeden plik treningu: podsumowanie i, tylko gdy człowiek wybierze „Z trasą”, próbki do mapy, wykresów i odtwarzania. Nie ma tu właściciela, telefonu ani planu.
// Dystans każdej próbki liczy ten sam silnik co wynik, więc ostatnia próbka ma dystans z podsumowania.
object Trasa {
    private fun zaokr(x: Double, m: Double) = Math.round(x * m) / m
    // null: trening bez końca albo bez dwóch wiarygodnych położeń. Odczyty z pauzy i słabsze niż granica silnika tu nie wchodzą.
    fun slad(zdarzenia: List<Zdarzenie>): Map<String, Any?>? {
        if (zdarzenia.firstOrNull()?.tresc !is Start || zdarzenia.last().tresc !is Zakoncz) return null
        val silnik = Silnik()
        fun metry() = silnik.stan().let { (it.metryZmierzone ?: 0.0) + (it.metrySzacowane ?: 0.0) }
        val probki = ArrayList<List<Any?>>()
        val przerwy = ArrayList<List<Any?>>()
        val okrazenia = ArrayList<List<Any?>>()
        var pauzaOd: Double? = null
        var okrOd = 0.0
        var punktow = 0
        for (e in zdarzenia) {
            silnik.przyjmij(e)
            val t = zaokr(e.t / 1000.0, 10.0)
            when (val x = e.tresc) {
                Pauza -> if (pauzaOd == null) pauzaOd = t
                Wznow -> pauzaOd?.let { if (t > it) przerwy.add(listOf(it, t, "pauza")); pauzaOd = null }
                is Przerwa -> przerwy.add(listOf(zaokr(x.od / 1000.0, 10.0), zaokr(x.`do` / 1000.0, 10.0), "przerwa"))
                Okrazenie -> { if (t > okrOd) okrazenia.add(listOf(okrOd, t)); okrOd = t }
                is Polozenie -> if (pauzaOd == null && x.dokl <= Progi.doklMax && (probki.isEmpty() || (probki.last()[0] as Double) < t)) {
                    probki.add(listOf(t, zaokr(metry(), 10.0), zaokr(x.lat, 1e6), zaokr(x.lon, 1e6), x.wys?.let { zaokr(it, 10.0) })); punktow++
                }
                // Koniec w tej samej dziesiątej części sekundy co ostatni odczyt nie dodaje próbki, ale dystans i tak jest z podsumowania.
                is Zakoncz -> if (probki.isEmpty() || (probki.last()[0] as Double) < t) probki.add(listOf(t, zaokr(metry(), 10.0), null, null, null))
                    else probki[probki.size - 1] = probki.last().toMutableList().also { it[1] = zaokr(metry(), 10.0) }
                else -> {}
            }
        }
        if (punktow < 2) return null
        val koniec = probki.last()[0] as Double
        pauzaOd?.let { if (koniec > it) przerwy.add(listOf(it, koniec, "pauza")) }
        if (okrazenia.isNotEmpty() && koniec > okrOd) okrazenia.add(listOf(okrOd, koniec))
        return linkedMapOf("v" to 1, "probki" to probki, "przerwy" to przerwy, "okrazenia" to okrazenia)
    }
    fun plik(p: Podsumowanie, slad: Map<String, Any?>): String = Json.zapisz(linkedMapOf("v" to 1, "typ" to "biegamy-trening", "trening" to p.mapa(), "slad" to slad))
}
