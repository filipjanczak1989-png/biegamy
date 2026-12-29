import java.io.File
import run.biegamy.bieg.dziennik.*
import run.biegamy.bieg.silnik.*

// Próby dziennika i tekstów bez Androida. Uruchamiane przez budowę i lokalnie: java -cp … SamokontrolaKt
object Samo {
    private var ile = 0
    private var zle = 0
    fun proba(nazwa: String, f: () -> Unit) { ile++; runCatching(f).onSuccess { println("OK  $nazwa") }.onFailure { zle++; println("ŹLE $nazwa: $it") } }
    fun rowne(a: Any?, b: Any?) = check(a == b) { "jest $a, ma być $b" }
    fun rzuca(f: () -> Unit) = check(runCatching(f).isFailure) { "miało zostać odrzucone" }
    fun koniec(): Int { println("${ile - zle}/$ile"); return if (zle > 0) 1 else 0 }
}

fun main() {
    val s = "00000000-0000-4000-8000-0000000000aa"
    val katalog = kotlin.io.path.createTempDirectory("dziennik").toFile()
    fun bieg(nazwa: String): Pair<File, Dziennik> {
        val p = File(katalog, nazwa)
        val d = Dziennik.nowy(p)
        d.dopisz(s, 0, Start(1_798_617_600_000, "lokalny", "b1", "Spacer", Plan("p", 2, listOf(Odcinek("praca", 400, null, 240..260), Odcinek("przerwa", null, 60, null))), "test"))
        for (i in 1..20) d.dopisz(s, i * 1000L, Polozenie(52 + i * 3 / 111_195.0, 17.0, 5.0, 80.0, 3.5, 3.0))
        return p to d
    }
    Samo.proba("dziennik wraca bez zmian") {
        val (p, d) = bieg("a"); d.close()
        val o = odczytaj(p.readBytes())
        Samo.rowne(o.zdarzenia.size, 21); Samo.rowne(o.uszkodzony, null); Samo.rowne(o.uciety, false)
        Samo.rowne(o.zdarzenia.map(::wiersz).reduce(ByteArray::plus).toList(), p.readBytes().toList())
    }
    Samo.proba("ucięcie w każdym bajcie: zostaje cały poprawny początek, a wznowienie dopisuje dalej") {
        val (p, d) = bieg("b"); d.close()
        val dane = p.readBytes()
        val pierwszy = dane.indexOf('\n'.code.toByte()) + 1
        for (n in pierwszy..dane.size) {
            val q = File(katalog, "b-ciecie").apply { writeBytes(dane.copyOf(n)) }
            val calych = dane.take(n).count { it == '\n'.code.toByte() }
            val (w, o) = Dziennik.wznow(q)
            Samo.rowne(o.zdarzenia.size, calych)
            val t = o.zdarzenia.last().t
            w.dopisz(s, t + 5000, Przerwa(t, t + 5000, "proces", "monotoniczny")); w.close()
            val po = odczytaj(q.readBytes())
            Samo.rowne(po.zdarzenia.size, calych + 1); Samo.rowne(po.uciety, false); Samo.rowne(po.uszkodzony, null)
        }
    }
    Samo.proba("zmieniony bajt w środku: odczyt staje, wznowienie odmawia, plik zostaje nietknięty") {
        val (p, d) = bieg("c"); d.close()
        val dane = p.readBytes().also { it[it.size / 2] = (it[it.size / 2].toInt() xor 1).toByte() }
        p.writeBytes(dane)
        check(odczytaj(dane).uszkodzony != null)
        Samo.rzuca { Dziennik.wznow(p) }
        Samo.rowne(p.readBytes().toList(), dane.toList())
    }
    Samo.proba("po końcu nie da się dopisać, a ta sama sesja nie powstaje drugi raz") {
        val (p, d) = bieg("d")
        d.dopisz(s, 21_000, Zakoncz(1_798_617_621_000))
        Samo.rzuca { d.dopisz(s, 22_000, Takt) }
        d.close()
        Samo.rzuca { Dziennik.nowy(p) }
    }
    Samo.proba("cofnięty czas odczytu nie cofa treningu") { val (_, d) = bieg("e"); Samo.rowne(d.dopisz(s, 100, Takt).t, 20_000L); d.close() }
    Samo.proba("obce pole, zła liczba i zagnieżdżenie są odrzucane") {
        val dobry = """{"v":1,"sesja":"$s","nr":2,"t":1,"typ":"takt"}"""
        Koperta.czytaj(dobry)
        for (zly in listOf(dobry.replace("\"typ\"", "\"x\":1,\"typ\""), dobry.replace("\"v\":1", "\"v\":2"), dobry.dropLast(1), "$dobry ", dobry.replace("\"t\":1", "\"t\":1,\"t\":2"), dobry.replace("takt", "eval"), "[".repeat(50))) Samo.rzuca { Koperta.czytaj(zly) }
    }
    Samo.proba("wznowienie z dziennika daje ten sam stan co ciągły pomiar") {
        val (p, d) = bieg("f"); d.close()
        val l = odczytaj(p.readBytes()).zdarzenia
        val a = Silnik().also { x -> l.forEach(x::przyjmij) }.stan()
        val b = Silnik().also { x -> odczytaj(p.readBytes()).zdarzenia.forEach(x::przyjmij) }.stan()
        Samo.rowne(a, b)
    }
    Samo.proba("każdy kod komunikatu ma zdanie, a odmiana jest polska") {
        val st = Silnik().also { x -> odczytaj(File(katalog, "a").readBytes()).zdarzenia.forEach(x::przyjmij) }.stan()
        val dane = mapOf("nr" to 2L, "ms" to 9_600L, "tempo" to 254L, "rodzaj" to "praca")
        for (k in listOf("kilometr", "brak-sygnalu", "sygnal-wrocil", "za-szybko", "za-wolno", "w-tempie", "koniec-odcinka-za", "odcinek", "koniec-planu", "pauza", "wznowienie", "przerwa", "koniec")) check(Teksty.zdanie(Komunikat(0, 0.0, k, dane), st).endsWith("."))
        Samo.rowne(Teksty.zdanie(Komunikat(0, 0.0, "kilometr", mapOf("nr" to 2)), st.copy(kilometry = listOf(Kilometr(2, 322_400, 322_400, 0, 0, false)))), "Kilometr 2. 5 minut 22 sekundy.")
        Samo.rowne(Teksty.zdanie(Komunikat(0, 0.0, "koniec-odcinka-za", mapOf("ms" to 9_600L)), st), "Do końca odcinka 10 sekund.")
        Samo.rowne(Teksty.zdanie(Komunikat(0, 0.0, "przerwa"), st.copy(przerwy = listOf(OpisPrzerwy(0, 61_000, 61_000, "proces", "monotoniczny", null)))), "Pomiar nie działał przez 1 minutę 1 sekundę. Ten czas nie wchodzi do tempa.")
        Samo.rowne(Teksty.zdanie(Komunikat(0, 0.0, "za-szybko", mapOf("tempo" to 185L)), st), "Zwolnij trochę. Biegniesz 3:05, szybciej niż w planie.")
        Samo.rowne(listOf(1L, 60L, 3661L, 7325L).map(Teksty::czas), listOf("1 sekunda", "1 minuta", "1 godzina 1 minuta 1 sekunda", "2 godziny 2 minuty 5 sekund"))
        Samo.rowne(listOf(400L, 1000L, 5200L).map(Teksty::droga), listOf("400 metrów", "1 kilometr", "5 kilometrów 200 metrów"))
    }
    Samo.proba("dziennik z nowszej wersji: rozpoznany, niewznawiany, nieobcięty") {
        val (p, d) = bieg("g"); d.close()
        val j = """{"v":2,"sesja":"$s","nr":22,"t":21000,"typ":"czujnik","tetno":150}""".toByteArray()
        p.appendBytes(suma(j).toByteArray() + " ".toByteArray() + j + "\n".toByteArray())
        val przed = p.readBytes().toList()
        val o = odczytaj(p.readBytes())
        Samo.rowne(listOf(o.nowsza, o.uciety, o.uszkodzony, o.zdarzenia.size), listOf(true, false, null, 21))
        Samo.rzuca { Dziennik.wznow(p) }
        Samo.rowne(p.readBytes().toList(), przed)
    }
    Samo.proba("pełny ostatni wiersz z błędną sumą to uszkodzenie, a nie ucięcie") {
        val (p, d) = bieg("h"); d.close()
        val dane = p.readBytes().also { it[it.size - 3] = (it[it.size - 3].toInt() xor 1).toByte() }
        val o = odczytaj(dane)
        Samo.rowne(listOf(o.uciety, o.uszkodzony, o.zdarzenia.size), listOf(false, 21, 20))
    }
    Samo.proba("liczniki próby: pierwszy odczyt, luka GPS i cisza dziennika osobno, bez pauzy i przerwy") {
        val l = ArrayList<Zdarzenie>()
        fun d(t: Long, x: Tresc) { l += Zdarzenie(s, l.size + 1L, t, x) }
        val p = Polozenie(52.0, 17.0, 5.0)
        d(0, Start(1_798_617_600_000, "a", "b", "Bieg", null, "t")); d(1_000, Takt); d(3_000, p); d(4_000, p); d(9_000, Takt); d(12_000, p); d(13_000, Pauza); d(16_000, Takt); d(17_000, Wznow); d(18_000, p)
        d(58_000, Przerwa(18_000, 58_000, "proces", "monotoniczny")); d(60_000, p); d(66_000, Zakoncz(1_798_617_666_000))
        Samo.rowne(liczniki(l), linkedMapOf<String, Long?>("pierwszyOdczytMs" to 3_000L, "lukaGpsMs" to 8_000L, "ciszaDziennikaMs" to 6_000L, "odczytow" to 5L, "przerw" to 1L, "przerwaMs" to 40_000L))
    }
    Samo.proba("filtr głosu: sygnał zdrowotny ucisza uwagi o tempie, niepewny GPS nie mówi „za wolno”, a kilometr słychać zawsze") {
        fun k(t: Long, kod: String, sygnal: String = "dobry") = Komunikat(t, t.toDouble(), kod, mapOf("tempo" to 300L, "sygnal" to sygnal))
        val f = Prowadzenie(true)
        Samo.rowne(listOf(k(1, "w-tempie"), k(2, "za-wolno", "ograniczony"), k(3, "za-szybko"), k(4, "w-tempie"), k(30_000, "za-szybko"), k(70_000, "za-szybko")).map(f::wolno), listOf(false, false, true, true, false, true))
        f.sygnalZdrowotny(80_000)
        Samo.rowne(listOf(k(200_000, "za-szybko"), k(200_000, "za-wolno"), k(200_000, "kilometr")).map(f::wolno), listOf(false, false, true))
        Samo.rowne(Prowadzenie(false).wolno(k(1, "za-szybko")), false)
    }
    katalog.deleteRecursively()
    kotlin.system.exitProcess(Samo.koniec())
}
