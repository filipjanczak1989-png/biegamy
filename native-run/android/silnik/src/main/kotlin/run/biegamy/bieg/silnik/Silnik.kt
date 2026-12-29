package run.biegamy.bieg.silnik

import kotlin.math.abs
import kotlin.math.asin
import kotlin.math.cos
import kotlin.math.floor
import kotlin.math.hypot
import kotlin.math.ln
import kotlin.math.max
import kotlin.math.min
import kotlin.math.sin
import kotlin.math.sqrt

// Silnik treningu: przepisany krok po kroku z wzorca NR-01 (native-run/wzorzec/silnik.mjs, 375a3e88). Te same nazwy funkcji i pól, ta sama kolejność.
// Uzasadnienie algorytmów jest we wzorcu i w ALGORYTMY.md; tutaj nie ma własnych reguł. Poza wzorcem jest tylko metryWLinii w przerwie (kontrakt, punkt 7) i pola dla ekranu w Biezacy.
// Czas w milisekundach, dystans w metrach, tempo w s/km. Liczby podwójnej precyzji, zaokrąglenie dopiero w wyniku.
enum class StanSesji { trwa, pauza, zakonczona, wycofana }
enum class Sygnal { dobry, slaby, brak }
data class Komunikat(val t: Long, val a: Double, val kod: String, val dane: Map<String, Any?>? = null) {
    fun liczba(k: String) = (dane?.get(k) as? Number)?.toLong()
}
data class Kilometr(val nr: Int, val czasAktywnyMs: Long, val czasRuchuMs: Long, val odStartuMs: Long, val ruchOdStartuMs: Long, val szacowany: Boolean)
data class PomiarOkrazenia(val nr: Int, var metry: Double, val czasAktywnyMs: Double, val czasRuchuMs: Double)
data class WynikOdcinka(val nr: Int, val rodzaj: String, val metry: Double, val czasAktywnyMs: Long, val czasRuchuMs: Long, val odStartuMs: Long, val tMs: Long)
data class Biezacy(val nr: Int, val ile: Int, val rodzaj: String, val metry: Double, val czasAktywnyMs: Double, val tempo: Double?, val cel: IntRange?, val zostaloM: Double?, val zostaloMs: Double?, val nastepny: Odcinek?, val wobecCelu: String?)
data class OpisPrzerwy(val od: Long, val `do`: Long, val ms: Long, val powod: String, val zegar: String, val metryWLinii: Double?)
data class Tempa(val chwilowe: Double?, val wygladzone: Double?, val ostatniKilometr: Double?, val okrazenie: Double?, val wRuchu: Double?, val zPomiaru: Double?)
data class Luki(val razem: Int, val szacowane: Int, val bezSzacunku: Int, val przeskoki: Int)
data class Wysokosc(val wzrost: Long, val spadek: Long, val jakosc: String)
data class Jakosc(val odczytow: Int, val przyjete: Int, val bledne: Int, val slabe: Int, val skoki: Int, val duplikaty: Int, val powtorzone: Int, val szum: Double, val dryf: Double, val dryfPostoju: Double,
    val ruszeniaOdrzucone: Int, val wolneOdrzucone: Int, val metryOgraniczone: Double, val pokrycie: Double?, val ocena: String)
data class Szczegoly(val ruchMs: Double, val postojeMs: Double, val bezPomiaruMs: Double, val tempo: Tempa, val odcinek: Biezacy?, val planWykonany: Boolean, val postoj: Boolean, val postojow: Int, val luki: Luki, val wysokosc: Wysokosc, val jakosc: Jakosc)
data class Stan(
    val sesja: String, val stan: StanSesji, val t: Long,
    val czasCalkowityMs: Long?, val czasAktywnyMs: Long?, val czasRuchuMs: Long?,
    val metryZmierzone: Double?, val metrySzacowane: Double?, val tempoSrednie: Double?, val tempoChwilowe: Double?, val sygnal: Sygnal?,
    val kilometry: List<Kilometr>, val okrazenia: List<PomiarOkrazenia>, val odcinki: List<WynikOdcinka>, val przerwy: List<OpisPrzerwy>, val szczegoly: Szczegoly?,
)

private const val RAD = Math.PI / 180
private fun kw(x: Double) = x * x
private fun odl(aLat: Double, aLon: Double, bLat: Double, bLon: Double): Double {
    val h = kw(sin((bLat - aLat) * RAD / 2)) + cos(aLat * RAD) * cos(bLat * RAD) * kw(sin((bLon - aLon) * RAD / 2))
    return 2 * Progi.promien * asin(sqrt(min(1.0, h)))
}
fun odleglosc(a: Polozenie, b: Polozenie) = odl(a.lat, a.lon, b.lat, b.lon)
internal fun zaokr(x: Double, miejsc: Int = 1): Double { val p = if (miejsc == 1) 10.0 else if (miejsc == 2) 100.0 else if (miejsc == 3) 1000.0 else 10000.0; return Math.round(x * p) / p }

class Silnik {
    private class P(val lat: Double, val lon: Double, val dokl: Double, val a: Double, val predkosc: Double? = null, val n: Double = 1.0, val i: Double = 0.0)
    private class Wektor(val x: Double, val y: Double)
    private fun odleglosc(a: P, b: P) = odl(a.lat, a.lon, b.lat, b.lon)
    private fun wektor(aLat: Double, aLon: Double, b: P) = Wektor((b.lon - aLon) * RAD * Progi.promien * cos((aLat + b.lat) / 2 * RAD), (b.lat - aLat) * RAD * Progi.promien)
    private fun wektor(a: P, b: P) = wektor(a.lat, a.lon, b)

    private open class Skupisko(val refLat: Double, val refLon: Double) { var x = 0.0; var y = 0.0; var xx = 0.0; var yy = 0.0; var n = 0.0 }
    private class Wyjscie(refLat: Double, refLon: Double) : Skupisko(refLat, refLon) { var pozaA: Double? = null; var daleko = false }
    private class Postoj(val pocz: P, val odA: Double, val odP: Double) : Skupisko(pocz.lat, pocz.lon) {
        var od: P? = pocz
        var wA: Double? = null; var wP = 0.0; var wR: Double? = null; var wRP = 0.0
        var wyj: Wyjscie? = null
    }
    private class Granica(var a: Double = 0.0, var m: Double = 0.0, var ruch: Double = 0.0)
    private class Uwagi { var kier: String? = null; var od: Double? = null; var ostatni: Double? = null; val ile = intArrayOf(0, 0); var zgloszone = false; var wZakresieOd: Double? = null }

    private var poprzednie: Zdarzenie? = null
    private var stan = StanSesji.trwa
    private var t = 0L
    private var aktywny = 0.0
    private var plan: Plan? = null
    private var m = 0.0
    private var szac = 0.0
    private var ograniczone = 0.0
    private var ostatnia: P? = null
    private var przedostatnia: P? = null
    private var trzecia: P? = null
    private var wPauzie: Pair<Long, Polozenie>? = null
    private var swieze: List<P> = emptyList()
    private var srodek: P? = null
    private var kotwica: P? = null
    private var lamana = ArrayList<P>()
    private var lamanaD = 0.0
    private var stoi: Postoj? = null
    private var oknoOd = 0.0
    private var okrCzeka: P? = null
    private var pauzaT: Long? = null
    private var dPop = 0.0
    private var kandydaci: List<P> = emptyList()
    private val reszty = ArrayDeque<Double>()
    private var szum2 = 0.0
    private var hist = ArrayDeque<P>()
    private val resztyK = Progi.lagiSzumu.map { ArrayDeque<Double>() }
    private val szumK = arrayOfNulls<Double>(Progi.lagiSzumu.size)
    private val lagMsK = DoubleArray(Progi.lagiSzumu.size)
    private var lagMs1: Double? = null
    private var bliskoA: Double? = null
    private var bliskoD = 0.0
    private var kier: Wektor? = null
    private var wyprz = 0.0
    private var dryfPostoju = 0.0
    private var ruszeniaOdrzucone = 0
    private var wolneOdrzucone = 0
    private var odczytA: Double? = null
    private var odA = 0.0
    private var lukaOtwarta = false
    private var brakZgloszony = false
    private var luki = 0
    private var lukiSzacowane = 0
    private var lukiBezSzacunku = 0
    private var przeskoki = 0
    private var postoje = 0.0
    private var bezPomiaruMs = 0.0
    private var odRuchu = 0.0
    private var odProbkiRuch = 0.0
    private var odProbkiPostoj = 0.0
    private var postoj = false
    private var postojow = 0
    private var slad = ArrayDeque(listOf(doubleArrayOf(0.0, 0.0)))
    private var kotwicaA = 0.0
    private var kotwicaRuch = 0.0
    private var ostatniaLukaA: Double? = null
    private val kilometry = ArrayList<Kilometr>()
    private val okrazenia = ArrayList<PomiarOkrazenia>()
    private var okrOd = Granica()
    private var etap = 0
    private var etapOd = Granica()
    private var zapowiedz = false
    private val odcinki = ArrayList<WynikOdcinka>()
    private var planKoniec = false
    private var uwagi = Uwagi()
    private val przerwy = ArrayList<OpisPrzerwy>()
    private var przedPrzerwa: P? = null
    private var wysWygl: Double? = null
    private var wysKier = 0
    private var wysLo: Double? = null
    private var wysHi: Double? = null
    private var wysOd = 0.0
    private var wysEkstr = 0.0
    private var wysWzrost = 0.0
    private var wysSpadek = 0.0
    private var wysProbek = 0
    private var lOdczytow = 0
    private var lPrzyjete = 0
    private var lBledne = 0
    private var lSlabe = 0
    private var lSkoki = 0
    private var lDuplikaty = 0
    private var mowa = ArrayList<Komunikat>()

    private fun ruch() = aktywny - postoje - bezPomiaruMs
    private fun razem() = m + szac
    private fun szum() = if (reszty.size >= 5) sqrt(szum2) else (ostatnia?.dokl ?: 0.0) / 2
    private fun powiedz(kod: String, vararg dane: Pair<String, Any?>) { mowa += Komunikat(t, aktywny, kod, if (dane.isEmpty()) null else linkedMapOf(*dane)) }

    private fun korelacja(dt: Double): Double {
        if (reszty.size < 5) return 0.0
        val v1 = szum2
        val pt = DoubleArray(Progi.lagiSzumu.size + 1)
        val pw = DoubleArray(pt.size)
        var ile = 1
        pt[0] = lagMs1 ?: 1000.0
        pw[0] = v1
        for (j in Progi.lagiSzumu.indices) szumK[j]?.let { pt[ile] = lagMsK[j]; pw[ile] = max(it, pw[ile - 1]); ile++ }
        var w = pw[ile - 1]
        for (i in 1 until ile) if (dt <= pt[i]) {
            w = if (pt[i] > pt[i - 1]) pw[i - 1] + min(1.0, max(0.0, (dt - pt[i - 1]) / (pt[i] - pt[i - 1]))) * (pw[i] - pw[i - 1]) else pw[i]
            break
        }
        return if (w > Progi.korelacjaOd * v1) min(Progi.korelacjaMnoznik * (w - v1), 2 * kw(Progi.dryfMax * (ostatnia?.dokl ?: 0.0))) else 0.0
    }
    private fun blad(n: Double, dt: Double) = sqrt(kw(szum()) / n + korelacja(dt) / 2)
    private fun prog(p: P): Double { val k = kotwica!!; return max(Progi.krokMin, max(max(k.dokl, p.dokl) / 2, Progi.krokSzum * blad(p.n, p.a - k.a))) }

    private fun dodajDo(k: Skupisko, q: P) { val v = wektor(k.refLat, k.refLon, q); k.x += v.x; k.y += v.y; k.xx += v.x * v.x; k.yy += v.y * v.y; k.n++ }
    private fun srodekPostoju(k: Postoj): P {
        val b = kotwica!!
        return P(k.refLat + k.y / k.n / (RAD * Progi.promien), k.refLon + k.x / k.n / (RAD * Progi.promien * cos(k.refLat * RAD)), b.dokl, b.a, null, k.n, -1e9)
    }
    private fun rozrzut(k: Skupisko) = if (k.n >= 10) sqrt(max(0.0, (k.xx + k.yy) / k.n - (k.x * k.x + k.y * k.y) / (k.n * k.n)) / 2) else 0.0
    private fun cieciwa(d: Double, a: P, b: P) = sqrt(max(0.0, d * d - szum2 * (1 / a.n + 1 / b.n - 2 * max(0.0, a.i - b.i + b.n) / (a.n * b.n)) - korelacja(abs(b.a - a.a))))
    private fun policzSrodek(): P {
        val l = if (szum2 >= Progi.usrednianieOd * Progi.usrednianieOd) swieze else swieze.takeLast(1)
        val n = l.size.toDouble()
        return P(l.sumOf { it.lat } / n, l.sumOf { it.lon } / n, l.maxOf { it.dokl }, l.sumOf { it.a } / n, null, n, lPrzyjete.toDouble())
    }

    private fun uplyw(dt: Double) {
        aktywny += dt
        if (ostatnia == null) bezPomiaruMs += dt
        else if (postoj) { postoje += dt; odProbkiPostoj += dt }
        else { odProbkiRuch += dt; odRuchu += dt }
    }
    private fun bezPomiaru() {
        bezPomiaruMs += odProbkiRuch + odProbkiPostoj
        postoje -= odProbkiPostoj
        odProbkiRuch = 0.0; odProbkiPostoj = 0.0
    }

    private fun dopisz(d: Double, a1: Double, r1: Double, szacowane: Boolean) {
        if (d <= 0) return
        val m0 = razem()
        val m1 = m0 + d
        val a0 = kotwicaA
        val r0 = kotwicaRuch
        fun wA(x: Double) = a0 + (x - m0) / d * (a1 - a0)
        fun wR(x: Double) = r0 + (x - m0) / d * (r1 - r0)
        if (szacowane) szac += d else m += d
        var km = floor(m0 / 1000).toInt() + 1
        while (km * 1000.0 <= m1) {
            val a = Math.round(wA(km * 1000.0))
            val r = Math.round(wR(km * 1000.0))
            val pop = kilometry.lastOrNull()
            kilometry += Kilometr(km, a - (pop?.odStartuMs ?: 0), r - (pop?.ruchOdStartuMs ?: 0), a, r, szacowane)
            powiedz("kilometr", "nr" to km)
            km++
        }
        while (true) {
            val o = plan?.odcinki?.getOrNull(etap) ?: break
            val kres = etapOd.m + (o.metry ?: break)
            if (kres > m1) break
            val x = max(kres, m0)
            koniecOdcinka(Granica(max(wA(x), etapOd.a), kres, max(wR(x), etapOd.ruch)))
        }
        kotwicaA = a1; kotwicaRuch = r1
        slad.addLast(doubleArrayOf(a1, m1))
        while (slad.size > 2 && slad[1][0] <= a1 - 2 * Progi.oknoTempaMs) slad.removeFirst()
    }

    private fun koniecOdcinka(x: Granica) {
        val lista = plan!!.odcinki
        val o = lista[etap]
        val od = etapOd
        x.m = max(x.m, od.m)
        val czas = Math.round(x.a - od.a)
        odcinki += WynikOdcinka(etap + 1, o.rodzaj, o.metry?.toDouble() ?: (x.m - od.m), o.sekundy?.let { it * 1000L } ?: czas, min(czas, max(0L, Math.round(x.ruch - od.ruch))), Math.round(x.a), Math.round(t - (aktywny - x.a)))
        etap++
        etapOd = x
        zapowiedz = false
        uwagi = Uwagi()
        val nowy = lista.getOrNull(etap)
        if (nowy != null) powiedz("odcinek", "nr" to etap + 1, "rodzaj" to nowy.rodzaj, "po" to o.rodzaj)
        else { planKoniec = true; powiedz("koniec-planu", "po" to o.rodzaj) }
    }

    private fun droga(od: P, q: P, przez: List<P>): Double {
        var suma = 0.0
        var pop = od
        for (x in przez) { suma += cieciwa(odleglosc(pop, x), pop, x); pop = x }
        return suma + cieciwa(odleglosc(pop, q), pop, q)
    }
    private fun ruszenieOd(k: Postoj): Pair<Double, Double> {
        val wR = k.wR
        val wA = k.wA
        val zR = wR != null && !(wA != null && wR - wA <= Progi.ruszenieWsteczMs)
        val a = if (zR) wR else wA
        val p = if (zR) k.wRP else k.wP
        val caly = max(0.0, postoje - k.odP)
        return if (a == null || a < k.odA) k.odA to caly else a to min(caly, max(0.0, postoje - p))
    }

    private fun domknij() {
        if (postoj) {
            val k = stoi!!
            val q = srodek!!
            val c = srodekPostoju(k)
            val d = odleglosc(c, q)
            val (odA1, oddaj) = ruszenieOd(k)
            val odchodzi = k.wyj?.pozaA != null && q.a > odA1 && d >= Progi.predkoscDryfu * (q.a - odA1) / 1000
            val zOgonem = ogonPostoju()
            if (odchodzi) {
                val od = if (zOgonem) c else k.pocz
                val przyrost = cieciwa(odleglosc(od, q), od, q)
                postoje -= oddaj; kotwicaA = odA1; kotwicaRuch = ruch() - oddaj
                odProbkiRuch += odProbkiPostoj; odProbkiPostoj = 0.0
                postoj = false; stoi = null
                dopisz(przyrost, q.a, ruch() - min(oddaj, aktywny - q.a), false)
                kotwica = q; lamana = ArrayList(); lamanaD = 0.0; dPop = 0.0; odRuchu = aktywny - q.a
            }
            return
        }
        val p = ostatnia ?: return
        val k = kotwica!!
        if (p.a == k.a) return
        val q = srodek!!
        if (odleglosc(k, q) < Progi.krokSzum / 2 * sqrt(szum2 / q.n + korelacja(q.a - k.a) / 2)) return
        val przyrost = droga(k, p, if (q.n > 1) lamana + q else lamana)
        if (przyrost > 0) {
            dopisz(przyrost, p.a, ruch() - odProbkiRuch, false)
            kotwica = p; lamana = ArrayList(); lamanaD = 0.0; dPop = 0.0; odRuchu = odProbkiRuch
        }
    }
    private fun ogonPostoju(): Boolean {
        val k = stoi ?: return false
        val od = k.od ?: return false
        val d = odleglosc(od, srodekPostoju(k))
        val jest = d >= max(max(2 * Progi.lamanaMin, 2 * sqrt(2.0) * rozrzut(k)), blad(od.n, Progi.lukaMaxMs) * 2)
        if (jest) dopisz(sqrt(max(0.0, d * d - szum2 / od.n)), k.odA, ruch(), false)
        k.od = null
        return jest
    }
    private fun przerwijSlad() {
        ostatnia = null; przedostatnia = null; trzecia = null; kotwica = null; srodek = null; stoi = null; okrCzeka = null; bliskoA = null; kier = null
        wyprz = 0.0; swieze = emptyList(); hist = ArrayDeque(); lamana = ArrayList(); lamanaD = 0.0; kandydaci = emptyList(); dPop = 0.0; postoj = false
        odRuchu = 0.0; odProbkiRuch = 0.0; odProbkiPostoj = 0.0
        odA = aktywny; odczytA = null; lukaOtwarta = false; brakZgloszony = false
        slad = ArrayDeque(listOf(doubleArrayOf(aktywny, razem()))); kotwicaA = aktywny; kotwicaRuch = ruch(); oknoOd = aktywny
    }

    private fun mediana(l: ArrayDeque<Double>) = l.sorted()[l.size shr 1]
    private fun ocenSzum(p: P) {
        val c = ostatnia!!
        val b = przedostatnia ?: return
        val a = trzecia
        if (p.a - c.a > Progi.gestoMs || c.a - b.a > Progi.gestoMs) return
        val d1 = p.a - c.a
        val d2 = c.a - b.a
        val d3 = if (a != null) b.a - a.a else 0.0
        val r2 = if (a != null && max(d1, max(d2, d3)) <= 1.25 * min(d1, min(d2, d3))) {
            val v1 = wektor(a, b); val v2 = wektor(a, c); val v3 = wektor(a, p)
            val rx = v3.x - 3 * v2.x + 3 * v1.x
            val ry = v3.y - 3 * v2.y + 3 * v1.y
            (rx * rx + ry * ry) / 20
        } else {
            val f = d2 / (d1 + d2)
            val v = wektor(b, p); val w = wektor(b, c)
            val rx = w.x - f * v.x
            val ry = w.y - f * v.y
            (rx * rx + ry * ry) / (1 + f * f + (1 - f) * (1 - f))
        }
        reszty.addLast(r2)
        if (reszty.size > Progi.oknoSzumu) reszty.removeFirst()
        if (reszty.size >= 5) szum2 = mediana(reszty) / LN2 / 2
        lagMs1 = d1
    }
    private fun ocenDryf() {
        val n = hist.size
        for ((j, k) in Progi.lagiSzumu.withIndex()) {
            if (n < 3 * k + 1) continue
            val p = hist[n - 1]; val c = hist[n - 1 - k]; val b = hist[n - 1 - 2 * k]; val a = hist[n - 1 - 3 * k]
            val d1 = p.a - c.a
            val d2 = c.a - b.a
            val d3 = b.a - a.a
            if (max(d1, max(d2, d3)) > 1.25 * min(d1, min(d2, d3)) || d1 > k * Progi.gestoMs) continue
            val v1 = wektor(a, b); val v2 = wektor(a, c); val v3 = wektor(a, p)
            val rx = v3.x - 3 * v2.x + 3 * v1.x
            val ry = v3.y - 3 * v2.y + 3 * v1.y
            val l2 = v3.x * v3.x + v3.y * v3.y
            if (hypot(v1.x, v1.y) + hypot(v2.x - v1.x, v2.y - v1.y) + hypot(v3.x - v2.x, v3.y - v2.y) > Progi.oknoDryfuM) continue
            val l = resztyK[j]
            l.addLast(if (l2 > 0) kw(rx * v3.y - ry * v3.x) / l2 / 20 else (rx * rx + ry * ry) / 40)
            if (l.size > Progi.oknoKorelacji) l.removeFirst()
            if (l.size >= 10) { szumK[j] = mediana(l) / .4549; lagMsK[j] = (p.a - a.a) / 3 }
        }
    }
    private fun wysokosc(e: Polozenie) {
        val wys = e.wys ?: return
        if (postoj || (e.wysDokl ?: 0.0) > Progi.wysDoklMax) return
        val kres = max(Progi.wysProg, .5 * (e.wysDokl ?: 0.0))
        wysProbek++
        val x = wysWygl?.let { it + .1 * (wys - it) } ?: wys
        wysWygl = x
        if (wysKier == 0) {
            val lo = min(wysLo ?: x, x)
            val hi = max(wysHi ?: x, x)
            wysLo = lo; wysHi = hi
            if (x - lo >= kres) { wysKier = 1; wysOd = lo; wysEkstr = x } else if (hi - x >= kres) { wysKier = -1; wysOd = hi; wysEkstr = x }
        } else if (wysKier == 1) {
            if (x > wysEkstr) wysEkstr = x
            else if (wysEkstr - x >= kres) { wysWzrost += wysEkstr - wysOd; wysKier = -1; wysOd = wysEkstr; wysEkstr = x }
        } else if (x < wysEkstr) wysEkstr = x
        else if (x - wysEkstr >= kres) { wysSpadek += wysOd - wysEkstr; wysKier = 1; wysOd = wysEkstr; wysEkstr = x }
    }

    private fun nawrot(q: P): Double {
        val b = kotwica!!
        val v = wektor(b, q)
        val l = hypot(v.x, v.y)
        val k0 = kier
        var dod = 0.0
        if (k0 != null && l > 0 && (v.x * k0.x + v.y * k0.y) / l < -.5) {
            var wDrodze = 0.0
            for (w in lamana) { val u = wektor(b, w); wDrodze = max(wDrodze, u.x * k0.x + u.y * k0.y) }
            dod = 2 * max(0.0, wyprz - Progi.nawrotSzum * szum() - wDrodze)
        }
        val z = wektor(lamana.lastOrNull() ?: b, q)
        val zl = hypot(z.x, z.y)
        val nowy = if (zl >= l / 2 && zl > 0) Wektor(z.x / zl, z.y / zl) else if (l > 0) Wektor(v.x / l, v.y / l) else null
        kier = nowy
        wyprz = 0.0
        if (nowy != null) for (r in swieze) { val u = wektor(q, r); wyprz = max(wyprz, u.x * nowy.x + u.y * nowy.y) }
        return dod
    }

    private fun przyjmijOdczyt(p: P, e: Polozenie) {
        lPrzyjete++
        hist.addLast(p)
        if (hist.size > 3 * Progi.lagiSzumu.last() + 1) hist.removeFirst()
        trzecia = przedostatnia; przedostatnia = ostatnia; ostatnia = p
        kandydaci = emptyList()
        swieze = swieze.filter { it.a >= p.a - Progi.usrednianieMs }.takeLast(2) + p
        srodek = policzSrodek()
        odProbkiRuch = 0.0; odProbkiPostoj = 0.0
        odA = p.a
        if (brakZgloszony) { powiedz("sygnal-wrocil"); brakZgloszony = false }
        lukaOtwarta = false
        wysokosc(e)
        przedPrzerwa?.let { przerwy[przerwy.lastIndex] = przerwy.last().copy(metryWLinii = zaokr(odleglosc(it, p), 2)); przedPrzerwa = null }
    }
    private fun odNowa(p: P, e: Polozenie) {
        swieze = emptyList(); hist = ArrayDeque(); bliskoA = null; kier = null; wyprz = 0.0
        przyjmijOdczyt(p, e)
        przedostatnia = null; trzecia = null; kotwica = srodek; lamana = ArrayList(); lamanaD = 0.0; stoi = null; okrCzeka = null; dPop = 0.0; odRuchu = 0.0
        kotwicaA = p.a; kotwicaRuch = ruch()
        slad.addLast(doubleArrayOf(p.a, razem()))
    }

    private fun polozenie(e: Polozenie) {
        lOdczytow++; odczytA = aktywny
        if (e.lat == 0.0 && e.lon == 0.0) { lBledne++; return }
        if (e.dokl > Progi.doklMax) { lSlabe++; return }
        val p = P(e.lat, e.lon, e.dokl, aktywny, e.predkosc, 1.0, lPrzyjete + 1.0)
        val ost = ostatnia
        if (ost == null) {
            if (p.a - odA > Progi.lukaMs && !lukaOtwarta) { luki++; lukiBezSzacunku++ }
            odNowa(p, e)
            return
        }
        val dt = p.a - ost.a
        if (dt <= 0) { lDuplikaty++; return }
        val d0 = odleglosc(ost, p)
        if (d0 - ost.dokl - p.dokl - Progi.skokZapas * szum() > Progi.predkoscMax * dt / 1000) {
            lSkoki++
            val pop = kandydaci.lastOrNull()
            kandydaci = if (pop != null && odleglosc(pop, p) - pop.dokl - p.dokl <= Progi.predkoscMax * (p.a - pop.a) / 1000) kandydaci + p else listOf(p)
            if (kandydaci.size >= Progi.skokPotwierdzenie) { domknij(); bezPomiaru(); przeskoki++; postoj = false; ostatniaLukaA = p.a; odNowa(p, e) }
            return
        }
        if (dt > Progi.lukaMs) {
            if (!lukaOtwarta) luki++
            domknij(); bezPomiaru(); postoj = false
            kotwicaA = ostatnia!!.a; kotwicaRuch = ruch()
            if (dt <= Progi.lukaMaxMs) { lukiSzacowane++; dopisz(d0, p.a, ruch(), true) } else lukiBezSzacunku++
            ostatniaLukaA = p.a
            odNowa(p, e)
            return
        }
        ocenSzum(p)
        przyjmijOdczyt(p, e)
        ocenDryf()
        val q = srodek!!
        okrCzeka?.let { c ->
            val f = min(1.0, max(0.0, (okrOd.a - c.a) / (p.a - c.a)))
            val dod = if (postoj) 0.0 else f * odleglosc(c, p)
            okrazenia.last().metry += dod
            okrOd.m += dod
            okrCzeka = null
        }
        if (postoj) { naPostoju(q); return }
        val k = kotwica!!
        val d = odleglosc(k, q)
        val kres = prog(q) * (if (odRuchu >= Progi.spoczynekMs) 1.5 else 1.0)
        val dBylo = dPop
        dPop = d
        kier?.let { val v = wektor(k, p); wyprz = max(wyprz, v.x * it.x + v.y * it.y) }
        if (d < kres / 2 || bliskoA == null) { bliskoA = q.a; bliskoD = d }
        if (d >= kres && (dBylo >= kres / 2 || d >= 2 * kres)) {
            if (odRuchu >= Progi.spoczynekMs && d < Progi.ruszenieDaleko * kres && d - bliskoD < Progi.predkoscDryfu * (q.a - bliskoA!!) / 1000) { wolneOdrzucone++; return }
            val przyrost = droga(k, q, lamana) + nawrot(q)
            if (max(k.dokl, q.dokl) > Progi.doklDobra) ograniczone += przyrost
            dopisz(przyrost, q.a, ruch() - (p.a - q.a), false)
            kotwica = q; lamana = ArrayList(); lamanaD = 0.0; dPop = 0.0; odRuchu = p.a - q.a; bliskoA = q.a; bliskoD = 0.0
        } else if (d - lamanaD >= max(Progi.lamanaMin, Progi.krokLamanej * blad(q.n, q.a - (lamana.lastOrNull()?.a ?: k.a)))) { lamana.add(q); lamanaD = d }
    }

    private fun naPostoju(q: P) {
        val k = stoi!!
        val b = kotwica!!
        val baza = srodekPostoju(k)
        val d = odleglosc(baza, q)
        val r = max(1.5 * prog(q), max(q.dokl, Progi.rozrzutPostoju * rozrzut(k)))
        if (d < r / 2) {
            k.wyj?.let { w -> k.x += w.x; k.y += w.y; k.xx += w.xx; k.yy += w.yy; k.n += w.n; if (w.daleko) ruszeniaOdrzucone++; k.wyj = null }
            k.wA = q.a; k.wP = postoje - (aktywny - q.a)
            dodajDo(k, q)
            dryfPostoju = max(dryfPostoju, rozrzut(k))
            return
        }
        val w = k.wyj ?: Wyjscie(k.refLat, k.refLon).also { k.wyj = it }
        dodajDo(w, q)
        if (d >= r) { if (w.pozaA == null) w.pozaA = q.a; w.daleko = true } else { w.pozaA = null; k.wR = q.a; k.wRP = postoje - (aktywny - q.a) }
        val poza = w.pozaA
        if (d < Progi.ruszenieDaleko * r && !(poza != null && q.a - poza >= Progi.ruszenieOsiadlMs)) return
        val zOgonem = ogonPostoju()
        val od = if (zOgonem) baza else k.pocz
        val przyrost = cieciwa(odleglosc(od, q), od, q)
        val (odA1, oddaj) = ruszenieOd(k)
        val doA = if (d < Progi.ruszenieDaleko * r) max(odA1, poza!!) else q.a
        postoje -= oddaj; kotwicaA = odA1; kotwicaRuch = ruch() - oddaj
        if (max(b.dokl, q.dokl) > Progi.doklDobra) ograniczone += przyrost
        postoj = false; stoi = null; oknoOd = q.a
        dopisz(przyrost, doA, ruch() - min(oddaj, aktywny - doA), false)
        kotwica = q; lamana = ArrayList(); lamanaD = 0.0; dPop = 0.0; odRuchu = aktywny - doA; bliskoA = q.a; bliskoD = 0.0
    }

    private fun nadzor() {
        val a = aktywny
        while (true) {
            val o = plan?.odcinki?.getOrNull(etap) ?: break
            val kres = etapOd.a + (o.sekundy ?: break) * 1000.0
            if (kres > a) break
            val (a1, m1) = slad.last()
            val (a0, m0) = slad.getOrNull(slad.size - 2) ?: slad.last()
            val ogon = if (ostatnia != null && !postoj && a1 > a0 && kres > a1 && kres - a1 <= Progi.ekstrapolacjaMs) (m1 - m0) / (a1 - a0) * (kres - a1) else 0.0
            koniecOdcinka(Granica(kres, razem() + ogon, ruch() - (a - kres)))
        }
        val o = plan?.odcinki?.getOrNull(etap)
        if (o != null && !zapowiedz) {
            if (o.sekundy != null) {
                val zostalo = etapOd.a + o.sekundy * 1000.0 - a
                if (zostalo <= min(Progi.zapowiedzMs, o.sekundy * 500.0)) { zapowiedz = true; powiedz("koniec-odcinka-za", "ms" to Math.round(zostalo)) }
            } else {
                val zostalo = etapOd.m + o.metry!! - razem()
                if (zostalo <= min(Progi.zapowiedzM, o.metry / 2.0)) { zapowiedz = true; powiedz("koniec-odcinka-za", "metry" to Math.round(zostalo)) }
            }
        }
        val cisza = a - odA
        if (cisza > Progi.lukaMs && !lukaOtwarta) { lukaOtwarta = true; luki++; if (ostatnia == null) lukiBezSzacunku++ }
        if (cisza >= Progi.brakSygnaluMs && !brakZgloszony) { brakZgloszony = true; powiedz("brak-sygnalu") }
        val ost = ostatnia
        if (!postoj && ost != null && cisza <= Progi.lukaMs && !((ost.predkosc ?: -1.0) >= Progi.predkoscMarszu) && odRuchu >= max(Progi.postojMs, 1500 * prog(srodek!!) / Progi.predkoscMarszu + Progi.postojZapasMs)) {
            for (g in arrayOf(okrOd, etapOd)) g.ruch -= max(0.0, min(odRuchu, g.a - (a - odRuchu)))
            kier = null; wyprz = 0.0
            postoj = true
            val k = Postoj(kotwica!!, a - odRuchu, postoje)
            stoi = k
            for (h in hist) if (h.a >= kotwica!!.a) dodajDo(k, h)
            if (k.n == 0.0) dodajDo(k, kotwica!!)
            lamana = ArrayList(); lamanaD = 0.0; postojow++; postoje += odRuchu; odProbkiPostoj += odProbkiRuch; odProbkiRuch = 0.0; odRuchu = 0.0
        }
        ocenTempo(o)
    }

    private fun tempoOkna(od: Double = 0.0, okno: Double = Progi.oknoTempaMs, minMs: Double = Progi.tempoMinMs, minM: Double = Progi.tempoMinM): Double? {
        val (a1, m1) = slad.last()
        if (ostatnia == null || postoj || aktywny - odA > Progi.lukaMs || aktywny - a1 > Progi.tempoSwiezeMs) return null
        val a0 = max(max(a1 - okno, od), max(ostatniaLukaA ?: 0.0, oknoOd))
        if (a1 - a0 < minMs || slad[0][0] > a0) return null
        var i = slad.size - 1
        while (i > 0 && slad[i][0] > a0) i--
        val (aa, ma) = slad[i]
        val (ab, mb) = slad.getOrNull(i + 1) ?: slad[i]
        val m0 = if (ab > aa) ma + (a0 - aa) / (ab - aa) * (mb - ma) else ma
        return if (m1 - m0 >= minM) (a1 - a0) / (m1 - m0) else null
    }
    private fun ocenTempo(o: Odcinek?) {
        val x = uwagi
        val a = aktywny
        val zakres = o?.tempo ?: return
        val tempo = tempoOkna(etapOd.a)
        if (tempo == null) { x.kier = null; x.od = null; x.wZakresieOd = null; return }
        fun strona(v: Double) = if (v < zakres.first) "za-szybko" else if (v > zakres.last) "za-wolno" else null
        val krotkie = tempoOkna(etapOd.a, Progi.oknoKrotkieMs, .8 * Progi.oknoKrotkieMs, Progi.tempoMinM / 4)
        val s = strona(tempo)
        val k = if (s != null && (krotkie == null || strona(krotkie) == s)) s else null
        if (k != null) {
            x.wZakresieOd = null
            if (x.kier != k) { x.kier = k; x.od = a }
            val teraz = tempoOkna(etapOd.a, Progi.oknoTerazMs, .8 * Progi.oknoTerazMs, Progi.tempoMinM / 6)
            val i = if (k == "za-szybko") 0 else 1
            val ostatni = x.ostatni
            if (a - x.od!! >= Progi.tempoPozaMs && x.ile[i] < Progi.tempoNaOdcinek && (ostatni == null || a - ostatni >= Progi.tempoPowtorkaMs) && (teraz == null || strona(teraz) == k)) {
                x.ile[i]++; x.ostatni = a; x.zgloszone = true
                val niepewny = srodek!!.dokl > Progi.doklDobra || ostatniaLukaA?.let { a - it < Progi.oknoTempaMs } == true
                powiedz(k, "tempo" to Math.round(tempo), "zakres" to listOf(zakres.first, zakres.last), "sygnal" to if (niepewny) "ograniczony" else "dobry")
            }
        } else {
            x.kier = null; x.od = null
            if (x.zgloszone && s == null) {
                val od = x.wZakresieOd ?: a.also { x.wZakresieOd = it }
                if (a - od >= Progi.tempoPowrotMs) { x.zgloszone = false; x.wZakresieOd = null; powiedz("w-tempie", "tempo" to Math.round(tempo)) }
            }
        }
    }

    fun przyjmij(e: Zdarzenie): List<Komunikat> {
        sprawdzZdarzenie(e, poprzednie)
        mowa = ArrayList()
        krok(e)
        poprzednie = e
        return mowa
    }
    private fun krok(e: Zdarzenie) {
        val x = e.tresc
        if (x is Start) { plan = x.plan; return }
        val dt = (e.t - t).toDouble()
        t = e.t
        if (x is Wycofaj) { stan = StanSesji.wycofana; return }
        if (x is Przerwa) {
            if (stan == StanSesji.trwa) { domknij(); bezPomiaru(); przedPrzerwa = ostatnia ?: przedPrzerwa }
            przerwy += OpisPrzerwy(x.od, x.`do`, x.`do` - x.od, x.powod, x.zegar, null)
            if (stan == StanSesji.trwa) przerwijSlad()
            powiedz("przerwa")
            return
        }
        if (stan == StanSesji.trwa) uplyw(dt)
        when {
            x == Pauza -> if (stan == StanSesji.trwa) { domknij(); stan = StanSesji.pauza; pauzaT = e.t; powiedz("pauza") }
            x == Wznow -> if (stan == StanSesji.pauza) {
                stan = StanSesji.trwa
                przerwijSlad()
                powiedz("wznowienie")
                wPauzie?.let { (kiedy, p) -> if (kiedy == e.t) polozenie(p) }
                wPauzie = null
            }
            stan == StanSesji.pauza -> if (x is Polozenie) {
                if (e.t == pauzaT && ostatnia != null) { polozenie(x); domknij() }
                pauzaT = null
                wPauzie = e.t to x
            }
            stan == StanSesji.trwa -> {
                if (x is Polozenie) polozenie(x)
                if (x == Okrazenie) okrazenie()
                if (x is Zakoncz) {
                    domknij()
                    if (aktywny - odA > Progi.lukaMs) { if (!lukaOtwarta) { lukaOtwarta = true; luki++ }; bezPomiaru() }
                } else nadzor()
            }
        }
        if (x is Zakoncz) { stan = StanSesji.zakonczona; powiedz("koniec") }
    }
    private fun okrazenie() {
        domknij()
        val czas = aktywny - okrOd.a
        if (czas <= 0) return
        okrazenia += PomiarOkrazenia(okrazenia.size + 1, max(0.0, razem() - okrOd.m), czas, min(czas, max(0.0, ruch() - okrOd.ruch)))
        okrOd = Granica(aktywny, max(razem(), okrOd.m), ruch())
        val ost = ostatnia
        okrCzeka = if (ost != null && aktywny - ost.a <= Progi.gestoMs) srodek else null
    }

    fun stan(): Stan {
        val e = poprzednie ?: throw BladKontraktu("pusty")
        if (stan == StanSesji.wycofana) return Stan(e.sesja, stan, t, null, null, null, null, null, null, null, null, emptyList(), emptyList(), emptyList(), emptyList(), null)
        val trwa = stan == StanSesji.trwa
        val r = ruch()
        val lacznie = razem()
        val sygnal = if (stan == StanSesji.pauza) null else if (ostatnia != null && aktywny - odA <= Progi.lukaMs) Sygnal.dobry else if (odczytA?.let { aktywny - it <= Progi.lukaMs } == true) Sygnal.slaby else Sygnal.brak
        val okno = if (trwa) tempoOkna()?.let { zaokr(it) } else null
        val o = plan?.odcinki?.getOrNull(etap)
        val slabe = if (lacznie > 0) (szac + ograniczone) / lacznie else 0.0
        val bez = if (aktywny > 0) bezPomiaruMs / aktywny else 0.0
        val ocena = if (lacznie <= 0) "brak" else if (slabe > .2 || bez > .2) "słaba"
            else if (slabe > .02 || bez > .02 || przerwy.isNotEmpty() || przeskoki > 0 || dryfPostoju >= Progi.dryfOd || ruszeniaOdrzucone > 0) "ograniczona" else "pełna"
        val odM = lacznie - okrOd.m
        return Stan(
            e.sesja, stan, t, t, Math.round(aktywny), if (m > 0) Math.round(r) else null,
            zaokr(m, 2), zaokr(szac, 2), if (lacznie > 0) zaokr(aktywny / lacznie) else null, okno, sygnal,
            kilometry.toList(), okrazenia.map { it.copy(metry = zaokr(it.metry, 2)) }, odcinki.map { it.copy(metry = zaokr(it.metry, 2)) }, przerwy.toList(),
            Szczegoly(
                r, postoje, bezPomiaruMs,
                Tempa(if (trwa) tempoOkna(0.0, Progi.oknoKrotkieMs, .8 * Progi.oknoKrotkieMs, Progi.tempoMinM / 4)?.let { zaokr(it) } else null, okno,
                    kilometry.lastOrNull()?.let { zaokr(it.czasAktywnyMs / 1000.0) }, if (odM >= Progi.tempoMinM) zaokr((aktywny - okrOd.a) / odM) else null,
                    if (m > 0) zaokr(r / m) else null, if (m > 0) zaokr((aktywny - bezPomiaruMs) / m) else null),
                o?.let {
                    val dm = lacznie - etapOd.m
                    val da = aktywny - etapOd.a
                    val teraz = if (trwa) tempoOkna(etapOd.a) else null
                    Biezacy(etap + 1, plan!!.odcinki.size, it.rodzaj, zaokr(dm, 2), da, teraz?.let { v -> zaokr(v) }, it.tempo,
                        it.metry?.let { x -> max(0.0, zaokr(x - dm, 2)) }, it.sekundy?.let { x -> max(0.0, x * 1000.0 - da) }, plan!!.odcinki.getOrNull(etap + 1),
                        if (teraz == null || it.tempo == null) null else if (teraz < it.tempo.first) "szybciej" else if (teraz > it.tempo.last) "wolniej" else "w-zakresie")
                },
                planKoniec, postoj, postojow, Luki(luki, lukiSzacowane, lukiBezSzacunku, przeskoki),
                Wysokosc(Math.round(wysWzrost + if (wysKier == 1) wysEkstr - wysOd else 0.0), Math.round(wysSpadek + if (wysKier == -1) wysOd - wysEkstr else 0.0), if (wysProbek == 0) "brak" else if (wysProbek >= .8 * lPrzyjete) "dobra" else "ograniczona"),
                Jakosc(lOdczytow, lPrzyjete, lBledne, lSlabe, lSkoki, lDuplikaty, 0, zaokr(szum(), 2), zaokr(sqrt(korelacja(Progi.lukaMaxMs) / 2), 2), zaokr(dryfPostoju, 2), ruszeniaOdrzucone, wolneOdrzucone, zaokr(ograniczone, 2),
                    if (aktywny > 0) zaokr(1 - bez, 4) else null, ocena),
            ),
        )
    }
    private companion object { val LN2 = ln(2.0) }
}
