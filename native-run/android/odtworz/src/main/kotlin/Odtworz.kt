import run.biegamy.bieg.dziennik.odczytaj
import run.biegamy.bieg.silnik.*

// Dziennik ze standardowego wejścia, stan i komunikaty na wyjście. Do porównania z wektorami kontraktu i do badania dziennika z telefonu.
fun main() {
    val o = odczytaj(System.`in`.readBytes())
    val s = Silnik()
    val mowa = o.zdarzenia.flatMap(s::przyjmij)
    System.err.println("zdarzeń ${o.zdarzenia.size}, ucięty ${o.uciety}, uszkodzony ${o.uszkodzony}")
    print(Json.zapisz(linkedMapOf("stan" to Koperta.stan(s.stan()), "komunikaty" to mowa.map { it.kod })))
}
