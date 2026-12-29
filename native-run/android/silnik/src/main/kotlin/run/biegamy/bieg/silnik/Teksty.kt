package run.biegamy.bieg.silnik

// Jedyne miejsce, w którym kod komunikatu staje się zdaniem do wypowiedzenia. Bez modelu językowego.
object Teksty {
    fun odmiana(n: Long, jeden: String, dwa: String, piec: String) = when {
        n == 1L -> jeden
        n % 10 in 2..4 && n % 100 !in 12..14 -> dwa
        else -> piec
    }
    fun czas(s: Long): String {
        val g = s / 3600
        val m = s % 3600 / 60
        val r = s % 60
        return listOfNotNull(
            if (g > 0) "$g ${odmiana(g, "godzina", "godziny", "godzin")}" else null,
            if (m > 0) "$m ${odmiana(m, "minuta", "minuty", "minut")}" else null,
            if (r > 0 || s == 0L) "$r ${odmiana(r, "sekunda", "sekundy", "sekund")}" else null,
        ).joinToString(" ")
    }
    fun droga(m: Long): String {
        val km = m / 1000
        val r = m % 1000 / 10
        return if (km == 0L) "$m ${odmiana(m, "metr", "metry", "metrów")}"
        else if (r == 0L) "$km ${odmiana(km, "kilometr", "kilometry", "kilometrów")}"
        else "$km ${odmiana(km, "kilometr", "kilometry", "kilometrów")} ${r * 10} metrów"
    }
    private fun rodzaj(r: String?) = when (r) { "rozgrzewka" -> "Rozgrzewka."; "praca" -> "Odcinek szybki."; "przerwa" -> "Przerwa."; "schlodzenie" -> "Schłodzenie."; else -> "Następny odcinek." }

    fun zdanie(k: Komunikat, s: Stan): String = when (k.kod) {
        "kilometr" -> "Kilometr ${k.dane["nr"]}. ${czas(k.dane["sekundy"] ?: 0)}." + if (s.kilometry.lastOrNull()?.szacowany == true) " Część bez sygnału, czas przybliżony." else ""
        "brak-sygnalu" -> "Nie mam sygnału GPS. Czas biegnie dalej."
        "sygnal-wrocil" -> "Sygnał GPS wrócił."
        "za-szybko" -> "Biegniesz szybciej, niż prosi plan."
        "za-wolno" -> "Biegniesz wolniej, niż prosi plan."
        "w-tempie" -> "Teraz tempo jest zgodne z planem."
        "koniec-odcinka-za" -> k.dane["metry"]?.let { "Do końca odcinka $it ${odmiana(it, "metr", "metry", "metrów")}." } ?: "Do końca odcinka ${czas(k.dane["sekundy"] ?: 0)}."
        "odcinek" -> rodzaj(s.odcinek?.rodzaj)
        "koniec-planu" -> "Plan zrobiony. Pomiar trwa, dopóki go nie zakończysz."
        "pauza" -> "Pauza."
        "wznowienie" -> "Biegniemy dalej."
        "przerwa" -> "Pomiar nie działał przez ${czas(k.dane["sekundy"] ?: 0)}. Ten czas nie wchodzi do tempa."
        "koniec" -> "Koniec. ${droga(k.dane["metry"] ?: 0)}, ${czas(k.dane["sekundy"] ?: 0)}."
        else -> throw BladKontraktu("komunikat")
    }
}
