package run.biegamy.bieg.lab

import android.app.Activity
import android.app.AlertDialog
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.concurrent.thread
import run.biegamy.bieg.dziennik.*

// Pliki, które wychodzą z telefonu albo do niego wracają. Miejsce wybiera człowiek w oknie systemu, więc aplikacja nie potrzebuje uprawnień do plików.
//   kopia          wszystkie treningi z trasami, zaszyfrowane hasłem
//   przywracanie   niczego nie skraca i nie wskrzesza usuniętych
//   podsumowanie   jeden trening bez trasy, do wczytania w BiegaMy One
//   trasa          jeden trening z trasą (GPX), po osobnym ostrzeżeniu. Sama nigdzie nie wychodzi
class Pliki(private val ekran: Activity, private val sesje: Sesje) {
    private var haslo: CharArray? = null
    private var tresc: String? = null
    @Volatile var zajete = false; private set

    fun kopia() = pytajOHaslo("Hasło do kopii", "Kopia zawiera wszystkie treningi razem z trasami. Bez tego hasła nikt jej nie odczyta, także Ty. Nie da się go odzyskać.", true) {
        haslo = it
        otworz(Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/octet-stream").putExtra(Intent.EXTRA_TITLE, "BiegaMy-kopia-${SimpleDateFormat("yyyy-MM-dd", Locale.ROOT).format(Date())}.biegamy"), KOPIA)
    }
    fun przywroc() = otworz(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), PRZYWROC)
    fun podsumowanie(sesja: String) {
        val p = Podsumowanie.z(sesje.odczyt(sesja).zdarzenia, sesje.strefa(sesja)) ?: throw run.biegamy.bieg.silnik.BladKontraktu("niezakonczony")
        AlertDialog.Builder(ekran).setTitle("Zapisać podsumowanie?").setMessage("W pliku będą: data i godzina, rodzaj, dystans, czas, postoje, przerwy i ocena pomiaru. Trasy w nim nie ma.\n\nPlik wczytasz w BiegaMy One, w zakładce Telefon.")
            .setNegativeButton("Nie teraz", null).setPositiveButton("Wybierz miejsce") { _, _ ->
                tresc = p.plik()
                otworz(Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, "BiegaMy-bieg-${SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.ROOT).format(Date(p.utc))}.json"), PODSUMOWANIE)
            }.show()
    }
    fun trasa(sesja: String) {
        val o = sesje.odczyt(sesja)
        val g = Trasa.gpx(o.zdarzenia)
        if (g == null) { powiedz("Nie ma trasy", "W tym treningu nie ma wystarczająco dobrych odczytów GPS."); return }
        val utc = (o.zdarzenia.first().tresc as run.biegamy.bieg.silnik.Start).utc
        AlertDialog.Builder(ekran).setTitle("Zapisać trasę?").setMessage("W pliku będzie dokładna trasa z godzinami. Widać na niej, skąd wychodzisz i dokąd wracasz, na przykład dom.\n\nPlik służy Tobie, do obejrzenia mapy i powtórki w BiegaMy One. One otworzy go w przeglądarce i nigdzie nie wyśle. Nie udostępniaj go innym.")
            .setNegativeButton("Nie teraz", null).setPositiveButton("Wybierz miejsce") { _, _ ->
                tresc = g
                otworz(Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/gpx+xml").putExtra(Intent.EXTRA_TITLE, "BiegaMy-trasa-${SimpleDateFormat("yyyy-MM-dd-HHmm", Locale.ROOT).format(Date(utc))}.gpx"), TRASA)
            }.show()
    }
    private fun otworz(i: Intent, nr: Int) = try { ekran.startActivityForResult(i.addCategory(Intent.CATEGORY_OPENABLE), nr) } catch (_: ActivityNotFoundException) { powiedz("Nie da się wybrać pliku", "W telefonie nie ma aplikacji Pliki.") }

    // true: wynik był dla nas. Po odtworzeniu ekranu przez system hasła już nie ma i zaczyna się od nowa.
    fun wynik(nr: Int, uri: Uri?): Boolean {
        if (nr !in setOf(KOPIA, PRZYWROC, PODSUMOWANIE, TRASA)) return false
        if (uri == null) { zapomnij(); return true }
        when (nr) {
            KOPIA -> haslo?.let { h -> haslo = null; wTle("Zapisuję kopię") { zapiszKopie(uri, h) } } ?: niedokonczone(uri)
            PODSUMOWANIE -> tresc?.let { t -> tresc = null; wTle("Zapisuję podsumowanie") { zapisz(uri) { it.write(t.toByteArray()) }; check(czytaj(uri) { it.readBytes() }.contentEquals(t.toByteArray())); "Podsumowanie zapisane" to "Wczytasz je w BiegaMy One, w zakładce Telefon." } } ?: niedokonczone(uri)
            TRASA -> tresc?.let { t -> tresc = null; wTle("Zapisuję trasę") { zapisz(uri) { it.write(t.toByteArray()) }; check(czytaj(uri) { it.readBytes() }.contentEquals(t.toByteArray())); "Trasa zapisana" to "Mapę i powtórkę zobaczysz w BiegaMy One: Dziennik, ten trening, „Trasa, wykresy i powtórka biegu”." } } ?: niedokonczone(uri)
            PRZYWROC -> pytajOHaslo("Hasło do kopii", "Podaj hasło, którym kopia została zapisana.", false) { h -> wTle("Wczytuję kopię") { wczytajKopie(uri, h) } }
        }
        return true
    }
    private fun niedokonczone(uri: Uri) { runCatching { android.provider.DocumentsContract.deleteDocument(ekran.contentResolver, uri) }; powiedz("Spróbuj jeszcze raz", "Telefon odświeżył aplikację, zanim powstał plik. Twoje treningi są nietknięte.") }
    private fun zapomnij() { haslo?.fill(' '); haslo = null; tresc = null }

    private fun zapiszKopie(uri: Uri, h: CharArray): Pair<String, String> {
        val wszystkie = sesje.wszystkie()
        var ile = 0
        try {
            zapisz(uri) { w -> ile = Kopia.zapisz(w, h, wszystkie.asSequence().mapNotNull(sesje.magazyn::doKopii)) }
            // Kopia liczy się dopiero wtedy, gdy telefon odczytał ją z powrotem tym samym hasłem.
            check(czytaj(uri) { Kopia.czytaj(it, h) {} } == ile)
        } catch (e: Exception) { runCatching { android.provider.DocumentsContract.deleteDocument(ekran.contentResolver, uri) }; throw e }
        val pominiete = wszystkie.size - ile
        return "Kopia zapisana" to "Treningów w kopii: $ile." + (if (pominiete > 0) " Nieczytelnych zapisów, których w niej nie ma: $pominiete." else "") + "\n\nPrzenieś ją poza telefon i zapamiętaj hasło."
    }
    private fun wczytajKopie(uri: Uri, h: CharArray): Pair<String, String> {
        // Najpierw cała kopia bez zapisywania: ucięty plik niczego nie zmieni.
        czytaj(uri) { Kopia.czytaj(it, h) {} }
        val w = java.util.EnumMap<Przywrocony, Int>(Przywrocony::class.java)
        czytaj(uri) { s -> Kopia.czytaj(s, h) { p -> if (p.sesja != Pomiar.zajeta) w.merge(sesje.magazyn.przywroc(p), 1, Int::plus) } }
        sesje.zapomnijPoliczone()
        val dodane = listOf(Przywrocony.nowy, Przywrocony.uzupelniony, Przywrocony.naprawiony).sumOf { w[it] ?: 0 }
        return "Kopia wczytana" to "Przywrócone treningi: $dodane." + (w[Przywrocony.byl]?.let { "\nByły już w telefonie: $it." } ?: "") + (w[Przywrocony.usuniety]?.let { "\nUsunięte wcześniej, więc nie wróciły: $it." } ?: "") + (w[Przywrocony.inny]?.let { "\nInne niż w telefonie, został zapis z telefonu: $it." } ?: "")
    }
    private fun zapisz(uri: Uri, f: (java.io.OutputStream) -> Unit) = ekran.contentResolver.openFileDescriptor(uri, "rwt")!!.use { d -> java.io.FileOutputStream(d.fileDescriptor).let { w -> w.buffered().also(f).flush(); runCatching { d.fileDescriptor.sync() } } }
    private fun <T> czytaj(uri: Uri, f: (java.io.InputStream) -> T): T = ekran.contentResolver.openInputStream(uri)!!.buffered().use(f)

    private fun wTle(tytul: String, praca: () -> Pair<String, String>) {
        zajete = true
        val okno = AlertDialog.Builder(ekran).setTitle(tytul).setMessage("Nie zamykaj aplikacji. To potrwa chwilę.").setCancelable(false).show()
        thread(name = "pliki") {
            val w = try { praca() } catch (e: Kopia.ZleHaslo) { "Nie da się odczytać kopii" to e.message!! } catch (e: Kopia.ZlaKopia) { "Nie da się odczytać kopii" to e.message!! }
                catch (e: Exception) { android.util.Log.w("NativeRun", "pliki ${e.javaClass.simpleName}"); "Nie udało się" to "Telefon nie zapisał albo nie odczytał pliku. Twoje treningi są nietknięte. Sprawdź wolne miejsce i spróbuj ponownie." }
            zajete = false
            ekran.runOnUiThread { runCatching { okno.dismiss() }; powiedz(w.first, w.second) }
        }
    }
    private fun powiedz(tytul: String, tekst: String) { if (!ekran.isFinishing && !ekran.isDestroyed) AlertDialog.Builder(ekran).setTitle(tytul).setMessage(tekst).setPositiveButton("Dobrze", null).show() }
    // Hasło wpisuje się w oknie systemu. Strona w WebView go nie widzi.
    private fun pytajOHaslo(tytul: String, opis: String, dwaRazy: Boolean, dalej: (CharArray) -> Unit) {
        fun pole(podpis: String) = EditText(ekran).apply { hint = podpis; inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD; importantForAutofill = android.view.View.IMPORTANT_FOR_AUTOFILL_NO }
        val a = pole(if (dwaRazy) "Hasło, co najmniej ${Kopia.NAJKROTSZE_HASLO} znaków" else "Hasło"); val b = if (dwaRazy) pole("Powtórz hasło") else null
        val m = (20 * ekran.resources.displayMetrics.density).toInt()
        val d = AlertDialog.Builder(ekran).setTitle(tytul).setMessage(opis).setView(LinearLayout(ekran).apply { orientation = LinearLayout.VERTICAL; setPadding(m, 0, m, 0); addView(a); b?.let(::addView) })
            .setNegativeButton("Nie teraz", null).setPositiveButton("Dalej", null).create()
        d.window?.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
        d.show()
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener {
            val x = a.text.toString()
            when {
                x.length < (if (dwaRazy) Kopia.NAJKROTSZE_HASLO else 1) -> a.error = "Co najmniej ${Kopia.NAJKROTSZE_HASLO} znaków"
                b != null && b.text.toString() != x -> b.error = "Hasła się różnią"
                else -> { d.dismiss(); dalej(x.toCharArray()) }
            }
        }
    }
    private companion object { const val KOPIA = 21; const val PRZYWROC = 22; const val PODSUMOWANIE = 23; const val TRASA = 24 }
}
