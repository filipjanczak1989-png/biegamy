package run.biegamy.bieg.silnik

// Mały zapis i odczyt JSON bez zależności. Czyta tylko to, co występuje w dzienniku: obiekty, tablice, liczby, napisy, null, true i false.
object Json {
    fun zapisz(x: Any?): String = StringBuilder().also { pisz(it, x) }.toString()

    private fun pisz(b: StringBuilder, x: Any?) {
        when (x) {
            null -> b.append("null")
            is String -> napis(b, x)
            is Boolean, is Int, is Long -> b.append(x)
            is Double -> { wymagaj(x.isFinite(), "json"); if (x == Math.rint(x) && Math.abs(x) < 1e15) b.append(x.toLong()) else b.append(java.math.BigDecimal.valueOf(x).toPlainString()) }
            is Enum<*> -> napis(b, x.name)
            is Map<*, *> -> { b.append('{'); x.entries.forEachIndexed { i, (k, v) -> if (i > 0) b.append(','); napis(b, k as String); b.append(':'); pisz(b, v) }; b.append('}') }
            is List<*> -> { b.append('['); x.forEachIndexed { i, v -> if (i > 0) b.append(','); pisz(b, v) }; b.append(']') }
            else -> throw BladKontraktu("json")
        }
    }

    private fun napis(b: StringBuilder, s: String) {
        b.append('"')
        for (c in s) when {
            c == '"' -> b.append("\\\"")
            c == '\\' -> b.append("\\\\")
            c < ' ' -> b.append("\\u%04x".format(c.code))
            else -> b.append(c)
        }
        b.append('"')
    }

    fun czytaj(s: String): Any? {
        val c = Czytnik(s)
        val x = c.wartosc(0)
        wymagaj(c.i == s.length, "json")
        return x
    }

    private class Czytnik(val s: String) {
        var i = 0
        private fun znak(): Char { wymagaj(i < s.length, "json"); return s[i] }
        private fun zjedz(c: Char) { wymagaj(znak() == c, "json"); i++ }
        private fun slowo(w: String, x: Any?): Any? { wymagaj(s.startsWith(w, i), "json"); i += w.length; return x }

        fun wartosc(glebokosc: Int): Any? {
            wymagaj(glebokosc < 8, "json")
            return when (znak()) {
                '{' -> {
                    i++
                    val m = LinkedHashMap<String, Any?>()
                    if (znak() == '}') { i++; return m }
                    while (true) {
                        val k = napis()
                        wymagaj(k !in m, "json")
                        zjedz(':')
                        m[k] = wartosc(glebokosc + 1)
                        if (znak() == ',') i++ else { zjedz('}'); return m }
                    }
                    @Suppress("UNREACHABLE_CODE") m
                }
                '[' -> {
                    i++
                    val l = ArrayList<Any?>()
                    if (znak() == ']') { i++; return l }
                    while (true) {
                        l += wartosc(glebokosc + 1)
                        if (znak() == ',') i++ else { zjedz(']'); return l }
                    }
                    @Suppress("UNREACHABLE_CODE") l
                }
                '"' -> napis()
                'n' -> slowo("null", null)
                't' -> slowo("true", true)
                'f' -> slowo("false", false)
                else -> {
                    val m = LICZBA.matchAt(s, i) ?: throw BladKontraktu("json")
                    i = m.range.last + 1
                    if (m.value.any { it in ".eE" }) m.value.toDouble() else m.value.toLongOrNull() ?: throw BladKontraktu("json")
                }
            }
        }

        private fun napis(): String {
            zjedz('"')
            val b = StringBuilder()
            while (true) {
                val c = znak(); i++
                when {
                    c == '"' -> return b.toString()
                    c == '\\' -> { val z = znak(); i++; when (z) {
                        '"', '\\', '/' -> b.append(z)
                        'n' -> b.append('\n'); 't' -> b.append('\t'); 'r' -> b.append('\r')
                        'u' -> { wymagaj(i + 4 <= s.length, "json"); b.append((s.substring(i, i + 4).toIntOrNull(16) ?: throw BladKontraktu("json")).toChar()); i += 4 }
                        else -> throw BladKontraktu("json")
                    } }
                    c < ' ' -> throw BladKontraktu("json")
                    else -> b.append(c)
                }
            }
        }
    }
    private val LICZBA = Regex("-?(?:0|[1-9][0-9]*)(?:\\.[0-9]+)?(?:[eE][+-]?[0-9]+)?")
}

// Zdarzenie jako obiekt JSON i z powrotem. Obce pole zatrzymuje odczyt.
object Koperta {
    private val WSPOLNE = setOf("v", "sesja", "nr", "t", "typ")

    fun zapisz(e: Zdarzenie): String = Json.zapisz(doMapy(e))
    fun doMapy(e: Zdarzenie): Map<String, Any?> {
        val m = linkedMapOf<String, Any?>("v" to 1, "sesja" to e.sesja, "nr" to e.nr, "t" to e.t, "typ" to e.tresc.typ)
        when (val x = e.tresc) {
            is Start -> { m["utc"] = x.utc; m["wlasciciel"] = x.wlasciciel; m["uruchomienie"] = x.uruchomienie; m["rodzaj"] = x.rodzaj; m["plan"] = x.plan?.let(::planDoMapy); m["aplikacja"] = x.aplikacja }
            is Polozenie -> { m["lat"] = x.lat; m["lon"] = x.lon; m["dokl"] = x.dokl; x.wys?.let { m["wys"] = it }; x.wysDokl?.let { m["wysDokl"] = it }; x.predkosc?.let { m["predkosc"] = it } }
            is Przerwa -> { m["od"] = x.od; m["do"] = x.`do`; m["powod"] = x.powod; m["zegar"] = x.zegar }
            is Zakoncz -> m["utc"] = x.utc
            is Wycofaj -> m["utc"] = x.utc
            else -> {}
        }
        return m
    }

    fun planDoMapy(p: Plan): Map<String, Any?> = linkedMapOf("id" to p.id, "wersja" to p.wersja, "odcinki" to p.odcinki.map(::odcinek))

    fun plan(x: Any?): Plan? {
        if (x == null) return null
        val m = Pola(x, setOf("id", "wersja", "odcinki"), emptySet())
        return Plan(m.napis("id"), m.calk("wersja").toInt(), (m.m["odcinki"] as? List<*> ?: throw BladKontraktu("plan")).map {
            val o = Pola(it, setOf("rodzaj"), setOf("metry", "sekundy", "tempo"))
            val t = o.m["tempo"]?.let { l -> (l as? List<*>)?.takeIf { it.size == 2 && it.all { v -> v is Long } } ?: throw BladKontraktu("tempo") }
            wymagaj(t == null || (t[0] as Long) <= (t[1] as Long), "tempo")
            Odcinek(o.napis("rodzaj"), o.calkLub("metry")?.toInt(), o.calkLub("sekundy")?.toInt(), t?.let { (it[0] as Long).toInt()..(it[1] as Long).toInt() })
        })
    }

    private class Pola(x: Any?, wymagane: Set<String>, mozliwe: Set<String>) {
        @Suppress("UNCHECKED_CAST") val m = x as? Map<String, Any?> ?: throw BladKontraktu("koperta")
        init { wymagaj(m.keys.containsAll(wymagane) && m.keys.all { it in wymagane || it in mozliwe }, "koperta") }
        fun napis(k: String) = m[k] as? String ?: throw BladKontraktu(k)
        fun calk(k: String) = m[k] as? Long ?: throw BladKontraktu(k)
        fun calkLub(k: String) = if (k in m) calk(k) else null
        fun liczba(k: String) = (m[k] as? Number)?.toDouble() ?: throw BladKontraktu(k)
        fun liczbaLub(k: String) = if (k in m) liczba(k) else null
    }

    fun nowsza(json: String) = runCatching { ((Json.czytaj(json) as Map<*, *>)["v"] as Long) > 1 }.getOrDefault(false)

    fun czytaj(json: String): Zdarzenie {
        val calosc = Json.czytaj(json) as? Map<*, *> ?: throw BladKontraktu("koperta")
        val (wymagane, mozliwe) = when (calosc["typ"]) {
            "start" -> setOf("utc", "wlasciciel", "uruchomienie", "rodzaj", "plan", "aplikacja") to emptySet()
            "polozenie" -> setOf("lat", "lon", "dokl") to setOf("wys", "wysDokl", "predkosc")
            "przerwa" -> setOf("od", "do", "powod", "zegar") to emptySet()
            "zakoncz", "wycofaj" -> setOf("utc") to emptySet()
            "takt", "pauza", "wznow", "okrazenie" -> emptySet<String>() to emptySet<String>()
            else -> throw BladKontraktu("typ")
        }
        val p = Pola(calosc, WSPOLNE + wymagane, mozliwe)
        wymagaj(p.calk("v") == 1L, "wersja")
        val x: Tresc = when (p.napis("typ")) {
            "start" -> Start(p.calk("utc"), p.napis("wlasciciel"), p.napis("uruchomienie"), p.napis("rodzaj"), plan(p.m["plan"]), p.napis("aplikacja"))
            "polozenie" -> Polozenie(p.liczba("lat"), p.liczba("lon"), p.liczba("dokl"), p.liczbaLub("wys"), p.liczbaLub("wysDokl"), p.liczbaLub("predkosc"))
            "przerwa" -> Przerwa(p.calk("od"), p.calk("do"), p.napis("powod"), p.napis("zegar"))
            "zakoncz" -> Zakoncz(p.calk("utc"))
            "wycofaj" -> Wycofaj(p.calk("utc"))
            "pauza" -> Pauza
            "wznow" -> Wznow
            "okrazenie" -> Okrazenie
            else -> Takt
        }
        return Zdarzenie(p.napis("sesja"), p.calk("nr"), p.calk("t"), x)
    }

    private fun odcinek(o: Odcinek) = linkedMapOf<String, Any?>("rodzaj" to o.rodzaj).apply { o.metry?.let { put("metry", it) }; o.sekundy?.let { put("sekundy", it) }; o.tempo?.let { put("tempo", listOf(it.first, it.last)) } }

    // Kształt stanu: kontrakt, punkt 7. Szczegóły mają te same nazwy co wynik wzorca.
    fun stan(s: Stan): Map<String, Any?> = linkedMapOf(
        "sesja" to s.sesja, "stan" to s.stan, "t" to s.t, "czasCalkowityMs" to s.czasCalkowityMs, "czasAktywnyMs" to s.czasAktywnyMs, "czasRuchuMs" to s.czasRuchuMs,
        "metryZmierzone" to s.metryZmierzone, "metrySzacowane" to s.metrySzacowane, "tempoSrednie" to s.tempoSrednie, "tempoChwilowe" to s.tempoChwilowe, "sygnal" to s.sygnal,
        "kilometry" to s.kilometry.map { linkedMapOf("nr" to it.nr, "czasAktywnyMs" to it.czasAktywnyMs, "czasRuchuMs" to it.czasRuchuMs, "odStartuMs" to it.odStartuMs, "ruchOdStartuMs" to it.ruchOdStartuMs, "szacowany" to it.szacowany) },
        "okrazenia" to s.okrazenia.map { linkedMapOf("nr" to it.nr, "metry" to it.metry, "czasAktywnyMs" to Math.round(it.czasAktywnyMs), "czasRuchuMs" to Math.round(it.czasRuchuMs)) },
        "odcinki" to s.odcinki.map { linkedMapOf("nr" to it.nr, "rodzaj" to it.rodzaj, "metry" to it.metry, "czasAktywnyMs" to it.czasAktywnyMs, "czasRuchuMs" to it.czasRuchuMs, "odStartuMs" to it.odStartuMs, "tMs" to it.tMs) },
        "przerwy" to s.przerwy.map { linkedMapOf("od" to it.od, "do" to it.`do`, "ms" to it.ms, "powod" to it.powod, "zegar" to it.zegar, "metryWLinii" to it.metryWLinii) },
        "szczegoly" to s.szczegoly?.let { x -> linkedMapOf(
            "czas" to linkedMapOf("ruchMs" to x.ruchMs, "postojeMs" to x.postojeMs, "bezPomiaruMs" to x.bezPomiaruMs),
            "tempo" to x.tempo.let { linkedMapOf("chwilowe" to it.chwilowe, "wygladzone" to it.wygladzone, "ostatniKilometr" to it.ostatniKilometr, "okrazenie" to it.okrazenie, "wRuchu" to it.wRuchu, "zPomiaru" to it.zPomiaru) },
            "odcinek" to x.odcinek?.let { linkedMapOf("nr" to it.nr, "ile" to it.ile, "rodzaj" to it.rodzaj, "metry" to it.metry, "czasAktywnyMs" to it.czasAktywnyMs, "tempo" to it.tempo, "cel" to it.cel?.let { c -> listOf(c.first, c.last) }, "zostaloM" to it.zostaloM, "zostaloMs" to it.zostaloMs, "nastepny" to it.nastepny?.let(::odcinek), "wobecCelu" to it.wobecCelu) },
            "planWykonany" to x.planWykonany, "postoj" to x.postoj, "postojow" to x.postojow,
            "luki" to x.luki.let { linkedMapOf("razem" to it.razem, "szacowane" to it.szacowane, "bezSzacunku" to it.bezSzacunku, "przeskoki" to it.przeskoki) },
            "wysokosc" to x.wysokosc.let { linkedMapOf("wzrost" to it.wzrost, "spadek" to it.spadek, "jakosc" to it.jakosc) },
            "jakosc" to x.jakosc.let { linkedMapOf("odczytow" to it.odczytow, "przyjete" to it.przyjete, "bledne" to it.bledne, "slabe" to it.slabe, "skoki" to it.skoki, "duplikaty" to it.duplikaty, "powtorzone" to it.powtorzone, "szum" to it.szum, "dryf" to it.dryf,
                "dryfPostoju" to it.dryfPostoju, "ruszeniaOdrzucone" to it.ruszeniaOdrzucone, "wolneOdrzucone" to it.wolneOdrzucone, "metryOgraniczone" to it.metryOgraniczone, "pokrycie" to it.pokrycie, "ocena" to it.ocena) },
        ) },
    )
    fun komunikat(k: Komunikat): Map<String, Any?> = linkedMapOf<String, Any?>("t" to k.t, "a" to k.a, "kod" to k.kod).apply { k.dane?.let { put("dane", it) } }
}
