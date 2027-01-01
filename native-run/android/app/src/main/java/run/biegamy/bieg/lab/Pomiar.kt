package run.biegamy.bieg.lab

import android.Manifest
import android.annotation.SuppressLint
import android.app.*
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.content.pm.ServiceInfo
import android.location.Location
import android.location.LocationListener
import android.location.LocationManager
import android.os.*
import android.util.Log
import java.util.UUID
import run.biegamy.bieg.dziennik.BrakKlucza
import run.biegamy.bieg.dziennik.Dziennik
import run.biegamy.bieg.silnik.*

// Aktywny trening. Nie wie nic o ekranie: działa tak samo, gdy ekran zgasł albo aplikacja została zamknięta.
// Kolejność przy każdym zdarzeniu: dziennik, silnik, dopiero potem głos i powiadomienie.
class Pomiar : Service(), LocationListener {
    private val watek = HandlerThread("pomiar").apply { start() }
    private lateinit var kolejka: Handler
    private val sesje by lazy { Sesje(this) }
    private val lokacja by lazy { getSystemService(LocationManager::class.java) }
    private var glos: Glos? = null
    private var procesor: PowerManager.WakeLock? = null
    private var dziennik: Dziennik? = null
    private var silnik = Silnik()
    private var sesja: String? = null
    private var poczatek = 0L
    private var ostatniTakt = 0L
    private var ostatniePowiadomienie = 0L
    private var pauza = false
    @Volatile private var zGlosem = false
    @Volatile private var aktywna: String? = null
    @Volatile private var otwierana: String? = null
    @Volatile private var migawka: Stan? = null
    @Volatile private var blad: String? = null
    // Chwila ostatniego zapisanego wpisu. Takt jest co sekundę także bez GPS, więc dłuższa cisza znaczy, że stoi pomiar, a nie odbiornik.
    @Volatile private var znak = 0L
    // Rodzaj i zatwierdzony plan trwającego treningu, z jego dziennika.
    @Volatile private var opisTreningu: Map<String, Any?>? = null
    private var prowadzenie = Prowadzenie(true)

    override fun onBind(intent: Intent?): IBinder? = null
    override fun onCreate() { super.onCreate(); kolejka = Handler(watek.looper) }

    override fun onStartCommand(intent: Intent?, flags: Int, id: Int): Int {
        when (intent?.action) {
            // System zamknął proces i odtwarza usługę bez człowieka. Pomiaru lokalizacji nie wolno wtedy zaczynać, więc tylko o tym mówimy.
            null -> { if (aktywna == null && sesje.przerwana(null) != null) powiadomOPrzerwie(); if (aktywna == null) stopSelf() }
            START, KONTYNUUJ -> {
                if (!naPierwszymPlanie()) { if (aktywna == null) stopSelf() }
                else kolejka.post { if (sesja == null) bezpiecznie { otworz(intent) } }
            }
            PAUZA -> kolejka.post { czlowiek(Pauza) }
            GLOS -> kolejka.post { zGlosem = intent.getBooleanExtra("glos", false); glos?.ustaw(zGlosem); oglos() }
            WZNOW -> kolejka.post { czlowiek(Wznow) }
            OKRAZENIE -> kolejka.post { czlowiek(Okrazenie) }
            ZAKONCZ -> kolejka.post { if (sesja != null) czlowiek(Zakoncz(System.currentTimeMillis())) else stopSelf() }
        }
        return START_STICKY
    }

    private fun naPierwszymPlanie() = runCatching {
        kanaly(this)
        val p = powiadomienie("Przygotowuję pomiar.")
        if (Build.VERSION.SDK_INT >= 29) startForeground(NR, p, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION) else startForeground(NR, p)
    }.onFailure { Log.w(ZNAK, "start odrzucony ${it.javaClass.simpleName}"); blad = "system-odmowil"; oglos() }.isSuccess

    // Wszystko, co widzi ekran. Ekran żyje w innym procesie i czyta to z pliku.
    private fun oglos() = Puls.pisz(this, linkedMapOf("aktywna" to aktywna, "otwierana" to otwierana, "blad" to blad, "znak" to znak, "glos" to glos?.stan, "opis" to opisTreningu, "stan" to if (aktywna == null) null else migawka?.let(Koperta::stan)))
    private fun teraz() = SystemClock.elapsedRealtime() - poczatek

    @SuppressLint("WakelockTimeout")
    private fun otworz(i: Intent) {
        blad = null
        zGlosem = i.getBooleanExtra("glos", false)
        val start: Start
        check(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED)
        if (i.action == START) {
            check(sesje.przerwana(null) == null)
            sesje.magazyn.usunPuste()
            val s = UUID.randomUUID().toString()
            // Od tej chwili ekran nie bierze powstającego pliku za przerwany trening.
            otwierana = s
            oglos()
            poczatek = SystemClock.elapsedRealtime()
            sesje.zapiszZegar(s, poczatek)
            dziennik = sesje.nowy(s)
            sesja = s
            silnik = Silnik()
            prowadzenie = Prowadzenie(true)
            pauza = false
            ostatniePowiadomienie = 0
            sesje.zapiszProbe(s, mapOf("bateriaStart" to bateria()))
            // Głos powstaje przed pierwszym zdarzeniem: zanim system go przygotuje, zdania czekają kilka sekund, a potem przepadają.
            przygotujGlos()
            start = Start(System.currentTimeMillis(), sesje.wlasciciel(), sesje.uruchomienie(), i.getStringExtra("rodzaj") ?: "Bieg", Koperta.plan(Json.czytaj(i.getStringExtra("plan") ?: "null")), WERSJA)
            zdarzenie(0, start)
        } else {
            val s = checkNotNull(i.getStringExtra("sesja"))
            otwierana = s
            oglos()
            val (d, o) = sesje.wznow(s)
            dziennik = d
            start = o.zdarzenia.first().tresc as Start
            sesja = s
            silnik = Silnik()
            prowadzenie = Prowadzenie(true)
            przygotujGlos()
            // Odtwarzamy stan po cichu: o tym, co było, nikt nie mówi drugi raz.
            o.zdarzenia.forEach { silnik.przyjmij(it).forEach(prowadzenie::wolno) }
            pauza = silnik.stan().stan == StanSesji.pauza
            val ost = o.zdarzenia.last().t
            val znany = sesje.poczatek(s)
            if (znany != null) poczatek = znany else {
                val minelo = (System.currentTimeMillis() - start.utc).coerceIn(ost, T_MAX)
                poczatek = SystemClock.elapsedRealtime() - minelo
                sesje.zapiszZegar(s, poczatek)
            }
            val t = maxOf(teraz(), ost)
            zdarzenie(t, Przerwa(ost, t, if (znany != null) "proces" else "restart", if (znany != null) "monotoniczny" else "utc"))
            if (pauza) czlowiek(Wznow)
        }
        // Opis bierzemy z tego, co właśnie mamy w ręku. Ponowny odczyt pliku pytał układ kluczy zaraz po starcie, a jego jednorazowa odmowa zatrzymywała pomiar po jednym wpisie (NR-EMU).
        opisTreningu = linkedMapOf("rodzaj" to start.rodzaj, "plan" to start.plan?.let(Koperta::planDoMapy))
        aktywna = sesja
        otwierana = null
        oglos()
        // Bez tego procesor zasypia razem z ekranem i takt przestaje pilnować utraty sygnału. Zwalniamy przy każdym zakończeniu.
        procesor = getSystemService(PowerManager::class.java).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "biegamy:pomiar").apply { setReferenceCounted(false); acquire() }
        lokacja.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000L, 0f, this, watek.looper)
        kolejka.post(takt)
        Log.i(ZNAK, "pomiar trwa")
    }

    // Plan z celem tempa człowiek widzi i zatwierdza w pytaniu o start, więc cel w dzienniku jest celem zatwierdzonym.
    private fun przygotujGlos() { val g = glos ?: Glos(this).also { glos = it }; g.ustaw(zGlosem) }
    private fun bateria() = getSystemService(BatteryManager::class.java).getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).takeIf { it in 0..100 }

    private val takt = object : Runnable {
        override fun run() {
            if (sesja == null) return
            val t = teraz()
            if (t - ostatniTakt >= 950) bezpiecznie { zdarzenie(t, Takt) }
            kolejka.postDelayed(this, 1000)
        }
    }

    override fun onLocationChanged(p: Location) {
        if (sesja == null || !p.hasAccuracy()) return
        @Suppress("DEPRECATION") val udawany = if (Build.VERSION.SDK_INT >= 31) p.isMock else p.isFromMockProvider
        val t = p.elapsedRealtimeNanos / 1_000_000 - poczatek
        if (udawany || t < 0 || teraz() - t > 10_000) return
        bezpiecznie {
            zdarzenie(t, Polozenie(p.latitude, p.longitude, p.accuracy.toDouble(), if (p.hasAltitude()) p.altitude.takeIf { it in -500.0..9000.0 } else null,
                if (p.hasVerticalAccuracy()) p.verticalAccuracyMeters.toDouble().takeIf { it in 0.0..10_000.0 } else null, if (p.hasSpeed()) p.speed.toDouble().takeIf { it in 0.0..100.0 } else null))
        }
    }
    override fun onProviderDisabled(provider: String) {}
    override fun onProviderEnabled(provider: String) {}
    @Deprecated("Deprecated in Java") override fun onStatusChanged(provider: String?, status: Int, extras: Bundle?) {}

    private fun czlowiek(x: Tresc) {
        if (sesja == null || x == Pauza && pauza || x == Wznow && !pauza) return
        bezpiecznie {
            zdarzenie(teraz(), x)
            if (x == Pauza) pauza = true
            if (x == Wznow) pauza = false
            if (x is Zakoncz) zamknij()
        }
    }

    private fun zdarzenie(t: Long, x: Tresc) {
        val e = checkNotNull(dziennik).dopisz(checkNotNull(sesja), t, x)
        ostatniTakt = e.t
        znak = SystemClock.elapsedRealtime()
        val mowa = silnik.przyjmij(e)
        val s = silnik.stan()
        migawka = s
        oglos()
        mowa.forEach { Log.i(ZNAK, "komunikat ${it.kod}"); if (prowadzenie.wolno(it)) glos?.powiedz(Teksty.zdanie(it, s), it.kod in OD_RAZU) }
        if (mowa.isNotEmpty() || e.t - ostatniePowiadomienie >= 5000) { ostatniePowiadomienie = e.t; if (x !is Zakoncz) getSystemService(NotificationManager::class.java).notify(NR, powiadomienie(opis(s))) }
    }

    // Błąd zapisu albo kontraktu: pomiar się zatrzymuje i mówi o tym. Sesja zostaje do odzyskania z tym, co jest na dysku.
    private fun bezpiecznie(f: () -> Unit) {
        runCatching(f).onFailure {
            Log.e(ZNAK, "pomiar zatrzymany ${it.javaClass.simpleName}")
            blad = when (it) { is java.io.IOException -> "brak-zapisu"; is BrakKlucza -> "brak-klucza"; else -> "pomiar-zatrzymany" }
            zamknij()
            powiadomOPrzerwie()
        }
    }

    private fun zamknij() {
        kolejka.removeCallbacks(takt)
        runCatching { lokacja.removeUpdates(this) }
        runCatching { dziennik?.close() }
        dziennik = null
        sesja?.let { sesje.zapiszProbe(it, mapOf("bateriaKoniec" to bateria(), "komunikatow" to glos?.zlecone, "wypowiedzianych" to glos?.wypowiedziane, "wstrzymanych" to prowadzenie.wstrzymane.values.sum())) }
        sesja = null
        aktywna = null
        otwierana = null
        oglos()
        runCatching { procesor?.release() }
        procesor = null
        stopForeground(STOP_FOREGROUND_REMOVE)
        // Głos dostaje chwilę na ostatnie zdanie. Pomiaru w tym czasie już nie ma.
        kolejka.postDelayed({ if (sesja == null) stopSelf() }, 8000)
    }

    override fun onDestroy() {
        kolejka.removeCallbacksAndMessages(null)
        runCatching { lokacja.removeUpdates(this) }
        kolejka.post { runCatching { dziennik?.close() } }
        watek.quitSafely()
        runCatching { procesor?.release() }
        glos?.zamknij()
        aktywna = null
        oglos()
        super.onDestroy()
    }

    private fun opis(s: Stan): String {
        val c = (s.czasAktywnyMs ?: 0) / 1000
        val czas = if (c >= 3600) "%d:%02d:%02d".format(c / 3600, c % 3600 / 60, c % 60) else "%d:%02d".format(c / 60, c % 60)
        return (if (s.stan == StanSesji.pauza) "Pauza · " else if (s.sygnal == Sygnal.brak) (if (s.metryZmierzone == 0.0) "Szukam GPS · " else "Bez sygnału GPS · ") else "") + czas + " · " + "%.2f km".format(((s.metryZmierzone ?: 0.0) + (s.metrySzacowane ?: 0.0)) / 1000)
    }
    private fun akcja(a: String, nr: Int) = PendingIntent.getService(this, nr, Intent(this, Pomiar::class.java).setAction(a), PendingIntent.FLAG_IMMUTABLE)
    private fun powiadomienie(tekst: String): Notification = Notification.Builder(this, KANAL).setContentTitle("Trwa pomiar biegu").setContentText(tekst)
        .setSmallIcon(android.R.drawable.ic_menu_mylocation).setOngoing(true).setOnlyAlertOnce(true).setVisibility(Notification.VISIBILITY_PRIVATE)
        // Zablokowany ekran z ukrytą treścią: widać, że pomiar trwa, bez dystansu i czasu.
        .setPublicVersion(Notification.Builder(this, KANAL).setContentTitle(if (pauza) "Pomiar wstrzymany" else "Trwa pomiar biegu").setSmallIcon(android.R.drawable.ic_menu_mylocation).build())
        .setContentIntent(ekran(this))
        .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
        .addAction(Notification.Action.Builder(null, if (pauza) "Wznów" else "Pauza", akcja(if (pauza) WZNOW else PAUZA, 1)).build())
        .addAction(Notification.Action.Builder(null, "Zakończ", akcja(ZAKONCZ, 2)).build()).build()
    private fun powiadomOPrzerwie() {
        kanaly(this)
        getSystemService(NotificationManager::class.java).notify(NR + 1, Notification.Builder(this, KANAL_PRZERWA).setContentTitle("Pomiar został przerwany")
            .setContentText("Zapisana część czeka. Dotknij i zdecyduj, co dalej.").setSmallIcon(android.R.drawable.ic_menu_mylocation).setAutoCancel(true).setContentIntent(ekran(this)).build())
    }

    companion object {
        const val START = "start"; const val KONTYNUUJ = "kontynuuj"; const val PAUZA = "pauza"; const val WZNOW = "wznow"; const val OKRAZENIE = "okrazenie"; const val ZAKONCZ = "zakoncz"; const val GLOS = "glos"
        const val WERSJA = BuildConfig.VERSION_NAME
        // Odpowiedź na decyzję człowieka wyprzedza to, co czekało w kolejce.
        private val OD_RAZU = setOf("pauza", "wznowienie", "koniec", "przerwa")
        private const val ZNAK = "NativeRun"
        private const val NR = 41
        private const val KANAL = "pomiar"
        private const val KANAL_PRZERWA = "przerwa"
        fun ekran(k: Context): PendingIntent = PendingIntent.getActivity(k, 0, Intent(k, Ekran::class.java), PendingIntent.FLAG_IMMUTABLE)
        fun kanaly(k: Context) = k.getSystemService(NotificationManager::class.java).run {
            createNotificationChannel(NotificationChannel(KANAL, "Trwający pomiar", NotificationManager.IMPORTANCE_LOW))
            createNotificationChannel(NotificationChannel(KANAL_PRZERWA, "Przerwany pomiar", NotificationManager.IMPORTANCE_HIGH))
        }
    }
}
