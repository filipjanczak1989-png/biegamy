import run.biegamy.bieg.dziennik.odczytaj
import run.biegamy.bieg.silnik.*

// Dziennik ze standardowego wejścia, stan i komunikaty na wyjście. Do porównania z wektorami i wzorcem oraz do badania dziennika z telefonu.
// Z argumentem „strumien” czyta wiele dzienników rozdzielonych pustym wierszem i oddaje jeden wynik w wierszu. Bez uruchamiania JVM dla każdego.
fun policz(dane: ByteArray): String {
    val o = odczytaj(dane)
    if (o.nowsza) error("Dziennik zapisała nowsza wersja aplikacji.")
    if (o.uszkodzony != null) error("Dziennik uszkodzony w wierszu ${o.uszkodzony}.")
    val s = Silnik()
    val mowa = o.zdarzenia.flatMap(s::przyjmij)
    val f = Prowadzenie(true)
    val stan = s.stan()
    val w = Koperta.stan(stan)
    return Json.zapisz(linkedMapOf("stan" to w, "komunikaty" to if (stan.stan == StanSesji.wycofana) emptyList() else mowa.map { it.kod },
        "szczegoly" to (w["szczegoly"] as? Map<*, *>)?.let { it + mapOf("komunikaty" to mowa.map(Koperta::komunikat)) }, "wypowiedziane" to mowa.filter(f::wolno).map { listOf(it.t, it.kod) }))
}
private fun wypisz(s: String) = System.out.write(s.toByteArray())
fun main(arg: Array<String>) {
    if (arg.firstOrNull() != "strumien") { wypisz(policz(System.`in`.readBytes())); return System.out.flush() }
    val b = StringBuilder()
    for (w in System.`in`.bufferedReader().lineSequence()) if (w.isNotEmpty()) b.append(w).append('\n') else if (b.isNotEmpty()) { wypisz(policz(b.toString().toByteArray()) + "\n"); b.clear() }
    if (b.isNotEmpty()) wypisz(policz(b.toString().toByteArray()) + "\n")
    System.out.flush()
}
