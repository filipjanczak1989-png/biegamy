package run.biegamy.bieg.lab

import android.app.ActivityManager
import android.content.Context
import android.os.Process
import android.os.SystemClock
import java.io.File
import run.biegamy.bieg.silnik.Json

// Ekran i pomiar to dwa procesy. System potrafi zabić proces z WebView, gdy aktualizuje WebView albo Usługi Google Play (NR-EMU: dostawca czcionek).
// Wtedy znika sam ekran, a pomiar biegnie dalej. Pomiar pisze tu swój stan co najmniej raz na sekundę, ekran tylko czyta.
object Puls {
    private fun plik(k: Context) = File(k.filesDir, "puls.json")

    // Strona pomiaru. Podmiana całego pliku: ekran widzi stary albo nowy stan, nigdy połowę. To nie jest zapis treningu, więc nie czekamy na dysk.
    fun pisz(k: Context, stan: Map<String, Any?>) {
        runCatching {
            val t = File(k.filesDir, "puls.nowy")
            t.writeText(Json.zapisz(linkedMapOf<String, Any?>("pid" to Process.myPid().toLong()) + stan))
            t.renameTo(plik(k))
        }
    }

    // Strona ekranu. Stan zabitego procesu niczego nie znaczy, zostaje z niego tylko powód zatrzymania.
    class Odczyt(private val m: Map<*, *>, private val zyje: Boolean) {
        val aktywna get() = if (zyje) m["aktywna"] as? String else null
        val zajeta get() = aktywna ?: if (zyje) m["otwierana"] as? String else null
        val stan get() = if (aktywna != null) m["stan"] else null
        val opis get() = if (aktywna != null) m["opis"] else null
        val glos get() = if (aktywna != null) m["glos"] as? String else null
        val blad get() = m["blad"] as? String
        val ciszaMs get() = (m["znak"] as? Long)?.let { SystemClock.elapsedRealtime() - it }
    }
    fun czytaj(k: Context): Odczyt {
        val m = runCatching { Json.czytaj(plik(k).readText()) as? Map<*, *> }.getOrNull() ?: emptyMap<String, Any?>()
        val pid = m["pid"] as? Long
        // Ujemna cisza: stan sprzed ponownego uruchomienia telefonu, zegar zaczął od nowa.
        val zyje = pid != null && ((m["znak"] as? Long) ?: 0) <= SystemClock.elapsedRealtime() && k.getSystemService(ActivityManager::class.java).runningAppProcesses.orEmpty().any { it.pid.toLong() == pid && it.processName == k.packageName }
        return Odczyt(m, zyje)
    }
}
