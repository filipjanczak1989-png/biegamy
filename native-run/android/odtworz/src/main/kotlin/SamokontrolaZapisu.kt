import java.io.File
import run.biegamy.bieg.dziennik.*
import run.biegamy.bieg.silnik.*
import run.biegamy.bieg.wysylka.*

// Próby szyfrowanego zapisu, kopii zapasowej i kolejki wysyłki, bez Androida i bez sieci. java -cp … SamokontrolaZapisuKt
private const val S = "00000000-0000-4000-8000-0000000000aa"
private const val LF = '\n'.code.toByte()
fun main() {
    val katalog = kotlin.io.path.createTempDirectory("zapis").toFile()
    var nr = 0
    fun dir() = File(katalog, "k${nr++}").apply { mkdirs() }
    fun sejf(k: File) = SejfProbny(File(k, "sejf"))
    fun wypelnij(d: Dziennik, sesja: String = S, koniec: Boolean = true) {
        d.dopisz(sesja, 0, Start(1_798_617_600_000, "lokalny", "b1", "Spacer", Plan("p", 2, listOf(Odcinek("praca", 400, null, 240..260))), "test"))
        for (i in 1..60) d.dopisz(sesja, i * 1000L, Polozenie(52 + i * 3 / 111_195.0, 17.0, 5.0))
        if (koniec) d.dopisz(sesja, 61_000, Zakoncz(1_798_617_661_000))
        d.close()
    }
    fun bieg(k: File, sejf: Sejf, sesja: String = S, koniec: Boolean = true) = File(k, "$sesja.zapis").also { p -> wypelnij(Dziennik.nowy(p, sesja, "Europe/Warsaw", sejf), sesja, koniec) }

    Samo.proba("szyfrowany zapis: ten sam dziennik co jawny, a w pliku nie widać ani współrzędnych, ani planu, ani właściciela") {
        val k = dir(); val sj = sejf(k); val p = bieg(k, sj); val j = File(k, "jawny"); wypelnij(Dziennik.nowy(j))
        val o = odczytajZapis(p.readBytes(), sj)
        Samo.rowne(dziennikJawny(o.zdarzenia).toList(), j.readBytes().toList())
        Samo.rowne(listOf(o.uciety, o.uszkodzony, o.nowsza, o.naglowek!!.strefa), listOf(false, null, false, "Europe/Warsaw"))
        val odkodowane = String(p.readBytes()).lines().joinToString("\n") { w -> runCatching { String(java.util.Base64.getDecoder().decode(w.removePrefix("BMZ1 ")), Charsets.ISO_8859_1) }.getOrDefault("") } + String(p.readBytes())
        for (x in listOf("52.0", "polozenie", "lokalny", "praca", "17")) check(x == "17" || x !in odkodowane) { "widać $x" }
    }
    Samo.proba("ucięcie szyfrowanego pliku w każdym bajcie: zostaje poprawny początek, wznowienie dopisuje dalej") {
        val k = dir(); val sj = sejf(k); val dane = bieg(k, sj, koniec = false).readBytes()
        val granice = dane.indices.filter { dane[it] == LF }
        for (n in granice[1] + 1..dane.size step 7) {
            val q = File(k, "ciecie").apply { writeBytes(dane.copyOf(n)) }
            val calych = granice.count { it < n } - 1
            val (w, o) = Dziennik.wznow(q, sj)
            Samo.rowne(o.zdarzenia.size, calych); Samo.rowne(o.uciety, dane[n - 1] != LF)
            val t = o.zdarzenia.last().t
            w.dopisz(S, t + 5000, Przerwa(t, t + 5000, "proces", "monotoniczny")); w.close()
            val po = odczytajZapis(q.readBytes(), sj)
            Samo.rowne(listOf(po.zdarzenia.size, po.uciety, po.uszkodzony), listOf(calych + 1, false, null))
        }
    }
    Samo.proba("zmieniony bajt, przestawione, powtórzone, wyjęte i przeniesione z innej sesji wpisy są uszkodzeniem, plik zostaje nietknięty") {
        val k = dir(); val sj = sejf(k); val dane = bieg(k, sj).readBytes(); val inny = bieg(k, sj, S.replace("aa", "bb")).readBytes()
        fun l(b: ByteArray) = String(b).trimEnd('\n').split('\n')
        val a = l(dane); val b = l(inny)
        fun z(x: List<String>) = (x.joinToString("\n") + "\n").toByteArray()
        fun innaStrefa(n: String) = "BMZ1 " + java.util.Base64.getEncoder().encodeToString(String(java.util.Base64.getDecoder().decode(n.removePrefix("BMZ1 "))).replace("Europe/Warsaw", "Asia/Tokyo").toByteArray())
        val znak = if (a[9][20] == 'A') 'B' else 'A'
        val zepsute = listOf(a.toMutableList().also { it[9] = it[9].replaceRange(20, 21, "$znak") } to 9, a.toMutableList().also { val t = it[9]; it[9] = it[10]; it[10] = t } to 9, (a.take(10) + a[9] + a.drop(10)) to 10, (a.take(9) + a.drop(10)) to 9, (a.take(9) + b[9] + a.drop(10)) to 9, (listOf(b[0]) + a.drop(1)) to 1, (listOf(innaStrefa(a[0])) + a.drop(1)) to 1)
        for ((x, gdzie) in zepsute) {
            val p = File(k, "zepsuty").apply { writeBytes(z(x)) }
            val o = odczytajZapis(p.readBytes(), sj)
            Samo.rowne(o.uszkodzony, gdzie); Samo.rowne(o.uciety, false)
            Samo.rzuca { Dziennik.wznow(p, sj) }
            Samo.rowne(p.readBytes().toList(), z(x).toList())
        }
    }
    Samo.proba("trzy godziny biegu: szyfrowany zapis czyta się najwyżej kilka razy wolniej niż jawny") {
        val k = dir(); val sj = sejf(k); val l = ArrayList<Zdarzenie>()
        l += Zdarzenie(S, 1, 0, Start(1_798_617_600_000, "lokalny", "b1", "Bieg", null, "test")); for (i in 1..10_800) l += Zdarzenie(S, i + 1L, i * 1000L, Polozenie(52 + i * 3 / 111_195.0, 17.0, 5.0))
        zapiszSesje(File(k, "d.zapis"), l, "UTC", sj); val b = File(k, "d.zapis").readBytes(); val j = dziennikJawny(l)
        fun ms(f: () -> Unit): Long { repeat(3) { f() }; val t = System.nanoTime(); f(); return (System.nanoTime() - t) / 1_000_000 }
        val s = ms { check(odczytajZapis(b, sj).zdarzenia.size == 10_801) }; val z = ms { odczytaj(j) }
        println("    ${b.size / 1024} KB, $s ms zamiast $z ms na tym komputerze"); check(s <= 8 * z + 200)
    }
    Samo.proba("obcy telefon albo utracony klucz: jawny brak klucza, nie uszkodzenie, i plik zostaje") {
        val k = dir(); val p = bieg(k, sejf(k)); val przed = p.readBytes().toList()
        for (s in listOf(sejf(dir()), null)) { val e = runCatching { odczytajZapis(p.readBytes(), s) }.exceptionOrNull(); check(e is BrakKlucza) { "$e" } }
        Samo.rowne(p.readBytes().toList(), przed)
    }
    Samo.proba("jednorazówki się nie powtarzają, a dwa takie same biegi dają różne pliki") {
        val k = dir(); val sj = sejf(k); val a = String(bieg(k, sj).readBytes()).trim().split('\n').drop(1); val b = String(bieg(dir(), sj).readBytes()).trim().split('\n').drop(1)
        Samo.rowne((a + b).map { it.take(16) }.toSet().size, a.size + b.size)
    }
    Samo.proba("przywracanie z kopii: brakujący wraca, usunięty nie wraca, lepszy zapis z telefonu zostaje, nieczytelny i krótszy są zastępowane") {
        val k = dir(); val sj = sejf(k); val stary = sejf(dir()); fun id(i: Int) = S.dropLast(1) + i
        fun poz(i: Int, koniec: Boolean = true) = Kopia.Pozycja(id(i), "Europe/Warsaw", dziennikJawny(odczytajZapis(bieg(dir(), sj, id(i), koniec).also { }.readBytes(), sj).zdarzenia))
        val p = File(k, "s").apply { mkdirs() }; val m = Magazyn(p, sj)
        bieg(p, sj, id(2)); bieg(p, sj, id(3), koniec = false); bieg(p, stary, id(4)); m.wycofaj(id(5))
        // Zapis w telefonie jest dłuższy niż w kopii: kopia go nie skróci.
        bieg(p, sj, id(6)); val dlugi = File(p, id(6) + ".zapis").readBytes().toList()
        val w = listOf(poz(1), poz(2), poz(3), poz(4), poz(5), poz(6, koniec = false)).map(m::przywroc)
        Samo.rowne(w, listOf(Przywrocony.nowy, Przywrocony.byl, Przywrocony.uzupelniony, Przywrocony.naprawiony, Przywrocony.usuniety, Przywrocony.byl))
        for (i in listOf(1, 2, 3, 4, 6)) Samo.rowne(m.odczyt(id(i)).zdarzenia.last().tresc is Zakoncz, true)
        check(!m.jest(id(5))); Samo.rowne(File(p, id(6) + ".zapis").readBytes().toList(), dlugi)
        Samo.rowne(listOf(poz(1), poz(4)).map(m::przywroc), listOf(Przywrocony.byl, Przywrocony.byl))
        val obca = poz(7).let { Kopia.Pozycja(it.sesja, it.strefa, it.dziennik.copyOf(it.dziennik.size - 3)) }; Samo.rzuca { m.przywroc(obca) }; check(!m.jest(id(7)))
    }
    Samo.proba("usunięcie przerwane w połowie: treningu nie ma na liście ani w kopii, nie wraca z kopii i znika przy następnym otwarciu") {
        val k = dir(); val sj = sejf(k); val s = File(k, "s"); val inny = S.dropLast(1) + "1"; val m = Magazyn(s, sj)
        bieg(s, sj, inny); val f = bieg(s, sj, S); val poz = m.doKopii(S)!!
        for (co in listOf("proba", "zegar")) File(s, "$S.$co").writeText("x")
        File(s, "$S.wycofana").createNewFile()
        Samo.rowne(m.lista(), listOf(inny)); Samo.rowne(m.jest(S), false); Samo.rowne(m.doKopii(S), null); Samo.rzuca { m.odczyt(S) }; Samo.rowne(m.przywroc(poz), Przywrocony.usuniety); check(f.exists())
        val po = Magazyn(s, sj)
        Samo.rowne(s.list()!!.sorted(), listOf("$inny.zapis", "$S.wycofana").sorted()); Samo.rowne(po.lista(), listOf(inny)); Samo.rowne(po.przywroc(poz), Przywrocony.usuniety)
        // Telefon odmawia skasowania: wycofanie zgłasza błąd, a trening i tak nie wraca na listę.
        val z = S.dropLast(1) + "2"; File(s, "$z.zapis/x").mkdirs(); Samo.rzuca { po.wycofaj(z) }; Samo.rowne(po.lista(), listOf(inny))
    }
    Samo.proba("magazyn: przerwany start bez jednego wpisu znika, a trening z zapisem nigdy") {
        val k = dir(); val sj = sejf(k); val m = Magazyn(File(k, "s"), sj)
        Dziennik.nowy(m.plik(S), S, "UTC", sj).close(); bieg(File(k, "s"), sj, S.dropLast(1) + "1", koniec = false); val bb = S.dropLast(1) + "2"; bieg(File(k, "s"), sejf(dir()), bb); File(k, "s/" + S.dropLast(1) + "3.zapis").writeBytes(ByteArray(50) { 65 } + LF)
        m.usunPuste(); Samo.rowne(m.lista().sorted(), listOf(S.dropLast(1) + "1", bb, S.dropLast(1) + "3"))
    }
    Samo.proba("kopia zapasowa: wraca bajt w bajt, złe hasło, ucięcie w każdym miejscu i zamiana rekordów są odrzucane") {
        val k = dir(); val sj = sejf(k)
        val l = (1..4).map { i -> val s = S.dropLast(1) + i; Kopia.Pozycja(s, "Europe/Warsaw", dziennikJawny(odczytajZapis(bieg(k, sj, s).readBytes(), sj).zdarzenia)) }
        val wy = java.io.ByteArrayOutputStream()
        Samo.rowne(Kopia.zapisz(wy, "bardzo dobre hasło".toCharArray(), l.asSequence(), 1000), 4)
        val b = wy.toByteArray()
        val po = Kopia.czytaj(b, "bardzo dobre hasło".toCharArray())
        Samo.rowne(po.map { it.sesja to it.dziennik.toList() }, l.map { it.sesja to it.dziennik.toList() })
        check(runCatching { Kopia.czytaj(b, "bardzo złe hasło".toCharArray()) }.exceptionOrNull() is Kopia.ZleHaslo)
        for (n in 0 until b.size step 97) Samo.rzuca { Kopia.czytaj(b.copyOf(n), "bardzo dobre hasło".toCharArray()) }
        for (i in 120 until b.size step 211) Samo.rzuca { Kopia.czytaj(b.copyOf().also { it[i] = (it[i].toInt() xor 4).toByte() }, "bardzo dobre hasło".toCharArray()) }
        val rek = ArrayList<ByteArray>(); val bb = java.nio.ByteBuffer.wrap(b); var od = 8 + bb.getInt(4); val glowa = b.copyOf(od); while (od < b.size) { val n = 4 + bb.getInt(od); rek += b.copyOfRange(od, od + n); od += n }
        Samo.rowne(rek.size, 5)
        fun zloz(l: List<Int>) = l.fold(glowa) { s, i -> s + rek[i] }
        check(zloz(listOf(0, 1, 2, 3, 4)).contentEquals(b)); for (l2 in listOf(listOf(1, 0, 2, 3, 4), listOf(0, 1, 1, 2, 4), listOf(0, 1, 2, 4), listOf(4), listOf(0, 0, 1, 2, 3, 4), listOf(0, 1, 2, 3))) Samo.rzuca { Kopia.czytaj(zloz(l2), "bardzo dobre hasło".toCharArray()) }
        Samo.rzuca { Kopia.zapisz(java.io.ByteArrayOutputStream(), "krótkie".toCharArray(), l.asSequence()) }
        val pusta = java.io.ByteArrayOutputStream(); Kopia.zapisz(pusta, "bardzo dobre hasło".toCharArray(), emptySequence(), 1000); Samo.rowne(Kopia.czytaj(pusta.toByteArray(), "bardzo dobre hasło".toCharArray()).size, 0)
        check(!String(b, Charsets.ISO_8859_1).contains("polozenie"))
    }
    Samo.proba("podsumowanie: bez końca nie powstaje, brak pomiaru to null, a na liście pól nie ma trasy") {
        val k = dir(); val sj = sejf(k)
        Samo.rowne(Podsumowanie.z(odczytajZapis(bieg(k, sj, koniec = false).readBytes(), sj).zdarzenia, "UTC"), null)
        val p = Podsumowanie.z(odczytajZapis(bieg(dir(), sj).readBytes(), sj).zdarzenia, "Europe/Warsaw")!!
        Samo.rowne(listOf(p.czas, p.aktywny, p.metry in 172..180, p.szacowaneM), listOf(61L, 61L, true, 0L))
        check(p.plik().let { "lat" !in it && "52." !in it && "lokalny" !in it && "plan" !in it })
        val st = File(dir(), "stoi"); Dziennik.nowy(st).use { it.dopisz(S, 0, Start(1_798_617_600_000, "a", "b", "Bieg", null, "t")); for (i in 1..90) it.dopisz(S, i * 1000L, Polozenie(52.0, 17.0, 5.0)); it.dopisz(S, 91_000, Zakoncz(1_798_617_691_000)) }
        Samo.rowne(Podsumowanie.z(odczytaj(st.readBytes()).zdarzenia, "UTC")!!.let { listOf(it.metry, it.ruch, it.jakosc) }, listOf(0L, null, "brak"))
        val s2 = File(dir(), "x"); Dziennik.nowy(s2).use { it.dopisz(S, 0, Start(1_798_617_600_000, "a", "b", "Bieg", null, "t")); it.dopisz(S, 90_000, Zakoncz(1_798_617_690_000)) }
        Samo.rowne(Podsumowanie.z(odczytaj(s2.readBytes()).zdarzenia, "UTC")!!.let { listOf(it.metry, it.ruch, it.jakosc) }, listOf(0L, null, "brak"))
    }

    Samo.proba("trasa w pliku treningu: tylko z zakończonego treningu, bez pauzy, słabych odczytów, właściciela i planu, a ostatnia próbka ma dystans z podsumowania") {
        val f = File(dir(), "t"); val u = 1_798_617_600_000
        Dziennik.nowy(f).use {
            it.dopisz(S, 0, Start(u, "lokalny-x", "b1", "Bieg", null, "t"))
            for (i in 1..40) it.dopisz(S, i * 1000L, Polozenie(52.0 + i * 2.7e-5, 17.0, 5.0, 80.0))
            it.dopisz(S, 41_000, Polozenie(53.0, 17.0, 45.0)); it.dopisz(S, 42_000, Pauza); it.dopisz(S, 43_000, Polozenie(54.0, 17.0, 5.0)); it.dopisz(S, 50_000, Wznow)
            for (i in 51..90) it.dopisz(S, i * 1000L, Polozenie(52.1 + i * 2.7e-5, 17.0, 5.0))
            Samo.rowne(Trasa.slad(odczytaj(f.readBytes()).zdarzenia), null)
            it.dopisz(S, 91_000, Zakoncz(u + 91_000))
        }
        val l = odczytaj(f.readBytes()).zdarzenia
        val s = Trasa.slad(l)!!; val p = Podsumowanie.z(l, "Europe/Warsaw")!!; val pr = s["probki"] as List<*>; val t = Trasa.plik(p, s)
        Samo.rowne(listOf(pr.size, s["przerwy"]), listOf(81, listOf(listOf(42.0, 50.0, "pauza"))))
        check(Math.abs((pr.last() as List<*>)[1] as Double - p.metry) <= 1.0) { "${pr.last()} wobec ${p.metry}" }
        check(pr.zipWithNext().all { (a, b) -> ((a as List<*>)[0] as Double) < ((b as List<*>)[0] as Double) && (a[1] as Double) <= (b[1] as Double) })
        check(pr.all { ((it as List<*>)[2] as Double? ?: 52.0) < 52.5 }) { "odczyt słaby albo z pauzy jest w pliku" }
        check("lokalny" !in t && "plan" !in t && "\"biegamy-trening\"" in t) { t.take(300) }
        // Koniec w tej samej dziesiątej części sekundy co ostatni odczyt: próbka jest jedna i ma dystans z podsumowania.
        val blisko = File(dir(), "blisko"); Dziennik.nowy(blisko).use { it.dopisz(S, 0, Start(u, "a", "b", "Bieg", null, "t")); for (i in 1..40) it.dopisz(S, i * 1000L, Polozenie(52.0 + i * 2.7e-5, 17.0, 5.0, 80.0)); it.dopisz(S, 40_030, Zakoncz(u + 40_030)) }
        val lb = odczytaj(blisko.readBytes()).zdarzenia; val ob = (Trasa.slad(lb)!!["probki"] as List<*>).last() as List<*>
        check(ob[2] != null && Math.abs(ob[1] as Double - Podsumowanie.z(lb, "Europe/Warsaw")!!.metry) <= 1.0) { "$ob wobec ${Podsumowanie.z(lb, "Europe/Warsaw")!!.metry}" }
        val bez = File(dir(), "bez"); Dziennik.nowy(bez).use { it.dopisz(S, 0, Start(u, "a", "b", "Bieg", null, "t")); it.dopisz(S, 9000, Zakoncz(u + 9000)) }
        Samo.rowne(Trasa.slad(odczytaj(bez.readBytes()).zdarzenia), null)
    }

    // Kolejka z One udawanym w pamięci.
    class One { var kod = 200; var padnij = 0; val dostal = ArrayList<Map<*, *>>(); var odpowiedz: ((Map<*, *>) -> Any?)? = null; val stany = HashMap<String, String>(); val konto = "k-ola" }
    fun droga(o: One) = Droga { _, klucz, t ->
        val q = Json.czytaj(t) as Map<*, *>
        o.dostal += q
        if (q["typ"] == "polacz") return@Droga Odpowiedz(if (q["kod"] == "DOBRY") 200 else 401, Json.zapisz(linkedMapOf("v" to 1, "klucz" to "k".repeat(43), "konto" to o.konto, "nazwa" to "Ola")))
        check(klucz == "k".repeat(43))
        if (o.padnij == 1) { o.padnij = 0; throw java.io.IOException("brak sieci") }
        if (o.kod != 200) return@Droga Odpowiedz(o.kod, "")
        val sesja = (q["trening"] as Map<*, *>?)?.get("sesja") as String? ?: q["sesja"] as String?
        val r = o.odpowiedz?.invoke(q) ?: when (q["typ"]) {
            "wyslij" -> { val st = o.stany.getOrPut(sesja!!) { "zapisany" }; linkedMapOf("v" to 1, "konto" to q["konto"], "sesja" to sesja, "odcisk" to Podsumowanie::class.java.let { odciskMapy(q["trening"] as Map<*, *>) }, "stan" to st) }
            "wycofaj" -> { o.stany[sesja!!] = "wycofany"; linkedMapOf("v" to 1, "konto" to q["konto"], "sesja" to sesja, "stan" to "wycofany") }
            "stan" -> linkedMapOf("v" to 1, "sesje" to (q["sesje"] as List<*>).map { linkedMapOf("sesja" to it, "stan" to (o.stany[it] ?: "nieznany")) })
            else -> linkedMapOf("v" to 1)
        }
        if (o.padnij == 2) { o.padnij = 0; throw java.io.IOException("odpowiedź przepadła") }
        Odpowiedz(200, Json.zapisz(r))
    }
    class Tel(val o: One) { val k = dir(); var teraz = 1_000_000L; val q = Kolejka(File(k, "w"), sejf(k), droga(o), { teraz }) { 1.0 }
        val t = Podsumowanie(S, 1_798_617_600_000, "Europe/Warsaw", "Spacer", 1000, 0, 700, 700, 690, 0, 0, "pełna", "t"); val tresc = { s: String -> t.takeIf { s == S } }
        fun polacz() = apply { q.polacz("https://one.example", "DOBRY", "Galaxy M12 <x>") } ; val stan get() = q.stan(S)!! }
    Samo.proba("połączenie: zły kod odmawia, klucz nie leży w pliku jawnie, rozłączenie działa bez sieci") {
        val x = Tel(One()); check(runCatching { x.q.polacz("https://one.example", "ZLY", "M12") }.exceptionOrNull()?.message == "native-run: zly-kod"); Samo.rowne(x.q.polaczenie(), null)
        x.polacz(); Samo.rowne(x.o.dostal.last()["nazwa"], "Galaxy M12 x")
        check("kkkkkkkk" !in File(x.k, "w/polaczenie").readText()); Samo.rowne(x.q.polaczenie()!!.nazwa, "Ola")
        x.o.padnij = 1; x.q.rozlacz(); Samo.rowne(x.q.polaczenie(), null)
        Samo.rzuca { x.q.wyslij(x.t) }
    }
    Samo.proba("wysyłka, utracona odpowiedź i ponowienie: jeden trening, coraz dłuższe odstępy, potwierdzenie tylko właściwą odpowiedzią") {
        val x = Tel(One()).polacz(); Samo.rowne(x.q.tura(x.tresc), null); Samo.rowne(x.o.dostal.size, 1)
        x.q.wyslij(x.t); x.o.padnij = 2
        val n1 = x.q.tura(x.tresc)!!; Samo.rowne(listOf(x.stan.stan, x.stan.proby, n1 - x.teraz), listOf(StanWysylki.oczekuje, 1, 60_000L))
        Samo.rowne(x.q.tura(x.tresc), n1); Samo.rowne(x.o.dostal.size, 2)
        x.teraz = n1; x.o.kod = 503; val n2 = x.q.tura(x.tresc)!!; Samo.rowne(n2 - x.teraz, 120_000L)
        x.o.kod = 200
        for (zla in listOf<Any?>("tekst", linkedMapOf("v" to 1, "stan" to "zapisany"), linkedMapOf("v" to 1, "konto" to "k-ola", "sesja" to S, "odcisk" to "inny", "stan" to "zapisany"), linkedMapOf("v" to 1, "konto" to "k-ewa", "sesja" to S, "odcisk" to x.t.odcisk, "stan" to "zapisany"), linkedMapOf("v" to 1, "konto" to "k-ola", "sesja" to S, "odcisk" to x.t.odcisk, "stan" to "super"))) {
            x.o.odpowiedz = { zla }; x.teraz = x.stan.nastepna; x.q.tura(x.tresc); Samo.rowne(x.stan.stan, StanWysylki.oczekuje)
        }
        x.o.odpowiedz = null; x.teraz = x.stan.nastepna; Samo.rowne(x.q.tura(x.tresc), null); Samo.rowne(x.stan.stan, StanWysylki.potwierdzony)
        x.o.kod = 500; x.q.wyslij(x.t); val odstepy = (1..30).map { x.q.tura(x.tresc); (x.stan.nastepna - x.teraz).also { x.teraz = x.stan.nastepna } }
        Samo.rowne(odstepy.take(4), listOf(60_000L, 120_000L, 240_000L, 480_000L)); Samo.rowne(odstepy.takeLast(20).toSet(), setOf(6 * 3_600_000L))
    }
    Samo.proba("decyzje: podobny bieg czeka na One i sam się rozstrzyga, inna treść, zła data, inne konto i nowe liczby zatrzymują") {
        val x = Tel(One()).polacz(); x.o.stany[S] = "czeka"; x.q.wyslij(x.t); x.q.tura(x.tresc); Samo.rowne(listOf(x.stan.stan, x.stan.powod), listOf(StanWysylki.decyzja, "czeka-w-one"))
        x.o.stany[S] = "duplikat"; x.q.tura(x.tresc); Samo.rowne(x.stan.stan, StanWysylki.decyzja); x.teraz += 3_600_001; x.q.tura(x.tresc); Samo.rowne(listOf(x.stan.stan, x.stan.powod), listOf(StanWysylki.potwierdzony, "duplikat"))
        for (s in listOf("inna-tresc", "zla-data")) { val y = Tel(One()).polacz(); y.o.stany[S] = s; y.q.wyslij(y.t); y.q.tura(y.tresc); Samo.rowne(y.stan.powod, s); Samo.rowne(y.stan.stan, StanWysylki.decyzja) }
        val z = Tel(One()).polacz(); z.q.wyslij(z.t); z.q.tura({ z.t.copy(metry = 1001) }); Samo.rowne(z.stan.powod, "nowe-liczby"); Samo.rowne(z.o.dostal.size, 1)
        val w = Tel(One()).polacz(); w.q.wyslij(w.t); w.o.padnij = 2; w.q.tura(w.tresc)
        val ewa = Kolejka(File(w.k, "w"), sejf(w.k), Droga { a, b, t -> val q = Json.czytaj(t) as Map<*, *>; if (q["typ"] == "polacz") Odpowiedz(200, Json.zapisz(linkedMapOf("v" to 1, "klucz" to "e".repeat(43), "konto" to "k-ewa", "nazwa" to "Ewa"))) else error("bieg Oli poszedł na konto Ewy $a $b") }, { w.teraz }) { 1.0 }
        ewa.polacz("https://one.example", "X", "tel"); w.teraz += 86_400_000; ewa.tura(w.tresc); Samo.rowne(listOf(w.stan.stan, w.stan.powod), listOf(StanWysylki.decyzja, "inne-konto")); Samo.rzuca { ewa.wyslij(w.t) }
    }
    Samo.proba("wycofanie: przed wysłaniem kończy się w telefonie, po utraconej odpowiedzi trwa do skutku, a ponowna wysyłka jest niemożliwa") {
        val x = Tel(One()).polacz(); x.q.wyslij(x.t); Samo.rowne(x.q.wycofaj(S), false); Samo.rowne(x.stan.stan, StanWysylki.wycofany); x.q.tura(x.tresc); Samo.rowne(x.o.dostal.size, 1)
        val y = Tel(One()).polacz(); y.q.wyslij(y.t); y.o.padnij = 2; y.q.tura(y.tresc); Samo.rowne(y.o.stany[S], "zapisany"); Samo.rowne(y.q.wycofaj(S), true)
        y.o.padnij = 1; y.q.tura { null }; Samo.rowne(y.stan.stan, StanWysylki.wycofanie)
        y.o.odpowiedz = { q -> linkedMapOf("v" to 1, "konto" to q["konto"], "sesja" to S, "stan" to "zapisany") }; y.teraz = y.stan.nastepna; y.q.tura { null }; Samo.rowne(y.stan.stan, StanWysylki.wycofanie)
        y.o.odpowiedz = null; y.teraz = y.stan.nastepna; y.q.tura { null }; Samo.rowne(listOf(y.stan.stan, y.o.stany[S]), listOf(StanWysylki.wycofany, "wycofany"))
        Samo.rzuca { y.q.wyslij(y.t) }
    }
    Samo.proba("odłączony telefon, brak roli i starsze One: nic nie ginie, próby wracają") {
        for ((kod, powod) in listOf(401 to "polacz-ponownie", 403 to "brak-roli", 426 to "starsze-one")) { val x = Tel(One()).polacz(); x.q.wyslij(x.t); x.o.kod = kod; x.q.tura(x.tresc); Samo.rowne(listOf(x.stan.stan, x.stan.powod), listOf(StanWysylki.oczekuje, powod)); x.o.kod = 200; x.teraz = x.stan.nastepna; x.q.tura(x.tresc); Samo.rowne(x.stan.stan, StanWysylki.potwierdzony) }
    }
    Samo.proba("adres: tylko https, bez ścieżki, haseł i zapytań; w laboratorium ten komputer") {
        val h = Http(); Samo.rowne(h.sprawdzAdres(" https://one.biegamy.run/ "), "https://one.biegamy.run")
        for (a in listOf("http://one.biegamy.run", "https://a:b@one.pl", "https://one.pl/x", "https://one.pl?x=1", "ftp://one.pl", "one.pl", "", "http://127.0.0.1:1", "http://10.0.2.2:1")) Samo.rzuca { h.sprawdzAdres(a) }
        Http(true).sprawdzAdres("http://10.0.2.2:8191"); Samo.rzuca { Http(true).sprawdzAdres("http://192.168.1.5:8191") }
    }
    katalog.deleteRecursively()
    kotlin.system.exitProcess(Samo.koniec())
}
private fun odciskMapy(m: Map<*, *>) = java.security.MessageDigest.getInstance("SHA-256").digest(Json.zapisz(m.values.toList()).toByteArray()).joinToString("") { "%02x".format(it) }
