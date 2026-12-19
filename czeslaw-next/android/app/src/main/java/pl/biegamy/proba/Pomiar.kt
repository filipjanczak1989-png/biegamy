package pl.biegamy.proba

import android.app.*
import android.content.Intent
import android.content.pm.ServiceInfo
import android.location.*
import android.os.*
import android.speech.tts.TextToSpeech
import android.webkit.*
import org.json.JSONObject

class Pomiar : Service(), LocationListener {
    companion object {
        var tekst = "BiegaMy Run · tryb testowy"
        var dziala = false
    }
    private val ui = Handler(Looper.getMainLooper())
    private val historia by lazy { getSharedPreferences("biegi", MODE_PRIVATE) }
    private val lokacja by lazy { getSystemService(LocationManager::class.java) }
    private var silnik: WebView? = null
    private var pas: Pas? = null
    private var gotowy = false
    private var koniec = false
    private var nr = 0L
    private var zapis = false
    private var ostatni = 0L
    private var glos: TextToSpeech? = null
    private var mowa = false
    override fun onBind(intent: Intent?) = null
    private fun teraz() = SystemClock.elapsedRealtime()

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        val akcja = intent?.action ?: return START_NOT_STICKY
        if (akcja == "stop" && !gotowy) {
            zakoncz()
        } else if (akcja in listOf("pauza", "wznow", "kolo", "stop")) {
            wyslij(akcja)
        } else if (!dziala && intent != null && akcja in listOf("start", "odzyskaj")) {
            dziala = true
            tekst = "Przygotowuję pomiar."
            zapis = intent.getBooleanExtra("zapis", false)
            runCatching { uruchom(akcja, intent.getStringExtra("pas")) }
                .onFailure { zakoncz("Nie można uruchomić usługi. Sprawdź uprawnienia.") }
        }
        return START_NOT_STICKY
    }

    private fun uruchom(akcja: String, adres: String?) {
        val manager = getSystemService(NotificationManager::class.java)
        manager.createNotificationChannel(NotificationChannel("bieg", "Aktywny bieg", NotificationManager.IMPORTANCE_LOW))
        val stop = PendingIntent.getService(this, 1, Intent(this, Pomiar::class.java).setAction("stop"), PendingIntent.FLAG_IMMUTABLE)
        val powiadomienie = Notification.Builder(this, "bieg").setContentTitle("BiegaMy Run")
            .setContentText("Trwa próba GPS").setSmallIcon(android.R.drawable.ic_menu_mylocation)
            .setOngoing(true).addAction(android.R.drawable.ic_delete, "Stop", stop).build()
        val ble = if (adres != null) ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE else 0
        startForeground(23, powiadomienie, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION or ble)
        val odtworz = if (akcja == "odzyskaj") historia.getString("stan", null)
            ?: return zakoncz("Brak dostępnego zapisu.") else null
        if (akcja == "start" && zapis && historia.contains("stan")) {
            return zakoncz("Najpierw odzyskaj i zakończ poprzednią sesję.")
        }
        glos = TextToSpeech(this) { status ->
            if (status == TextToSpeech.SUCCESS && !koniec) {
                val v = glos?.voices?.firstOrNull { it.locale.language == "pl" && !it.isNetworkConnectionRequired }
                if (v != null) mowa = glos?.setVoice(v) == TextToSpeech.SUCCESS
            }
        }
        silnik = WebView(this).apply {
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            settings.blockNetworkLoads = true
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(w: WebView, url: String) {
                    if (koniec || gotowy) return
                    val stan = JSONObject.quote(odtworz ?: "null")
                    w.evaluateJavascript("otworz(JSON.parse($stan),${teraz()})") { ok ->
                        if (!koniec && ok == "true") {
                            gotowy = true
                            runCatching {
                                lokacja.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0f, this@Pomiar)
                                if (adres != null) pas = Pas(this@Pomiar, adres) { wyslij("pomiar", puls = it) }.also { it.polacz() }
                                ui.post(tik)
                            }.onFailure { zakoncz("Brak dostępu do GPS.") }
                        } else zakoncz("Błąd odtworzenia silnika.")
                    }
                }
            }
            loadDataWithBaseURL(null, assets.open("silnik.html").bufferedReader().use { it.readText() },
                "text/html", "utf-8", null)
        }
        ui.postDelayed({ if (!gotowy) zakoncz("Przekroczono czas startu.") }, 15000)
    }

    private val tik = object : Runnable {
        override fun run() {
            if (koniec) return
            wyslij("pomiar")
            ui.postDelayed(this, 2000)
        }
    }

    override fun onLocationChanged(p: Location) {
        if (p.hasAccuracy() && !p.isMock && teraz() - p.elapsedRealtimeNanos / 1000000 in 0L..3000L) wyslij("pomiar", p)
    }

    private fun wyslij(typ: String, p: Location? = null, puls: Int? = null) {
        if (koniec || !gotowy) return
        val t = teraz()
        val e = JSONObject().put("typ", typ).put("nr", ++nr).put("t", t)
        if (p != null) {
            e.put("gps", JSONObject().put("lat", p.latitude).put("lon", p.longitude).put("dokladnosc", p.accuracy.toDouble()))
            if (p.hasAltitude() && p.hasVerticalAccuracy() && p.verticalAccuracyMeters <= 10) e.put("wysokosc", p.altitude)
        }
        if (puls != null) e.put("bpm", puls)
        if (typ == "stop") {
            gotowy = false
            ui.removeCallbacks(tik)
            ui.postDelayed({ zakoncz() }, 3000)
        }
        silnik?.evaluateJavascript("przyjmij($e)") { wynik ->
            if (koniec) return@evaluateJavascript
            runCatching {
                val w = JSONObject(wynik)
                val suma = "${w.getLong("ms") / 1000} s · ${w.getDouble("m").toInt()} m"
                val tempo = if (w.isNull("srednie")) "?" else w.getDouble("srednie").toInt().toString()
                val bpm = if (w.isNull("bpm")) "?" else w.getInt("bpm").toString()
                tekst = (if (w.getBoolean("pauza")) "Pauza\n" else "") + "$suma\n$tempo s/km · $bpm ud./min"
                if (mowa && !w.isNull("komunikat")) {
                    glos?.speak(w.getString("komunikat"), TextToSpeech.QUEUE_FLUSH, null, "wskazowka")
                }
                if (w.getBoolean("koniec")) {
                    if (zapis) {
                        val stare = historia.getString("historia", "").orEmpty()
                        historia.edit().remove("stan").putString("historia", ("$suma\n$stare").lines().take(30).joinToString("\n")).apply()
                    }
                    zakoncz("Zakończono · $suma")
                } else if (zapis && (t - ostatni >= 10000 || typ != "pomiar")) {
                    historia.edit().putString("stan", w.getJSONObject("zapis").toString()).apply()
                    ostatni = t
                }
            }.onFailure { zakoncz("Nieprawidłowy wynik pomiaru.") }
        }
    }
    private fun zakoncz(opis: String = "Zatrzymano") {
        koniec = true
        tekst = opis
        stopSelf()
    }
    override fun onDestroy() {
        koniec = true
        dziala = false
        ui.removeCallbacksAndMessages(null)
        runCatching { lokacja.removeUpdates(this) }
        pas?.zamknij()
        glos?.stop()
        glos?.shutdown()
        silnik?.destroy()
        stopForeground(STOP_FOREGROUND_REMOVE)
        super.onDestroy()
    }
}
