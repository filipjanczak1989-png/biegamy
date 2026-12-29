package run.biegamy.bieg.silnik

// Jedyne miejsce, w którym kod komunikatu staje się zdaniem Wiesława. Bez modelu językowego i bez polecenia przyspieszenia.
object Teksty {
    fun odmiana(n: Long, jeden: String, dwa: String, piec: String) = when {
        n == 1L -> jeden
        n % 10 in 2..4 && n % 100 !in 12..14 -> dwa
        else -> piec
    }
    // Biernik: „przez 1 minutę”, „przez 2 godziny”.
    fun czas(s: Long, biernik: Boolean = false): String {
        val g = s / 3600
        val m = s % 3600 / 60
        val r = s % 60
        return listOfNotNull(
            if (g > 0) "$g ${odmiana(g, if (biernik) "godzinę" else "godzina", "godziny", "godzin")}" else null,
            if (m > 0) "$m ${odmiana(m, if (biernik) "minutę" else "minuta", "minuty", "minut")}" else null,
            if (r > 0 || s == 0L) "$r ${odmiana(r, if (biernik) "sekundę" else "sekunda", "sekundy", "sekund")}" else null,
        ).joinToString(" ")
    }
    fun droga(m: Long): String {
        val km = m / 1000
        val r = m % 1000 / 10 * 10
        return if (km == 0L) "$m ${odmiana(m, "metr", "metry", "metrów")}"
        else if (r == 0L) "$km ${odmiana(km, "kilometr", "kilometry", "kilometrów")}"
        else "$km ${odmiana(km, "kilometr", "kilometry", "kilometrów")} $r metrów"
    }
    private fun rodzaj(r: String?) = when (r) { "rozgrzewka" -> "Rozgrzewka"; "praca" -> "Szybki odcinek"; "przerwa" -> "Przerwa"; "schlodzenie" -> "Schłodzenie"; else -> "Następny odcinek" }
    private fun tempo(s: Long) = "${s / 60}:%02d".format(s % 60)

    fun zdanie(k: Komunikat, s: Stan): String = when (k.kod) {
        "kilometr" -> s.kilometry.firstOrNull { it.nr.toLong() == k.liczba("nr") }.let { x ->
            "Kilometr ${k.liczba("nr")}. ${czas((x?.czasAktywnyMs ?: 0) / 1000)}." + if (x?.szacowany == true) " Część bez sygnału, czas przybliżony." else ""
        }
        "brak-sygnalu" -> "Nie mam sygnału GPS. Czas biegnie dalej."
        "sygnal-wrocil" -> "Sygnał GPS wrócił."
        "za-szybko" -> "Zwolnij trochę. Biegniesz ${tempo(k.liczba("tempo") ?: 0)}, szybciej niż w planie."
        "za-wolno" -> "Biegniesz ${tempo(k.liczba("tempo") ?: 0)}, wolniej niż w planie."
        "w-tempie" -> "Teraz tempo jest zgodne z planem."
        "koniec-odcinka-za" -> k.liczba("metry")?.let { "Do końca odcinka ${droga(it)}." } ?: "Do końca odcinka ${czas(((k.liczba("ms") ?: 0) + 500) / 1000)}."
        "odcinek" -> {
            val o = s.szczegoly?.odcinek?.takeIf { it.nr.toLong() == k.liczba("nr") }
            val ile = o?.zostaloM?.let { ", " + droga(Math.round(it + o.metry)) } ?: o?.zostaloMs?.let { ", " + czas(Math.round((it + o.czasAktywnyMs) / 1000)) } ?: ""
            rodzaj(k.dane?.get("rodzaj") as? String) + ile + "."
        }
        "koniec-planu" -> "Plan zrobiony. Pomiar trwa, dopóki go nie zakończysz."
        "pauza" -> "Pauza."
        "wznowienie" -> "Ruszamy dalej."
        "przerwa" -> "Pomiar nie działał przez ${czas((s.przerwy.lastOrNull()?.ms ?: 0) / 1000, true)}. Ten czas nie wchodzi do tempa."
        "koniec" -> "Koniec. ${droga(((s.metryZmierzone ?: 0.0) + (s.metrySzacowane ?: 0.0)).toLong())}, ${czas((s.czasAktywnyMs ?: 0) / 1000)}."
        else -> throw BladKontraktu("komunikat")
    }
}
