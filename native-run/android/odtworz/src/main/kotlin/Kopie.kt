import java.io.File
import java.time.ZoneId
import run.biegamy.bieg.dziennik.*

// Kopie na komputerze. Hasło podaje się w zmiennej BIEGAMY_HASLO, żeby nie zostało w historii poleceń.
//   java -cp … KopieKt zloz <katalog z plikami .dziennik> <kopia.biegamy>    dzienniki wyjęte z bazy 3 (adb run-as) stają się kopią, którą wczyta nowsza aplikacja
//   java -cp … KopieKt rozloz <kopia.biegamy> <katalog>                      jawne dzienniki do badania. Zawierają trasę
fun main(a: Array<String>) {
    val haslo = checkNotNull(System.getenv("BIEGAMY_HASLO")) { "Ustaw hasło w zmiennej BIEGAMY_HASLO." }.toCharArray()
    when (a[0]) {
        "zloz" -> {
            val l = File(a[1]).listFiles().orEmpty().filter { it.name.endsWith(".dziennik") }.sorted().map { p -> val o = odczytaj(p.readBytes()); check(o.uszkodzony == null && o.zdarzenia.isNotEmpty()) { "Uszkodzony: ${p.name}" }; Kopia.Pozycja(o.zdarzenia[0].sesja, ZoneId.systemDefault().id, dziennikJawny(o.zdarzenia)) }
            File(a[2]).outputStream().use { println("Treningów w kopii: ${Kopia.zapisz(it, haslo, l.asSequence())}") }
        }
        "rozloz" -> { File(a[2]).mkdirs(); println("Treningów w kopii: " + File(a[1]).inputStream().buffered().use { Kopia.czytaj(it, haslo) { p -> File(a[2], "${p.sesja}.dziennik").writeBytes(p.dziennik) } }) }
        else -> error("zloz albo rozloz")
    }
}
