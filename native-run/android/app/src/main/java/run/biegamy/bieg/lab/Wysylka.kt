package run.biegamy.bieg.lab

import android.app.Activity
import android.app.AlertDialog
import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import java.io.File
import java.io.IOException
import kotlin.concurrent.thread
import run.biegamy.bieg.dziennik.Podsumowanie
import run.biegamy.bieg.silnik.BladKontraktu
import run.biegamy.bieg.wysylka.*

// Droga biegu do BiegaMy na własnym serwerze. Kontrakt: native-run/kontrakt/synchro-1.md, kolejka: moduł wysylka.
//   zgoda     najpierw człowiek łączy telefon kodem ze swojego konta, a potem sam wysyła każdy bieg. Zakończenie biegu niczego nie wysyła
//   treść     data, rodzaj, dystans, czas, postoje i ocena pomiaru. Trasa zostaje w telefonie
//   zasięg    bez internetu bieg czeka i wychodzi sam, gdy połączenie wróci. Android budzi wtedy Poczta
// Całość żyje w procesie ekranu. Pomiar działa w swoim i nie wie o sieci, więc awaria wysyłki go nie dotknie.
class Wysylka private constructor(private val k: Context) {
    private val sesje = Sesje(k)
    val kolejka = Kolejka(File(k.filesDir, "wysylka"), SejfTelefonu, Http(BuildConfig.DEBUG), System::currentTimeMillis)
    fun tresc(sesja: String): Podsumowanie? = runCatching { Podsumowanie.z(sesje.odczyt(sesja).zdarzenia, sesje.strefa(sesja)) }.getOrNull()

    fun wTle() { thread(name = "wysylka") { runCatching { kolejka.tura(::tresc) }.getOrNull()?.let(::zaplanuj) } }
    fun zaplanuj(kiedy: Long) {
        val praca = JobInfo.Builder(PRACA, ComponentName(k, Poczta::class.java)).setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setMinimumLatency(maxOf(1_000L, kiedy - System.currentTimeMillis())).build()
        k.getSystemService(JobScheduler::class.java).schedule(praca)
    }
    fun opis(): Map<String, Any?> = linkedMapOf(
        "polaczenie" to kolejka.polaczenie()?.let { linkedMapOf("adres" to it.adres, "nazwa" to it.nazwa) },
        "sesje" to kolejka.lista().associate { it.sesja to linkedMapOf("stan" to it.stan.name, "powod" to it.powod) })

    companion object {
        private const val PRACA = 7
        @Volatile private var jedna: Wysylka? = null
        fun z(k: Context): Wysylka = jedna ?: synchronized(this) { jedna ?: Wysylka(k.applicationContext).also { jedna = it } }
    }
}

class Poczta : JobService() {
    override fun onStartJob(p: JobParameters): Boolean {
        thread(name = "poczta") {
            val w = Wysylka.z(this)
            val nastepna = runCatching { w.kolejka.tura(w::tresc) }.getOrNull()
            jobFinished(p, false)
            nastepna?.let(w::zaplanuj)
        }
        return true
    }
    override fun onStopJob(p: JobParameters) = true
}

// Okna systemu: połączenie i zgoda na wysłanie. Strona w WebView może o nie poprosić, ale sama niczego nie potwierdzi.
class OknaWysylki(private val ekran: Activity) {
    private val w by lazy { Wysylka.z(ekran) }

    // Odnośnik z BiegaMy przynosi adres i kod. Każdy inny kształt pomijamy: aplikację może otworzyć dowolna strona.
    fun zOdnosnika(u: Uri?) {
        if (u?.scheme != "biegamy-bieg" || u.host != "polacz") return
        val adres = u.getQueryParameter("adres") ?: return; val kod = u.getQueryParameter("kod") ?: return
        if (!ADRES.matches(adres) && !(BuildConfig.DEBUG && adres.startsWith("http://10.0.2.2:")) || !KOD.matches(kod)) return
        polacz(adres, kod)
    }
    fun polacz(adres: String? = null, kod: String? = null) {
        val m = (20 * ekran.resources.displayMetrics.density).toInt()
        fun pole(podpis: String, typ: Int) = EditText(ekran).apply { hint = podpis; inputType = InputType.TYPE_CLASS_TEXT or typ }
        val a = if (adres == null) pole("Adres BiegaMy, od https://", InputType.TYPE_TEXT_VARIATION_URI) else null
        val c = if (kod == null) pole("Kod z BiegaMy", InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS) else null
        val d = AlertDialog.Builder(ekran).setTitle("Połączyć z BiegaMy?")
            .setMessage((if (adres == null) "Adres i kod znajdziesz w BiegaMy: Moje konto, Telefon." else "Adres: $adres") +
                "\n\nPo biegu wyślesz stąd do swojego dziennika datę, dystans, czas, postoje i ocenę pomiaru. Każdy bieg wysyłasz sam. Trasa zostaje w telefonie.")
            .apply { if (a != null || c != null) setView(LinearLayout(ekran).apply { orientation = LinearLayout.VERTICAL; setPadding(m, 0, m, 0); a?.let(::addView); c?.let(::addView) }) }
            .setNegativeButton("Nie teraz", null).setPositiveButton("Połącz", null).create()
        d.show()
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener { przycisk ->
            val x = adres ?: a!!.text.toString().trim().trimEnd('/'); val y = kod ?: c!!.text.toString().trim()
            when {
                adres == null && !ADRES.matches(x) -> a!!.error = "Adres zaczyna się od https://"
                kod == null && !KOD.matches(y) -> c!!.error = "Przepisz kod z BiegaMy"
                else -> {
                    przycisk.isEnabled = false
                    thread(name = "polaczenie") {
                        val t = try { w.kolejka.polacz(x, y, "${Build.MANUFACTURER} ${Build.MODEL}"); w.wTle(); "Połączono" to "Po biegu wybierz „Wyślij do BiegaMy”." }
                            catch (e: BladKontraktu) { "Nie połączono" to (ODMOWA[e.powod] ?: "BiegaMy odmówiło. Utwórz nowy kod i spróbuj jeszcze raz.") }
                            catch (_: IOException) { "Nie połączono" to "Serwer nie odpowiada. Sprawdź internet i Tailscale, a potem spróbuj jeszcze raz. Kod działa dziesięć minut." }
                            catch (_: Exception) { "Nie połączono" to "To nie jest adres BiegaMy albo telefon nie zapisał połączenia." }
                        ekran.runOnUiThread { runCatching { d.dismiss() }; powiedz(t.first, t.second) }
                    }
                }
            }
        }
    }
    fun rozlacz() = AlertDialog.Builder(ekran).setTitle("Odłączyć od BiegaMy?").setMessage("Biegi, które już tam są, zostaną. Treningi w telefonie też.")
        .setNegativeButton("Nie", null).setPositiveButton("Odłącz") { _, _ -> thread(name = "rozlacz") { w.kolejka.rozlacz() } }.show()
    fun wyslij(sesja: String) {
        val p = w.tresc(sesja) ?: throw BladKontraktu("niezakonczony")
        val cel = w.kolejka.polaczenie() ?: throw BladKontraktu("brak-polaczenia")
        AlertDialog.Builder(ekran).setTitle("Wysłać do BiegaMy?").setMessage("Konto: ${cel.nazwa}.\n\nPójdzie data, rodzaj, dystans, czas, postoje i ocena pomiaru. Trasa zostaje w telefonie. Bez internetu bieg poczeka i wyjdzie sam.")
            .setNegativeButton("Nie teraz", null).setPositiveButton("Wyślij") { _, _ ->
                try { w.kolejka.wyslij(p); w.zaplanuj(System.currentTimeMillis()); w.wTle() } catch (e: BladKontraktu) { powiedz("Nie wysłano", ODMOWA[e.powod] ?: "Telefon nie przyjął tego biegu do wysłania.") }
            }.show()
    }
    fun otworz() {
        val cel = w.kolejka.polaczenie() ?: throw BladKontraktu("brak-polaczenia")
        try { ekran.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(cel.adres + "/"))) } catch (_: android.content.ActivityNotFoundException) { throw BladKontraktu("brak-przegladarki") }
    }
    private fun powiedz(tytul: String, tekst: String) { if (!ekran.isFinishing && !ekran.isDestroyed) AlertDialog.Builder(ekran).setTitle(tytul).setMessage(tekst).setPositiveButton("Dobrze", null).show() }
    private companion object {
        val ADRES = Regex("https://[a-z0-9-]+(\\.[a-z0-9-]+)+(:\\d{2,5})?")
        val KOD = Regex("[A-Za-z0-9 -]{4,20}")
        val ODMOWA = mapOf("zly-kod" to "Kod jest nieprawidłowy albo wygasł. Utwórz w BiegaMy nowy.", "za-duzo-prob" to "Za dużo prób. Poczekaj dziesięć minut.", "starsze-one" to "BiegaMy na serwerze jest starsze niż ta aplikacja. Poczekaj na aktualizację.",
            "inne-konto" to "Ten bieg był już wysyłany na inne konto, więc nie wyślę go na to.", "wycofany" to "Ten bieg został usunięty.")
    }
}
