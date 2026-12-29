package run.biegamy.bieg.silnik

// Filtr bezpieczeństwa przed głosem, według native-run/wzorzec/wieslaw.mjs. Oddaje to, co wolno powiedzieć; powód wstrzymania zostaje w liczniku.
class Prowadzenie(private val celZatwierdzony: Boolean) {
    private val ostatnie = HashMap<String, Long>()
    private var mowione = false
    private var zdrowieOd: Long? = null
    private var samopoczucieOd: Long? = null
    val wstrzymane = LinkedHashMap<String, Int>()

    // Po sygnale zdrowotnym o tempie nie mówimy do końca treningu. Pomiar trwa.
    fun sygnalZdrowotny(t: Long) { if (zdrowieOd == null) zdrowieOd = t }
    fun nietypoweSamopoczucie(t: Long) { if (samopoczucieOd == null) samopoczucieOd = t }

    fun wolno(k: Komunikat): Boolean = (powod(k)?.also { wstrzymane.merge(it, 1, Int::plus) } == null)
    private fun powod(k: Komunikat): String? {
        if (k.kod !in TEMPO) return null
        val poprzednio = ostatnie[k.kod]
        val p = when {
            zdrowieOd?.let { k.t >= it } == true -> "sygnał zdrowotny"
            !celZatwierdzony -> "brak zatwierdzonego celu"
            k.kod == "za-wolno" && samopoczucieOd?.let { k.t >= it } == true -> "nietypowe samopoczucie"
            k.kod == "za-wolno" && k.dane?.get("sygnal") == "ograniczony" -> "niepewny GPS"
            k.kod != "w-tempie" && poprzednio != null && k.t - poprzednio < ODSTEP_TEMPA_MS -> "to samo niedawno"
            k.kod == "w-tempie" && !mowione -> "nie było czego odwoływać"
            else -> null
        }
        if (p == null) { ostatnie[k.kod] = k.t; mowione = k.kod != "w-tempie" }
        return p
    }
    private companion object { val TEMPO = setOf("za-szybko", "za-wolno", "w-tempie"); const val ODSTEP_TEMPA_MS = 60_000L }
}
