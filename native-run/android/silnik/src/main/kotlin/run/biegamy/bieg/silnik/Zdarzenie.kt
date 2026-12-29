package run.biegamy.bieg.silnik

// Zdarzenia native-run-v1. Kształt i znaczenie: native-run/kontrakt/native-run-v1.md, wzorzec sprawdzania: zdarzenia.mjs.
// Ten moduł nie zna Androida, plików, sieci ani zegara.
class BladKontraktu(val powod: String) : IllegalArgumentException("native-run: $powod")

internal fun wymagaj(warunek: Boolean, powod: String) { if (!warunek) throw BladKontraktu(powod) }

data class Odcinek(val rodzaj: String, val metry: Int?, val sekundy: Int?, val tempo: IntRange?) {
    init {
        wymagaj(rodzaj in RODZAJE && (metry == null) != (sekundy == null), "odcinek")
        wymagaj(metry == null || metry in 10..500_000, "odcinek")
        wymagaj(sekundy == null || sekundy in 5..172_800, "odcinek")
        wymagaj(tempo == null || tempo.first in 120..1800 && tempo.last in tempo.first..1800, "tempo")
    }
    companion object { val RODZAJE = setOf("rozgrzewka", "praca", "przerwa", "bieg", "schlodzenie") }
}

data class Plan(val id: String, val wersja: Int, val odcinki: List<Odcinek>) {
    init { wymagaj(ID.matches(id) && wersja in 1..1_000_000_000 && odcinki.size in 1..200, "plan") }
}

internal val ID = Regex("[A-Za-z0-9_-]{1,64}")
private val UUID = Regex("[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}")
private const val UTC_OD = 1_577_836_800_000L
private const val UTC_DO = 4_102_444_800_000L
const val T_MAX = 366L * 86_400_000L

sealed interface Tresc { val typ: String }
data class Start(val utc: Long, val wlasciciel: String, val uruchomienie: String, val rodzaj: String, val plan: Plan?, val aplikacja: String) : Tresc { override val typ get() = "start" }
data class Polozenie(val lat: Double, val lon: Double, val dokl: Double, val wys: Double? = null, val wysDokl: Double? = null, val predkosc: Double? = null) : Tresc { override val typ get() = "polozenie" }
data object Takt : Tresc { override val typ get() = "takt" }
data object Pauza : Tresc { override val typ get() = "pauza" }
data object Wznow : Tresc { override val typ get() = "wznow" }
data object Okrazenie : Tresc { override val typ get() = "okrazenie" }
data class Przerwa(val od: Long, val `do`: Long, val powod: String, val zegar: String) : Tresc { override val typ get() = "przerwa" }
data class Zakoncz(val utc: Long) : Tresc { override val typ get() = "zakoncz" }
data class Wycofaj(val utc: Long) : Tresc { override val typ get() = "wycofaj" }

data class Zdarzenie(val sesja: String, val nr: Long, val t: Long, val tresc: Tresc)

private fun wZakresie(x: Double?, od: Double, `do`: Double) = x == null || x.isFinite() && x >= od && x <= `do`

fun sprawdzZdarzenie(e: Zdarzenie, poprzednie: Zdarzenie?): Zdarzenie {
    val x = e.tresc
    wymagaj(UUID.matches(e.sesja) && e.nr in 1..1_000_000_000L && e.t in 0..T_MAX, "koperta")
    if (poprzednie == null) wymagaj(x is Start && e.nr == 1L && e.t == 0L, "poczatek")
    else {
        wymagaj(x !is Start && e.sesja == poprzednie.sesja && e.nr == poprzednie.nr + 1 && e.t >= poprzednie.t, "kolejnosc")
        wymagaj(poprzednie.tresc !is Wycofaj && (poprzednie.tresc !is Zakoncz || x is Wycofaj), "po-koncu")
    }
    fun utc(v: Long) = wymagaj(v in UTC_OD..UTC_DO, x.typ)
    when (x) {
        is Start -> {
            utc(x.utc)
            wymagaj(ID.matches(x.wlasciciel) && ID.matches(x.uruchomienie) && Regex("[\\p{L} -]{2,40}").matches(x.rodzaj) && Regex("[0-9A-Za-z._-]{1,40}").matches(x.aplikacja), "start")
        }
        is Polozenie -> wymagaj(wZakresie(x.lat, -90.0, 90.0) && wZakresie(x.lon, -180.0, 180.0) && wZakresie(x.dokl, 0.0, 10_000.0) &&
            wZakresie(x.wys, -500.0, 9000.0) && wZakresie(x.wysDokl, 0.0, 10_000.0) && wZakresie(x.predkosc, 0.0, 100.0), "polozenie")
        is Przerwa -> wymagaj(x.od == poprzednie?.t && x.`do` == e.t && x.od <= x.`do` && x.powod in setOf("proces", "restart") &&
            x.zegar == (if (x.powod == "restart") "utc" else "monotoniczny"), "przerwa")
        is Zakoncz -> utc(x.utc)
        is Wycofaj -> utc(x.utc)
        else -> {}
    }
    return e
}
