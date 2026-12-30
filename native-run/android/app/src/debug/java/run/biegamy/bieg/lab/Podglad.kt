package run.biegamy.bieg.lab

import android.content.ContentProvider
import android.content.ContentValues
import android.net.Uri
import android.os.ParcelFileDescriptor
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
    override fun delete(uri: Uri, s: String?, a: Array<out String>?) = 0
    override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<out String>?) = 0
}
