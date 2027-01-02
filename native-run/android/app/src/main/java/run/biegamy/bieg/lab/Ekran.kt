package run.biegamy.bieg.lab

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.*
import java.io.ByteArrayInputStream
import run.biegamy.bieg.silnik.*

// Host ekranu. Pochodzi z one/android (Panel.kt): te same zamknięte zasoby i ta sama polityka treści, bez internetu.
// Można go zamknąć w dowolnej chwili. Pomiar żyje w usłudze Pomiar.
class Ekran : Activity() {
    private lateinit var okno: WebView
    private val sesje by lazy { Sesje(this) }
    private val pliki by lazy { Pliki(this, sesje) }
    private val wysylka by lazy { OknaWysylki(this) }
    @Volatile private var widoczny = false
    private var poZgodzie: (() -> Unit)? = null
    private val lokacja by lazy { getSystemService(LocationManager::class.java) }
    private var rozgrzewka: LocationListener? = null
    private var pytanie: AlertDialog? = null
    @Volatile private var proba: Glos? = null

    private fun zasob(uri: Uri): WebResourceResponse? {
        val droga = uri.encodedPath ?: return null
        if (uri.encodedQuery != null || !Regex("/([a-z0-9_-]+[.][a-z]+)?").matches(droga)) return null
        val plik = if (droga == "/") "index.html" else droga.drop(1)
        val typ = when (plik.substringAfterLast('.')) { "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; "ttf" -> "font/ttf"; "webp" -> "image/webp"; else -> return null }
        val naglowki = mapOf("Content-Security-Policy" to "default-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'", "X-Content-Type-Options" to "nosniff")
        return try { WebResourceResponse(typ, if (typ.startsWith("text/")) "utf-8" else null, 200, "OK", naglowki, assets.open(plik)) } catch (_: java.io.IOException) { null }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(stan: Bundle?) {
        super.onCreate(stan)
        if (puls().zajeta == null) sesje.magazyn.usunPuste()
        okno = WebView(this)
        okno.setBackgroundColor(Color.rgb(7, 7, 10))
        okno.fitsSystemWindows = true
        okno.isSaveEnabled = false
        okno.settings.apply { javaScriptEnabled = true; domStorageEnabled = true; allowFileAccess = false; allowContentAccess = false; cacheMode = WebSettings.LOAD_NO_CACHE; setGeolocationEnabled(false); javaScriptCanOpenWindowsAutomatically = false }
        WebView.setWebContentsDebuggingEnabled(false)
        okno.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(request: PermissionRequest) = request.deny()
            // Miejsce błędu, bez jego treści: w logach nie ma danych treningu.
            override fun onConsoleMessage(m: ConsoleMessage): Boolean { if (m.messageLevel() == ConsoleMessage.MessageLevel.ERROR) android.util.Log.w("NativeRun", "ekran ${m.sourceId().substringAfterLast('/')}:${m.lineNumber()}"); return true }
        }
        okno.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(view: WebView, r: WebResourceRequest) = true
            override fun shouldInterceptRequest(view: WebView, r: WebResourceRequest): WebResourceResponse =
                (if (r.url.scheme == "https" && r.url.encodedAuthority == HOST && r.method == "GET") zasob(r.url) else null) ?: WebResourceResponse("text/plain", "utf-8", 403, "Blocked", emptyMap(), ByteArrayInputStream(byteArrayOf()))
            // Zabity renderer zabiera ekran, nie pomiar.
            override fun onRenderProcessGone(view: WebView, d: RenderProcessGoneDetail): Boolean { recreate(); return true }
        }
        okno.addJavascriptInterface(Most(), "NativeRun")
        setContentView(okno)
        okno.loadUrl("https://$HOST/")
        if (stan == null) wysylka.zOdnosnika(intent?.data)
    }
    // „Zacznij bieg” w BiegaMy tylko otwiera tę aplikację. Pomiar i tak rusza dopiero po pytaniu, na które odpowiada człowiek.
    override fun onNewIntent(i: Intent) { super.onNewIntent(i); wysylka.zOdnosnika(i.data) }
    override fun onResume() { super.onResume(); widoczny = true; okno.onResume(); Wysylka.z(this).wTle() }
    override fun onPause() { widoczny = false; pytanie?.dismiss(); koniecRozgrzewki(); okno.onPause(); super.onPause() }
    override fun onDestroy() { proba?.zamknij(); okno.removeJavascriptInterface("NativeRun"); okno.destroy(); super.onDestroy() }

    // most-1. Zamknięta lista poleceń, bez adresów, plików i kodu.
    inner class Most {
        @JavascriptInterface
        fun wyslij(json: String): String = Json.zapisz(runCatching { if (json.length > 100_000) throw BladKontraktu("za-dlugie"); wykonaj(Json.czytaj(json) as? Map<*, *> ?: throw BladKontraktu("koperta")) }
            .getOrElse { linkedMapOf("v" to 1, "ok" to false, "powod" to ((it as? BladKontraktu)?.powod ?: "blad")) })
    }
    private fun ok(vararg x: Pair<String, Any?>) = linkedMapOf<String, Any?>("v" to 1, "ok" to true, *x)
    private fun puls() = Puls.czytaj(this)
    private fun intencja(akcja: String) = Intent(this, Pomiar::class.java).setAction(akcja).putExtra("glos", sesje.glos)
    private fun usluga(akcja: String) { if (puls().aktywna == null) throw BladKontraktu("brak-treningu"); startService(intencja(akcja)) }

    private fun wykonaj(q: Map<*, *>): Map<String, Any?> {
        val typ = q["typ"] as? String
        val pola = when (typ) { "start" -> setOf("v", "typ", "rodzaj", "plan"); "wznowPrzerwana", "zakonczPrzerwana", "wycofaj", "trening", "przebieg", "podsumowanie", "wyslij" -> setOf("v", "typ", "sesja"); "glos" -> setOf("v", "typ", "wlaczony"); else -> setOf("v", "typ") }
        if (q["v"] != 1L || q.keys != pola) throw BladKontraktu("koperta")
        val sesja = q["sesja"] as? String
        val p = puls()
        if ("sesja" in pola && (sesja == null || sesja !in sesje.lista() || sesja == p.zajeta)) throw BladKontraktu("sesja")
        when (typ) {
            "stan" -> return ok("stan" to p.stan, "przerwana" to if (p.zajeta == null) sesje.przerwana(null) else null, "blad" to p.blad, "zdrowie" to if (p.aktywna == null) null else linkedMapOf("ciszaMs" to p.ciszaMs, "lokalizacja" to lokacja.isProviderEnabled(LocationManager.GPS_PROVIDER)), "opis" to p.opis,
                "glos" to linkedMapOf("wlaczony" to sesje.glos, "stan" to (p.glos ?: proba?.stan)))
            "trening" -> return ok("trening" to sesje.trening(sesja!!))
            "glos" -> {
                sesje.glos = q["wlaczony"] as? Boolean ?: throw BladKontraktu("glos")
                if (p.aktywna != null) usluga(Pomiar.GLOS)
                // Przed biegiem człowiek od razu słyszy, czy głos działa i skąd dochodzi.
                else if (sesje.glos) (proba ?: Glos(this).also { proba = it }).run { ustaw(true); powiedz("Tu Wiesław. W biegu będę mówił tyle, ile trzeba.", true) }
                else proba?.ustaw(false)
            }
            "sesje" -> return ok("sesje" to sesje.lista().take(20).map { sesje.opis(it, p.aktywna) })
            "przebieg" -> return ok("przebieg" to sesje.przebieg(sesja!!))
            // Wersja, podpis i telefon: do sprawdzenia aktualizacji i do karty próby. Bez numerów seryjnych.
            "oAplikacji" -> return ok("aplikacja" to linkedMapOf("wersja" to BuildConfig.VERSION_NAME, "kod" to BuildConfig.VERSION_CODE, "podpis" to podpis(), "android" to Build.VERSION.RELEASE, "telefon" to "${Build.MANUFACTURER} ${Build.MODEL}"))
            "wysylka" -> return ok("wysylka" to Wysylka.z(this).opis())
            // Wysyła i łączy człowiek, w oknie systemu, przy aplikacji na ekranie.
            "polacz", "rozlacz", "wyslij", "otworzOne" -> {
                if (!widoczny) throw BladKontraktu("ekran-niewidoczny")
                if (typ == "wyslij" && sesje.opis(sesja!!, null)["stan"] != "zakonczona") throw BladKontraktu("niezakonczony")
                if (typ != "polacz" && Wysylka.z(this).kolejka.polaczenie() == null) throw BladKontraktu("brak-polaczenia")
                runOnUiThread { when (typ) { "polacz" -> wysylka.polacz(); "rozlacz" -> wysylka.rozlacz(); "otworzOne" -> runCatching { wysylka.otworz() }; else -> runCatching { wysylka.wyslij(sesja!!) } } }
            }
            "kopia", "przywroc", "podsumowanie" -> {
                if (p.zajeta != null) throw BladKontraktu("trwa-inny")
                if (!widoczny) throw BladKontraktu("ekran-niewidoczny")
                if (pliki.zajete) throw BladKontraktu("pliki-zajete")
                if (typ == "kopia" && sesje.lista().isEmpty()) throw BladKontraktu("nie-ma-czego")
                if (typ == "podsumowanie" && sesje.opis(sesja!!, null)["stan"] != "zakonczona") throw BladKontraktu("niezakonczony")
                runOnUiThread { when (typ) { "kopia" -> pliki.kopia(); "przywroc" -> pliki.przywroc(); else -> pliki.podsumowanie(sesja!!) } }
            }
            "pauza" -> usluga(Pomiar.PAUZA)
            "wznow" -> usluga(Pomiar.WZNOW)
            "okrazenie" -> usluga(Pomiar.OKRAZENIE)
            "zakoncz" -> usluga(Pomiar.ZAKONCZ)
            "start" -> {
                val rodzaj = q["rodzaj"] as? String
                if (rodzaj == null || !Regex("[\\p{L} -]{2,40}").matches(rodzaj)) throw BladKontraktu("rodzaj")
                Koperta.plan(q["plan"])
                if (p.zajeta != null) throw BladKontraktu("trwa-inny")
                if (pliki.zajete) throw BladKontraktu("pliki-zajete")
                if (!SejfTelefonu.dziala()) throw BladKontraktu("brak-klucza")
                if (sesje.przerwana(null) != null) throw BladKontraktu("jest-przerwana")
                if (filesDir.usableSpace < 50_000_000) throw BladKontraktu("brak-miejsca")
                zacznij(intencja(Pomiar.START).putExtra("rodzaj", rodzaj).putExtra("plan", Json.zapisz(q["plan"])))
            }
            "wznowPrzerwana" -> { if (p.zajeta != null) throw BladKontraktu("trwa-inny"); zacznij(intencja(Pomiar.KONTYNUUJ).putExtra("sesja", sesja)) }
            "zakonczPrzerwana" -> sesje.zakoncz(sesja!!)
            "wycofaj" -> {
                sesje.wycofaj(sesja!!)
                // Bieg potwierdzony w BiegaMy zostaje w dzienniku, tam usuwa się go osobno. Ten w drodze trzeba odwołać, bo mógł dojść.
                val w = Wysylka.z(this)
                if (w.kolejka.stan(sesja)?.stan in setOf(run.biegamy.bieg.wysylka.StanWysylki.oczekuje, run.biegamy.bieg.wysylka.StanWysylki.decyzja) && w.kolejka.wycofaj(sesja)) { w.zaplanuj(System.currentTimeMillis()); w.wTle() }
            }
            else -> throw BladKontraktu("polecenie")
        }
        return ok()
    }

    // Pomiar zaczyna człowiek: natywne pytanie, zgoda systemu i aplikacja widoczna na ekranie. Strona w WebView sama go nie włączy.
    private fun zacznij(i: Intent) {
        if (!widoczny) throw BladKontraktu("ekran-niewidoczny")
        runOnUiThread { if (!isFinishing && pytanie == null) zeZgoda { zapytaj(i) } }
    }
    // Odbiornik szuka satelitów, dopóki widać to pytanie. Odczyty z tej chwili tylko pokazują gotowość: niczego nie zapisujemy i nie liczymy.
    // Bez tego pierwsze sekundy biegu przepadały, bo zegar ruszał przed pierwszym odczytem (NRU-01).
    @SuppressLint("MissingPermission")
    private fun zapytaj(i: Intent) {
        if (!widoczny || isFinishing) return
        val opis = "Telefon będzie zapisywał czas i trasę, także przy wygaszonym ekranie, aż zakończysz trening. Zapis zostaje w tym telefonie."
        val d = AlertDialog.Builder(this).setTitle(if (i.action == Pomiar.START) "Rozpocząć pomiar?" else "Wznowić pomiar?")
            .setMessage("Szukam GPS. Najlepiej stań pod gołym niebem.\n\n$opis")
            .setNegativeButton("Nie teraz", null)
            .setPositiveButton("Zacznij bez GPS") { _, _ -> if (widoczny) startForegroundService(i) }.create()
        pytanie = d
        // Usługa przejmuje działający odbiornik, więc tutaj gasimy go z opóźnieniem, a nie w tej samej chwili.
        d.setOnDismissListener { pytanie = null; okno.postDelayed({ if (pytanie == null) koniecRozgrzewki() }, 3000) }
        d.show()
        // Pełny obiekt zamiast lambdy: na Androidzie 9 i 10 pozostałe metody nie mają treści domyślnej.
        val r = object : LocationListener {
            override fun onLocationChanged(p: Location) {
                if (pytanie !== d || !p.hasAccuracy()) return
                val dobry = p.accuracy <= Progi.doklDobra
                d.setMessage((if (dobry) "GPS gotowy, dokładność ${Math.round(p.accuracy)} m." else "GPS łapie sygnał, dokładność ${Math.round(p.accuracy)} m. Jeszcze chwila.") + "\n\n$opis")
                if (dobry) d.getButton(AlertDialog.BUTTON_POSITIVE).text = "Rozpocznij"
            }
            override fun onProviderDisabled(provider: String) {}
            override fun onProviderEnabled(provider: String) {}
            @Deprecated("Deprecated in Java") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}
        }
        koniecRozgrzewki()
        rozgrzewka = r
        lokacja.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, r, mainLooper)
    }
    @Deprecated("Deprecated in Java")
    override fun onActivityResult(nr: Int, wynik: Int, dane: Intent?) { super.onActivityResult(nr, wynik, dane); pliki.wynik(nr, dane?.data.takeIf { wynik == RESULT_OK }) }
    @Suppress("DEPRECATION")
    private fun podpis(): String? = runCatching {
        val c = packageManager.getPackageInfo(packageName, PackageManager.GET_SIGNING_CERTIFICATES).signingInfo!!.apkContentsSigners.single().toByteArray()
        java.security.MessageDigest.getInstance("SHA-256").digest(c).joinToString("") { "%02x".format(it) }
    }.getOrNull()
    private fun koniecRozgrzewki() { rozgrzewka?.let { lokacja.removeUpdates(it) }; rozgrzewka = null }
    private fun ma(p: String) = checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED
    private fun zeZgoda(dalej: () -> Unit) {
        val brak = listOfNotNull(Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION, if (Build.VERSION.SDK_INT >= 33) Manifest.permission.POST_NOTIFICATIONS else null).filterNot(::ma)
        if (ma(Manifest.permission.ACCESS_FINE_LOCATION) && brak.isEmpty()) return gdyWlaczona(dalej)
        poZgodzie = dalej
        requestPermissions(brak.toTypedArray(), 7)
    }
    override fun onRequestPermissionsResult(kod: Int, nazwy: Array<out String>, wyniki: IntArray) {
        super.onRequestPermissionsResult(kod, nazwy, wyniki)
        val dalej = poZgodzie.also { poZgodzie = null } ?: return
        // Wynik przychodzi przed onResume, więc start czeka na pełny powrót ekranu.
        if (ma(Manifest.permission.ACCESS_FINE_LOCATION)) okno.postDelayed({ gdyWlaczona(dalej) }, 300)
        else AlertDialog.Builder(this).setMessage("Bez dokładnej lokalizacji nie zmierzę dystansu. Możesz ją włączyć w ustawieniach aplikacji.").setPositiveButton("Rozumiem", null).show()
    }
    private fun gdyWlaczona(dalej: () -> Unit) {
        if (lokacja.isProviderEnabled(LocationManager.GPS_PROVIDER)) dalej()
        else AlertDialog.Builder(this).setMessage("Lokalizacja w telefonie jest wyłączona. Włącz ją i spróbuj ponownie.").setPositiveButton("Rozumiem", null).show()
    }
    private companion object { const val HOST = "appassets.androidplatform.net" }
}
