package run.biegamy.bieg.silnik

import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin
import kotlin.math.sqrt

// Stan treningu policzony ze zdarzeń. Szkielet bazy 2: przechodzi wektory kontraktu, dalej rozwija go NR-01.
// Odległości w metrach, czas w milisekundach zegara monotonicznego, tempo w sekundach na kilometr.
object Progi {
    const val DOKLADNOSC = 30.0
    const val PREDKOSC = 12.0
    const val PRZESUNIECIE = 4.0
    const val UTRATA = 15_000L
    const val LUKA = 600_000L
    const val OKNO = 30_000L
    const val POZA_TEMPEM = 10_000L
    const val POWTORKA = 60_000L
    const val POWTORZEN = 2
    const val ZAPOWIEDZ_S = 10
    const val KONCOWKA = 6_000L
    const val ZAPOWIEDZ_M = 50
}

enum class StanSesji { trwa, pauza, zakonczona, wycofana }
enum class Sygnal { szukam, dobry, slaby, brak }
data class Komunikat(val kod: String, val dane: Map<String, Long> = emptyMap())
data class Kilometr(val nr: Int, val czasAktywnyMs: Long, val szacowany: Boolean)
data class Pomiar(val nr: Int, val metry: Double, val czasAktywnyMs: Long)
data class WynikOdcinka(val nr: Int, val rodzaj: String, val metry: Double, val czasAktywnyMs: Long)
data class Biezacy(val nr: Int, val ile: Int, val rodzaj: String, val zostaloM: Double?, val zostaloMs: Long?)
data class OpisPrzerwy(val od: Long, val ms: Long, val powod: String, val zegar: String, val metryWLinii: Double?)
data class Stan(
    val sesja: String, val stan: StanSesji, val t: Long,
    val czasCalkowityMs: Long?, val czasAktywnyMs: Long?, val czasRuchuMs: Long?,
    val metryZmierzone: Double?, val metrySzacowane: Double?, val tempoSrednie: Double?, val tempoChwilowe: Double?,
    val sygnal: Sygnal, val wiekSygnaluMs: Long?,
    val kilometry: List<Kilometr>, val okrazenia: List<Pomiar>, val odcinki: List<WynikOdcinka>, val odcinek: Biezacy?, val przerwy: List<OpisPrzerwy>,
)

fun odleglosc(a: Polozenie, b: Polozenie): Double {
    val r = Math.PI / 180
    val h = sin((b.lat - a.lat) * r / 2).pow(2) + cos(a.lat * r) * cos(b.lat * r) * sin((b.lon - a.lon) * r / 2).pow(2)
    return 2 * 6_371_008.8 * asin(sqrt(min(1.0, h)))
}

class Silnik {
    private var poprzednie: Zdarzenie? = null
    private var plan: Plan? = null
    private var stan = StanSesji.trwa
    private var aktywny = 0L
    private var zmierzone = 0.0
    private var szacowane = 0.0

    // Ostatni policzony punkt i ostatni dobry odczyt to dwie różne rzeczy: stanie w miejscu odświeża odczyt, a nie dodaje drogi.
    private var kotwica: Polozenie? = null
    private var kotwicaT = 0L
    private var kotwicaAktywny = 0L
    // Trzy ostatnie dobre odczyty. Drogę liczy ich średnia, bo pojedynczy odczyt drży nawet wtedy, gdy telefon leży.
    private val swieze = ArrayDeque<Triple<Polozenie, Long, Long>>()
    private var dobryT: Long? = null
    private var slabyT: Long? = null
    private var ciszaOd = 0L
    private var zgloszonyBrak = false
    private var okno = ArrayDeque<Triple<Long, Long, Double>>()
    private var przedPrzerwa: Polozenie? = null

    private val kilometry = mutableListOf<Kilometr>()
    private val okrazenia = mutableListOf<Pomiar>()
    private val odcinki = mutableListOf<WynikOdcinka>()
    private val przerwy = mutableListOf<OpisPrzerwy>()
    private var odM = 0.0
    private var odMs = 0L
    private var zapowiedziany = false

    private var pozaOd: Long? = null
    private var kierunek = 0
    private var wTempieOd: Long? = null
    private var zgloszonyKierunek = 0
    private var ostatnieOstrzezenie = 0L
    private var ileOstrzezen = intArrayOf(0, 0)

    private val metry get() = zmierzone + szacowane

    fun przyjmij(e: Zdarzenie): List<Komunikat> {
        sprawdzZdarzenie(e, poprzednie)
        val mowa = mutableListOf<Komunikat>()
        val x = e.tresc
        val dt = e.t - (poprzednie?.t ?: 0)
        if (stan == StanSesji.trwa && x !is Przerwa) aktywny += dt
        poprzednie = e
        when (x) {
            is Start -> plan = x.plan
            is Polozenie -> if (stan == StanSesji.trwa) polozenie(x, e.t, mowa) else if (stan == StanSesji.pauza && x.dokl <= Progi.DOKLADNOSC) dobryT = e.t
            Pauza -> if (stan == StanSesji.trwa) { koncowka(e.t, mowa); stan = StanSesji.pauza; przerwijSlad(); zerujTempo(); mowa += Komunikat("pauza") }
            Wznow -> if (stan == StanSesji.pauza) { stan = StanSesji.trwa; ciszaOd = e.t; zgloszonyBrak = false; mowa += Komunikat("wznowienie") }
            Okrazenie -> if (stan == StanSesji.trwa) okrazenia += Pomiar(okrazenia.size + 1, metry - okrazenia.sumOf { it.metry }, aktywny - okrazenia.sumOf { it.czasAktywnyMs })
            is Przerwa -> {
                koncowka(x.od, mowa)
                przedPrzerwa = swieze.lastOrNull()?.first ?: kotwica
                przerwy += OpisPrzerwy(x.od, x.`do` - x.od, x.powod, x.zegar, null)
                przerwijSlad()
                zerujTempo()
                dobryT = null
                ciszaOd = e.t
                zgloszonyBrak = false
                mowa += Komunikat("przerwa", mapOf("sekundy" to (x.`do` - x.od) / 1000))
            }
            is Zakoncz -> { if (stan == StanSesji.trwa) koncowka(e.t, mowa); stan = StanSesji.zakonczona; mowa += Komunikat("koniec", mapOf("metry" to metry.toLong(), "sekundy" to aktywny / 1000)) }
            is Wycofaj -> { stan = StanSesji.wycofana; wyczysc() }
            Takt -> {}
        }
        if (stan == StanSesji.trwa) {
            sygnal(e.t, mowa)
            plan(mowa)
            tempo(e.t, mowa)
        }
        return mowa
    }

    private fun wyczysc() {
        kilometry.clear(); okrazenia.clear(); odcinki.clear(); przerwy.clear()
        kotwica = null; przedPrzerwa = null; plan = null; okno.clear()
    }

    private fun przerwijSlad() { kotwica = null; okno.clear(); swieze.clear() }

    // Ostatnie metry przed pauzą, przerwą albo końcem: krótsze niż próg przesunięcia, ale przebyte. Tylko gdy ktoś właśnie się poruszał.
    private fun koncowka(t: Long, mowa: MutableList<Komunikat>) {
        val k = kotwica ?: return
        val (p, pt) = swieze.lastOrNull() ?: return
        val d = odleglosc(k, p)
        if (d > 0 && okno.size > 1 && t - kotwicaT <= Progi.KONCOWKA && pt > kotwicaT && d <= Progi.PREDKOSC * Progi.KONCOWKA / 1000) dodaj(d, false, mowa)
    }

    private fun polozenie(p: Polozenie, t: Long, mowa: MutableList<Komunikat>) {
        if (p.dokl > Progi.DOKLADNOSC) { slabyT = t; return }
        przedPrzerwa?.let { q ->
            przerwy[przerwy.lastIndex] = przerwy.last().copy(metryWLinii = odleglosc(q, p))
            przedPrzerwa = null
        }
        val k = kotwica
        if (k == null) { swieze.addLast(Triple(p, t, aktywny)); ustaw(p, t, aktywny) } else {
            val d = odleglosc(k, p)
            // Skok liczony od ostatniej kotwicy. Po pominiętym skoku następny dobry odczyt wraca do prawdziwej drogi.
            if (d > Progi.PREDKOSC * max(1L, t - kotwicaT) / 1000 + Progi.PRZESUNIECIE) return
            val cisza = t - (dobryT ?: t)
            if (cisza >= Progi.UTRATA) {
                if (cisza <= Progi.LUKA) dodaj(d, true, mowa)
                okno.clear()
                swieze.clear()
                swieze.addLast(Triple(p, t, aktywny))
                ustaw(p, t, aktywny)
            } else {
                swieze.addLast(Triple(p, t, aktywny))
                if (swieze.size > 3) swieze.removeFirst()
                val n = swieze.size
                // Długość geograficzna względem kotwicy, żeby średnia działała także przy 180 stopniach.
                val sr = p.copy(lat = swieze.sumOf { it.first.lat } / n, lon = k.lon + swieze.sumOf { (it.first.lon - k.lon + 540).mod(360.0) - 180 } / n)
                val droga = odleglosc(k, sr)
                if (n == 3 && droga >= max(Progi.PRZESUNIECIE, p.dokl / 2)) {
                    val ms = swieze.sumOf { it.third } / n
                    dodaj(droga, false, mowa, ms)
                    ustaw(sr, swieze.sumOf { it.second } / n, ms)
                }
            }
        }
        dobryT = t
        if (zgloszonyBrak) { zgloszonyBrak = false; mowa += Komunikat("sygnal-wrocil") }
    }

    private fun ustaw(p: Polozenie, t: Long, ms: Long) {
        kotwica = p
        kotwicaT = t
        kotwicaAktywny = ms
        okno.addLast(Triple(t, ms, metry))
        while (okno.size > 2 && okno[1].first <= t - Progi.OKNO) okno.removeFirst()
    }

    // Kilometr i koniec odcinka na metry leżą wewnątrz kroku. Chwilę ich minięcia wyznacza proporcja drogi.
    private fun dodaj(d: Double, szacunek: Boolean, mowa: MutableList<Komunikat>, ms: Long = aktywny) {
        val przed = metry
        fun chwila(m: Double) = kotwicaAktywny + ((ms - kotwicaAktywny) * (m - przed) / d).toLong()
        val odcinek = biezacy()
        if (szacunek) szacowane += d else zmierzone += d
        while (metry >= (kilometry.size + 1) * 1000.0) {
            val nr = kilometry.size + 1
            val czas = chwila(nr * 1000.0) - kilometry.sumOf { it.czasAktywnyMs }
            kilometry += Kilometr(nr, czas, szacunek)
            mowa += Komunikat("kilometr", mapOf("nr" to nr.toLong(), "sekundy" to czas / 1000))
        }
        var o = odcinek
        while (o?.metry != null && metry >= odM + o.metry!!) {
            val koniec = odM + o.metry!!
            zamknij(o, koniec, chwila(koniec), mowa)
            o = biezacy()
        }
    }

    private fun biezacy() = plan?.odcinki?.getOrNull(odcinki.size)

    private fun zamknij(o: Odcinek, m: Double, ms: Long, mowa: MutableList<Komunikat>) {
        odcinki += WynikOdcinka(odcinki.size + 1, o.rodzaj, m - odM, ms - odMs)
        odM = m
        odMs = ms
        zapowiedziany = false
        zerujTempo()
        ileOstrzezen = intArrayOf(0, 0)
        mowa += if (biezacy() == null) Komunikat("koniec-planu") else Komunikat("odcinek", mapOf("nr" to odcinki.size + 1L))
    }

    private fun plan(mowa: MutableList<Komunikat>) {
        while (true) {
            val o = biezacy() ?: return
            if (o.sekundy != null && aktywny - odMs >= o.sekundy * 1000L) { zamknij(o, metry, odMs + o.sekundy * 1000L, mowa); continue }
            // Zapowiedź tylko wtedy, gdy odcinek jest od niej wyraźnie dłuższy.
            val blisko = if (o.sekundy != null) o.sekundy >= 2 * Progi.ZAPOWIEDZ_S && o.sekundy * 1000L - (aktywny - odMs) <= Progi.ZAPOWIEDZ_S * 1000L
                else o.metry!! >= 2 * Progi.ZAPOWIEDZ_M && o.metry - (metry - odM) <= Progi.ZAPOWIEDZ_M
            if (blisko && !zapowiedziany) { zapowiedziany = true; mowa += Komunikat("koniec-odcinka-za", if (o.sekundy != null) mapOf("sekundy" to Progi.ZAPOWIEDZ_S.toLong()) else mapOf("metry" to Progi.ZAPOWIEDZ_M.toLong())) }
            return
        }
    }

    private fun sygnal(t: Long, mowa: MutableList<Komunikat>) {
        if (!zgloszonyBrak && t - max(ciszaOd, dobryT ?: 0) >= Progi.UTRATA) { zgloszonyBrak = true; zerujTempo(); mowa += Komunikat("brak-sygnalu") }
    }

    private fun zerujTempo() { pozaOd = null; wTempieOd = null; kierunek = 0; zgloszonyKierunek = 0; ostatnieOstrzezenie = 0 }

    private fun chwilowe(t: Long): Double? {
        val a = okno.firstOrNull() ?: return null
        val b = okno.last()
        if (dobryT == null || t - dobryT!! >= Progi.UTRATA || t - a.first < 10_000) return null
        // Ktoś stoi: ostatnia kotwica się starzeje, więc czas liczy się do teraz, a nie do ostatniego ruchu.
        val m = b.third - a.third
        val do_ = if (t - b.first > 10_000) aktywny else b.second
        return if (m > 0) (do_ - a.second) / m else null
    }

    private fun tempo(t: Long, mowa: MutableList<Komunikat>) {
        val zakres = biezacy()?.tempo ?: return
        // Okno tempa sprzed zmiany odcinka mówi o poprzednim odcinku.
        if (aktywny - odMs < 10_000 && odcinki.isNotEmpty()) return
        val v = chwilowe(t) ?: return
        val teraz = if (v < zakres.first) -1 else if (v > zakres.last) 1 else 0
        if (teraz == 0) {
            pozaOd = null; kierunek = 0
            if (zgloszonyKierunek != 0) {
                val od = wTempieOd ?: t.also { wTempieOd = it }
                if (t - od >= Progi.POZA_TEMPEM) { zgloszonyKierunek = 0; wTempieOd = null; mowa += Komunikat("w-tempie") }
            }
            return
        }
        wTempieOd = null
        if (teraz != kierunek) { kierunek = teraz; pozaOd = t }
        val i = if (teraz < 0) 0 else 1
        val dosc = t - pozaOd!! >= Progi.POZA_TEMPEM && ileOstrzezen[i] < Progi.POWTORZEN
        if (dosc && (zgloszonyKierunek != teraz || t - ostatnieOstrzezenie >= Progi.POWTORKA)) {
            zgloszonyKierunek = teraz
            ostatnieOstrzezenie = t
            ileOstrzezen[i]++
            mowa += Komunikat(if (teraz < 0) "za-szybko" else "za-wolno")
        }
    }

    fun stan(): Stan {
        val e = poprzednie ?: throw BladKontraktu("pusty")
        val sa = stan != StanSesji.wycofana
        val o = biezacy()
        val wiek = dobryT?.let { e.t - it }
        return Stan(
            e.sesja, stan, e.t, if (sa) e.t else null, if (sa) aktywny else null, null,
            if (sa) zmierzone else null, if (sa) szacowane else null,
            if (sa && metry > 0) aktywny / metry else null, if (stan == StanSesji.trwa) chwilowe(e.t) else null,
            when { wiek != null && wiek < Progi.UTRATA -> Sygnal.dobry; slabyT?.let { e.t - it < Progi.UTRATA } == true -> Sygnal.slaby; e.t < Progi.UTRATA -> Sygnal.szukam; else -> Sygnal.brak },
            wiek, kilometry.toList(), okrazenia.toList(), odcinki.toList(),
            if (sa && o != null) Biezacy(odcinki.size + 1, plan!!.odcinki.size, o.rodzaj, o.metry?.let { max(0.0, it - (metry - odM)) }, o.sekundy?.let { max(0L, it * 1000L - (aktywny - odMs)) }) else null,
            przerwy.toList(),
        )
    }
}
