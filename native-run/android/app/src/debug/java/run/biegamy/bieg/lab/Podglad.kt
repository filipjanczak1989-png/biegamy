package run.biegamy.bieg.lab

import android.content.ContentProvider
import android.content.ContentValues
import android.net.Uri
import android.os.ParcelFileDescriptor
import android.os.SystemClock
import android.util.Log
import java.io.File
import java.security.KeyStore
import kotlin.concurrent.thread
import run.biegamy.bieg.dziennik.dziennikJawny

// Tylko w odmianie do prób na emulatorze: jawny dziennik dla adb. W aplikacji do instalacji tej klasy nie ma, pilnuje tego kontrola przy budowie.
class Podglad : ContentProvider() {
    override fun onCreate() = true
    override fun openFile(uri: Uri, mode: String): ParcelFileDescriptor {
        val (we, wy) = ParcelFileDescriptor.createPipe()
        thread { ParcelFileDescriptor.AutoCloseOutputStream(wy).use { w -> runCatching { w.write(dziennikJawny(Sesje(context!!).odczyt(uri.lastPathSegment!!).zdarzenia)) } } }
        return we
    }
    override fun query(uri: Uri, p: Array<out String>?, s: String?, a: Array<out String>?, o: String?) = null
    override fun getType(uri: Uri) = null
    override fun insert(uri: Uri, v: ContentValues?) = null
    // Próba NR-EMU: układ kluczy odmawia zaraz po założeniu zapisu, przed pierwszym odczytem. Klucz jest z emulatora i służy tylko tej próbie.
    override fun delete(uri: Uri, s: String?, a: Array<out String>?): Int {
        if (uri.lastPathSegment != "klucz") return 0
        val klucze = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        val katalog = File(context!!.filesDir, "sesje")
        val byly = katalog.list()?.toSet() ?: emptySet()
        thread(name = "odbierz-klucz") {
            val koniec = SystemClock.elapsedRealtime() + 120_000
            while (SystemClock.elapsedRealtime() < koniec) {
                if (katalog.listFiles()?.any { it.name.endsWith(".zapis") && it.name !in byly && it.length() > 0 } == true) {
                    klucze.deleteEntry("biegamy-sesje-1")
                    Log.i("NativeRun", "próba klucz odebrany")
                    break
                }
                Thread.sleep(1)
            }
        }
        return 1
    }
    override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
