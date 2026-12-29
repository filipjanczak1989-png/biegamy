package run.biegamy.bieg.lab

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.AlertDialog
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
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
    @Volatile private var widoczny = false
    private var poZgodzie: (() -> Unit)? = null

    private fun zasob(uri: Uri): WebResourceResponse? {
        val droga = uri.encodedPath ?: return null
        if (uri.encodedQuery != null || !Regex("/([a-z0-9_-]+[.][a-z]+)?").matches(droga)) return null
        val plik = if (droga == "/") "index.html" else droga.drop(1)
        val typ = when (plik.substringAfterLast('.')) { "html" -> "text/html"; "js", "mjs" -> "text/javascript"; "css" -> "text/css"; else -> return null }
        val naglowki = mapOf("Content-Security-Policy" to "default-src 'self'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; worker-src 'none'", "X-Content-Type-Options" to "nosniff")
        return try { WebResourceResponse(typ, "utf-8", 200, "OK", naglowki, assets.open(plik)) } catch (_: java.io.IOException) { null }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(stan: Bundle?) {
        super.onCreate(stan)
        okno = WebView(this)
        okno.setBackgroundColor(Color.rgb(7, 7, 10))
        okno.fitsSystemWindows = true
        okno.isSaveEnabled = false
        okno.settings.apply { javaScriptEnabled = true; allowFileAccess = false; allowContentAccess = false; blockNetworkLoads = false; cacheMode = WebSettings.LOAD_NO_CACHE; setGeolocationEnabled(false); javaScriptCanOpenWindowsAutomatically = false }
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
    }
    override fun onResume() { super.onResume(); widoczny = true; okno.onResume() }
    override fun onPause() { widoczny = false; okno.onPause(); super.onPause() }
    override fun onDestroy() { okno.removeJavascriptInterface("NativeRun"); okno.destroy(); super.onDestroy() }

    // most-1. Zamknięta lista poleceń, bez adresów, plików i kodu.
    inner class Most {
        @JavascriptInterface
        fun wyslij(json: String): String = Json.zapisz(runCatching { if (json.length > 100_000) throw BladKontraktu("za-dlugie"); wykonaj(Json.czytaj(json) as? Map<*, *> ?: throw BladKontraktu("koperta")) }
            .getOrElse { linkedMapOf("v" to 1, "ok" to false, "powod" to ((it as? BladKontraktu)?.powod ?: "blad")) })
    }
    private fun ok(vararg x: Pair<String, Any?>) = linkedMapOf<String, Any?>("v" to 1, "ok" to true, *x)
    private fun usluga(akcja: String) { if (Pomiar.aktywna == null) throw BladKontraktu("brak-treningu"); startService(Intent(this, Pomiar::class.java).setAction(akcja)) }

    private fun wykonaj(q: Map<*, *>): Map<String, Any?> {
        val typ = q["typ"] as? String
        val pola = when (typ) { "start" -> setOf("v", "typ", "rodzaj", "plan"); "wznowPrzerwana", "zakonczPrzerwana", "wycofaj" -> setOf("v", "typ", "sesja"); else -> setOf("v", "typ") }
        if (q["v"] != 1L || q.keys != pola) throw BladKontraktu("koperta")
        val sesja = q["sesja"] as? String
        if ("sesja" in pola && (sesja == null || sesja !in sesje.lista() || sesja == Pomiar.aktywna)) throw BladKontraktu("sesja")
        when (typ) {
            "stan" -> return ok("stan" to Pomiar.migawka?.takeIf { Pomiar.aktywna != null }?.let(Koperta::stan), "przerwana" to if (Pomiar.aktywna == null) sesje.przerwana(null) else null, "blad" to Pomiar.blad)
            "sesje" -> return ok("sesje" to sesje.lista().take(30).map { sesje.opis(it, Pomiar.aktywna) })
            "pauza" -> usluga(Pomiar.PAUZA)
            "wznow" -> usluga(Pomiar.WZNOW)
            "okrazenie" -> usluga(Pomiar.OKRAZENIE)
            "zakoncz" -> usluga(Pomiar.ZAKONCZ)
            "start" -> {
                val rodzaj = q["rodzaj"] as? String
                if (rodzaj == null || !Regex("[\\p{L} -]{2,40}").matches(rodzaj)) throw BladKontraktu("rodzaj")
                Koperta.plan(q["plan"])
                if (Pomiar.aktywna != null) throw BladKontraktu("trwa-inny")
                if (sesje.przerwana(null) != null) throw BladKontraktu("jest-przerwana")
                zacznij(Intent(this, Pomiar::class.java).setAction(Pomiar.START).putExtra("rodzaj", rodzaj).putExtra("plan", Json.zapisz(q["plan"])))
            }
            "wznowPrzerwana" -> { if (Pomiar.aktywna != null) throw BladKontraktu("trwa-inny"); zacznij(Intent(this, Pomiar::class.java).setAction(Pomiar.KONTYNUUJ).putExtra("sesja", sesja)) }
            "zakonczPrzerwana" -> sesje.zakoncz(sesja!!)
            "wycofaj" -> sesje.wycofaj(sesja!!)
            else -> throw BladKontraktu("polecenie")
        }
        return ok()
    }

    // Pomiar zaczyna człowiek: natywne pytanie, zgoda systemu i aplikacja widoczna na ekranie. Strona w WebView sama go nie włączy.
    private fun zacznij(i: Intent) {
        if (!widoczny) throw BladKontraktu("ekran-niewidoczny")
        runOnUiThread {
            if (isFinishing) return@runOnUiThread
            AlertDialog.Builder(this).setTitle(if (i.action == Pomiar.START) "Rozpocząć pomiar?" else "Wznowić pomiar?")
                .setMessage("Telefon będzie zapisywał czas i trasę, także przy wygaszonym ekranie, aż zakończysz trening. Zapis zostaje w tym telefonie.")
                .setNegativeButton("Nie teraz", null)
                .setPositiveButton("Rozpocznij") { _, _ -> zeZgoda { if (widoczny) startForegroundService(i) } }.show()
        }
    }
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
        if (getSystemService(LocationManager::class.java).isProviderEnabled(LocationManager.GPS_PROVIDER)) dalej()
        else AlertDialog.Builder(this).setMessage("Lokalizacja w telefonie jest wyłączona. Włącz ją i spróbuj ponownie.").setPositiveButton("Rozumiem", null).show()
    }
    private companion object { const val HOST = "appassets.androidplatform.net" }
}
